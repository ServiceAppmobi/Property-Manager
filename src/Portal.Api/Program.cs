using Portal.Api.Pricing;
using Microsoft.Xrm.Sdk;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.PowerPlatform.Dataverse.Client;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

if (args.Contains("--crm-probe", StringComparer.Ordinal))
{
    var crmConnection = RequiredEnvironment("PORTAL_CRM_CONNECTION");
    using var service = new ServiceClient(crmConnection);
    if (!service.IsReady)
        throw new InvalidOperationException("Dynamics CRM connection failed: " + service.LastError);
    var identity = (Microsoft.Crm.Sdk.Messages.WhoAmIResponse)service.Execute(
        new Microsoft.Crm.Sdk.Messages.WhoAmIRequest());
    Console.WriteLine($"DYNAMICS_CRM_CONNECTED organizationId={identity.OrganizationId}");
    return;
}

if (args.Contains("--crm-metadata-probe", StringComparer.Ordinal))
{
    var crmConnection = RequiredEnvironment("PORTAL_CRM_CONNECTION");
    using var service = new ServiceClient(crmConnection);
    if (!service.IsReady)
        throw new InvalidOperationException("Dynamics CRM connection failed: " + service.LastError);
    var selected = new[] { "account", "contact", "new_lokal", "new_zarzadca", "pricelevel", "new_panstwo" };
    var report = new Dictionary<string, object>();
    foreach (var logicalName in selected)
    {
        var response = (Microsoft.Xrm.Sdk.Messages.RetrieveEntityResponse)service.Execute(
            new Microsoft.Xrm.Sdk.Messages.RetrieveEntityRequest
            {
                LogicalName = logicalName,
                EntityFilters = Microsoft.Xrm.Sdk.Metadata.EntityFilters.Attributes |
                                Microsoft.Xrm.Sdk.Metadata.EntityFilters.Relationships,
                RetrieveAsIfPublished = true
            });
        var attributes = response.EntityMetadata.Attributes
            .Where(a => a.IsValidForCreate == true &&
                (a.RequiredLevel?.Value != Microsoft.Xrm.Sdk.Metadata.AttributeRequiredLevel.None ||
                 a.LogicalName.StartsWith("new_", StringComparison.OrdinalIgnoreCase) ||
                 new[] { "name", "firstname", "lastname", "emailaddress1", "telephone1", "mobilephone",
                     "address1_line1", "address1_city", "address1_postalcode", "address1_country",
                     "parentcustomerid", "new_stanowisko", "new_wsplnota1", "new_name", "new_wsplnota",
                     "new_najemca1", "new_wasciciel", "new_wlasciciel2" }
                    .Contains(a.LogicalName, StringComparer.OrdinalIgnoreCase)))
            .Select(a => new
            {
                logicalName = a.LogicalName,
                displayName = a.DisplayName?.UserLocalizedLabel?.Label ??
                    a.DisplayName?.LocalizedLabels?.FirstOrDefault()?.Label,
                description = a.Description?.UserLocalizedLabel?.Label ??
                    a.Description?.LocalizedLabels?.FirstOrDefault()?.Label,
                type = a.AttributeType?.ToString(),
                requiredLevel = a.RequiredLevel?.Value.ToString(),
                validForCreate = a.IsValidForCreate,
                targets = (a as Microsoft.Xrm.Sdk.Metadata.LookupAttributeMetadata)?.Targets,
                options = (a as Microsoft.Xrm.Sdk.Metadata.EnumAttributeMetadata)?.OptionSet?.Options?
                    .Select(o => new { value = o.Value, label = o.Label?.UserLocalizedLabel?.Label ?? o.Label?.LocalizedLabels?.FirstOrDefault()?.Label })
                    .ToArray()
            }).ToArray();
        var relationships = response.EntityMetadata.ManyToOneRelationships?
            .Select(r => new { schemaName = r.SchemaName, referencingAttribute = r.ReferencingAttribute,
                referencedEntity = r.ReferencedEntity, referencedAttribute = r.ReferencedAttribute })
            .ToArray();
        report[logicalName] = new { attributes, relationships };
    }
    var communityQuery = new Microsoft.Xrm.Sdk.Query.QueryExpression("account")
    {
        ColumnSet = new Microsoft.Xrm.Sdk.Query.ColumnSet(
            "businesstypecode", "new_cennik", "new_jednostkabiznesowa",
            "new_okrestrwaniaumowy", "new_paneldlalokatorow", "new_ty",
            "new_zakonczenieuslugiwdniu", "new_zarzadcawspolnoty",
            "new_statuskonta", "new_typkonta", "primarycontactid", "address1_country"),
        TopCount = 8,
        Criteria = new Microsoft.Xrm.Sdk.Query.FilterExpression
        {
            Conditions = { new Microsoft.Xrm.Sdk.Query.ConditionExpression(
                "businesstypecode", Microsoft.Xrm.Sdk.Query.ConditionOperator.Equal, 1) }
        }
    };
    var examples = service.RetrieveMultiple(communityQuery).Entities.Select(entity => new
    {
        businessType = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("businesstypecode")?.Value,
        contractDuration = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_okrestrwaniaumowy")?.Value,
        portalTier = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_paneldlalokatorow")?.Value,
        billingType = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_ty")?.Value,
        accountStatus = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_statuskonta")?.Value,
        accountType = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_typkonta")?.Value,
        endDate = entity.GetAttributeValue<DateTime?>("new_zakonczenieuslugiwdniu"),
        country = entity.GetAttributeValue<string>("address1_country"),
        priceList = entity.GetAttributeValue<EntityReference>("new_cennik")?.Name,
        businessUnit = entity.GetAttributeValue<EntityReference>("new_jednostkabiznesowa")?.Name,
        managerEntity = entity.GetAttributeValue<EntityReference>("new_zarzadcawspolnoty")?.Name,
        primaryContactPresent = entity.GetAttributeValue<EntityReference>("primarycontactid") is not null
    }).ToArray();
    report["existingCommunityDefaults"] = examples;

    var managerQuery = new Microsoft.Xrm.Sdk.Query.QueryExpression("new_zarzadca")
    {
        ColumnSet = new Microsoft.Xrm.Sdk.Query.ColumnSet(
            "new_name", "emailaddress", "new_imie", "new_nazwisko", "new_telefonkomorkowy",
            "new_adres", "new_miasto", "new_wojewodztwo", "new_kodpocztowy", "new_firma",
            "new_firma2", "new_nip", "new_regon", "new_okresprobnykonta", "new_statususlugi",
            "new_rozpoczecieserwisu", "new_zakonczenieserwisu", "new_datarozpoczeciauslugi",
            "new_datawygasnieciauslugi", "new_informacjaokoncuuslugilist",
            "new_informacjaokoncuuslugisms", "new_informacjiokoncuuslugilist",
            "new_przypomnienieokoncuuslugilist", "new_przypomnienieokoncuuslugisms",
            "new_przypomnienieowygasnieciudostepudosystemu",
            "new_rachunekzawykupionauslugedostarczyclistem",
            "new_rachunekzawyupionauslugedostarczycemailem",
            "new_rachunekzawykupionauslugeudostepniconline", "new_wykupionausluga",
            "new_liczbazarzadzanychwspolnot", "new_ilosczarzadzanychlokali",
            "new_ilosclokaliwolnadoutworzenia", "new_liczbajednostekdoutworzeniawusludze",
            "new_liczbautworzonychlokali", "new_liczbazarzadzanychlokaliwusludze",
            "new_powierzchniazarzadzanychlokaliwm2"),
        TopCount = 20
    };
    var managerRecords = service.RetrieveMultiple(managerQuery).Entities;
    report["existingManagerDefaults"] = new
    {
        count = managerRecords.Count,
        samples = managerRecords.Select(entity => new
        {
            id = entity.Id,
            hasName = !string.IsNullOrWhiteSpace(entity.GetAttributeValue<string>("new_name")),
            hasEmail = !string.IsNullOrWhiteSpace(entity.GetAttributeValue<string>("emailaddress")),
            hasMobile = !string.IsNullOrWhiteSpace(entity.GetAttributeValue<string>("new_telefonkomorkowy")),
            hasAddress = !string.IsNullOrWhiteSpace(entity.GetAttributeValue<string>("new_adres")),
            hasCity = !string.IsNullOrWhiteSpace(entity.GetAttributeValue<string>("new_miasto")),
            trialPeriod = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_okresprobnykonta")?.Value,
            serviceStatus = entity.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("new_statususlugi")?.Value,
            serviceStart = entity.GetAttributeValue<DateTime?>("new_rozpoczecieserwisu"),
            serviceEnd = entity.GetAttributeValue<DateTime?>("new_zakonczenieserwisu"),
            trialStart = entity.GetAttributeValue<DateTime?>("new_datarozpoczeciauslugi"),
            trialEnd = entity.GetAttributeValue<DateTime?>("new_datawygasnieciauslugi"),
            emailEndNotice = entity.GetAttributeValue<bool?>("new_informacjaokoncuuslugilist"),
            smsEndNotice = entity.GetAttributeValue<bool?>("new_informacjaokoncuuslugisms"),
            emailEndNoticeLegacy = entity.GetAttributeValue<bool?>("new_informacjiokoncuuslugilist"),
            emailReminder = entity.GetAttributeValue<bool?>("new_przypomnienieokoncuuslugilist"),
            smsReminder = entity.GetAttributeValue<bool?>("new_przypomnienieokoncuuslugisms"),
            accessExpiryReminder = entity.GetAttributeValue<bool?>("new_przypomnienieowygasnieciudostepudosystemu"),
            invoiceByPost = entity.GetAttributeValue<bool?>("new_rachunekzawykupionauslugedostarczyclistem"),
            invoiceByEmail = entity.GetAttributeValue<bool?>("new_rachunekzawyupionauslugedostarczycemailem"),
            invoiceOnline = entity.GetAttributeValue<bool?>("new_rachunekzawykupionauslugeudostepniconline"),
            purchasedService = entity.GetAttributeValue<string>("new_wykupionausluga"),
            managedCommunities = entity.GetAttributeValue<int?>("new_liczbazarzadzanychwspolnot"),
            managedUnits = entity.GetAttributeValue<int?>("new_ilosczarzadzanychlokali"),
            freeUnits = entity.GetAttributeValue<int?>("new_ilosclokaliwolnadoutworzenia"),
            unitsToCreate = entity.GetAttributeValue<int?>("new_liczbajednostekdoutworzeniawusludze"),
            createdUnits = entity.GetAttributeValue<int?>("new_liczbautworzonychlokali"),
            serviceUnits = entity.GetAttributeValue<int?>("new_liczbazarzadzanychlokaliwusludze"),
            managedArea = entity.GetAttributeValue<decimal?>("new_powierzchniazarzadzanychlokaliwm2")
        }).ToArray()
    };

    var countryQuery = new Microsoft.Xrm.Sdk.Query.QueryExpression("new_panstwo")
    {
        ColumnSet = new Microsoft.Xrm.Sdk.Query.ColumnSet(
            "new_name", "new_kodpanstwa", "new_cennik", "new_prefix"),
        TopCount = 100
    };
    report["countryPriceLists"] = service.RetrieveMultiple(countryQuery).Entities
        .Select(entity => new
        {
            country = entity.GetAttributeValue<string>("new_name"),
            countryCode = entity.GetAttributeValue<string>("new_kodpanstwa"),
            priceList = entity.GetAttributeValue<Microsoft.Xrm.Sdk.EntityReference>("new_cennik")?.Name,
            dialingPrefix = entity.GetAttributeValue<Microsoft.Xrm.Sdk.EntityReference>("new_prefix")?.Name
        }).ToArray();

    var supportedCountryCodes = new[] { "BR", "ES", "MX", "AR", "CL", "PH", "VN", "ID", "IE", "PT", "PL", "GB", "US" };
    var countryFeatureQuery = new Microsoft.Xrm.Sdk.Query.QueryExpression("new_panstwo")
    {
        ColumnSet = new Microsoft.Xrm.Sdk.Query.ColumnSet(
            "new_name", "new_kodpanstwa", "new_basic1", "new_basic2", "new_basic3",
            "new_profesional", "new_profesional1", "new_profesional2", "new_profesional3",
            "new_enterprise", "new_enterprise1", "new_enterprise2", "new_enterprise3",
            "new_cennik"),
        Criteria = new Microsoft.Xrm.Sdk.Query.FilterExpression
        {
            Conditions = { new Microsoft.Xrm.Sdk.Query.ConditionExpression(
                "new_kodpanstwa", Microsoft.Xrm.Sdk.Query.ConditionOperator.In,
                supportedCountryCodes.Cast<object>().ToArray()) }
        }
    };
    report["countrySubscriptionFlags"] = service.RetrieveMultiple(countryFeatureQuery).Entities
        .Select(entity => new
        {
            country = entity.GetAttributeValue<string>("new_name"),
            countryCode = entity.GetAttributeValue<string>("new_kodpanstwa"),
            basic = new[]
            {
                entity.GetAttributeValue<bool?>("new_basic1"),
                entity.GetAttributeValue<bool?>("new_basic2"),
                entity.GetAttributeValue<bool?>("new_basic3")
            },
            professional = new[]
            {
                entity.GetAttributeValue<bool?>("new_profesional"),
                entity.GetAttributeValue<bool?>("new_profesional1"),
                entity.GetAttributeValue<bool?>("new_profesional2"),
                entity.GetAttributeValue<bool?>("new_profesional3")
            },
            enterprise = new[]
            {
                entity.GetAttributeValue<bool?>("new_enterprise"),
                entity.GetAttributeValue<bool?>("new_enterprise1"),
                entity.GetAttributeValue<bool?>("new_enterprise2"),
                entity.GetAttributeValue<bool?>("new_enterprise3")
            },
            priceList = entity.GetAttributeValue<Microsoft.Xrm.Sdk.EntityReference>("new_cennik")?.Name
        }).ToArray();

    var priceListQuery = new Microsoft.Xrm.Sdk.Query.QueryExpression("pricelevel")
    {
        ColumnSet = new Microsoft.Xrm.Sdk.Query.ColumnSet("name", "statecode", "transactioncurrencyid"),
        TopCount = 100,
        Criteria = new Microsoft.Xrm.Sdk.Query.FilterExpression
        {
            Conditions = { new Microsoft.Xrm.Sdk.Query.ConditionExpression(
                "statecode", Microsoft.Xrm.Sdk.Query.ConditionOperator.Equal, 0) }
        }
    };
    report["activePriceLists"] = service.RetrieveMultiple(priceListQuery).Entities
        .Select(entity => new
        {
            name = entity.GetAttributeValue<string>("name"),
            currency = entity.GetAttributeValue<Microsoft.Xrm.Sdk.EntityReference>("transactioncurrencyid")?.Name
        }).ToArray();

    var whoAmI = (Microsoft.Crm.Sdk.Messages.WhoAmIResponse)service.Execute(
        new Microsoft.Crm.Sdk.Messages.WhoAmIRequest());
    var crmUser = service.Retrieve("systemuser", whoAmI.UserId,
        new Microsoft.Xrm.Sdk.Query.ColumnSet("businessunitid"));
    var businessUnit = crmUser.GetAttributeValue<Microsoft.Xrm.Sdk.EntityReference>("businessunitid");
    var privilegeReport = new
    {
        privilegeCount = 0,
        createAndUpdatePrivileges = Array.Empty<object>(),
        note = "CRM returned no per-user role privilege rows for this application identity."
    };
    try
    {
        var userPrivileges = (Microsoft.Crm.Sdk.Messages.RetrieveUserPrivilegesResponse)service.Execute(
            new Microsoft.Crm.Sdk.Messages.RetrieveUserPrivilegesRequest { UserId = whoAmI.UserId });
        var privilegeIds = userPrivileges.RolePrivileges.Select(p => p.PrivilegeId).ToArray();
        if (privilegeIds.Length > 0)
        {
            var privilegeQuery = new Microsoft.Xrm.Sdk.Query.QueryExpression("privilege")
            {
                ColumnSet = new Microsoft.Xrm.Sdk.Query.ColumnSet("name", "privilegeid"),
                Criteria = new Microsoft.Xrm.Sdk.Query.FilterExpression
                {
                    Conditions = { new Microsoft.Xrm.Sdk.Query.ConditionExpression(
                        "privilegeid", Microsoft.Xrm.Sdk.Query.ConditionOperator.In,
                        privilegeIds.Cast<object>().ToArray()) }
                }
            };
            var relevantPrivileges = service.RetrieveMultiple(privilegeQuery).Entities
                .Where(entity =>
                {
                    var name = entity.GetAttributeValue<string>("name") ?? string.Empty;
                    return name.Contains("CreateAccount", StringComparison.OrdinalIgnoreCase) ||
                           name.Contains("UpdateAccount", StringComparison.OrdinalIgnoreCase) ||
                           name.Contains("CreateContact", StringComparison.OrdinalIgnoreCase) ||
                           name.Contains("UpdateContact", StringComparison.OrdinalIgnoreCase) ||
                           name.Contains("CreateNew_zarzadca", StringComparison.OrdinalIgnoreCase);
                })
                .Select(entity => new
                {
                    name = entity.GetAttributeValue<string>("name"),
                    depth = userPrivileges.RolePrivileges
                        .First(p => p.PrivilegeId == entity.Id).Depth.ToString()
                }).ToArray();
            privilegeReport = new
            {
                privilegeCount = privilegeIds.Length,
                createAndUpdatePrivileges = relevantPrivileges.Cast<object>().ToArray(),
                note = (string?)null
            };
        }
    }
    catch (Exception ex)
    {
        privilegeReport = new
        {
            privilegeCount = 0,
            createAndUpdatePrivileges = Array.Empty<object>(),
            note = "Privilege metadata could not be read: " + ex.GetType().Name
        };
    }
    var crmUserDetails = service.Retrieve("systemuser", whoAmI.UserId,
        new Microsoft.Xrm.Sdk.Query.ColumnSet("fullname", "applicationid", "accessmode", "isdisabled"));
    var roleFetch = new Microsoft.Xrm.Sdk.Query.FetchExpression($@"<fetch>
      <entity name='role'>
        <attribute name='name' />
        <attribute name='roleid' />
        <link-entity name='systemuserroles' from='roleid' to='roleid' intersect='true'>
          <filter>
            <condition attribute='systemuserid' operator='eq' value='{whoAmI.UserId}' />
          </filter>
        </link-entity>
      </entity>
    </fetch>");
    var assignedRoles = service.RetrieveMultiple(roleFetch).Entities
        .Select(entity => entity.GetAttributeValue<string>("name")).ToArray();
    var teamFetch = new Microsoft.Xrm.Sdk.Query.FetchExpression($@"<fetch>
      <entity name='team'>
        <attribute name='name' />
        <attribute name='teamid' />
        <link-entity name='teammembership' from='teamid' to='teamid' intersect='true'>
          <filter>
            <condition attribute='systemuserid' operator='eq' value='{whoAmI.UserId}' />
          </filter>
        </link-entity>
      </entity>
    </fetch>");
    var assignedTeams = service.RetrieveMultiple(teamFetch).Entities;
    var teamRoles = new List<string>();
    foreach (var team in assignedTeams)
    {
        var teamRoleFetch = new Microsoft.Xrm.Sdk.Query.FetchExpression($@"<fetch>
          <entity name='role'>
            <attribute name='name' />
            <link-entity name='teamroles' from='roleid' to='roleid' intersect='true'>
              <filter>
                <condition attribute='teamid' operator='eq' value='{team.Id}' />
              </filter>
            </link-entity>
          </entity>
        </fetch>");
        teamRoles.AddRange(service.RetrieveMultiple(teamRoleFetch).Entities
            .Select(entity => entity.GetAttributeValue<string>("name")));
    }
    report["crmProvisioningContext"] = new
    {
        businessUnit = businessUnit?.Name,
        crmUserName = crmUserDetails.GetAttributeValue<string>("fullname"),
        crmUserApplicationId = crmUserDetails.GetAttributeValue<Guid?>("applicationid"),
        crmUserDisabled = crmUserDetails.GetAttributeValue<bool?>("isdisabled"),
        accessMode = crmUserDetails.GetAttributeValue<Microsoft.Xrm.Sdk.OptionSetValue>("accessmode")?.Value,
        assignedRoles,
        assignedTeams = assignedTeams.Select(team => team.GetAttributeValue<string>("name")).ToArray(),
        teamRoles,
        privilegeReport
    };

    Console.WriteLine("DYNAMICS_CRM_METADATA " + System.Text.Json.JsonSerializer.Serialize(report));
    return;
}

if (args.Contains("--migrate", StringComparer.Ordinal))
{
    await RunPortalMigrations();
    return;
}

var builder = WebApplication.CreateBuilder(args);

var issuer = RequiredEnvironment("COGNITO_AUTHORITY");
var clientId = RequiredEnvironment("COGNITO_APP_CLIENT_ID");
var connectionString = RequiredEnvironment("PORTAL_DB_CONNECTION");
var portalWebOrigins = RequiredEnvironment("PORTAL_WEB_ORIGIN")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
var portalCrmConnection = RequiredEnvironment("PORTAL_CRM_CONNECTION");
var crmMemberships = new CrmMembershipService(portalCrmConnection);
var crmRegistration = new CrmCommunityRegistrationService(portalCrmConnection);


builder.Services.AddSingleton(NpgsqlDataSource.Create(connectionString));
builder.Services.AddHttpClient();
builder.Services.AddSingleton<PortalPricingMarginPolicy>();
builder.Services.AddSingleton<PortalPricingAuditService>();
builder.Services.AddHttpClient<PortalStripeCatalogService>(client =>
{
    client.BaseAddress = new Uri("https://api.stripe.com/");
});
builder.Services.AddHostedService<TwilioPricingSyncService>();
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
// The Portal is served from both the apex and www marketing-site hostnames.
builder.Services.AddCors(options =>
{
    options.AddPolicy("PortalWeb", policy =>
        policy.WithOrigins(portalWebOrigins)
            .WithMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
            .WithHeaders("Authorization", "Content-Type", "X-Tenant-Id"));
});

var app = builder.Build();

app.UseCors("PortalWeb");
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "live" }));
app.MapGet("/health/crm", () =>
{
    try
    {
        var crmConnection = RequiredEnvironment("PORTAL_CRM_CONNECTION");
        using var service = new ServiceClient(crmConnection);
        if (!service.IsReady) return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
        _ = service.Execute(new Microsoft.Crm.Sdk.Messages.WhoAmIRequest());
        return Results.Ok(new { status = "connected" });
    }
    catch
    {
        return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    }
});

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




