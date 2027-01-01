# Portal Zarządcy — split ownership workstream

This folder documents the Portal Zarządcy workstream. It is separate from the ServiceApp mobile application and public website.

## Non-negotiable system boundaries

- **Portal owns full management of common areas and facilities**, including inventory/configuration and operational settings.
- **Portal owns full management of reservations and calendars**, including availability, schedules, time blocks, booking creation, approval, cancellation, status and history.
- These Portal-owned capabilities are not available in Dynamics CRM. Do not move them into CRM or treat them as display-only.
- Dynamics CRM remains the management system for communities, buildings, apartments, owners, residents, contacts, cases, announcements, proposals, voting, resident documents and all other CRM-owned processes.
- The Portal may display authorized CRM-owned information, but it must not create, edit, delete or otherwise manage CRM-owned records.
- Resident documents remain managed from within Dynamics CRM using its existing document handling. No separate Portal document module or direct SharePoint integration is in scope.
- Dataverse/API integration is deferred. Do not invent a local CRM substitute or claim the Portal is connected to CRM.
- PostgreSQL may persist Portal-owned common-area/facility/reservation/calendar data. It must not be used as a shadow CRM for CRM-owned records.
- Cognito may authenticate users but must not by itself define business roles or community access. Enforce server-side authorization for Portal-owned operations.
- Financial transactions for the Portal belong to the Hexagon DSD Ltd Stripe account, not SERVICEAPP S.L. No payment integration is authorized by this infrastructure work.
- Rollout planning: Brazil and Mexico first, then the wider Americas. Do not create or use a Canadian backend.
- AWS region: `eu-west-2` (London).

## Protected existing systems

Do not modify the mobile ECS service, mobile task definition, mobile ECR repository, mobile SQL Server database, mobile API, mobile Stripe/payment flows, iOS, Android, or public website. Do not change existing ALB mobile/default routing or CloudFront behavior.

## Current implementation warning

The current branch includes a standalone Cognito/PostgreSQL prototype. Booking and facility-block functionality is in the Portal ownership domain, but common-area configuration, complete calendar workflows, authorization and auditability still require verification. Local cases, announcements, proposals, votes and CRM-like memberships are not substitutes for CRM-owned workflows. Do not deploy the current prototype as production until the scope and security audit is complete.

**Deployment status (31 December 2026):** owner-approved Portal infrastructure is deployed in `eu-west-2`. The dedicated private network, PostgreSQL RDS, Cognito User Pool, ECR/Fargate API, separate HTTPS ALB and `portal-api.serviceapp.mobi` endpoint are live. The API `/health/ready` target is healthy. The Premium Blue UI is published under `/portal/` and its CloudFront invalidation completed. The deployment does not change mobile services, mobile SQL Server, existing mobile ALB routing or the public website root.

## Work sequence

1. **Audit current screens and API** — classify every screen, action, route and database write by the ownership table.
2. **Complete Portal-owned modules** — common areas, facilities, availability, calendars and reservations, including approval and cancellation.
3. **Respect the CRM boundary without breaking compatibility** — keep all existing CRM-related API routes, DTOs and frontend client contracts intact; do not present local prototype records as live CRM data or add new CRM write workflows. Any future UI treatment must preserve those existing contracts.
4. **Defer data integration** — no Dataverse API or direct SharePoint work in this phase. Do not claim prototype/demo records are live CRM data.
5. **Keep storage boundaries** — PostgreSQL stores only Portal-owned operational data, never a shadow CRM.
6. **Test security and behavior** — tenant isolation, authorization, overlap/concurrency rules and audit history.
7. **Infrastructure approval and deployment** — initial production infrastructure was explicitly approved and deployed on 31 December 2026. Any further production changes, scaling or routing changes still require explicit approval.

## Acceptance criteria

- Portal fully manages common areas, facilities, availability, calendars and reservations, including approval and cancellation.
- CRM remains authoritative for all other property-management processes.
- CRM-owned information displayed in Portal is clearly distinguished from demo data until a read-only CRM integration is approved.
- Resident documents remain managed in CRM; no direct SharePoint integration or separate Portal document workflow.
- Portal-owned data is isolated by tenant/community and protected by server-side authorization.
- Existing mobile and public systems remain untouched.
- No AWS provisioning or production routing change occurs without explicit approval.

Historical CRM clues extracted from SharePoint are recorded in [legacy model evidence](dynamics-legacy-model-evidence.md); they are not current CRM metadata and must not be hardcoded.

## CRM boundary

See [Dynamics integration contract](dynamics-integration-contract.md) and [API ownership audit](api-ownership-audit.md). CRM owns CRM-defined business domains; Portal owns common areas and the complete reservation/calendar domain. Dataverse integration is deferred.
\n\n## Current production release gates\n\n- Dynamics CRM/Dataverse read integration must supply authoritative community memberships, roles and module configuration before real accounts can enter the Portal. The UI fails closed when no membership is returned.\n- Initial administrator and resident accounts have not been provisioned.\n- Microsoft 365 Exchange Online email and Twilio SMS/WhatsApp notifications are not yet connected to this Portal API.\n- Initial footprint is one Fargate task and single-AZ PostgreSQL. Review HA, scaling, RTO/RPO and capacity before first-customer rollout.\n