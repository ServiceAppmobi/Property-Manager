using Microsoft.Crm.Sdk.Messages;
using Microsoft.PowerPlatform.Dataverse.Client;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Messages;
using Microsoft.Xrm.Sdk.Query;

public sealed class CrmCommunityRegistrationService
{
    private const int CommunityBusinessType = 1;
    private const int ManagerRole = 100000000;
    private const int TrialDays = 30;
    private const int TrialOption30Days = 100000000;
    private const int ServiceStatusTrial = 100000000;
    private const int ServiceStatusPaid = 100000001;
    private const int AccountStatusTrial = 100000000;
    private const int AccountStatusEnabled = 100000004;
    private const int MonthlyBilling = 100000000;
    private const int NoFixedContract = 100000005;
    private const int PlanBasic = 100000001;       // Basic -> Podstawowy
    private const int PlanProfessional = 100000002; // Pro -> Profesjonalny
    private const int PlanEnterprise = 100000003;   // Enterprise -> Biznesowy
    private static readonly HashSet<string> SupportedCountryCodes = new(StringComparer.OrdinalIgnoreCase)
    {
        "BR", "ES", "MX", "AR", "CL", "PH", "VN", "ID", "IE", "PT", "PL", "GB", "US"
    };

    private readonly string _connectionString;

    public CrmCommunityRegistrationService(string connectionString) =>
        _connectionString = connectionString;

