using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Http;
using Microsoft.Extensions.Options;
using System.Text.Encodings.Web;

public sealed record LegacyUserProfile(string UserId, string Email);

public sealed class LegacyAuthService
{
    private readonly IHttpClientFactory _clients;
    private readonly IMemoryCache _cache;
    private readonly string _baseUrl;
    private readonly string? _apiKey;

    public LegacyAuthService(IHttpClientFactory clients, IMemoryCache cache, IConfiguration configuration)
    {
        _clients = clients;
        _cache = cache;
        _baseUrl = configuration["LEGACY_AUTH_API_BASE_URL"]?.TrimEnd('/')
            ?? throw new InvalidOperationException("LEGACY_AUTH_API_BASE_URL is not configured.");
        _apiKey = configuration["LEGACY_AUTH_API_KEY"];
        if (!Uri.TryCreate(_baseUrl, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
            throw new InvalidOperationException("Legacy authentication API must use an HTTPS URL.");
    }

    public async Task<(string AccessToken, LegacyUserProfile Profile)?> LoginAsync(
        string login, string password, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(login) || string.IsNullOrWhiteSpace(password))
            return null;

        if (string.IsNullOrWhiteSpace(_apiKey))
            throw new InvalidOperationException("LEGACY_AUTH_API_KEY is required by the existing ServiceApp WebService.");

        var client = _clients.CreateClient("LegacyAuth");
        using var request = new HttpRequestMessage(HttpMethod.Post, $"{_baseUrl}/api/Account/Token")
        {
            Content = new StringContent(
                JsonSerializer.Serialize(new { Username = login.Trim(), Password = password }),
                Encoding.UTF8, "application/json")
        };
        request.Headers.Add("Api-Key", _apiKey);
        using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode) return null;

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        var accessToken = ReadString(document.RootElement, "access_token")
            ?? ReadString(document.RootElement, "Access_token");
        if (string.IsNullOrWhiteSpace(accessToken)) return null;

        var profile = await ValidateAndGetProfileAsync(accessToken, ct);
        return profile is null ? null : (accessToken, profile);
    }

    // Re-check the legacy WebService frequently so disabled or expired accounts lose Portal access promptly.
    public async Task<LegacyUserProfile?> ValidateAndGetProfileAsync(string accessToken, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
            throw new InvalidOperationException("LEGACY_AUTH_API_KEY is required by the existing ServiceApp WebService.");
        if (string.IsNullOrWhiteSpace(accessToken) || accessToken.Length > 8192) return null;
        var cacheKey = "legacy-profile:" + Convert.ToHexString(
            System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(accessToken)));
        if (_cache.TryGetValue(cacheKey, out LegacyUserProfile? cached)) return cached;

        var client = _clients.CreateClient("LegacyAuth");
        using var request = new HttpRequestMessage(HttpMethod.Get, $"{_baseUrl}/api/Account/GetUserData");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        request.Headers.Add("Api-Key", _apiKey);
        using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!response.IsSuccessStatusCode) return null;

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        var root = document.RootElement;
        var userId = ReadString(root, "UserId") ?? ReadString(root, "userId");
        var email = ReadString(root, "Email") ?? ReadString(root, "email");
        if (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(email) ||
            !email.Contains('@') || userId.Length > 200 || email.Length > 320)
            return null;

        var profile = new LegacyUserProfile(userId, email.Trim());
        _cache.Set(cacheKey, profile, TimeSpan.FromSeconds(20));
        return profile;
    }

    private static string? ReadString(JsonElement element, string propertyName)
    {
        foreach (var property in element.EnumerateObject())
            if (string.Equals(property.Name, propertyName, StringComparison.OrdinalIgnoreCase) &&
                property.Value.ValueKind == JsonValueKind.String)
                return property.Value.GetString();
        return null;
    }
}

public sealed class LegacyBearerHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    private readonly LegacyAuthService _legacyAuth;

    public LegacyBearerHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        LegacyAuthService legacyAuth)
        : base(options, logger, encoder) => _legacyAuth = legacyAuth;

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var header = Request.Headers["Authorization"].ToString();
        if (string.IsNullOrWhiteSpace(header)) return AuthenticateResult.NoResult();
        if (!AuthenticationHeaderValue.TryParse(header, out var parsed) ||
            !string.Equals(parsed.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase) ||
            string.IsNullOrWhiteSpace(parsed.Parameter))
            return AuthenticateResult.Fail("A valid bearer token is required.");

        try
        {
            var profile = await _legacyAuth.ValidateAndGetProfileAsync(parsed.Parameter, Context.RequestAborted);
            if (profile is null) return AuthenticateResult.Fail("The legacy ServiceApp session is invalid or expired.");

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, profile.UserId),
                new Claim("sub", profile.UserId),
                new Claim("username", profile.Email),
                new Claim("email", profile.Email),
                new Claim(ClaimTypes.Email, profile.Email),
                new Claim(ClaimTypes.Name, profile.Email),
                new Claim("auth_source", "legacy-serviceapp")
            };
            var identity = new ClaimsIdentity(claims, Scheme.Name);
            return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name));
        }
        catch (OperationCanceledException) when (Context.RequestAborted.IsCancellationRequested)
        {
            return AuthenticateResult.Fail("The request was cancelled.");
        }
        catch (Exception ex)
        {
            Logger.LogWarning(ex, "Legacy ServiceApp token validation failed.");
            return AuthenticateResult.Fail("Legacy authentication service is temporarily unavailable.");
        }
    }
}
