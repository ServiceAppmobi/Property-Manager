# Property Manager / Portal Zarządcy

Separate Portal Zarządcy project. It is intentionally isolated from the ServiceApp mobile backend, mobile SQL Server database, Stripe mobile flows, iOS, and Android.

## Current work

- [MVP infrastructure plan](infra/mvp/README.md)
- [Architecture](infra/mvp/architecture.md)
- [AWS discovery](infra/mvp/discovery.md)
- [Frontend action/security audit](docs/PORTAL-FRONTEND-ACTION-INVENTORY.md)
- [Portal API](src/Portal.Api/README.md)
- [Portal Web UI](src/Portal.Web/README.md)

## Build validation

- Portal API: .NET 10 restore/build passed in GitHub Actions.
- Portal Web: React/Vite/Tailwind production build passed in GitHub Actions.

## Release status

**Not deployed.** This branch and PR are preparatory work. The recovered UI is a prototype and still requires authenticated typed API integration, removal of demo data, tenant-isolation tests, Dynamics/SharePoint integration, and isolated AWS deployment validation.

No production AWS resources or production routing are changed by this branch.
