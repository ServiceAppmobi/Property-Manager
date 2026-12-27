# Recovered Portal source — implementation audit

Source artifact: GitHub Actions run `52027053686`, artifact `serviceapp-website-portal-source`, created 2026-12-26. The artifact download succeeded and was inspected locally. The source archive contains only:

- `recovered/portal/App.tsx` (about 274 KB)
- `recovered/portal/index.css` (about 2.8 KB)
- no package manifest, lockfile, build config, HTML entrypoint, test suite, or backend source.

The portal archive itself lists only `App.tsx`, `index.css` and a Clippy VFS manifest. The recovered website archive is separate and is not part of this Portal infrastructure work.

## Current frontend integration

- React/TypeScript source.
- UI imports `react`, `lucide-react` and `recharts`.
- One generic helper posts JSON to relative URL `actions`.
- The helper sends `{ action, args }`; it does not attach an authentication token or establish a tenant context.
- The frontend invokes generic record actions: `records.list`, `records.create`, `records.replace`, and `records.delete`.
- The nine data collections currently read are:
  - `portal_cases`
  - `portal_announcements`
  - `portal_proposals`
  - `portal_votes`
  - `portal_bookings`
  - `portal_account_settings`
  - `portal_facility_blocks`
  - `portal_messages`
  - `portal_videoconferences`
- The frontend loads demo seed data when the records collection is empty or unavailable.
- The app currently has no login/authentication flow in the recovered root component.
- The role selector is a local UI state with four options; it is not an authenticated permission claim.
- The selected community is local UI state, initially `Newtown Manor`, with three hard-coded community names. It is not proof of tenant membership.
- Contacts, apartment lists and many operational modules contain seeded/demo data. A number of buttons only show toast messages and do not call a real service.

## Security consequence

The present UI is a prototype, not a secure multi-tenant client. The browser currently controls both the displayed role and selected community. The generic `records.*` API contract cannot be exposed as-is to real customers unless a backend derives tenant membership from the authenticated identity and authorizes every operation server-side.

Do not deploy the recovered source as a live multi-tenant application by simply pointing `actions` at a generic database CRUD endpoint.

## Required frontend/backend transition

1. Add a real sign-in flow and authenticated session handling.
2. Replace the local role selector with permissions returned by the backend for the signed-in user and selected tenant.
3. Replace hard-coded communities with memberships returned by the backend.
4. Replace generic collection CRUD with typed domain endpoints and explicit authorization rules.
5. Ensure the backend derives tenant scope from the verified JWT subject and server-side membership; it must ignore or reject client-supplied tenant identifiers that are not authorized.
6. Replace seed/demo records in production mode with explicit empty states; seed data must be test-only.
7. Implement file upload/download through backend-authorized SharePoint operations, not browser-side Graph credentials.
8. Add automated API and UI tests, including cross-tenant denial tests.

## Infrastructure implications

The source audit does not establish a container port, health endpoint, build command, runtime image, or required environment variables. Therefore the production ECS task definition and target-group health check must remain pending until the complete build context and backend source are recovered and verified.

The infrastructure stack may be prepared independently, but it must not be deployed with an assumed image or placeholder application endpoint.