app.MapGet("/api/public/pricing/catalog", async (
    HttpContext http,
    PortalStripeCatalogService pricingCatalog,
    PortalPricingAuditService pricingAudit,
    string? countryCode,
    CancellationToken ct) =>
{
    var selectedCountry = (countryCode ??
        http.Request.Headers["CloudFront-Viewer-Country"].FirstOrDefault() ??
        http.Request.Headers["CF-IPCountry"].FirstOrDefault())?.Trim().ToUpperInvariant();
    if (selectedCountry is null || selectedCountry.Length != 2 ||
        selectedCountry.Any(c => c is < 'A' or > 'Z'))
        return Results.BadRequest(new { message = "A valid two-letter countryCode is required." });

    try
    {
        var catalog = await pricingCatalog.GetWebsiteCatalogAsync(selectedCountry, ct);
        var smsAudit = await pricingAudit.GetLatestSmsAuditAsync(selectedCountry, ct);
        return Results.Ok(catalog with
        {
            SmsPricingPublishable = smsAudit?.IsPublishable == true,
            SmsPricingStatus = smsAudit?.Status ?? "awaiting_cost_snapshot",
            WhatsappPricingPublishable = false,
            WhatsappPricingStatus = "meta_category_rates_required"
        });
    }
    catch (ArgumentException ex)
    {
        return Results.BadRequest(new { message = ex.Message });
    }
    catch (InvalidOperationException)
    {
        return Results.Problem("Portal billing is not configured.", statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (HttpRequestException)
    {
        return Results.Problem("The live Stripe catalogue is temporarily unavailable.", statusCode: StatusCodes.Status502BadGateway);
    }
    catch (System.Text.Json.JsonException)
    {
        return Results.Problem("The live Stripe catalogue returned an invalid response.", statusCode: StatusCodes.Status502BadGateway);
    }
}).AllowAnonymous();

var api = app.MapGroup("/api/v1").RequireAuthorization();

app.MapGet("/api/v1/memberships", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    var subject = http.User.FindFirstValue("sub");
    var crmLogin = GetCrmLogin(http);
    if (string.IsNullOrWhiteSpace(subject) || string.IsNullOrWhiteSpace(crmLogin)) return Results.Unauthorized();

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    var memberships = await crmMemberships.GetMembershipsAsync(
        crmLogin, connection, transaction, ct);
    await transaction.CommitAsync(ct);
    return Results.Ok(memberships);
}).RequireAuthorization();


api.MapGet("/onboarding/countries", () =>
{
    try
    {
        return Results.Ok(crmRegistration.GetCountries());
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "Unable to load CRM country options for Portal onboarding.");
        return Results.Problem("Nie udało się pobrać listy krajów. Spróbuj ponownie później.",
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
});

api.MapPost("/onboarding/communities", async (
    CreateCommunityRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    var subject = http.User.FindFirstValue("sub");
    var crmLogin = GetCrmLogin(http);
    if (string.IsNullOrWhiteSpace(subject) || string.IsNullOrWhiteSpace(crmLogin))
        return Results.Unauthorized();

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    try
    {
        // Serialize registrations per manager account to prevent duplicate CRM
        // manager profiles when two communities are submitted at the same time.
        await using (var lockCommand = new NpgsqlCommand(
            "SELECT pg_advisory_xact_lock(hashtextextended(@lock_key, 0))",
            connection, transaction))
        {
            lockCommand.Parameters.AddWithValue("lock_key", crmLogin.Trim().ToLowerInvariant());
            await lockCommand.ExecuteNonQueryAsync(ct);
        }

        var created = crmRegistration.CreateCommunity(request, crmLogin);
        var memberships = await crmMemberships.GetMembershipsAsync(
            crmLogin, connection, transaction, ct);
        if (!memberships.Any(x => x.TenantId == created.CommunityId && x.Role == "manager"))
        {
            throw new CommunityRegistrationException(
                StatusCodes.Status502BadGateway,
                "Wspólnota została zapisana, ale Portal nie potwierdził przypisania konta zarządcy. Odśwież panel przed ponowną rejestracją.");
        }

        await transaction.CommitAsync(ct);
        return Results.Ok(new { community = created, memberships });
    }
    catch (CommunityRegistrationException ex)
    {
        await transaction.RollbackAsync(ct);
        return Results.Json(new { message = ex.Message }, statusCode: ex.StatusCode);
    }
    catch (Exception ex)
    {
        await transaction.RollbackAsync(ct);
        app.Logger.LogError(ex, "Portal community registration failed for authenticated manager.");
        return Results.Problem(
            "Nie udało się potwierdzić zakończenia rejestracji. Odśwież panel przed ponownym wysłaniem.",
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
});

api.MapGet("/pricing/margin-audit", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    PortalPricingAuditService pricingAudit,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);

    var role = await crmMemberships.ResolveRoleAsync(
        connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role != "manager") return Results.Forbid();

    string countryCode;
    await using (var countryQuery = new NpgsqlCommand(
        "SELECT country_code FROM portal_tenants WHERE id = @tenant_id",
        connection, transaction))
    {
        countryQuery.Parameters.AddWithValue("tenant_id", tenantId);
        var value = await countryQuery.ExecuteScalarAsync(ct);
        countryCode = value?.ToString()?.Trim() ?? "ZZ";
    }
    await transaction.CommitAsync(ct);

    if (countryCode == "ZZ")
        return Results.NotFound(new { message = "The community has no supported billing country." });

    var audit = await pricingAudit.GetLatestSmsAuditAsync(countryCode, ct);
    return audit is null
        ? Results.NotFound(new { countryCode, message = "No Twilio SMS cost audit has been imported yet." })
        : Results.Ok(audit);
});

api.MapGet("/pricing/catalog", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    PortalStripeCatalogService pricingCatalog,
    PortalPricingAuditService pricingAudit,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);

    var role = await crmMemberships.ResolveRoleAsync(
        connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is null) return Results.Forbid();

    string countryCode;
    await using (var countryQuery = new NpgsqlCommand(
        "SELECT country_code FROM portal_tenants WHERE id = @tenant_id",
        connection, transaction))
    {
        countryQuery.Parameters.AddWithValue("tenant_id", tenantId);
        var value = await countryQuery.ExecuteScalarAsync(ct);
        countryCode = value?.ToString()?.Trim() ?? "ZZ";
    }
    await transaction.CommitAsync(ct);

    if (countryCode == "ZZ")
        return Results.NotFound(new { countryCode, message = "The community has no supported billing country." });

    var catalog = await pricingCatalog.GetWebsiteCatalogAsync(countryCode, ct);
    var smsAudit = await pricingAudit.GetLatestSmsAuditAsync(countryCode, ct);
    return Results.Ok(catalog with
    {
        SmsPricingPublishable = smsAudit?.IsPublishable == true,
        SmsPricingStatus = smsAudit?.Status ?? "awaiting_cost_snapshot",
        WhatsappPricingPublishable = false,
        WhatsappPricingStatus = "meta_category_rates_required"
    });
});

