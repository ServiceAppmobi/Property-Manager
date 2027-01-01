namespace Portal.Api.Pricing;

public sealed class PortalPricingMarginPolicy
{
    public const decimal MinimumGrossMargin = 0.50m;

    /// <summary>
    /// Returns the minimum selling price in the same currency as the supplied
    /// cost. Rounds upward so currency precision cannot reduce the margin.
    /// </summary>
    public decimal CalculateMinimumSellingPrice(
        decimal fullyLoadedCost,
        decimal targetGrossMargin = MinimumGrossMargin,
        int decimalPlaces = 4)
    {
        if (fullyLoadedCost <= 0)
            throw new ArgumentOutOfRangeException(nameof(fullyLoadedCost), "A positive provider cost is required.");
        if (targetGrossMargin < MinimumGrossMargin || targetGrossMargin >= 0.95m)
            throw new ArgumentOutOfRangeException(nameof(targetGrossMargin), "Gross margin must be at least 50% and below 95%.");
        if (decimalPlaces is < 0 or > 8)
            throw new ArgumentOutOfRangeException(nameof(decimalPlaces));

        var unit = 1m;
        for (var i = 0; i < decimalPlaces; i++) unit /= 10m;
        var rawPrice = fullyLoadedCost / (1m - targetGrossMargin);
        return decimal.Ceiling(rawPrice / unit) * unit;
    }
}
