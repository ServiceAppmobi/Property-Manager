using Npgsql;

namespace Portal.Api.Pricing;

public sealed record PortalPricingMarginAudit(
    string CountryCode,
    string ProviderCurrency,
    decimal MaximumOutboundCostPerSegment,
    decimal MinimumRetailPerSegment,
    string? LocalCurrencyCode,
    decimal? FxRate,
    DateOnly? FxRateDate,
    decimal? MinimumRetailPerSegmentLocal,
    decimal? CurrentOveragePriceLocal,
    decimal? EstimatedGrossMargin,
    string BundleEstimatesJson,
    bool IsPublishable,
    decimal TargetGrossMargin,
    string Status,
    string ValidationNote,
    DateTimeOffset CalculatedAt);

public sealed class PortalPricingAuditService(NpgsqlDataSource dataSource)
{
    public async Task<PortalPricingMarginAudit?> GetLatestSmsAuditAsync(
        string countryCode, CancellationToken cancellationToken)
    {
        await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
        await using var command = new NpgsqlCommand("""
            SELECT country_code,currency_code,maximum_outbound_cost_per_segment,
                   minimum_retail_per_segment,local_currency_code,fx_rate,fx_rate_date,
                   minimum_retail_per_segment_local,current_overage_price_local,
                   estimated_gross_margin,bundle_estimates::text,is_publishable,
                   target_gross_margin,status,validation_note,calculated_at
            FROM portal_twilio_sms_margin_estimates
            WHERE country_code = @country
            ORDER BY calculated_at DESC
            LIMIT 1
            """, connection);
        command.Parameters.AddWithValue("country", countryCode.Trim().ToUpperInvariant());

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        if (!await reader.ReadAsync(cancellationToken))
            return null;

        return new PortalPricingMarginAudit(
            reader.GetString(0).Trim(),
            reader.GetString(1).Trim(),
            reader.GetDecimal(2),
            reader.GetDecimal(3),
            reader.IsDBNull(4) ? null : reader.GetString(4).Trim(),
            reader.IsDBNull(5) ? null : reader.GetDecimal(5),
            reader.IsDBNull(6) ? null : reader.GetFieldValue<DateOnly>(6),
            reader.IsDBNull(7) ? null : reader.GetDecimal(7),
            reader.IsDBNull(8) ? null : reader.GetDecimal(8),
            reader.IsDBNull(9) ? null : reader.GetDecimal(9),
            reader.GetString(10),
            reader.GetBoolean(11),
            reader.GetDecimal(12),
            reader.GetString(13),
            reader.GetString(14),
            reader.GetFieldValue<DateTimeOffset>(15));
    }
}
