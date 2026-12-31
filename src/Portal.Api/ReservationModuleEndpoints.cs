using System.Security.Claims;
using System.Text.Json;
using Npgsql;

public static class ReservationModuleEndpoints
{
    private static readonly (string Key, string Name, string Unit, bool Exclusive, bool Capacity)[] Modules =
    [
        ("pool", "Pool", "booking", true, false),
        ("gym", "Gym", "booking", true, false),
        ("ev_charger", "EV Charger", "charger", true, false),
        ("guest_parking", "Guest Parking", "parking_space", true, false),
        ("spa_sauna", "Spa & Sauna", "session", true, false),
        ("courts_fields", "Courts & Fields", "court", true, false),
        ("community_hall", "Community Hall", "hall", true, false),
        ("grill_garden", "Grill & Garden", "area", true, false),
        ("coworking", "Coworking", "desk", false, true),
        ("work_room", "Work Room", "room", true, false)
    ];

    public static void MapReservationModuleEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/v1/tenants/{tenantId:guid}").RequireAuthorization();

        group.MapGet("/context", async (Guid tenantId, HttpContext http, NpgsqlDataSource db, CancellationToken ct) =>
        {
            var opened = await OpenTenantContext(tenantId, http, db, ct);
            if (opened.Error is not null) return opened.Error;
            await using var connection = opened.Connection!;
            await using var transaction = opened.Transaction!;
            await transaction.CommitAsync(ct);
            return Results.Ok(new { tenantId, membershipStatus = "active", source = "local-portal-membership" });
        });

        group.MapGet("/reservation-modules", async (Guid tenantId, HttpContext http, NpgsqlDataSource db, CancellationToken ct) =>
        {
            var opened = await OpenTenantContext(tenantId, http, db, ct);
            if (opened.Error is not null) return opened.Error;
            await using var connection = opened.Connection!;
            await using var transaction = opened.Transaction!;
            var configured = new List<object>();
            await using (var command = new NpgsqlCommand("""
                SELECT module_key, enabled, COALESCE(time_zone_id, t.time_zone, 'UTC'),
                       booking_horizon_days, minimum_lead_time_minutes,
                       cancellation_deadline_minutes, requires_approval,
                       policy_version, operating_hours
                FROM portal_reservation_module_settings s
                JOIN portal_tenants t ON t.id = s.tenant_id
                WHERE s.tenant_id = @tenant
                ORDER BY module_key
                """, connection, transaction))
            {
                command.Parameters.AddWithValue("tenant", tenantId);
                await using var reader = await command.ExecuteReaderAsync(ct);
                while (await reader.ReadAsync(ct))
                    configured.Add(new {
                        moduleKey = reader.GetString(0), enabled = reader.GetBoolean(1),
                        timeZoneId = reader.GetString(2), bookingHorizonDays = reader.GetInt32(3),
                        minimumLeadTimeMinutes = reader.GetInt32(4),
                        cancellationDeadlineMinutes = reader.GetInt32(5),
                        requiresApproval = reader.GetBoolean(6), policyVersion = reader.GetInt32(7),
                        operatingHours = JsonDocument.Parse(reader.GetString(8)).RootElement
                    });
            }
            await transaction.CommitAsync(ct);
            var definitions = Modules.Select(m => new {
                key = m.Key, displayName = m.Name, resourceUnit = m.Unit,
                requiresExclusiveResource = m.Exclusive, supportsCapacity = m.Capacity,
                supportsApproval = true, supportsOperatingHours = true,
                supportsAvailabilityBlocks = true, supportsTurnoverBuffer = true,
                moduleSpecificConstraints = Array.Empty<string>()
            });
            return Results.Ok(new { tenantId, modules = definitions, configured });
        });