api.MapGet("/tenant-settings", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
        return Results.Forbid();
    await using var command = new NpgsqlCommand(
        "SELECT id, name, country_code, time_zone FROM portal_tenants WHERE id = @tenant_id",
        connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    await using var reader = await command.ExecuteReaderAsync(ct);
    if (!await reader.ReadAsync(ct)) return Results.NotFound();
    var settings = new TenantSettingsResponse(reader.GetGuid(0), reader.GetString(1),
        reader.GetString(2).Trim(), reader.IsDBNull(3) ? null : reader.GetString(3));
    await reader.CloseAsync();
    await transaction.CommitAsync(ct);
    return Results.Ok(settings);
});

api.MapPut("/tenant-settings/time-zone", async (
    UpdateTenantTimeZoneRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.TimeZone) || request.TimeZone.Length > 100)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["timeZone"] = ["A valid IANA time-zone identifier is required."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role != "manager") return Results.Forbid();

    await using (var validate = new NpgsqlCommand(
        "SELECT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = @time_zone)",
        connection, transaction))
    {
        validate.Parameters.AddWithValue("time_zone", request.TimeZone.Trim());
        if (!((bool)(await validate.ExecuteScalarAsync(ct) ?? false)))
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["timeZone"] = ["Unknown IANA time-zone identifier."]
            });
    }
    await using var update = new NpgsqlCommand("""
        UPDATE portal_tenants SET time_zone = @time_zone
        WHERE id = @tenant_id
        """, connection, transaction);
    update.Parameters.AddWithValue("time_zone", request.TimeZone.Trim());
    update.Parameters.AddWithValue("tenant_id", tenantId);
    if (await update.ExecuteNonQueryAsync(ct) != 1) return Results.NotFound();
    await transaction.CommitAsync(ct);
    return Results.NoContent();
});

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

    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is null) return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, reference, title, status, created_at
        FROM portal_cases
        WHERE tenant_id = @tenant_id
          AND (created_by_sub = @subject OR @can_read_all = TRUE)
        ORDER BY created_at DESC
        LIMIT 200
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("subject", subject);
    // Case reports can contain personal details. Only management and the board
    // can inspect every case; all other roles see only the cases they submitted.
    command.Parameters.AddWithValue("can_read_all", role is "manager" or "board");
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
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board" or "resident")) return Results.Forbid();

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

