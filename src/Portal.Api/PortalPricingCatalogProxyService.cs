using System.Net;
using System.Net.Http.Json;

public sealed record PortalPricingPlan(
    string Id,
    decimal PricePerUnitBrl,
    decimal MinimumMonthlyBrl,
    string? MinimumPriceId,
    string UnitPriceId,
    string TaxBehavior);

public sealed record PortalPricingChannelRate(decimal OverageRateBrl, string PriceId);

public sealed record PortalPricingChannelRates(
    PortalPricingChannelRate? Sms,
    PortalPricingChannelRate? Whatsapp);

public sealed record PortalPricingChannelBundle(
    string Channel,
    int PackageSize,
    decimal PriceAmount,
    string CurrencyCode,
    string PriceId,
    string ProductName,
    string Interval);

public sealed record PortalPricingCatalog(
    string CountryCode,
    string CountryName,
    string CountryFlag,
    string Currency,
    bool PricingAvailable,
    bool SubscriptionPricingAvailable,
    IReadOnlyList<PortalPricingPlan> Plans,
    PortalPricingChannelRates ChannelRates,
    IReadOnlyList<PortalPricingChannelBundle> ChannelBundles,
    string CatalogVersion);

public sealed class PortalPricingCatalogProxyService(HttpClient http)
{
    public async Task<PortalPricingCatalog?> GetAsync(string countryCode, CancellationToken cancellationToken)
    {
        using var response = await http.GetAsync(
            $"/api/billing/catalog?countryCode={Uri.EscapeDataString(countryCode)}",
            cancellationToken);

        if (response.StatusCode == HttpStatusCode.NotFound)
            return null;
        response.EnsureSuccessStatusCode();

        return await response.Content.ReadFromJsonAsync<PortalPricingCatalog>(
            cancellationToken: cancellationToken);
    }
}
