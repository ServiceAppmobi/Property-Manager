using Microsoft.PowerPlatform.Dataverse.Client;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Query;
using Npgsql;

public sealed class CrmMembershipService
{
    private readonly string _connectionString;

    public CrmMembershipService(string connectionString) =>
        _connectionString = connectionString;

    internal async Task<List<TenantMembershipResponse>> GetMembershipsAsync(
        string cognitoSubject, NpgsqlConnection connection,
        NpgsqlTransaction transaction, CancellationToken ct)
    {
        var resolved = ResolveFromCrm(cognitoSubject);
        foreach (var membership in resolved)
            await UpsertTenantProjection(connection, transaction, membership, ct);
        return resolved.Select(x => new TenantMembershipResponse(
            x.TenantId, x.TenantName, x.CountryCode, x.Role)).ToList();
    }

    public async Task<string?> ResolveRoleAsync(
        NpgsqlConnection connection, NpgsqlTransaction transaction,
        string cognitoSubject, Guid tenantId, CancellationToken ct)
    {
        var membership = ResolveFromCrm(cognitoSubject)
            .SingleOrDefault(x => x.TenantId == tenantId);
        if (membership is null) return null;
        await UpsertTenantProjection(connection, transaction, membership, ct);
        return membership.Role;
    }

    private List<CrmTenantMembership> ResolveFromCrm(string cognitoSubject)
    {
        if (string.IsNullOrWhiteSpace(cognitoSubject) ||
            !cognitoSubject.Contains('@'))
            return [];

        using var service = new ServiceClient(_connectionString);
        if (!service.IsReady)
            throw new InvalidOperationException("Dynamics CRM is unavailable for authorization.");

        var contact = FindUniqueContact(service, cognitoSubject.Trim());
        if (contact is null) return [];

        var contactId = contact.Id;
        var roleValue = contact.GetAttributeValue<OptionSetValue>("new_stanowisko")?.Value;
        var communityIds = new HashSet<Guid>();
        var boardCommunityIds = new HashSet<Guid>();
        var managerCommunityIds = new HashSet<Guid>();
        var accountantCommunityIds = new HashSet<Guid>();

        AddAccountReference(communityIds, contact.GetAttributeValue<EntityReference>("parentcustomerid"));
        AddAccountReference(communityIds, contact.GetAttributeValue<EntityReference>("new_wsplnota1"));

        // The legacy ServiceApp CRM model stores manager and board membership
        // on the community Account itself. Resolve those account-side lookups
        // as well as the newer contact-side and apartment relationships.
        var managerLookupFields = new[] { "new_kontaktpodstawowy" };
        var boardLookupFields = new[]
        {
            "new_iczlonekzarzadu", "new_iiczonekzarzdu", "new_iiiczonekzarzdu",
            "new_ivczonekzarzdu", "new_vczonekzarzdu", "new_viczonekzarzdu",
            "new_viiczonekzarzdu", "new_viiiczonekzarzdu", "new_ixczonekzarzdu"
        };
        var accountantLookupFields = new[] { "new_accountant", "new_ksigowy" };
        var accountLookupFields = managerLookupFields
            .Concat(boardLookupFields).Concat(accountantLookupFields).ToArray();
        var accountMembershipQuery = new QueryExpression("account")
        {
            ColumnSet = new ColumnSet(new[] { "accountid" }.Concat(accountLookupFields).ToArray()),
            Criteria = new FilterExpression(LogicalOperator.Or),
            PageInfo = new PagingInfo { Count = 5000, PageNumber = 1 }
        };
        foreach (var field in accountLookupFields)
            accountMembershipQuery.Criteria.AddCondition(field, ConditionOperator.Equal, contactId);

        var accountPages = 0;
        while (true)
        {
            var accounts = service.RetrieveMultiple(accountMembershipQuery);
            foreach (var account in accounts.Entities)
            {
                communityIds.Add(account.Id);
                if (boardLookupFields.Any(field =>
                    account.GetAttributeValue<EntityReference>(field)?.Id == contactId))
                    boardCommunityIds.Add(account.Id);
                else if (managerLookupFields.Any(field =>
                    account.GetAttributeValue<EntityReference>(field)?.Id == contactId))
                    managerCommunityIds.Add(account.Id);
                else if (accountantLookupFields.Any(field =>
                    account.GetAttributeValue<EntityReference>(field)?.Id == contactId))
                    accountantCommunityIds.Add(account.Id);
            }
            accountPages++;
            if (!accounts.MoreRecords) break;
            if (accountPages >= 10)
                throw new InvalidOperationException("CRM account membership lookup exceeded its safe paging limit.");
            accountMembershipQuery.PageInfo.PageNumber++;
            accountMembershipQuery.PageInfo.PagingCookie = accounts.PagingCookie;
        }

        var apartmentQuery = new QueryExpression("new_lokal")
        {
            ColumnSet = new ColumnSet("new_wsplnota", "new_najemca1", "new_wasciciel", "new_wlasciciel2"),
            Criteria = new FilterExpression(LogicalOperator.Or),
            PageInfo = new PagingInfo { Count = 5000, PageNumber = 1 }
        };
        apartmentQuery.Criteria.AddCondition("new_najemca1", ConditionOperator.Equal, contactId);
        apartmentQuery.Criteria.AddCondition("new_wasciciel", ConditionOperator.Equal, contactId);
        apartmentQuery.Criteria.AddCondition("new_wlasciciel2", ConditionOperator.Equal, contactId);

        var pages = 0;
        while (true)
        {
            var apartments = service.RetrieveMultiple(apartmentQuery);
            foreach (var apartment in apartments.Entities)
                AddAccountReference(communityIds, apartment.GetAttributeValue<EntityReference>("new_wsplnota"));
            pages++;
            if (!apartments.MoreRecords) break;
            if (pages >= 10)
                throw new InvalidOperationException("CRM membership lookup exceeded its safe paging limit.");
            apartmentQuery.PageInfo.PageNumber++;
            apartmentQuery.PageInfo.PagingCookie = apartments.PagingCookie;
        }

        var memberships = new List<CrmTenantMembership>();
        foreach (var communityId in communityIds)
        {
            var account = service.Retrieve("account", communityId,
                new ColumnSet(true));
            if (account.GetAttributeValue<OptionSetValue>("statecode")?.Value != 0)
                continue;

            var name = account.GetAttributeValue<string>("name")?.Trim();
            if (string.IsNullOrWhiteSpace(name)) continue;

            var isBoardLookupMember = boardCommunityIds.Contains(communityId);
            var linkedRole = isBoardLookupMember ? "board"
                : managerCommunityIds.Contains(communityId) ? "manager"
                : accountantCommunityIds.Contains(communityId) ? "accountant"
                : null;

            var role = linkedRole ?? MapRole(roleValue, isBoardLookupMember);
            if (role is null) continue;

            memberships.Add(new CrmTenantMembership(
                communityId, name, MapCountryCode(account.GetAttributeValue<string>("address1_country")), role));
        }
        return memberships
            .GroupBy(x => x.TenantId)
            .Select(group => group.First())
            .OrderBy(x => x.TenantName, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static Entity? FindUniqueContact(IOrganizationService service, string login)
    {
        var byEmail = FindContacts(service, "emailaddress1", login);
        if (byEmail.Count > 1) return null;
        if (byEmail.Count == 1) return IsActive(byEmail[0]) ? byEmail[0] : null;

        var byLegacyUsername = FindContacts(service, "middlename", login);
        if (byLegacyUsername.Count != 1 || !IsActive(byLegacyUsername[0])) return null;
        return byLegacyUsername[0];
    }

    private static List<Entity> FindContacts(IOrganizationService service, string field, string value)
    {
        var query = new QueryExpression("contact")
        {
            ColumnSet = new ColumnSet(
                "contactid", "emailaddress1", "middlename", "statuscode",
                "parentcustomerid", "new_stanowisko", "new_wsplnota1"),
            TopCount = 3,
            Criteria = new FilterExpression
            {
                Conditions = { new ConditionExpression(field, ConditionOperator.Equal, value) }
            }
        };
        return service.RetrieveMultiple(query).Entities.ToList();
    }

    private static bool IsActive(Entity contact) =>
        contact.GetAttributeValue<OptionSetValue>("statuscode")?.Value == 1;

    private static void AddAccountReference(HashSet<Guid> ids, EntityReference? reference)
    {
        if (reference is not null &&
            string.Equals(reference.LogicalName, "account", StringComparison.OrdinalIgnoreCase))
            ids.Add(reference.Id);
    }

    private static string? MapRole(int? value, bool boardLookupMember)
    {
        if (boardLookupMember || value == 100000011) return "board";
        return value switch
        {
            100000000 => "manager", // Zarzadca wspolnoty
            100000004 => "resident", // Najemca
            100000005 => "resident", // Właściciel
            100000003 => "accountant", // Ksiegowy
            100000009 => "resident", // Użytkownik aplikacji
            _ => null // Unknown or non-resident CRM roles fail closed.
        };
    }

    private static string MapCountryCode(string? country)
    {
        var value = country?.Trim();
        if (string.IsNullOrWhiteSpace(value)) return "ZZ";
        if (value.Length == 2 && value.All(char.IsLetter)) return value.ToUpperInvariant();

        return value.ToLowerInvariant() switch
        {
            "antigua and barbuda" => "AG",
            "argentina" => "AR",
            "barbados" => "BB",
            "bolivia" => "BO",
            "brazil" or "brasil" => "BR",
            "bahamas" => "BS",
            "belize" => "BZ",
            "canada" => "CA",
            "chile" => "CL",
            "colombia" => "CO",
            "costa rica" => "CR",
            "dominica" => "DM",
            "dominican republic" => "DO",
            "ecuador" => "EC",
            "grenada" => "GD",
            "guatemala" => "GT",
            "guyana" => "GY",
            "hong kong" => "HK",
            "honduras" => "HN",
            "haiti" => "HT",
            "indonesia" => "ID",
            "ireland" => "IE",
            "jamaica" => "JM",
            "saint kitts and nevis" => "KN",
            "st kitts and nevis" => "KN",
            "saint lucia" => "LC",
            "st lucia" => "LC",
            "mexico" or "méxico" => "MX",
            "nicaragua" => "NI",
            "panama" => "PA",
            "peru" => "PE",
            "philippines" => "PH",
            "poland" => "PL",
            "portugal" => "PT",
            "paraguay" => "PY",
            "singapore" => "SG",
            "suriname" => "SR",
            "trinidad and tobago" => "TT",
            "united states" or "united states of america" or "usa" => "US",
            "uruguay" => "UY",
            "saint vincent and the grenadines" or "st vincent and the grenadines" => "VC",
            "venezuela" => "VE",
            "vietnam" or "viet nam" => "VN",
            "spain" or "españa" or "espana" => "ES",
            "united kingdom" or "uk" or "great britain" => "GB",
            _ => "ZZ"
        };
    }

    private static async Task UpsertTenantProjection(
        NpgsqlConnection connection, NpgsqlTransaction transaction,
        CrmTenantMembership membership, CancellationToken ct)
    {
        await using var command = new NpgsqlCommand("""
            INSERT INTO portal_tenants (id, name, country_code)
            VALUES (@id, @name, @country_code)
            ON CONFLICT (id) DO UPDATE
                SET name = EXCLUDED.name,
                    country_code = EXCLUDED.country_code
            """, connection, transaction);
        command.Parameters.AddWithValue("id", membership.TenantId);
        command.Parameters.AddWithValue("name", membership.TenantName);
        command.Parameters.AddWithValue("country_code", membership.CountryCode);
        await command.ExecuteNonQueryAsync(ct);
    }

    private sealed record CrmTenantMembership(
        Guid TenantId, string TenantName, string CountryCode, string Role);
}