api.MapPost("/cases/{caseId:guid}/status", async (
    Guid caseId,
    UpdateCaseStatusRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    var allowedStatuses = new HashSet<string>(StringComparer.Ordinal)
        { "open", "in_progress", "resolved", "closed" };
    if (!allowedStatuses.Contains(request.Status))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["status"] = ["Status must be open, in_progress, resolved, or closed."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    string? previousStatus;
    await using (var read = new NpgsqlCommand("""
        SELECT status FROM portal_cases
        WHERE tenant_id = @tenant_id AND id = @case_id
        FOR UPDATE
        """, connection, transaction))
    {
        read.Parameters.AddWithValue("tenant_id", tenantId);
        read.Parameters.AddWithValue("case_id", caseId);
        previousStatus = (string?)await read.ExecuteScalarAsync(ct);
    }
    if (previousStatus is null) return Results.NotFound();
    if (previousStatus == request.Status) return Results.Conflict();

    var canTransition = previousStatus switch
    {
        "open" => request.Status is "in_progress" or "resolved",
        "in_progress" => request.Status is "open" or "resolved",
        "resolved" => request.Status is "open" or "closed",
        _ => false
    };
    if (!canTransition)
        return Results.Conflict(new { message = "The requested case status transition is not allowed." });

    await using (var update = new NpgsqlCommand("""
        UPDATE portal_cases SET status = @status
        WHERE tenant_id = @tenant_id AND id = @case_id
        """, connection, transaction))
    {
        update.Parameters.AddWithValue("status", request.Status);
        update.Parameters.AddWithValue("tenant_id", tenantId);
        update.Parameters.AddWithValue("case_id", caseId);
        await update.ExecuteNonQueryAsync(ct);
    }
    await using (var audit = new NpgsqlCommand("""
        INSERT INTO portal_case_status_history
            (tenant_id, case_id, previous_status, new_status, changed_by_sub)
        VALUES (@tenant_id, @case_id, @previous_status, @new_status, @subject)
        """, connection, transaction))
    {
        audit.Parameters.AddWithValue("tenant_id", tenantId);
        audit.Parameters.AddWithValue("case_id", caseId);
        audit.Parameters.AddWithValue("previous_status", previousStatus);
        audit.Parameters.AddWithValue("new_status", request.Status);
        audit.Parameters.AddWithValue("subject", subject);
        await audit.ExecuteNonQueryAsync(ct);
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(new { id = caseId, previousStatus, status = request.Status });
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
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
        return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, title, body, published_at
        FROM portal_announcements
        WHERE tenant_id = @tenant_id AND is_published = TRUE AND published_at IS NOT NULL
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
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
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
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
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



api.MapGet("/common-areas", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
        return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, name, description, capacity, require_approval, is_active, created_at, updated_at
        FROM portal_common_areas
        WHERE tenant_id = @tenant_id
        ORDER BY name
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    var items = new List<CommonAreaResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            items.Add(new CommonAreaResponse(
                reader.GetGuid(0), reader.GetString(1), reader.GetString(2),
                reader.IsDBNull(3) ? null : reader.GetInt32(3), reader.GetBoolean(4), reader.GetBoolean(5),
                reader.GetFieldValue<DateTimeOffset>(6), reader.GetFieldValue<DateTimeOffset>(7)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(items);
});

api.MapPost("/common-areas", async (
    CreateCommonAreaRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > 120 ||
        (request.Description?.Length ?? 0) > 2000 ||
        (request.Capacity.HasValue && request.Capacity.Value is < 1 or > 10000))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["commonArea"] = ["Name is required (max 120 characters), description max 2,000 characters, capacity 1–10,000."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    await using (var duplicateCheck = new NpgsqlCommand("""
        SELECT EXISTS (
            SELECT 1 FROM portal_common_areas
            WHERE tenant_id = @tenant_id AND lower(name) = lower(@name)
        )
        """, connection, transaction))
    {
        duplicateCheck.Parameters.AddWithValue("tenant_id", tenantId);
        duplicateCheck.Parameters.AddWithValue("name", request.Name.Trim());
        if ((bool)(await duplicateCheck.ExecuteScalarAsync(ct) ?? false))
            return Results.Conflict(new { error = "A common area with this name already exists." });
    }

    var id = Guid.NewGuid();
    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_common_areas
            (id, tenant_id, name, description, capacity, require_approval, created_by_sub)
        VALUES (@id, @tenant_id, @name, @description, @capacity, @require_approval, @subject)
        RETURNING created_at, updated_at
        """, connection, transaction);
    command.Parameters.AddWithValue("id", id);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("name", request.Name.Trim());
    command.Parameters.AddWithValue("description", request.Description?.Trim() ?? "");
    command.Parameters.AddWithValue("capacity", (object?)request.Capacity ?? DBNull.Value);
    command.Parameters.AddWithValue("require_approval", request.RequireApproval);
    command.Parameters.AddWithValue("subject", subject);
    DateTimeOffset createdAt;
    DateTimeOffset updatedAt;
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        await reader.ReadAsync(ct);
        createdAt = reader.GetFieldValue<DateTimeOffset>(0);
        updatedAt = reader.GetFieldValue<DateTimeOffset>(1);
    }
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/common-areas/{id}",
        new CommonAreaResponse(id, request.Name.Trim(), request.Description?.Trim() ?? "",
            request.Capacity, request.RequireApproval, true, createdAt, updatedAt));
});

api.MapPut("/common-areas/{commonAreaId:guid}", async (
    Guid commonAreaId,
    UpdateCommonAreaRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > 120 ||
        (request.Description?.Length ?? 0) > 2000 ||
        (request.Capacity.HasValue && request.Capacity.Value is < 1 or > 10000))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["commonArea"] = ["Name is required (max 120 characters), description max 2,000 characters, capacity 1–10,000."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    await using (var duplicateCheck = new NpgsqlCommand("""
        SELECT EXISTS (
            SELECT 1 FROM portal_common_areas
            WHERE tenant_id = @tenant_id AND lower(name) = lower(@name) AND id <> @id
        )
        """, connection, transaction))
    {
        duplicateCheck.Parameters.AddWithValue("tenant_id", tenantId);
        duplicateCheck.Parameters.AddWithValue("name", request.Name.Trim());
        duplicateCheck.Parameters.AddWithValue("id", commonAreaId);
        if ((bool)(await duplicateCheck.ExecuteScalarAsync(ct) ?? false))
            return Results.Conflict(new { error = "A common area with this name already exists." });
    }

    await using var command = new NpgsqlCommand("""
        UPDATE portal_common_areas
        SET name = @name, description = @description, capacity = @capacity,
            require_approval = @require_approval, is_active = @is_active, updated_at = now()
        WHERE tenant_id = @tenant_id AND id = @id
        """, connection, transaction);
    command.Parameters.AddWithValue("name", request.Name.Trim());
    command.Parameters.AddWithValue("description", request.Description?.Trim() ?? "");
    command.Parameters.AddWithValue("capacity", (object?)request.Capacity ?? DBNull.Value);
    command.Parameters.AddWithValue("require_approval", request.RequireApproval);
    command.Parameters.AddWithValue("is_active", request.IsActive);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("id", commonAreaId);
    var affected = await command.ExecuteNonQueryAsync(ct);
    if (affected == 0) return Results.NotFound();
    await transaction.CommitAsync(ct);
    return Results.NoContent();
});

api.MapDelete("/common-areas/{commonAreaId:guid}", async (
    Guid commonAreaId,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    // Deactivate instead of hard-delete so historical bookings remain meaningful.
    await using var command = new NpgsqlCommand("""
        UPDATE portal_common_areas
        SET is_active = FALSE, updated_at = now()
        WHERE tenant_id = @tenant_id AND id = @id AND is_active = TRUE
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("id", commonAreaId);
    var affected = await command.ExecuteNonQueryAsync(ct);
    if (affected == 0) return Results.NotFound();
    await transaction.CommitAsync(ct);
    return Results.NoContent();
});

api.MapGet("/bookings", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is null) return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT id, facility_key, resident_sub, starts_at, ends_at, status, party_size
        FROM portal_bookings
        WHERE tenant_id = @tenant_id
          AND (resident_sub = @subject OR @can_manage = TRUE)
        ORDER BY starts_at DESC
        LIMIT 300
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("subject", subject);
    command.Parameters.AddWithValue("can_manage", role is "manager" or "board" or "security");
    var bookings = new List<BookingResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            bookings.Add(new BookingResponse(reader.GetGuid(0), reader.GetString(1),
                reader.GetString(2), reader.GetFieldValue<DateTimeOffset>(3),
                reader.GetFieldValue<DateTimeOffset>(4), reader.GetString(5), reader.GetInt32(6)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(bookings);
});

api.MapPost("/bookings", async (
    CreateBookingRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.FacilityKey) || request.FacilityKey.Length > 80 ||
        request.StartsAt >= request.EndsAt || request.EndsAt <= DateTimeOffset.UtcNow ||
        (request.EndsAt - request.StartsAt) > TimeSpan.FromHours(4) ||
        request.PartySize is < 1 or > 100)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["booking"] = ["Facility, future time range (maximum four hours), and party size (1–100) are required."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is null) return Results.Forbid();
    if (role is not ("manager" or "board" or "resident")) return Results.Forbid();

    var facilityKey = request.FacilityKey.Trim();
    int? capacityValue = null;
    bool requireApproval;
    await using (var facilityCommand = new NpgsqlCommand("""
        SELECT capacity, require_approval FROM portal_common_areas
        WHERE tenant_id = @tenant_id AND name = @name AND is_active = TRUE
        """, connection, transaction))
    {
        facilityCommand.Parameters.AddWithValue("tenant_id", tenantId);
        facilityCommand.Parameters.AddWithValue("name", facilityKey);
        await using var reader = await facilityCommand.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct))
            return Results.NotFound(new { error = "The selected common area is not active or does not exist." });
        capacityValue = reader.IsDBNull(0) ? null : reader.GetInt32(0);
        requireApproval = reader.GetBoolean(1);
    }
    if (capacityValue.HasValue && request.PartySize > capacityValue.Value)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["partySize"] = ["The requested party size exceeds this common area's capacity."]
        });

    await using (var lockCommand = new NpgsqlCommand(
        "SELECT pg_advisory_xact_lock(hashtextextended(@lock_key, 0))", connection, transaction))
    {
        lockCommand.Parameters.AddWithValue("lock_key", $"{tenantId}:{facilityKey}");
        await lockCommand.ExecuteNonQueryAsync(ct);
    }

    await using (var conflictCommand = new NpgsqlCommand("""
        SELECT EXISTS (
          SELECT 1 FROM portal_bookings
          WHERE tenant_id = @tenant_id AND facility_key = @facility
            AND status IN ('pending','approved')
            AND starts_at < @ends_at AND ends_at > @starts_at
        ) OR EXISTS (
          SELECT 1 FROM portal_facility_blocks
          WHERE tenant_id = @tenant_id AND facility_key = @facility
            AND starts_at < @ends_at AND ends_at > @starts_at
        )
        """, connection, transaction))
    {
        conflictCommand.Parameters.AddWithValue("tenant_id", tenantId);
        conflictCommand.Parameters.AddWithValue("facility", request.FacilityKey.Trim());
        conflictCommand.Parameters.AddWithValue("starts_at", request.StartsAt);
        conflictCommand.Parameters.AddWithValue("ends_at", request.EndsAt);
        if ((bool)(await conflictCommand.ExecuteScalarAsync(ct) ?? true))
            return Results.Conflict(new { error = "The facility is unavailable for the selected time." });
    }

    var id = Guid.NewGuid();
    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_bookings
          (id, tenant_id, facility_key, resident_sub, starts_at, ends_at, status, party_size)
        VALUES (@id, @tenant_id, @facility, @subject, @starts_at, @ends_at, @status, @party_size)
        """, connection, transaction);
    command.Parameters.AddWithValue("id", id);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("facility", facilityKey);
    command.Parameters.AddWithValue("subject", subject);
    command.Parameters.AddWithValue("starts_at", request.StartsAt);
    command.Parameters.AddWithValue("ends_at", request.EndsAt);
    var bookingStatus = requireApproval ? "pending" : "approved";
    command.Parameters.AddWithValue("status", bookingStatus);
    command.Parameters.AddWithValue("party_size", request.PartySize);
    await command.ExecuteNonQueryAsync(ct);
    await using (var audit = new NpgsqlCommand("""
        INSERT INTO portal_booking_status_history
          (tenant_id, booking_id, previous_status, new_status, changed_by_sub)
        VALUES (@tenant_id, @booking_id, NULL, @new_status, @subject)
        """, connection, transaction))
    {
        audit.Parameters.AddWithValue("tenant_id", tenantId);
        audit.Parameters.AddWithValue("booking_id", id);
        audit.Parameters.AddWithValue("new_status", bookingStatus);
        audit.Parameters.AddWithValue("subject", subject);
        await audit.ExecuteNonQueryAsync(ct);
    }
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/bookings/{id}", new
    {
        id, facilityKey, startsAt = request.StartsAt,
        endsAt = request.EndsAt, status = bookingStatus
    });
});

api.MapPost("/bookings/{bookingId:guid}/status", async (
    Guid bookingId,
    UpdateBookingStatusRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (request.Status is not ("approved" or "rejected" or "cancelled"))
        return Results.BadRequest(new { error = "Unsupported booking status." });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is null) return Results.Forbid();

    var canManage = role is "manager" or "board" or "security";
    var canCancelAny = role is "manager" or "board";
    var canCancelOwn = role == "resident" || canCancelAny;
    if ((request.Status is "approved" or "rejected") && !canManage)
        return Results.Forbid();
    if (request.Status == "cancelled" && !canCancelOwn)
        return Results.Forbid();

    // Serialize lifecycle changes so concurrent transitions cannot overwrite
    // one another and the audit row records the actual previous state.
    string? previousStatus;
    await using (var readCurrent = new NpgsqlCommand("""
        SELECT status FROM portal_bookings
        WHERE id = @id AND tenant_id = @tenant_id
          AND (
            (@requested_status IN ('approved','rejected') AND status = 'pending')
            OR (@requested_status = 'cancelled' AND status IN ('pending','approved')
                AND (@can_cancel_any = TRUE OR resident_sub = @subject))
          )
        FOR UPDATE
        """, connection, transaction))
    {
        readCurrent.Parameters.AddWithValue("id", bookingId);
        readCurrent.Parameters.AddWithValue("tenant_id", tenantId);
        readCurrent.Parameters.AddWithValue("requested_status", request.Status);
        readCurrent.Parameters.AddWithValue("can_cancel_any", canCancelAny);
        readCurrent.Parameters.AddWithValue("subject", subject);
        previousStatus = (string?)await readCurrent.ExecuteScalarAsync(ct);
    }
    if (previousStatus is null)
        return Results.Conflict(new { error = "Booking not found or its current status does not allow this transition." });

    await using (var update = new NpgsqlCommand("""
        UPDATE portal_bookings SET status = @status
        WHERE id = @id AND tenant_id = @tenant_id
        """, connection, transaction))
    {
        update.Parameters.AddWithValue("status", request.Status);
        update.Parameters.AddWithValue("id", bookingId);
        update.Parameters.AddWithValue("tenant_id", tenantId);
        await update.ExecuteNonQueryAsync(ct);
    }

    await using (var audit = new NpgsqlCommand("""
        INSERT INTO portal_booking_status_history
          (tenant_id, booking_id, previous_status, new_status, changed_by_sub)
        VALUES (@tenant_id, @booking_id, @previous_status, @new_status, @subject)
        """, connection, transaction))
    {
        audit.Parameters.AddWithValue("tenant_id", tenantId);
        audit.Parameters.AddWithValue("booking_id", bookingId);
        audit.Parameters.AddWithValue("previous_status", previousStatus);
        audit.Parameters.AddWithValue("new_status", request.Status);
        audit.Parameters.AddWithValue("subject", subject);
        await audit.ExecuteNonQueryAsync(ct);
    }

    await transaction.CommitAsync(ct);
    return Results.Ok(new { id = bookingId, status = request.Status });
});

api.MapGet("/bookings/{bookingId:guid}/history", async (
    Guid bookingId,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is null) return Results.Forbid();

    var canReadAll = role is "manager" or "board" or "security";
    await using var command = new NpgsqlCommand("""
        SELECT h.previous_status, h.new_status, h.changed_by_sub, h.changed_at
        FROM portal_booking_status_history h
        JOIN portal_bookings b
          ON b.tenant_id = h.tenant_id AND b.id = h.booking_id
        WHERE h.tenant_id = @tenant_id AND h.booking_id = @booking_id
          AND (@can_read_all = TRUE OR b.resident_sub = @subject)
        ORDER BY h.changed_at ASC, h.id ASC
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("booking_id", bookingId);
    command.Parameters.AddWithValue("can_read_all", canReadAll);
    command.Parameters.AddWithValue("subject", subject);
    var history = new List<BookingStatusHistoryResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            history.Add(new BookingStatusHistoryResponse(
                reader.IsDBNull(0) ? null : reader.GetString(0),
                reader.GetString(1), reader.GetString(2),
                reader.GetFieldValue<DateTimeOffset>(3)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(history);
});

api.MapGet("/votes", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
        return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        SELECT v.id, v.title, v.description,
               CASE WHEN v.status = 'open' AND v.ends_at IS NOT NULL AND v.ends_at <= now()
                    THEN 'closed' ELSE v.status END AS status,
               v.starts_at, v.ends_at,
               o.id, o.label, o.sort_order,
               COALESCE(ballot_counts.vote_count, 0) AS vote_count,
               EXISTS (
                 SELECT 1 FROM portal_vote_ballots mine
                 WHERE mine.tenant_id = v.tenant_id
                   AND mine.vote_id = v.id
                   AND mine.voter_sub = @subject
               ) AS has_voted,
               EXISTS (
                 SELECT 1 FROM portal_vote_ballots selected_ballot
                 WHERE selected_ballot.tenant_id = v.tenant_id
                   AND selected_ballot.vote_id = v.id
                   AND selected_ballot.option_id = o.id
                   AND selected_ballot.voter_sub = @subject
               ) AS is_my_option
        FROM portal_votes v
        LEFT JOIN portal_vote_options o
          ON o.tenant_id = v.tenant_id AND o.vote_id = v.id
        LEFT JOIN LATERAL (
          SELECT count(*)::integer AS vote_count
          FROM portal_vote_ballots b
          WHERE b.tenant_id = v.tenant_id
            AND b.vote_id = v.id
            AND b.option_id = o.id
        ) ballot_counts ON TRUE
        WHERE v.tenant_id = @tenant_id AND v.status IN ('open','published','closed')
        ORDER BY v.starts_at DESC NULLS LAST, o.sort_order
        LIMIT 1000
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("subject", subject);
    var votes = new Dictionary<Guid, VoteResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
        {
            var id = reader.GetGuid(0);
            if (!votes.TryGetValue(id, out var vote))
            {
                vote = new VoteResponse(id, reader.GetString(1), reader.GetString(2),
                    reader.GetString(3),
                    reader.IsDBNull(4) ? null : reader.GetFieldValue<DateTimeOffset>(4),
                    reader.IsDBNull(5) ? null : reader.GetFieldValue<DateTimeOffset>(5),
                    reader.GetBoolean(10), new List<VoteOptionResponse>());
                votes.Add(id, vote);
            }
            if (!reader.IsDBNull(6))
                vote.Options.Add(new VoteOptionResponse(reader.GetGuid(6), reader.GetString(7), reader.GetInt32(8), reader.GetInt32(9), reader.GetBoolean(11)));
        }
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(votes.Values);
});

