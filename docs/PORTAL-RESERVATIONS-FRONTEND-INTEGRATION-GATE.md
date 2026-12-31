# Portal reservation frontend integration gate

Status checked: 31 December 2026.

## Verified active entry point

`src/Portal.Web/src/main.tsx` renders `legacy/LegacyPortalShell`. The active shell currently exposes a single legacy `bookings` view labelled "Basen / siłownia". Its create form sends the legacy `booking` CRM module payload with only Pool and Gym choices.

The shell does not currently import or render a reservation-module management panel. A successful Vite build therefore does not prove that the new reservation API is reachable from the active Portal UI.

## Backend contract to integrate

The dedicated Portal API exposes these authenticated routes under `/api/v1/tenants/{tenantId}`:

- `GET /reservation-modules`
- `PUT /reservation-modules/{moduleKey}/settings`
- `GET /reservation-modules/{moduleKey}/resources`
- `POST /reservation-modules/{moduleKey}/resources`
- `PATCH /reservation-modules/{moduleKey}/resources/{resourceId}`
- `POST /reservation-modules/{moduleKey}/availability-blocks`
- `DELETE /reservation-modules/{moduleKey}/availability-blocks/{blockId}`
- `GET /reservation-modules/{moduleKey}/availability?from=...&to=...&page=...&pageSize=...`
- `GET /reservations?from=...&to=...&moduleKey=...&page=...&pageSize=...`
- `POST /reservations`
- `PATCH /reservations/{reservationId}`
- `POST /reservations/{reservationId}/approve`
- `POST /reservations/{reservationId}/reject`
- `POST /reservations/{reservationId}/cancel`
- `POST /reservations/{reservationId}/complete`

Module settings payload is `{ enabled, policy }`; `policy` contains `timeZoneId`, `bookingHorizonDays`, `minimumLeadTimeMinutes`, `cancellationDeadlineMinutes`, `requiresApproval`, and `operatingHours`.

## Mandatory module catalog

The active UI must expose all ten reservation modules, not just Pool and Gym:

- Pool
- Gym
- EV Charger
- Guest Parking
- Spa & Sauna
- Courts & Fields
- Community Hall
- Grill & Garden
- Coworking
- Work Room

Each module must expose its real server configuration, resources, availability blocks, calendar, and reservation lifecycle according to the backend contract. Do not populate UI with local demo records or simulated success messages.

## Authentication and tenant boundary — release blocker

The current active shell uses the existing same-origin server session cookie through `LegacyPortalApiClient`. The new reservation API requires a Cognito access token accepted by the `PortalCognitoUser` policy and a verified Cognito-subject-to-CRM-Contact identity link. The existing session hint in sessionStorage is explicitly only a navigation hint and is not authentication.

No trusted server-side bridge from the legacy session to a Cognito access token has been verified. Do not pass the browser-selected CRM account ID as proof of tenant membership, do not link by email or phone, and do not weaken the reservation API authorization policy to make the UI work.

Before enabling the new reservation panel in the active shell, implement and test an approved server-side session-to-Portal-authentication bridge or complete a controlled Cognito sign-in flow, then verify CRM membership and identity-link resolution against live services. Until then, keep the new API and panel out of production navigation.

## Validation still required

- Frontend build is a compile check only; it is not an authenticated end-to-end test.
- Verify the tenant/community mapping with Dynamics CRM; current backend implementation conservatively maps the CRM Account GUID to the community ID.
- Define and test module-specific rules for EV charging, parking, courts, halls, coworking and work rooms before treating generic scheduling policy as complete.
- Define finer-grained permissions if board members should not all have identical manager access.
- Implement resident self-service only after a trusted resident-to-Cognito-to-CRM/community identity relationship exists.
- Run API integration tests with real Cognito, CRM and the dedicated Portal PostgreSQL database before any production cutover.

## Release rule

This document records an integration gap; it does not authorize a production change. Do not alter the public website, mobile APIs, mobile Stripe, existing mobile backend, or production routing as part of this work. Keep the Portal pull request in Draft until the complete legacy module parity and all ten reservation modules are integrated and verified.
