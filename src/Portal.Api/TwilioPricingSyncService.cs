using System.Globalization;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Npgsql;
using NpgsqlTypes;
using Portal.Api.Pricing;

public sealed class TwilioPricingSyncService(
    IHttpClientFactory httpClientFactory,
    NpgsqlDataSource dataSource,
    IConfiguration configuration,
    PortalPricingMarginPolicy marginPolicy,
    ILogger<TwilioPricingSyncService> logger) : BackgroundService
{
    private static readonly string[] Countries =
    [
        "AG","AR","BB","BO","BR","BS","BZ","CA","CL","CO","CR","DM","DO","EC",
        "GD","GT","GY","HK","HN","HT","ID","IE","JM","KN","LC","MX","NI","PA",
        "PE","PH","PL","PT","PY","SG","SR","TT","US","UY","VC","VE","VN","ES","GB"
    ];

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var accountSid = configuration["PORTAL_TWILIO_ACCOUNT_SID"];
        var authToken = configuration["PORTAL_TWILIO_AUTH_TOKEN"];
        if (string.IsNullOrWhiteSpace(accountSid) || string.IsNullOrWhiteSpace(authToken))
        {
            logger.LogWarning("Twilio pricing sync is disabled: Portal Twilio credentials are not configured.");
            return;
        }

        // Import once at startup, then run every day at 06:20 UTC.
        await TryImportAsync(accountSid, authToken, stoppingToken);
        while (!stoppingToken.IsCancellationRequested)
        {
            var now = DateTimeOffset.UtcNow;
            var nextRun = now.UtcDateTime.Date.AddHours(6).AddMinutes(20);
            if (nextRun <= now.UtcDateTime) nextRun = nextRun.AddDays(1);
            await Task.Delay(nextRun - now.UtcDateTime, stoppingToken);
            await TryImportAsync(accountSid, authToken, stoppingToken);
        }
    }

    private async Task TryImportAsync(string accountSid, string authToken, CancellationToken ct)
    {
        try
        {
            var fetchedAt = DateTimeOffset.UtcNow;
            var snapshotId = Guid.NewGuid();
            var payloads = new List<CountryPayload>(Countries.Length);

            // Fetch and validate the entire market set before opening a DB transaction.
            foreach (var country in Countries)
                payloads.Add(await FetchCountryAsync(country, accountSid, authToken, fetchedAt, ct));

            if (payloads.Count != Countries.Length || payloads.Any(x => x.Rates.Count == 0))
                throw new InvalidDataException("Twilio pricing snapshot is incomplete; the last good snapshot remains active.");

            await using var connection = await dataSource.OpenConnectionAsync(ct);
            await using var transaction = await connection.BeginTransactionAsync(ct);

            foreach (var payload in payloads)
            {
                await using (var snapshot = new NpgsqlCommand("""
                    INSERT INTO portal_twilio_rate_snapshots
                      (snapshot_id,country_code,country_name,currency_code,fetched_at,source_url,raw_payload,is_complete)
                    VALUES (@snapshot,@country,@name,@currency,@fetched,@url,@payload,true)
                    """, connection, transaction))
                {
                    snapshot.Parameters.AddWithValue("snapshot", snapshotId);
                    snapshot.Parameters.AddWithValue("country", payload.CountryCode);
                    snapshot.Parameters.AddWithValue("name", payload.CountryName);
                    snapshot.Parameters.AddWithValue("currency", payload.CurrencyCode);
                    snapshot.Parameters.AddWithValue("fetched", fetchedAt);
                    snapshot.Parameters.AddWithValue("url", payload.SourceUrl);
                    snapshot.Parameters.AddWithValue("payload", NpgsqlDbType.Jsonb, payload.RawJson);
                    await snapshot.ExecuteNonQueryAsync(ct);
                }

                foreach (var rate in payload.Rates)
                {
                    await using var insert = new NpgsqlCommand("""
                        INSERT INTO portal_twilio_message_rates
                          (snapshot_id,country_code,carrier_name,mcc,mnc,direction,number_type,
                           base_price,current_price,currency_code,fetched_at)
                        VALUES (@snapshot,@country,@carrier,@mcc,@mnc,@direction,@numberType,
                                @base,@current,@currency,@fetched)
                        """, connection, transaction);
                    insert.Parameters.AddWithValue("snapshot", snapshotId);
                    insert.Parameters.AddWithValue("country", payload.CountryCode);
                    insert.Parameters.AddWithValue("carrier", rate.Carrier);
                    insert.Parameters.AddWithValue("mcc", rate.Mcc);
                    insert.Parameters.AddWithValue("mnc", rate.Mnc);
                    insert.Parameters.AddWithValue("direction", rate.Direction);
                    insert.Parameters.AddWithValue("numberType", rate.NumberType);
                    insert.Parameters.AddWithValue("base", rate.BasePrice);
                    insert.Parameters.AddWithValue("current", rate.CurrentPrice);
                    insert.Parameters.AddWithValue("currency", payload.CurrencyCode);
                    insert.Parameters.AddWithValue("fetched", fetchedAt);
                    await insert.ExecuteNonQueryAsync(ct);
                }

                var maximumOutboundCost = payload.Rates
                    .Where(x => x.Direction == "outbound")
                    .Select(x => x.CurrentPrice)
                    .DefaultIfEmpty(0m)
                    .Max();
                if (maximumOutboundCost <= 0)
                    throw new InvalidDataException($"Twilio returned no positive outbound SMS cost for {payload.CountryCode}.");

                var minimumRetailPrice = marginPolicy.CalculateMinimumSellingPrice(
                    maximumOutboundCost, PortalPricingMarginPolicy.MinimumGrossMargin, 4);

                await using (var estimate = new NpgsqlCommand("""
                    INSERT INTO portal_twilio_sms_margin_estimates
                      (snapshot_id,country_code,currency_code,maximum_outbound_cost_per_segment,
                       minimum_retail_per_segment,target_gross_margin,status,validation_note,calculated_at)
                    VALUES (@snapshot,@country,@currency,@cost,@minimum,@margin,@status,@note,@calculated)
                    """, connection, transaction))
                {
                    estimate.Parameters.AddWithValue("snapshot", snapshotId);
                    estimate.Parameters.AddWithValue("country", payload.CountryCode);
                    estimate.Parameters.AddWithValue("currency", payload.CurrencyCode);
                    estimate.Parameters.AddWithValue("cost", maximumOutboundCost);
                    estimate.Parameters.AddWithValue("minimum", minimumRetailPrice);
                    estimate.Parameters.AddWithValue("margin", PortalPricingMarginPolicy.MinimumGrossMargin);
                    estimate.Parameters.AddWithValue("status", "requires_fx_segment_carrier_validation");
                    estimate.Parameters.AddWithValue("note",
                        "Floor uses the maximum Twilio current_price across carriers and assumes one SMS segment. Confirm carrier passthrough fees, segment multipliers and local-currency FX before publishing.");
                    estimate.Parameters.AddWithValue("calculated", fetchedAt);
                    await estimate.ExecuteNonQueryAsync(ct);
                }
            }

            await transaction.CommitAsync(ct);
            logger.LogInformation(
                "Imported Twilio pricing snapshot {SnapshotId}: {CountryCount} countries, {RateCount} rates.",
                snapshotId, payloads.Count, payloads.Sum(x => x.Rates.Count));
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Twilio pricing sync failed. Previous complete snapshots were preserved.");
        }
    }

    private async Task<CountryPayload> FetchCountryAsync(
        string country, string accountSid, string authToken,
        DateTimeOffset fetchedAt, CancellationToken ct)
    {
        var client = httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(25);
        var url = $"https://pricing.twilio.com/v1/Messaging/Countries/{country}";
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        var basic = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{accountSid}:{authToken}"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", basic);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        response.EnsureSuccessStatusCode();
        var raw = await response.Content.ReadAsStringAsync(ct);
        using var document = JsonDocument.Parse(raw);
        var root = document.RootElement;

        var returnedCountry = ReadString(root, "iso_country")?.Trim().ToUpperInvariant();
        if (!string.Equals(returnedCountry, country, StringComparison.Ordinal))
            throw new InvalidDataException($"Twilio returned {returnedCountry ?? "no country"} for requested country {country}.");

        var currency = ReadString(root, "price_unit")?.Trim().ToUpperInvariant();
        if (currency is null || currency.Length != 3 || currency.Any(c => c is < 'A' or > 'Z'))
            throw new InvalidDataException($"Twilio returned an invalid currency for {country}.");

        var countryName = ReadString(root, "country")?.Trim();
        if (string.IsNullOrWhiteSpace(countryName))
            throw new InvalidDataException($"Twilio returned no country name for {country}.");

        var rates = new List<RateRow>();
        ReadOutbound(root, country, rates);
        ReadInbound(root, country, rates);
        if (rates.Count == 0)
            throw new InvalidDataException($"Twilio returned no usable SMS rates for {country}.");

        return new CountryPayload(country, countryName, currency, url, raw, rates);
    }

    private static void ReadOutbound(JsonElement root, string country, List<RateRow> target)
    {
        if (!root.TryGetProperty("outbound_sms_prices", out var groups) || groups.ValueKind != JsonValueKind.Array)
            return;

        foreach (var group in groups.EnumerateArray())
        {
            var carrier = ReadString(group, "carrier") ?? "";
            var mcc = ReadString(group, "mcc") ?? "";
            var mnc = ReadString(group, "mnc") ?? "";
            if (!group.TryGetProperty("prices", out var prices) || prices.ValueKind != JsonValueKind.Array)
                continue;
            foreach (var price in prices.EnumerateArray())
                target.Add(ParseRate(price, country, carrier, mcc, mnc, "outbound"));
        }
    }

    private static void ReadInbound(JsonElement root, string country, List<RateRow> target)
    {
        if (!root.TryGetProperty("inbound_sms_prices", out var prices) || prices.ValueKind != JsonValueKind.Array)
            return;

        // Twilio's inbound schema is a flat array; unlike outbound it has no carrier/prices nesting.
        foreach (var price in prices.EnumerateArray())
            target.Add(ParseRate(price, country, "", "", "", "inbound"));
    }

    private static RateRow ParseRate(
        JsonElement price, string country, string carrier, string mcc, string mnc, string direction)
    {
        var basePriceText = ReadString(price, "base_price");
        var currentPriceText = ReadString(price, "current_price");
        if (!decimal.TryParse(basePriceText, NumberStyles.Number, CultureInfo.InvariantCulture, out var basePrice) ||
            !decimal.TryParse(currentPriceText, NumberStyles.Number, CultureInfo.InvariantCulture, out var currentPrice))
            throw new InvalidDataException($"Twilio returned an invalid {direction} price for {country}.");

        var numberType = ReadString(price, "number_type");
        if (string.IsNullOrWhiteSpace(numberType))
            throw new InvalidDataException($"Twilio returned a missing number type for {country}.");

        return new RateRow(carrier, mcc, mnc, direction, numberType, basePrice, currentPrice);
    }

    private static string? ReadString(JsonElement element, string property)
    {
        if (!element.TryGetProperty(property, out var value)) return null;
        return value.ValueKind switch
        {
            JsonValueKind.String => value.GetString(),
            JsonValueKind.Number => value.GetRawText(),
            _ => null
        };
    }

    private sealed record CountryPayload(
        string CountryCode, string CountryName, string CurrencyCode,
        string SourceUrl, string RawJson, List<RateRow> Rates);

    private sealed record RateRow(
        string Carrier, string Mcc, string Mnc, string Direction,
        string NumberType, decimal BasePrice, decimal CurrentPrice);
}