        group.MapGet("/reservation-modules/{moduleKey}/resources", async (Guid tenantId, string moduleKey, HttpContext http, NpgsqlDataSource db, CancellationToken ct) =>
        {
            if (!IsModule(moduleKey)) return Results.NotFound();
            var opened = await OpenTenantContext(tenantId, http, db, ct);
            if (opened.Error is not null) return opened.Error;
            await using var connection = opened.Connection!;
            await using var transaction = opened.Transaction!;
            var resources = new List<object>();
            await using (var command = new NpgsqlCommand("""
                SELECT id, name, description, capacity, is_exclusive, is_active,
                       attributes, slot_duration_minutes, maximum_reservation_minutes,
                       turnover_buffer_minutes, maximum_party_size, module_options
                FROM portal_reservation_resources
                WHERE tenant_id = @tenant AND module_key = @module
                ORDER BY name
                """, connection, transaction))
            {
                command.Parameters.AddWithValue("tenant", tenantId);
                command.Parameters.AddWithValue("module", moduleKey);
                await using var reader = await command.ExecuteReaderAsync(ct);
                while (await reader.ReadAsync(ct))
                    resources.Add(new {
                        id = reader.GetGuid(0), name = reader.GetString(1),
                        description = reader.GetString(2), capacity = reader.GetInt32(3),
                        exclusive = reader.GetBoolean(4), active = reader.GetBoolean(5),
                        attributes = JsonDocument.Parse(reader.GetString(6)).RootElement,
                        slotDurationMinutes = reader.GetInt32(7),
                        maximumReservationMinutes = reader.GetInt32(8),
                        turnoverBufferMinutes = reader.GetInt32(9),
                        maximumPartySize = reader.GetInt32(10),
                        moduleOptions = JsonDocument.Parse(reader.GetString(11)).RootElement
                    });
            }
            await transaction.CommitAsync(ct);
            return Results.Ok(resources);
        });

