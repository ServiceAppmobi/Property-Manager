# Portal frontend action and security inventory

Audit source: recovered `src/Portal.Web/src/App.tsx` (original archive dated 2026-12-05).

## Persistence surface found

The frontend currently loads nine collections through one generic `POST actions` adapter:

| Collection | Main UI use | Required typed API area |
|---|---|---|
| `portal_cases` | Service/maintenance cases | Cases, assignment, status transitions |
| `portal_announcements` | Community announcements | Announcements, publication, read receipts |
| `portal_proposals` | Resident proposals | Proposals, moderation, comments |
| `portal_votes` | Community voting | Polls, options, ballots, quorum, protocols |
| `portal_bookings` | Pool/gym reservations | Facilities, availability, bookings, approval/cancellation |
| `portal_account_settings` | Account and module settings | Tenant settings, billing configuration metadata |
| `portal_facility_blocks` | Facility closures | Facility blocks and maintenance windows |
| `portal_messages` | Message history | Messages, recipients, delivery status |
| `portal_videoconferences` | Video conferences | Meeting scheduling and provider integration |

Current frontend operations are only `records.list`, `records.create`, `records.replace`, and `records.delete`. The backend must not recreate this generic collection/action endpoint. Each area needs explicit routes, request DTOs, validation, and role policy.

## Prototype-only behavior to remove before production

1. **Authentication:** no Cognito login/session integration is present in the recovered Portal component.
2. **Authorization:** the four-role selector (`Zarządca`, `Zarząd Wspólnoty`, `Ochrona / Security`, `Księgowy`) is local React state. It only filters visible navigation and is not an authorization boundary.
3. **Tenant selection:** `Newtown Manor`, `The Meadow 2`, and `Las Palmas` are hardcoded client-side community names, not memberships returned by the server.
4. **Demo fallback:** if a collection is empty or unavailable, `list()` substitutes hardcoded demo rows. On an API failure, the UI sets an offline banner but continues showing these rows. This must be removed or clearly isolated to a non-production preview.
5. **Static contacts:** the Contacts view contains hardcoded names, apartments, phone numbers, and email addresses. Replace with tenant-authorized records and synthetic test fixtures only.
6. **Local-only controls:** several actions only show toast messages or update React state (examples include notification/message icons, invoice/event modals, and automation toggles). A visible confirmation must not imply a server-side operation unless the API confirms it.
7. **Payment settings:** local settings include PIX and Stripe-related fields. They are not a payment integration. Do not persist provider secrets in this UI or use SERVICEAPP S.L.'s Stripe account for Portal property-management transactions; the Portal payment owner is Hexagon DSD Ltd.
8. **No production data seed:** the current fallback cases, announcements, proposals, bookings, blocks, and contacts are illustrative only and must not be inserted into production.

## Required implementation order

- Cognito sign-in and server-derived tenant memberships/roles.
- Typed APIs and schema for all nine areas; no arbitrary collection names or caller-supplied tenant ownership.
- PostgreSQL RLS on every tenant-owned table, with a non-owner runtime role and transaction-local identity/tenant context.
- Tenant A/B integration tests for read, insert, update, delete, and cross-tenant foreign-key/reference attempts.
- SharePoint file access through server authorization; no direct client access to another tenant's folders.
- Replace the prototype's local-only success toasts with actual API/provider outcomes.
- Only then enable production data and deploy the UI/API.

## Current implementation boundary

The first API slice currently implements Cognito access-token validation, active membership resolution, RLS-scoped case list/create, and published announcement list. Other modules are not yet wired and must remain non-production.
