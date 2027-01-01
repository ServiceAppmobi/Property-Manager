using Microsoft.PowerPlatform.Dataverse.Client;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Query;

public sealed record CrmCountryPriceItem(
    Guid ProductId,
    string ProductName,
    string? ProductNumber,
    decimal Amount,
    string? UnitName,
    int? PricingMethod,
    decimal? Percentage);

public sealed record CrmCountryPriceList(
    string CountryCode,
    string CountryName,
    string PriceListName,
    string CurrencyCode,
    string CurrencySymbol,
    int CurrencyPrecision,
    IReadOnlyList<CrmCountryPriceItem> Items);

/// <summary>
/// Dynamics CRM is the retail-price source of truth:
/// new_panstwo.new_cennik -> pricelevel -> productpricelevel.
/// </summary>
public sealed class CrmPricingCatalogService(string crmConnectionString)
{
    private static readonly IReadOnlyDictionary<string, string> CountryNames =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["AG"]="Antigua and Barbuda", ["AR"]="Argentina", ["BB"]="Barbados",
            ["BO"]="Bolivia", ["BR"]="Brazil", ["BS"]="Bahamas", ["BZ"]="Belize",
            ["CA"]="Canada", ["CL"]="Chile", ["CO"]="Colombia", ["CR"]="Costa Rica",
            ["DM"]="Dominica", ["DO"]="Dominican Republic", ["EC"]="Ecuador",
            ["GD"]="Grenada", ["GT"]="Guatemala", ["GY"]="Guyana", ["HK"]="Hong Kong",
            ["HN"]="Honduras", ["HT"]="Haiti", ["ID"]="Indonesia", ["IE"]="Ireland",
            ["JM"]="Jamaica", ["KN"]="Saint Kitts and Nevis", ["LC"]="Saint Lucia",
            ["MX"]="Mexico", ["NI"]="Nicaragua", ["PA"]="Panama", ["PE"]="Peru",
            ["PH"]="Philippines", ["PL"]="Poland", ["PT"]="Portugal", ["PY"]="Paraguay",
            ["SG"]="Singapore", ["SR"]="Suriname", ["TT"]="Trinidad and Tobago",
            ["US"]="United States", ["UY"]="Uruguay",
            ["VC"]="Saint Vincent and the Grenadines", ["VE"]="Venezuela",
            ["VN"]="Vietnam", ["ES"]="Spain", ["GB"]="United Kingdom"
        };

    public CrmCountryPriceList? GetCountryPriceList(string countryCode)
    {
        var code = NormalizeCountryCode(countryCode);
        if (!CountryNames.TryGetValue(code, out var canonicalName))
            return null;

        using var service = new ServiceClient(crmConnectionString);
        if (!service.IsReady)
            throw new InvalidOperationException("Dynamics CRM is unavailable for country pricing.");

        var country = FindCountry(service, code, canonicalName);
        var priceListReference = country?.GetAttributeValue<EntityReference>("new_cennik");
        if (priceListReference is null)
            return null;

        var priceList = service.Retrieve("pricelevel", priceListReference.Id,
            new ColumnSet("name", "transactioncurrencyid", "statecode"));
        if (priceList.GetAttributeValue<OptionSetValue>("statecode")?.Value != 0)
            return null;

        var currencyReference = priceList.GetAttributeValue<EntityReference>("transactioncurrencyid");
        if (currencyReference is null)
            throw new InvalidOperationException($"CRM price list '{priceList.GetAttributeValue<string>("name")}' has no currency.");

        var currency = service.Retrieve("transactioncurrency", currencyReference.Id,
            new ColumnSet("isocurrencycode", "currencysymbol", "currencyname", "currencyprecision"));
        var currencyCode = currency.GetAttributeValue<string>("isocurrencycode")?.Trim().ToUpperInvariant();
        if (currencyCode is null || currencyCode.Length != 3)
            throw new InvalidOperationException("CRM price list currency has no valid ISO 4217 code.");

        var items = ReadPriceListItems(service, priceList.Id);
        return new CrmCountryPriceList(
            code,
            country!.GetAttributeValue<string>("new_name")?.Trim() ?? canonicalName,
            priceList.GetAttributeValue<string>("name") ?? priceListReference.Name ?? canonicalName,
            currencyCode,
            currency.GetAttributeValue<string>("currencysymbol") ?? currencyCode,
            currency.GetAttributeValue<int?>("currencyprecision") ?? 2,
            items);
    }

    private static Entity? FindCountry(ServiceClient service, string countryCode, string canonicalName)
    {
        var query = new QueryExpression("new_panstwo")
        {
            ColumnSet = new ColumnSet("new_name", "new_kodpanstwa", "new_cennik"),
            PageInfo = new PagingInfo { Count = 5000, PageNumber = 1 }
        };
        var countries = new List<Entity>();
        var pages = 0;
        while (true)
        {
            var page = service.RetrieveMultiple(query);
            countries.AddRange(page.Entities);
            if (!page.MoreRecords) break;
            if (++pages >= 5)
                throw new InvalidOperationException("CRM country lookup exceeded its safe paging limit.");
            query.PageInfo.PageNumber++;
            query.PageInfo.PagingCookie = page.PagingCookie;
        }

        // Country names are the fallback because several legacy ISO codes in
        // new_panstwo are incorrect (e.g. Belize, Barbados and Dominica).
        var named = countries.Where(x =>
            string.Equals(x.GetAttributeValue<string>("new_name")?.Trim(), canonicalName,
                StringComparison.OrdinalIgnoreCase)).ToList();

        var codeMatches = countries.Where(x =>
            string.Equals(x.GetAttributeValue<string>("new_kodpanstwa")?.Trim(), countryCode,
                StringComparison.OrdinalIgnoreCase)).ToList();

        return named.Concat(codeMatches)
            .DistinctBy(x => x.Id)
            .OrderByDescending(x => x.GetAttributeValue<EntityReference>("new_cennik") is not null)
            .ThenByDescending(x => string.Equals(
                x.GetAttributeValue<string>("new_name")?.Trim(), canonicalName,
                StringComparison.OrdinalIgnoreCase))
            .ThenByDescending(x => string.Equals(
                x.GetAttributeValue<string>("new_kodpanstwa")?.Trim(), countryCode,
                StringComparison.OrdinalIgnoreCase))
            .FirstOrDefault();
    }

    private static IReadOnlyList<CrmCountryPriceItem> ReadPriceListItems(ServiceClient service, Guid priceListId)
    {
        var query = new QueryExpression("productpricelevel")
        {
            ColumnSet = new ColumnSet(
                "productid", "amount", "uomid", "pricingmethodcode", "percentage"),
            Criteria = new FilterExpression
            {
                Conditions =
                {
                    new ConditionExpression("pricelevelid", ConditionOperator.Equal, priceListId)
                }
            },
            PageInfo = new PagingInfo { Count = 5000, PageNumber = 1 }
        };

        var rows = new List<CrmCountryPriceItem>();
        var pages = 0;
        while (true)
        {
            var page = service.RetrieveMultiple(query);
            foreach (var row in page.Entities)
            {
                var product = row.GetAttributeValue<EntityReference>("productid");
                var amount = row.GetAttributeValue<Money>("amount");
                if (product is null || amount is null) continue;

                string? productNumber = null;
                try
                {
                    var productRecord = service.Retrieve("product", product.Id, new ColumnSet("productnumber"));
                    productNumber = productRecord.GetAttributeValue<string>("productnumber");
                }
                catch
                {
                    // Product name and amount remain useful if the optional SKU is unavailable.
                }

                rows.Add(new CrmCountryPriceItem(
                    product.Id,
                    product.Name ?? product.Id.ToString("D"),
                    productNumber,
                    amount.Value,
                    row.GetAttributeValue<EntityReference>("uomid")?.Name,
                    row.GetAttributeValue<OptionSetValue>("pricingmethodcode")?.Value,
                    row.GetAttributeValue<decimal?>("percentage")));
            }

            if (!page.MoreRecords) break;
            if (++pages >= 10)
                throw new InvalidOperationException("CRM price-list item lookup exceeded its safe paging limit.");
            query.PageInfo.PageNumber++;
            query.PageInfo.PagingCookie = page.PagingCookie;
        }

        return rows.OrderBy(x => x.ProductName, StringComparer.OrdinalIgnoreCase).ToArray();
    }

    public static string NormalizeCountryCode(string? value)
    {
        var code = value?.Trim().ToUpperInvariant();
        if (code is null || code.Length != 2 || code.Any(c => c is < 'A' or > 'Z'))
            throw new ArgumentException("Country code must be a two-letter ISO code.", nameof(value));
        return code;
    }
}
