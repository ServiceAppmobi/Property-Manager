# Portal production compatibility inventory

Date: 2026-12-30
Scope: read-only inspection of the currently published S3 Portal assets. No AWS resources or production files were changed.

## Evidence and confidence

- `portal-amplify/index.html`: directly read from S3; confirms the current browser bootstrap and compatibility wrappers.
- `portal-amplify/assets/portal-crud.js`: directly read from S3; confirms the CRM integration endpoints and UI operations present in this helper.
- Main bundled React application: object exists at the URL referenced by index.html. Static bundle analysis was attempted but the extraction expression failed; no claims below depend on a successful bundle parse.
- Presence of a route or UI label is evidence of an implemented client call or UI path, not proof that the corresponding server operation currently succeeds. No authenticated browser/E2E test was performed.

## Current production browser contract

The published Portal entry point:

- Requires `sessionStorage["serviceapp_auth"] === "1"`; otherwise redirects to `/?login=1`.
- Loads the main app bundle `/portal/assets/index-BJs1UkHr-facilities-menuorderfix-20261226.js`.
- Loads `/portal/assets/portal-crud.js` and `portal-menu-collapse.js`.
- Uses the existing root website login entry point. The root public website is outside this migration scope.

The inline compatibility layer:

- Keeps selected CRM account ID/name and global navigation state outside per-account storage.
- Virtualizes other localStorage keys under `acct::<active-account-id>::<key>`.
- Uses `serviceapp_selected_crm_account_id_v1`, `serviceapp_selected_crm_account_name_v1`, `serviceapp_global_nav_v1`, `serviceapp_manual_accounts_v1`, `serviceapp_deleted_accounts_v1`, and `serviceapp_profile_autosave_v1:karolak_pawel` as global keys.
- Preserves `app.view`, `app.lang`, and `app.role` in global navigation preferences.
- Adds `X-ServiceApp-Account-Id` to requests whose URL contains `/actions`.

This is a material compatibility requirement: the current production client is not using the MVP's Cognito + `X-Tenant-Id` + `/api/v1` contract.

## CRM helper endpoints found in the published portal-crud.js

The following client-side routes were found as literal request paths:

| Route | Observed purpose from surrounding UI/code |
|---|---|
| `/api/auth/logout` | Logout/session handling |
| `/api/crm/accounts` | CRM account discovery |
| `/api/crm/account-workspace?accountId=...` | Active CRM account workspace |
| `/api/crm/modules/case` | Case operations |
| `/api/crm/modules/contact` | Contact operations |
| `/api/crm/modules/announcement` | Announcement operations |
| `/api/crm/modules/booking` | Pool/Gym booking operations |
| `/api/crm/modules/voting` | Voting operations |
| `/api/crm/modules/settings` | Account/module settings |
| `/api/portal/account-state` | Portal account state |
| `/api/billing/catalog` | Billing catalogue |
| `/api/billing/checkout` | Billing checkout |
| `/api/billing/stripe/sync-catalog` | Stripe catalogue synchronization |
| `/api/billing/usage?accountId=...` | Account usage lookup |
| `/api/billing/usage/record` | Usage recording |
| `/api/twilio/sms` | SMS dispatch |

The helper explicitly references Dynamics CRM entities/collections including `accounts`, `new_consolesettings`, `incidents`, `new_ogoszenias`, `new_glosowanies`, `new_amenitybookings`, and `new_wplatyzaliczkiczynszowejs`. These names are extracted from client code; exact field-level contracts and server-side authorization still require verification.

## UI operations confirmed in the CRM helper

- Load the signed-in user's assigned CRM accounts and allow account switching.
- Load an account workspace and invalidate its cached data after writes.
- Display and edit CRM account name, email, phone, package/currency and active module settings.
- Create CRM contacts associated with an account and optionally a building/unit/related property.
- Create and list CRM cases, announcements, voting items and Pool/Gym reservations.
- Display resident payments/finance data from CRM.
- The helper contains UI feedback for CRM loading, errors, successful saves and refresh.

## Billing and integration cautions

The helper contains Stripe/billing routes and text indicating a Stripe (Hexagon) connection. This inventory does not establish that the current Stripe integration is healthy or that the routes are safe to reuse without server-side review. Never synthesize Stripe account IDs, expose secret keys in browser code, or report a payment/catalogue operation as successful without a verified server response.

The Portal's property-management billing/catalogue must remain separate from mobile-app and AI Receptionist payment flows. Country/package availability must continue to be sourced from Dynamics CRM, including the existing Basic, Professional and Enterprise country flags. Pricing must use existing active country-specific Stripe Prices; do not create duplicate products or prices.

## Migration implications

1. Do not replace the production login with Cognito merely because the isolated MVP uses Cognito. First establish how the root website creates and validates `serviceapp_auth`, how sessions expire, and how the server derives the user identity.
2. Keep CRM as the authoritative source for CRM-owned accounts, buildings, units, residents, contacts, cases, announcements, voting, documents, payment records and account settings.
3. Preserve the active CRM account header and per-account client state isolation, but enforce tenant/account authorization on the server; a browser-supplied account ID is context, not authorization.
4. The new Portal's typed API must gain authenticated adapters for the production CRM operations before replacing the old client. Do not use demo seeds or a shadow database for CRM-owned records.
5. Keep Portal-owned facility availability and reservation workflows distinct from CRM-owned records unless the existing production contract explicitly establishes otherwise.
6. Treat each module as incomplete until its read, create/update, role restrictions, account scoping, error handling and audit behavior have been tested against the real service.

## Next verification required

- Inspect the server implementation behind the listed routes and identify the authoritative identity/session validation.
- Inspect the main bundle for the complete module/action and role-gate inventory.
- Run authenticated read-only smoke tests for account selection and representative CRM modules.
- Verify billing route ownership and country-specific price lookup without creating or changing any Stripe objects.

No production deployment is approved or performed by this document.