        group.MapPut("/reservation-modules/{moduleKey}/settings", async (Guid tenantId, string moduleKey, UpdateModuleSettingsRequest request, HttpContext http, NpgsqlDataSource db, CancellationToken ct) =>
        {
            if (!IsModule(moduleKey)) return Results.NotFound();
            if (request.Policy is null || request.Policy.BookingHorizonDays is < 1 or > 730 ||
                request.Policy.MinimumLeadTimeMinutes is < 0 or > 525600 ||
                request.Policy.CancellationDeadlineMinutes is < 0 or > 525600 ||
                string.IsNullOrWhiteSpace(request.Policy.TimeZoneId) ||
                request.Policy.TimeZoneId.Length > 100)
                return Results.ValidationProblem(new Dictionary<string, string[]> {
                    ["policy"] = ["Module policy contains invalid values."]
                });

            var opened = await OpenTenantContext(tenantId, http, db, ct);
            if (opened.Error is not null) return opened.Error;
            await using var connection = opened.Connection!;
            await using var transaction = opened.Transaction!;
            if (opened.Role is not ("manager" or "board")) return Results.Forbid();

            await using (var validate = new NpgsqlCommand(
                "SELECT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = @zone)", connection, transaction))
            {
                validate.Parameters.AddWithValue("zone", request.Policy.TimeZoneId.Trim());
                if (!((bool)(await validate.ExecuteScalarAsync(ct) ?? false)))
                    return Results.ValidationProblem(new Dictionary<string, string[]> {
                        ["policy.timeZoneId"] = ["Unknown IANA time-zone identifier."]
                    });
            }

            var hours = request.Policy.OperatingHours.ValueKind == JsonValueKind.Object
                ? request.Policy.OperatingHours.GetRawText() : "{}";
            await using (var command = new NpgsqlCommand("""
                INSERT INTO portal_reservation_module_settings
                  (tenant_id, module_key, enabled, time_zone_id, booking_horizon_days,
                   minimum_lead_time_minutes, cancellation_deadline_minutes,
                   requires_approval, operating_hours, updated_by_sub, updated_at)
                VALUES (@tenant, @module, @enabled, @zone, @horizon, @lead,
                        @cancel, @approval, @hours::jsonb, @subject, now())
                ON CONFLICT (tenant_id, module_key) DO UPDATE SET
                  enabled = EXCLUDED.enabled,
                  time_zone_id = EXCLUDED.time_zone_id,
                  booking_horizon_days = EXCLUDED.booking_horizon_days,
                  minimum_lead_time_minutes = EXCLUDED.minimum_lead_time_minutes,
                  cancellation_deadline_minutes = EXCLUDED.cancellation_deadline_minutes,
                  requires_approval = EXCLUDED.requires_approval,
                  operating_hours = EXCLUDED.operating_hours,
                  policy_version = portal_reservation_module_settings.policy_version + 1,
                  updated_by_sub = EXCLUDED.updated_by_sub, updated_at = now()
                """, connection, transaction))
            {
                command.Parameters.AddWithValue("tenant", tenantId);
                command.Parameters.AddWithValue("module", moduleKey);
                command.Parameters.AddWithValue("enabled", request.Enabled);
                command.Parameters.AddWithValue("zone", request.Policy.TimeZoneId.Trim());
                command.Parameters.AddWithValue("horizon", request.Policy.BookingHorizonDays);
                command.Parameters.AddWithValue("lead", request.Policy.MinimumLeadTimeMinutes);
                command.Parameters.AddWithValue("cancel", request.Policy.CancellationDeadlineMinutes);
                command.Parameters.AddWithValue("approval", request.Policy.RequiresApproval);
                command.Parameters.AddWithValue("hours", hours);
                command.Parameters.AddWithValue("subject", opened.Subject!);
                await command.ExecuteNonQueryAsync(ct);
            }
            await transaction.CommitAsync(ct);
            return Results.Ok(new { tenantId, moduleKey, enabled = request.Enabled });
        });
    }

    private static bool IsModule(string key) => Modules.Any(m => m.Key == key);

    private static async Task<TenantContext> OpenTenantContext(Guid tenantId, HttpContext http, NpgsqlDataSource db, CancellationToken ct)
    {
        var subject = http.User.FindFirstValue("sub");
        if (string.IsNullOrWhiteSpace(subject))
            return new(null, null, null, null, Results.Unauthorized());
        var headerTenant = http.Request.Headers["X-Tenant-Id"].FirstOrDefault();
        if (!Guid.TryParse(headerTenant, out var selectedTenant) || selectedTenant != tenantId)
            return new(null, null, null, subject, Results.BadRequest(new { error = "Tenant path and X-Tenant-Id must match." }));

        var connection = await db.OpenConnectionAsync(ct);
        var transaction = await connection.BeginTransactionAsync(ct);
        await using (var set = new NpgsqlCommand("""
            SELECT set_config('app.user_sub', @subject, TRUE),
                   set_config('app.tenant_id', @tenant, TRUE)
            """, connection, transaction))
        {
            set.Parameters.AddWithValue("subject", subject);
            set.Parameters.AddWithValue("tenant", tenantId.ToString());
            await set.ExecuteNonQueryAsync(ct);
        }

        string? role;
        await using (var membership = new NpgsqlCommand("""
            SELECT role FROM portal_user_tenant_memberships
            WHERE cognito_sub = @subject AND tenant_id = @tenant AND is_active = TRUE
            LIMIT 1
            """, connection, transaction))
        {
            membership.Parameters.AddWithValue("subject", subject);
            membership.Parameters.AddWithValue("tenant", tenantId);
            role = (string?)await membership.ExecuteScalarAsync(ct);
        }
        if (role is null)
        {
            await transaction.DisposeAsync();
            await connection.DisposeAsync();
            return new(null, null, null, subject, Results.Forbid());
        }
        return new(connection, transaction, role, subject, null);
    }

    private sealed record TenantContext(NpgsqlConnection? Connection, NpgsqlTransaction? Transaction, string? Role, string? Subject, IResult? Error);
    public sealed record UpdateModuleSettingsRequest(bool Enabled, ModulePolicyRequest? Policy);
    public sealed record ModulePolicyRequest(string TimeZoneId, int BookingHorizonDays, int MinimumLeadTimeMinutes,
        int CancellationDeadlineMinutes, bool RequiresApproval, JsonElement OperatingHours);
}
