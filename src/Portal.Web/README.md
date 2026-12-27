# Portal Zarządcy — web UI

This folder contains the recovered React/TypeScript Portal UI and a reproducible Vite/Tailwind build scaffold.

## Build

```bash
npm install
npm run build
```

The build produces `dist/`.

## Cognito authentication gate

The web entry point now renders a Cognito sign-in gate instead of the recovered prototype. It uses the Amplify Auth SDK with the Portal-only User Pool and obtains the authenticated access token in memory through the SDK. After sign-in it calls `GET /api/v1/memberships` and displays only server-returned active memberships and roles. It does not permit users to choose or impersonate a role. A tenant can be selected in the gate, but the prototype screens remain intentionally unavailable until they are migrated to typed API calls.

Configure the variables from `.env.example` in the deployment environment. Do not commit real User Pool IDs, client IDs, credentials, or tokens. `VITE_PORTAL_API_BASE_URL` must point to the separately deployed Portal API over HTTPS.

## Integration status — do not deploy as production yet

The recovered UI was originally authored against a generic `POST actions` CRUD adapter and contains local role/community selectors plus seeded demonstration data. The isolated Portal API intentionally does not expose that generic CRUD interface. Before production deployment:

1. Complete Cognito callback/MFA and password-reset flows, provision the dedicated User Pool, and test the sign-in flow against it.
2. Remove all seeded/demo records and fail closed when API data is unavailable.
3. Replace each `records.*` call with typed Portal API contracts.
4. Implement and test each module's server-side authorization and tenant RLS.
5. Wire document storage through tenant-authorized SharePoint access.

The scaffold exists to make the recovered UI buildable and auditable; it is not a production-ready portal.

## Typed API client

`src/api/portalApi.ts` contains a typed client for the API endpoints currently implemented: cases, announcements, proposals, bookings, facility blocks, and voting. It requires an authenticated Cognito access token and an explicitly selected tenant ID supplied by the future session provider. It does not store tokens, select roles, or persist a tenant itself.

The recovered prototype UI is not yet wired to this client. Do not treat its local role/community selector or demo data as authenticated functionality. The Cognito sign-in gate and tenant membership selector are now implemented in the web entry point. Production screens remain disabled until migrated.
