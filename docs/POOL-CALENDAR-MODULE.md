# Pool calendar module — implementation boundary

## What is included
The standalone responsive page at `portal-amplify/pool-calendar/index.html` recreates the Pool page structure shown in the supplied reference:
- day, week and month calendar views with date navigation and selectable dates;
- daily schedule cards with status, instructor, capacity and occupancy bars;
- booking creation dialog;
- booking statistics and occupancy / monthly trend charts;
- staff rota with employee and zone filters, plus a shift dialog;
- required-procedure list with all / overdue / today filters;
- responsive layout using the Portal's existing blue-and-white visual language.

## Important implementation boundary
This is a self-contained front-end preview in the repository. It is not yet mounted into the live React portal navigation and does not call the Portal API. The page uses explicitly demonstrative seed data; booking and shift additions remain in page memory and are not persisted. No production reservation, staffing, notification, billing, or tenant data is read or changed.

The current repository stores the primary Portal UI source in `Portal+Zarzadcy+Nieruchomosci+Konsola.tar.gz`, while the live deployed UI is a compiled React bundle. The existing amenity extension is documented as a local-only preview and the 2026-12-26 hotfix explains that DOM-injected navigation does not reliably integrate with the native React router. For that reason this implementation deliberately does not add another unsupported DOM overlay or modify the live compiled bundle.

## Required next integration steps
1. Recover and unpack the exact latest Portal source archive and confirm its app entry point, routing, design tokens and component conventions.
2. Port this page into the native React route/component structure and reuse the Portal's shared shell, sidebar, localization, permission and responsive components.
3. Replace demonstrative data with authenticated API contracts for bookings, capacity, employees, shifts and procedure completion. Resolve tenant and manager membership server-side through the Portal's CRM integration.
4. Add tenant-scoped PostgreSQL persistence, validation, audit history and conflict checks for overlapping bookings/shifts.
5. Connect notifications and To do events to the Portal notification/outbox implementation.
6. Add automated component/API tests and browser-level checks for day/week/month, create/edit/cancel, capacity limits, role restrictions, time zones and mobile layouts.
7. Only after review and explicit release approval, deploy through the existing Portal frontend release process.

No mobile backend/RDS, iOS, Android, Stripe objects, production DNS, S3 assets or CloudFront distribution are changed by this branch.
