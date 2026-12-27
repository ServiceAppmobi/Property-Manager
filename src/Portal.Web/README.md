# Portal Zarządcy — web UI

This folder contains the recovered React/TypeScript Portal UI and a reproducible Vite/Tailwind build scaffold.

## Build

```bash
npm install
npm run build
```

The build produces `dist/`.

## Integration status — do not deploy as production yet

The recovered UI was originally authored against a generic `POST actions` CRUD adapter and contains local role/community selectors plus seeded demonstration data. The isolated Portal API intentionally does not expose that generic CRUD interface. Before production deployment:

1. Replace local role selection with authenticated Cognito identity and server-provided tenant membership/role.
2. Remove all seeded/demo records and fail closed when API data is unavailable.
3. Replace each `records.*` call with typed Portal API contracts.
4. Implement and test each module's server-side authorization and tenant RLS.
5. Wire document storage through tenant-authorized SharePoint access.

The scaffold exists to make the recovered UI buildable and auditable; it is not a production-ready portal.

## Typed API client

`src/api/portalApi.ts` contains a typed client for the API endpoints currently implemented: cases, announcements, proposals, bookings, facility blocks, and voting. It requires an authenticated Cognito access token and an explicitly selected tenant ID supplied by the future session provider. It does not store tokens, select roles, or persist a tenant itself.

The recovered prototype UI is not yet wired to this client. Do not treat its local role/community selector or demo data as authenticated functionality. The Cognito sign-in/session provider and tenant membership selector must be implemented before wiring production screens.