api.MapPost("/votes", async (
    CreateVoteRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    var options = request.Options?
        .Select(option => option?.Trim() ?? "")
        .Where(option => option.Length > 0)
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToArray() ?? [];
    if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 180 ||
        (request.Description?.Length ?? 0) > 5000 ||
        options.Length is < 2 or > 8 ||
        options.Any(option => option.Length > 180) ||
        (request.EndsAt.HasValue && request.EndsAt.Value <= DateTimeOffset.UtcNow))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["vote"] = ["Tytuł (max. 180 znaków), 2–8 unikalnych opcji (max. 180 znaków każda), opis (max. 5 000 znaków) i poprawny termin końcowy są wymagane."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;

    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    var voteId = Guid.NewGuid();
    await using (var command = new NpgsqlCommand("""
        INSERT INTO portal_votes
          (id, tenant_id, title, description, status, starts_at, ends_at, created_by_sub)
        VALUES (@id, @tenant_id, @title, @description, 'open', now(), @ends_at, @subject)
        """, connection, transaction))
    {
        command.Parameters.AddWithValue("id", voteId);
        command.Parameters.AddWithValue("tenant_id", tenantId);
        command.Parameters.AddWithValue("title", request.Title.Trim());
        command.Parameters.AddWithValue("description", request.Description?.Trim() ?? "");
        command.Parameters.AddWithValue("ends_at", (object?)request.EndsAt ?? DBNull.Value);
        command.Parameters.AddWithValue("subject", subject);
        await command.ExecuteNonQueryAsync(ct);
    }

    for (var index = 0; index < options.Length; index++)
    {
        await using var optionCommand = new NpgsqlCommand("""
            INSERT INTO portal_vote_options (tenant_id, vote_id, label, sort_order)
            VALUES (@tenant_id, @vote_id, @label, @sort_order)
            """, connection, transaction);
        optionCommand.Parameters.AddWithValue("tenant_id", tenantId);
        optionCommand.Parameters.AddWithValue("vote_id", voteId);
        optionCommand.Parameters.AddWithValue("label", options[index]);
        optionCommand.Parameters.AddWithValue("sort_order", index);
        await optionCommand.ExecuteNonQueryAsync(ct);
    }

    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/votes/{voteId}", new
    {
        id = voteId, title = request.Title.Trim(), status = "open", options
    });
});

