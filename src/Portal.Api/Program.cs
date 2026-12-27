using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

var issuer = RequiredEnvironment("COGNITO_AUTHORITY");
var clientId = RequiredEnvironment("COGNITO_APP_CLIENT_ID");
var connectionString = RequiredEnvironment("PORTAL_DB_CONNECTION");

builder.Services.AddSingleton(NpgsqlDataSource.Create(connectionString));
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = issuer;
        options.RequireHttpsMetadata = true;
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = issuer,
            ValidateAudience = false, // Cognito access tokens use client_id, not aud.
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            NameClaimType = "username",
            ClockSkew = TimeSpan.FromMinutes(2)
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = context =>
            {
                var tokenUse = context.Principal?.FindFirst("token_use")?.Value;
                var tokenClientId = context.Principal?.FindFirst("client_id")?.Value;
                if (!string.Equals(tokenUse, "access", StringComparison.Ordinal) ||
                    !string.Equals(tokenClientId, clientId, StringComparison.Ordinal))
                {
                    context.Fail("Only access tokens issued to the configured Portal app client are accepted.");
                }
                return Task.CompletedTask;
            }
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "live" }));
app.MapGet("/health/ready", async (NpgsqlDataSource dataSource, CancellationToken ct) =>
{
    try
    {
        await using var connection = await dataSource.OpenConnectionAsync(ct);
        await using var command = new NpgsqlCommand("SELECT 1", connection);
        await command.ExecuteScalarAsync(ct);
        return Results.Ok(new { status = "ready" });
    }
    catch
    {
        return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    }
});

var api = app.MapGroup("/api/v1").RequireAuthorization();

api.MapGet("/cases", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);

    var role = await ResolveMembership(connection, transaction, subject, tenantId, ct);
    if (role is null) return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, reference, title, status, created_at
        FROM portal_cases
        WHERE tenant_id = @tenant_id
        ORDER BY created_at DESC
        LIMIT 200
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    var cases = new List<CaseResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            cases.Add(new CaseResponse(
                reader.GetGuid(0), reader.GetString(1), reader.GetString(2),
                reader.GetString(3), reader.GetFieldValue<DateTimeOffset>(4)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(cases);
});

api.MapPost("/cases", async (
    CreateCaseRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 180)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["title"] = ["Title is required and must be at most 180 characters."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await ResolveMembership(connection, transaction, subject, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    var id = Guid.NewGuid();
    var reference = $"CASE-{DateTime.UtcNow:yyyyMMdd}-{id.ToString("N")[..8].ToUpperInvariant()}";
    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_cases (id, tenant_id, reference, title, status, created_by_sub)
        VALUES (@id, @tenant_id, @reference, @title, 'open', @subject)
        """, connection, transaction);
    command.Parameters.AddWithValue("id", id);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("reference", reference);
    command.Parameters.AddWithValue("title", request.Title.Trim());
    command.Parameters.AddWithValue("subject", subject);
    await command.ExecuteNonQueryAsync(ct);
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/cases/{id}",
        new { id, reference, title = request.Title.Trim(), status = "open" });
});

api.MapGet("/announcements", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await ResolveMembership(connection, transaction, subject, tenantId, ct) is null)
        return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, title, body, published_at
        FROM portal_announcements
        WHERE tenant_id = @tenant_id AND is_published = TRUE
        ORDER BY published_at DESC
        LIMIT 100
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    var items = new List<AnnouncementResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            items.Add(new AnnouncementResponse(reader.GetGuid(0), reader.GetString(1),
                reader.GetString(2), reader.GetFieldValue<DateTimeOffset>(3)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(items);
});


api.MapGet("/proposals", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await ResolveMembership(connection, transaction, subject, tenantId, ct) is null)
        return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, title, description, status, created_at
        FROM portal_proposals
        WHERE tenant_id = @tenant_id
        ORDER BY created_at DESC
        LIMIT 200
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    var proposals = new List<ProposalResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            proposals.Add(new ProposalResponse(reader.GetGuid(0), reader.GetString(1),
                reader.GetString(2), reader.GetString(3), reader.GetFieldValue<DateTimeOffset>(4)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(proposals);
});

api.MapPost("/proposals", async (
    CreateProposalRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 180 ||
        (request.Description?.Length ?? 0) > 5000)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["title"] = ["Title is required (max 180 characters); description is limited to 5,000 characters."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await ResolveMembership(connection, transaction, subject, tenantId, ct);
    if (role is not ("manager" or "board" or "resident")) return Results.Forbid();

    var id = Guid.NewGuid();
    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_proposals (id, tenant_id, title, description, created_by_sub)
        VALUES (@id, @tenant_id, @title, @description, @subject)
        """, connection, transaction);
    command.Parameters.AddWithValue("id", id);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("title", request.Title.Trim());
    command.Parameters.AddWithValue("description", request.Description?.Trim() ?? "");
    command.Parameters.AddWithValue("subject", subject);
    await command.ExecuteNonQueryAsync(ct);
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/proposals/{id}",
        new { id, title = request.Title.Trim(), status = "submitted" });
});

app.Run();

static string RequiredEnvironment(string name) =>
    Environment.GetEnvironmentVariable(name) is { Length: > 0 } value
        ? value
        : throw new InvalidOperationException($"Required environment variable {name} is not configured.");

static bool TryGetIdentityAndTenant(
    HttpContext http, out string subject, out Guid tenantId, out IResult? error)
{
    subject = http.User.FindFirstValue("sub") ?? "";
    error = null;
    if (string.IsNullOrWhiteSpace(subject))
    {
        tenantId = Guid.Empty;
        error = Results.Unauthorized();
        return false;
    }
    if (!Guid.TryParse(http.Request.Headers["X-Tenant-Id"].FirstOrDefault(), out tenantId))
    {
        error = Results.BadRequest(new { error = "A valid X-Tenant-Id header is required." });
        return false;
    }
    return true;
}

static async Task SetRequestContext(
    NpgsqlConnection connection, NpgsqlTransaction transaction,
    string subject, Guid tenantId, CancellationToken ct)
{
    await using var command = new NpgsqlCommand("""
        SELECT set_config('app.user_sub', @subject, TRUE),
               set_config('app.tenant_id', @tenant_id, TRUE)
        """, connection, transaction);
    command.Parameters.AddWithValue("subject", subject);
    command.Parameters.AddWithValue("tenant_id", tenantId.ToString());
    await command.ExecuteNonQueryAsync(ct);
}

static async Task<string?> ResolveMembership(
    NpgsqlConnection connection, NpgsqlTransaction transaction,
    string subject, Guid tenantId, CancellationToken ct)
{
    await using var command = new NpgsqlCommand("""
        SELECT role
        FROM portal_user_tenant_memberships
        WHERE cognito_sub = @subject AND tenant_id = @tenant_id AND is_active = TRUE
        LIMIT 1
        """, connection, transaction);
    command.Parameters.AddWithValue("subject", subject);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    return (string?)await command.ExecuteScalarAsync(ct);
}

record CreateCaseRequest(string Title);
record CaseResponse(Guid Id, string Reference, string Title, string Status, DateTimeOffset CreatedAt);
record AnnouncementResponse(Guid Id, string Title, string Body, DateTimeOffset PublishedAt);

record CreateProposalRequest(string Title, string? Description);
record ProposalResponse(Guid Id, string Title, string Description, string Status, DateTimeOffset CreatedAt);