    public IReadOnlyList<CommunityCountryOption> GetCountries()
    {
        using var service = CreateService();
        var query = new QueryExpression("new_panstwo")
        {
            ColumnSet = CountryColumns(),
            PageInfo = new PagingInfo { Count = 5000, PageNumber = 1 }
        };

        return RetrieveAll(service, query, 10)
            .Select(ToCountryOption)
            .Where(x => x is not null)
            .Select(x => x!)
            .Where(x => SupportedCountryCodes.Contains(x.CountryCode))
            .OrderBy(x => x.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    public CommunityRegistrationResult CreateCommunity(
        CreateCommunityRequest request, string loginEmail)
    {
        Validate(request, loginEmail);
        using var service = CreateService();

        var country = service.Retrieve("new_panstwo", request.CountryId, CountryColumns());
        var countryOption = ToCountryOption(country)
            ?? throw new CommunityRegistrationException(400, "Wybrany kraj nie ma kompletnej konfiguracji w systemie.");
        if (!SupportedCountryCodes.Contains(countryOption.CountryCode))
            throw new CommunityRegistrationException(403, "Rejestracja wspólnoty nie jest obecnie dostępna w wybranym kraju.");
        var priceList = country.GetAttributeValue<EntityReference>("new_cennik");
        if (priceList is null)
            throw new CommunityRegistrationException(409, "Dla wybranego kraju nie skonfigurowano cennika.");

        var whoAmI = (WhoAmIResponse)service.Execute(new WhoAmIRequest());
        var crmUser = service.Retrieve("systemuser", whoAmI.UserId, new ColumnSet("businessunitid"));
        var businessUnit = crmUser.GetAttributeValue<EntityReference>("businessunitid");
        if (businessUnit is null)
            throw new CommunityRegistrationException(503, "Nie można ustalić jednostki biznesowej Portalu.");

        var contacts = FindByEmail(service, "contact", "emailaddress1", loginEmail,
            new ColumnSet("contactid", "emailaddress1", "statuscode", "firstname", "lastname", "mobilephone"));
        if (contacts.Count > 1)
            throw new CommunityRegistrationException(409, "W systemie istnieje więcej niż jeden profil powiązany z tym adresem e-mail. Wymagana jest weryfikacja przez obsługę.");
        var contact = contacts.SingleOrDefault();
        if (contact is not null && contact.GetAttributeValue<OptionSetValue>("statuscode")?.Value != 1)
            throw new CommunityRegistrationException(409, "Kontakt powiązany z tym adresem e-mail jest nieaktywny.");

        var managers = FindByEmail(service, "new_zarzadca", "emailaddress", loginEmail,
            new ColumnSet("new_zarzadcaid", "emailaddress", "new_okresprobnykonta",
                "new_statususlugi", "new_rozpoczecieserwisu", "new_zakonczenieserwisu",
                "new_datarozpoczeciauslugi", "new_datawygasnieciauslugi", "new_wykupionausluga"));
        if (managers.Count > 1)
            throw new CommunityRegistrationException(409, "W systemie istnieje więcej niż jeden profil zarządcy z tym adresem e-mail. Wymagana jest weryfikacja przez obsługę.");

        var manager = managers.SingleOrDefault();

        // Existing resident/board/accountant CRM contacts must not be able to
        // elevate themselves by calling the community-registration endpoint.
        // A first-time Portal manager has no CRM contact yet; a legacy manager
        // may be recognized by the dedicated new_zarzadca profile.
        if (contact is not null &&
            contact.GetAttributeValue<OptionSetValue>("new_stanowisko")?.Value != ManagerRole &&
            manager is null)
        {
            throw new CommunityRegistrationException(
                403,
                "To konto nie ma uprawnień zarządcy do rejestracji wspólnoty. Skontaktuj się z administratorem ServiceApp.");
        }

        var now = DateTime.UtcNow;
        var subscription = ResolveSubscription(manager, now);
        if (!CountryAllowsPlan(country, subscription.PlanValue))
            throw new CommunityRegistrationException(403, "Wybrany plan nie jest aktywowany dla tego kraju.");

        var contactId = contact?.Id ?? Guid.NewGuid();
        var managerId = manager?.Id ?? Guid.NewGuid();
        var existingCommunity = FindExistingCommunity(service, request, countryOption.Name, contactId, managerId);
        if (existingCommunity is not null)
        {
            return new CommunityRegistrationResult(
                existingCommunity.Id,
                request.CommunityName.Trim(),
                subscription.EndDate,
                PlanName(subscription.PlanValue),
                subscription.IsTrial,
                AlreadyExisted: true);
        }

        var communityId = Guid.NewGuid();
        var requests = new OrganizationRequestCollection();

        if (contact is null)
        {
            var newContact = new Entity("contact", contactId);
            newContact["firstname"] = request.ManagerFirstName.Trim();
            newContact["lastname"] = request.ManagerLastName.Trim();
            newContact["emailaddress1"] = loginEmail.Trim();
            newContact["mobilephone"] = request.ManagerPhone.Trim();
            // Community-specific manager access is granted by account.new_kontaktpodstawowy.
            // Do not set the contact-wide role: the same person may be a resident elsewhere.
            newContact["statuscode"] = new OptionSetValue(1);
            requests.Add(new CreateRequest { Target = newContact });
        }

        if (manager is null || subscription.InitializeTrial)
        {
            var managerEntity = BuildManagerEntity(
                managerId, request, loginEmail, now, subscription.EndDate);
            requests.Add(manager is null
                ? new CreateRequest { Target = managerEntity }
                : new UpdateRequest { Target = managerEntity });
        }

        var account = new Entity("account", communityId);
        account["name"] = request.CommunityName.Trim();
        account["businesstypecode"] = new OptionSetValue(CommunityBusinessType);
        account["new_cennik"] = priceList;
        account["new_jednostkabiznesowa"] = businessUnit;
        account["new_okrestrwaniaumowy"] = new OptionSetValue(NoFixedContract);
        account["new_paneldlalokatorow"] = new OptionSetValue(subscription.PlanValue);
        account["new_ty"] = new OptionSetValue(MonthlyBilling);
        account["new_zakonczenieuslugiwdniu"] = subscription.EndDate;
        account["new_zarzadcawspolnoty"] = new EntityReference("new_zarzadca", managerId);
        account["new_kontaktpodstawowy"] = new EntityReference("contact", contactId);
        account["primarycontactid"] = new EntityReference("contact", contactId);
        account["new_statuskonta"] = new OptionSetValue(
            subscription.IsTrial ? AccountStatusTrial : AccountStatusEnabled);
        account["new_typ"] = new OptionSetValue(100000000); // Wspólnota / Spółdzielnia
        account["address1_line1"] = request.CommunityAddress.Trim();
        account["address1_city"] = request.CommunityCity.Trim();
        account["address1_stateorprovince"] = request.CommunityRegion.Trim();
        account["address1_postalcode"] = request.CommunityPostalCode.Trim();
        account["address1_country"] = countryOption.Name;
        requests.Add(new CreateRequest { Target = account });

        service.Execute(new ExecuteTransactionRequest
        {
            Requests = requests,
            ReturnResponses = true
        });

        return new CommunityRegistrationResult(
            communityId,
            request.CommunityName.Trim(),
            subscription.EndDate,
            PlanName(subscription.PlanValue),
            subscription.IsTrial,
            AlreadyExisted: false);
    }

    private ServiceClient CreateService()
    {
        var service = new ServiceClient(_connectionString);
        if (!service.IsReady)
        {
            service.Dispose();
            throw new CommunityRegistrationException(503, "System rejestracji jest chwilowo niedostępny.");
        }
        return service;
    }

    private static ColumnSet CountryColumns() => new(
        "new_name", "new_kodpanstwa", "new_cennik", "new_prefix",
        "new_basic1", "new_basic2", "new_basic3",
        "new_profesional", "new_profesional1", "new_profesional2", "new_profesional3",
        "new_enterprise", "new_enterprise1", "new_enterprise2", "new_enterprise3");

    private static List<Entity> RetrieveAll(
        IOrganizationService service, QueryExpression query, int maxPages)
    {
        var result = new List<Entity>();
        var pages = 0;
        while (true)
        {
            var page = service.RetrieveMultiple(query);
            result.AddRange(page.Entities);
            pages++;
            if (!page.MoreRecords) return result;
            if (pages >= maxPages)
                throw new CommunityRegistrationException(503, "Lista krajów w Dynamics CRM przekracza bezpieczny limit odczytu.");
            query.PageInfo.PageNumber++;
            query.PageInfo.PagingCookie = page.PagingCookie;
        }
    }

    private static CommunityCountryOption? ToCountryOption(Entity entity)
    {
        var name = entity.GetAttributeValue<string>("new_name")?.Trim();
        var code = entity.GetAttributeValue<string>("new_kodpanstwa")?.Trim().ToUpperInvariant();
        var priceList = entity.GetAttributeValue<EntityReference>("new_cennik");
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(code) ||
            code.Length != 2 || priceList is null)
            return null;

        return new CommunityCountryOption(
            entity.Id,
            name,
            code,
            entity.GetAttributeValue<EntityReference>("new_prefix")?.Name,
            HasAnyTrue(entity, "new_basic1", "new_basic2", "new_basic3"),
            HasAnyTrue(entity, "new_profesional", "new_profesional1", "new_profesional2", "new_profesional3"),
            HasAnyTrue(entity, "new_enterprise", "new_enterprise1", "new_enterprise2", "new_enterprise3"));
    }

    private static bool HasAnyTrue(Entity entity, params string[] fields) =>
        fields.Any(field => entity.GetAttributeValue<bool?>(field) == true);

    private static bool CountryAllowsPlan(Entity country, int planValue) => planValue switch
    {
        PlanBasic => HasAnyTrue(country, "new_basic1", "new_basic2", "new_basic3"),
        PlanProfessional => HasAnyTrue(country, "new_profesional", "new_profesional1", "new_profesional2", "new_profesional3"),
        PlanEnterprise => HasAnyTrue(country, "new_enterprise", "new_enterprise1", "new_enterprise2", "new_enterprise3"),
        _ => false
    };

    private static List<Entity> FindByEmail(
        IOrganizationService service, string entityName, string emailField,
        string email, ColumnSet columns)
    {
        var query = new QueryExpression(entityName)
        {
            ColumnSet = columns,
            TopCount = 3,
            Criteria = new FilterExpression
            {
                Conditions = { new ConditionExpression(emailField, ConditionOperator.Equal, email.Trim()) }
            }
        };
        return service.RetrieveMultiple(query).Entities.ToList();
    }

    private static Entity? FindExistingCommunity(
        IOrganizationService service, CreateCommunityRequest request,
        string countryName, Guid contactId, Guid managerId)
    {
        var query = new QueryExpression("account")
        {
            ColumnSet = new ColumnSet("accountid", "new_kontaktpodstawowy", "new_zarzadcawspolnoty"),
            TopCount = 3,
            Criteria = new FilterExpression
            {
                Conditions =
                {
                    new ConditionExpression("name", ConditionOperator.Equal, request.CommunityName.Trim()),
                    new ConditionExpression("address1_line1", ConditionOperator.Equal, request.CommunityAddress.Trim()),
                    new ConditionExpression("address1_city", ConditionOperator.Equal, request.CommunityCity.Trim()),
                    new ConditionExpression("address1_postalcode", ConditionOperator.Equal, request.CommunityPostalCode.Trim()),
                    new ConditionExpression("address1_country", ConditionOperator.Equal, countryName)
                }
            }
        };
        var matches = service.RetrieveMultiple(query).Entities;
        if (matches.Count == 0) return null;
        if (matches.Count == 1 &&
            matches[0].GetAttributeValue<EntityReference>("new_kontaktpodstawowy")?.Id == contactId &&
            matches[0].GetAttributeValue<EntityReference>("new_zarzadcawspolnoty")?.Id == managerId)
            return matches[0];
        throw new CommunityRegistrationException(409,
            "Wspólnota o tej nazwie i adresie już istnieje. Nie można automatycznie przypisać jej do tego konta.");
    }

    private static SubscriptionState ResolveSubscription(Entity? manager, DateTime now)
    {
        if (manager is null)
            return new SubscriptionState(PlanBasic, now.AddDays(TrialDays), IsTrial: true, InitializeTrial: true);

        var status = manager.GetAttributeValue<OptionSetValue>("new_statususlugi")?.Value;
        var end = manager.GetAttributeValue<DateTime?>("new_zakonczenieserwisu")
            ?? manager.GetAttributeValue<DateTime?>("new_datawygasnieciauslugi");

        if (status == ServiceStatusPaid)
        {
            var plan = MapPurchasedPlan(manager.GetAttributeValue<string>("new_wykupionausluga"));
            return new SubscriptionState(plan, end ?? now.AddMonths(1), IsTrial: false, InitializeTrial: false);
        }

        if (status == ServiceStatusTrial && end is not null && end.Value > now)
            return new SubscriptionState(PlanBasic, end.Value, IsTrial: true, InitializeTrial: false);

        var start = manager.GetAttributeValue<DateTime?>("new_rozpoczecieserwisu")
            ?? manager.GetAttributeValue<DateTime?>("new_datarozpoczeciauslugi");
        if (status is null && end is null && start is null)
            return new SubscriptionState(PlanBasic, now.AddDays(TrialDays), IsTrial: true, InitializeTrial: true);

        throw new CommunityRegistrationException(403,
            "Okres próbny lub subskrypcja tego konta wygasły albo wymagają weryfikacji. Przed utworzeniem kolejnej wspólnoty aktywuj subskrypcję.");
    }

    private static int MapPurchasedPlan(string? value) =>
        value?.Trim().ToLowerInvariant() switch
        {
            "basic" or "podstawowy" => PlanBasic,
            "pro" or "professional" or "profesjonalny" or "profesional" => PlanProfessional,
            "enterprise" or "business" or "biznesowy" => PlanEnterprise,
            _ => throw new CommunityRegistrationException(409,
                "Nie można ustalić aktywnego planu zarządcy na podstawie danych konta.")
        };

    private static string PlanName(int value) => value switch
    {
        PlanBasic => "Basic",
        PlanProfessional => "Pro",
        PlanEnterprise => "Enterprise",
        _ => "Unknown"
    };

    private static Entity BuildManagerEntity(
        Guid managerId, CreateCommunityRequest request, string email,
        DateTime start, DateTime end)
    {
        var manager = new Entity("new_zarzadca", managerId);
        manager["new_name"] = $"{request.ManagerFirstName.Trim()} {request.ManagerLastName.Trim()}".Trim();
        manager["emailaddress"] = email.Trim();
        manager["new_imie"] = request.ManagerFirstName.Trim();
        manager["new_nazwisko"] = request.ManagerLastName.Trim();
        if (!string.IsNullOrWhiteSpace(request.ManagerCompanyName))
            manager["new_firma"] = request.ManagerCompanyName.Trim();
        manager["new_adres"] = request.ManagerAddress.Trim();
        manager["new_miasto"] = request.ManagerCity.Trim();
        manager["new_wojewodztwo"] = request.ManagerRegion.Trim();
        manager["new_kodpocztowy"] = request.ManagerPostalCode.Trim();
        manager["new_telefonkomorkowy"] = request.ManagerPhone.Trim();
        if (!string.IsNullOrWhiteSpace(request.ManagerTaxNumber))
            manager["new_nip"] = request.ManagerTaxNumber.Trim();
        if (!string.IsNullOrWhiteSpace(request.ManagerRegistryNumber))
            manager["new_regon"] = request.ManagerRegistryNumber.Trim();
        manager["new_okresprobnykonta"] = new OptionSetValue(TrialOption30Days);
        manager["new_statususlugi"] = new OptionSetValue(ServiceStatusTrial);
        manager["new_rozpoczecieserwisu"] = start;
        manager["new_zakonczenieserwisu"] = end;
        manager["new_datarozpoczeciauslugi"] = start;
        manager["new_datawygasnieciauslugi"] = end;
        manager["new_informacjaokoncuuslugilist"] = false;
        manager["new_informacjaokoncuuslugisms"] = false;
        manager["new_informacjiokoncuuslugilist"] = false;
        manager["new_przypomnienieokoncuuslugilist"] = false;
        manager["new_przypomnienieokoncuuslugisms"] = false;
        manager["new_przypomnienieowygasnieciudostepudosystemu"] = true;
        manager["new_rachunekzawykupionauslugedostarczyclistem"] = false;
        manager["new_rachunekzawyupionauslugedostarczycemailem"] = false;
        return manager;
    }

    private static void Validate(CreateCommunityRequest request, string loginEmail)
    {
        if (request.CountryId == Guid.Empty)
            throw new CommunityRegistrationException(400, "Wybierz kraj wspólnoty.");
        if (string.IsNullOrWhiteSpace(loginEmail) || !loginEmail.Contains('@'))
            throw new CommunityRegistrationException(401, "Nie można ustalić adresu e-mail zalogowanego użytkownika.");

        Require(request.CommunityName, 200, "Podaj nazwę wspólnoty.");
        Require(request.CommunityAddress, 250, "Podaj adres wspólnoty.");
        Require(request.CommunityCity, 100, "Podaj miasto wspólnoty.");
        Require(request.CommunityRegion, 100, "Podaj region lub województwo wspólnoty.");
        Require(request.CommunityPostalCode, 30, "Podaj kod pocztowy wspólnoty.");
        Require(request.ManagerFirstName, 100, "Podaj imię zarządcy.");
        Require(request.ManagerLastName, 100, "Podaj nazwisko zarządcy.");
        Require(request.ManagerPhone, 50, "Podaj telefon komórkowy zarządcy.");
        Require(request.ManagerAddress, 250, "Podaj adres zarządcy lub firmy.");
        Require(request.ManagerCity, 100, "Podaj miasto zarządcy lub firmy.");
        Require(request.ManagerRegion, 100, "Podaj region lub województwo zarządcy.");
        Require(request.ManagerPostalCode, 30, "Podaj kod pocztowy zarządcy lub firmy.");
        Optional(request.ManagerCompanyName, 200, "Nazwa firmy jest zbyt długa.");
        Optional(request.ManagerTaxNumber, 50, "Numer podatkowy jest zbyt długi.");
        Optional(request.ManagerRegistryNumber, 50, "Numer rejestrowy jest zbyt długi.");
    }

    private static void Require(string? value, int maxLength, string message)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Trim().Length > maxLength)
            throw new CommunityRegistrationException(400, message);
    }

    private static void Optional(string? value, int maxLength, string message)
    {
        if (value?.Trim().Length > maxLength)
            throw new CommunityRegistrationException(400, message);
    }

    private sealed record SubscriptionState(
        int PlanValue, DateTime EndDate, bool IsTrial, bool InitializeTrial);
}

public sealed record CreateCommunityRequest(
    Guid CountryId,
    string CommunityName,
    string CommunityAddress,
    string CommunityCity,
    string CommunityRegion,
    string CommunityPostalCode,
    string ManagerFirstName,
    string ManagerLastName,
    string ManagerPhone,
    string ManagerAddress,
    string ManagerCity,
    string ManagerRegion,
    string ManagerPostalCode,
    string? ManagerCompanyName,
    string? ManagerTaxNumber,
    string? ManagerRegistryNumber);

public sealed record CommunityCountryOption(
    Guid CountryId,
    string Name,
    string CountryCode,
    string? DialingPrefix,
    bool BasicAvailable,
    bool ProAvailable,
    bool EnterpriseAvailable);

public sealed record CommunityRegistrationResult(
    Guid CommunityId,
    string CommunityName,
    DateTime TrialEndsAt,
    string Plan,
    bool IsTrial,
    bool AlreadyExisted);

public sealed class CommunityRegistrationException : Exception
{
    public CommunityRegistrationException(int statusCode, string message) : base(message) =>
        StatusCode = statusCode;

    public int StatusCode { get; }
}