api.MapPost("/votes/{voteId:guid}/ballots", async (
    Guid voteId,
    CastVoteRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
        return Results.Forbid();

    await using var check = new NpgsqlCommand("""
        SELECT EXISTS (
          SELECT 1 FROM portal_votes v
          JOIN portal_vote_options o ON o.tenant_id = v.tenant_id AND o.vote_id = v.id
          WHERE v.id = @vote_id AND v.tenant_id = @tenant_id
            AND o.id = @option_id AND v.status = 'open'
            AND (v.starts_at IS NULL OR v.starts_at <= now())
            AND (v.ends_at IS NULL OR v.ends_at > now())
        )
        """, connection, transaction);
    check.Parameters.AddWithValue("vote_id", voteId);
    check.Parameters.AddWithValue("tenant_id", tenantId);
    check.Parameters.AddWithValue("option_id", request.OptionId);
    if (!((bool)(await check.ExecuteScalarAsync(ct) ?? false)))
        return Results.BadRequest(new { error = "The vote is not open or the selected option is invalid." });

    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_vote_ballots (id, tenant_id, vote_id, option_id, voter_sub)
        VALUES (@id, @tenant_id, @vote_id, @option_id, @subject)
        ON CONFLICT (tenant_id, vote_id, voter_sub) DO NOTHING
        """, connection, transaction);
    var ballotId = Guid.NewGuid();
    command.Parameters.AddWithValue("id", ballotId);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("vote_id", voteId);
    command.Parameters.AddWithValue("option_id", request.OptionId);
    command.Parameters.AddWithValue("subject", subject);
    var inserted = await command.ExecuteNonQueryAsync(ct);
    if (inserted == 0) return Results.Conflict(new { error = "A ballot has already been submitted for this vote." });
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/votes/{voteId}/ballots", new { submitted = true });
});


api.MapPost("/announcements", async (
    CreateAnnouncementRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Length > 180 ||
        string.IsNullOrWhiteSpace(request.Body) || request.Body.Length > 12000)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["announcement"] = ["Title (1–180 characters) and body (1–12,000 characters) are required."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board")) return Results.Forbid();

    var id = Guid.NewGuid();
    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_announcements
          (id, tenant_id, title, body, is_published, published_at)
        VALUES (@id, @tenant_id, @title, @body, @publish, CASE WHEN @publish THEN now() ELSE NULL END)
        """, connection, transaction);
    command.Parameters.AddWithValue("id", id);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("title", request.Title.Trim());
    command.Parameters.AddWithValue("body", request.Body.Trim());
    command.Parameters.AddWithValue("publish", request.PublishImmediately);
    await command.ExecuteNonQueryAsync(ct);
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/announcements/{id}",
        new { id, title = request.Title.Trim(), isPublished = request.PublishImmediately });
});


api.MapGet("/facility-blocks", async (
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    if (await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct) is null)
        return Results.Forbid();
    await using var command = new NpgsqlCommand("""
        SELECT id, facility_key, starts_at, ends_at, reason
        FROM portal_facility_blocks
        WHERE tenant_id = @tenant_id AND ends_at > now()
        ORDER BY starts_at
        LIMIT 500
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    var blocks = new List<FacilityBlockResponse>();
    await using (var reader = await command.ExecuteReaderAsync(ct))
    {
        while (await reader.ReadAsync(ct))
            blocks.Add(new FacilityBlockResponse(reader.GetGuid(0), reader.GetString(1),
                reader.GetFieldValue<DateTimeOffset>(2), reader.GetFieldValue<DateTimeOffset>(3),
                reader.GetString(4)));
    }
    await transaction.CommitAsync(ct);
    return Results.Ok(blocks);
});

api.MapPost("/facility-blocks", async (
    CreateFacilityBlockRequest request,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(request.FacilityKey) || request.FacilityKey.Length > 80 ||
        string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Length > 500 ||
        request.StartsAt >= request.EndsAt || request.EndsAt <= DateTimeOffset.UtcNow)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["block"] = ["Facility, reason, and a valid future time range are required."]
        });
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board" or "security")) return Results.Forbid();

    var facilityKey = request.FacilityKey.Trim();
    await using (var facilityCommand = new NpgsqlCommand("""
        SELECT EXISTS (
            SELECT 1 FROM portal_common_areas
            WHERE tenant_id = @tenant_id AND name = @name AND is_active = TRUE
        )
        """, connection, transaction))
    {
        facilityCommand.Parameters.AddWithValue("tenant_id", tenantId);
        facilityCommand.Parameters.AddWithValue("name", facilityKey);
        if (!((bool)(await facilityCommand.ExecuteScalarAsync(ct) ?? false)))
            return Results.NotFound(new { error = "The selected common area is not active or does not exist." });
    }

    // Serialize closure creation with booking creation for this tenant/facility.
    await using (var lockCommand = new NpgsqlCommand(
        "SELECT pg_advisory_xact_lock(hashtextextended(@lock_key, 0))", connection, transaction))
    {
        lockCommand.Parameters.AddWithValue("lock_key", $"{tenantId}:{facilityKey}");
        await lockCommand.ExecuteNonQueryAsync(ct);
    }

    await using (var conflictCommand = new NpgsqlCommand("""
        SELECT EXISTS (
          SELECT 1 FROM portal_bookings
          WHERE tenant_id = @tenant_id AND facility_key = @facility
            AND status IN ('pending','approved')
            AND starts_at < @ends_at AND ends_at > @starts_at
        ) OR EXISTS (
          SELECT 1 FROM portal_facility_blocks
          WHERE tenant_id = @tenant_id AND facility_key = @facility
            AND starts_at < @ends_at AND ends_at > @starts_at
        )
        """, connection, transaction))
    {
        conflictCommand.Parameters.AddWithValue("tenant_id", tenantId);
        conflictCommand.Parameters.AddWithValue("facility", facilityKey);
        conflictCommand.Parameters.AddWithValue("starts_at", request.StartsAt);
        conflictCommand.Parameters.AddWithValue("ends_at", request.EndsAt);
        if ((bool)(await conflictCommand.ExecuteScalarAsync(ct) ?? true))
            return Results.Conflict(new { error = "The facility already has a booking or closure in the selected time range." });
    }

    var id = Guid.NewGuid();
    await using var command = new NpgsqlCommand("""
        INSERT INTO portal_facility_blocks
          (id, tenant_id, facility_key, starts_at, ends_at, reason, created_by_sub)
        VALUES (@id, @tenant_id, @facility, @starts_at, @ends_at, @reason, @subject)
        """, connection, transaction);
    command.Parameters.AddWithValue("id", id);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("facility", facilityKey);
    command.Parameters.AddWithValue("starts_at", request.StartsAt);
    command.Parameters.AddWithValue("ends_at", request.EndsAt);
    command.Parameters.AddWithValue("reason", request.Reason.Trim());
    command.Parameters.AddWithValue("subject", subject);
    await command.ExecuteNonQueryAsync(ct);
    await transaction.CommitAsync(ct);
    return Results.Created($"/api/v1/facility-blocks/{id}", new { id });
});

api.MapDelete("/facility-blocks/{blockId:guid}", async (
    Guid blockId,
    HttpContext http,
    NpgsqlDataSource dataSource,
    CancellationToken ct) =>
{
    if (!TryGetIdentityAndTenant(http, out var subject, out var tenantId, out var error))
        return error!;
    await using var connection = await dataSource.OpenConnectionAsync(ct);
    await using var transaction = await connection.BeginTransactionAsync(ct);
    await SetRequestContext(connection, transaction, subject, tenantId, ct);
    var role = await crmMemberships.ResolveRoleAsync(connection, transaction, GetCrmLogin(http) ?? string.Empty, tenantId, ct);
    if (role is not ("manager" or "board" or "security")) return Results.Forbid();

    await using var command = new NpgsqlCommand("""
        DELETE FROM portal_facility_blocks
        WHERE tenant_id = @tenant_id AND id = @id
        """, connection, transaction);
    command.Parameters.AddWithValue("tenant_id", tenantId);
    command.Parameters.AddWithValue("id", blockId);
    var affected = await command.ExecuteNonQueryAsync(ct);
    if (affected == 0) return Results.NotFound();
    await transaction.CommitAsync(ct);
    return Results.NoContent();
});

app.Run();
 
static async Task RunPortalMigrations()
{
    var migrationConnectionString = RequiredEnvironment("PORTAL_DB_MIGRATION_CONNECTION");
    var appPassword = RequiredEnvironment("PORTAL_DB_APP_PASSWORD");
    var connectionStringBuilder = new NpgsqlConnectionStringBuilder(migrationConnectionString);
    var databaseName = connectionStringBuilder.Database;
    if (string.IsNullOrWhiteSpace(databaseName))
        throw new InvalidOperationException("The migration connection must specify a database name.");

    await using var connection = new NpgsqlConnection(migrationConnectionString);
    await connection.OpenAsync();

    await using (var createRoleSql = new NpgsqlCommand("""
        SELECT format('CREATE ROLE portal_app LOGIN PASSWORD %L', @password)
        WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portal_app')
        """, connection))
    {
        createRoleSql.Parameters.AddWithValue("password", appPassword);
        var sql = (string?)await createRoleSql.ExecuteScalarAsync();
        if (!string.IsNullOrWhiteSpace(sql))
        {
            await using var createRole = new NpgsqlCommand(sql, connection);
            await createRole.ExecuteNonQueryAsync();
        }
    }

    var safeDatabaseName = databaseName.Replace("\"", "\"\"");
    await using (var connectGrant = new NpgsqlCommand(
        $"GRANT CONNECT ON DATABASE \"{safeDatabaseName}\" TO portal_app", connection))
        await connectGrant.ExecuteNonQueryAsync();

    await using (var history = new NpgsqlCommand("""
        CREATE TABLE IF NOT EXISTS portal_schema_migrations (
            version text PRIMARY KEY,
            applied_at timestamptz NOT NULL DEFAULT now()
        )
        """, connection))
        await history.ExecuteNonQueryAsync();

    var migrationDirectory = Path.Combine(AppContext.BaseDirectory, "migrations");
    if (!Directory.Exists(migrationDirectory))
        throw new DirectoryNotFoundException($"Portal migrations directory not found: {migrationDirectory}");

    foreach (var file in Directory.GetFiles(migrationDirectory, "*.sql").OrderBy(Path.GetFileName, StringComparer.Ordinal))
    {
        var version = Path.GetFileNameWithoutExtension(file);
        await using (var check = new NpgsqlCommand(
            "SELECT EXISTS (SELECT 1 FROM portal_schema_migrations WHERE version = @version)", connection))
        {
            check.Parameters.AddWithValue("version", version);
            if ((bool)(await check.ExecuteScalarAsync() ?? false))
                continue;
        }

        await using var transaction = await connection.BeginTransactionAsync();
        try
        {
            var migrationSql = await File.ReadAllTextAsync(file);
            await using (var apply = new NpgsqlCommand(migrationSql, connection, transaction))
                await apply.ExecuteNonQueryAsync();

            await using (var record = new NpgsqlCommand(
                "INSERT INTO portal_schema_migrations(version) VALUES (@version)", connection, transaction))
            {
                record.Parameters.AddWithValue("version", version);
                await record.ExecuteNonQueryAsync();
            }
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    await using (var verify = new NpgsqlCommand("""
        SELECT NOT rolsuper AND NOT rolbypassrls AND NOT rolcreaterole AND NOT rolcreatedb
        FROM pg_roles WHERE rolname = 'portal_app'
        """, connection))
    {
        if (!((bool?)await verify.ExecuteScalarAsync() ?? false))
            throw new InvalidOperationException("portal_app runtime role has unsafe elevated privileges.");
    }
}


static string RequiredEnvironment(string name) =>
    Environment.GetEnvironmentVariable(name) is { Length: > 0 } value
        ? value
        : throw new InvalidOperationException($"Required environment variable {name} is not configured.");

static string? GetCrmLogin(HttpContext http) =>
    http.User.FindFirstValue("username") ??
    http.User.FindFirstValue("cognito:username") ??
    http.User.FindFirstValue("email");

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

record TenantMembershipResponse(Guid TenantId, string TenantName, string CountryCode, string Role);
record TenantSettingsResponse(Guid TenantId, string TenantName, string CountryCode, string? TimeZone);
record UpdateTenantTimeZoneRequest(string TimeZone);
record CreateCaseRequest(string Title);
record UpdateCaseStatusRequest(string Status);
record CaseResponse(Guid Id, string Reference, string Title, string Status, DateTimeOffset CreatedAt);
record AnnouncementResponse(Guid Id, string Title, string Body, DateTimeOffset PublishedAt);
record CreateProposalRequest(string Title, string? Description);
record ProposalResponse(Guid Id, string Title, string Description, string Status, DateTimeOffset CreatedAt);
record VoteResponse(Guid Id, string Title, string Description, string Status, DateTimeOffset? StartsAt, DateTimeOffset? EndsAt, bool HasVoted, List<VoteOptionResponse> Options);
record VoteOptionResponse(Guid Id, string Label, int SortOrder, int VoteCount, bool IsMyOption);
record CastVoteRequest(Guid OptionId);
record CreateVoteRequest(string Title, string? Description, string[] Options, DateTimeOffset? EndsAt);
record CreateAnnouncementRequest(string Title, string Body, bool PublishImmediately);
record CreateCommonAreaRequest(string Name, string? Description, int? Capacity, bool RequireApproval);
record UpdateCommonAreaRequest(string Name, string? Description, int? Capacity, bool RequireApproval, bool IsActive);
record CommonAreaResponse(Guid Id, string Name, string Description, int? Capacity, bool RequireApproval, bool IsActive, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt);

record CreateBookingRequest(string FacilityKey, DateTimeOffset StartsAt, DateTimeOffset EndsAt, int PartySize);
record BookingResponse(Guid Id, string FacilityKey, string ResidentSub, DateTimeOffset StartsAt, DateTimeOffset EndsAt, string Status, int PartySize);
record UpdateBookingStatusRequest(string Status);
record CreateFacilityBlockRequest(string FacilityKey, DateTimeOffset StartsAt, DateTimeOffset EndsAt, string Reason);
record FacilityBlockResponse(Guid Id, string FacilityKey, DateTimeOffset StartsAt, DateTimeOffset EndsAt, string Reason);

record BookingStatusHistoryResponse(string? PreviousStatus, string NewStatus, string ChangedBySub, DateTimeOffset ChangedAt);
