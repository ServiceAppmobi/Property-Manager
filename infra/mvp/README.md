# Portal Zarządcy — read-only presentation workstream

This folder documents the Portal Zarządcy workstream. It is separate from the ServiceApp mobile application and public website.

## Non-negotiable system boundaries

- Dynamics CRM is the sole system of record and management interface for all property-management processes: communities, buildings, apartments, owners, residents, documents, common areas, facilities, reservations, availability, approvals, statuses and history.
- The Portal is a read-only presentation channel. It may display authorized information and statuses, but must not create, edit, delete, approve, reject, cancel, vote, publish or otherwise manage business records.
- Common-area management and reservations are also fully managed in Dynamics CRM. They are not Portal-native transactions.
- Resident documents remain managed from within Dynamics CRM using its existing document handling. No separate Portal document module or direct SharePoint integration is in scope.
- Dataverse/API integration is deferred. Do not invent local data or workflows as a replacement for CRM.
- Do not use PostgreSQL as an alternative business database for Portal operations. Any future technical cache must be explicitly approved, read-only, non-authoritative and rebuildable from its source.
- Cognito may authenticate users but must not define business roles or community access. Any future CRM-backed presentation must respect CRM's existing authorization model.
- Financial transactions for the Portal belong to the Hexagon DSD Ltd Stripe account, not SERVICEAPP S.L. No payment integration is authorized by this infrastructure work.
- Rollout planning: Brazil and Mexico first, then the wider Americas. Do not create or use a Canadian backend.
- AWS region: `eu-west-2` (London).

## Protected existing systems

Do not modify the mobile ECS service, mobile task definition, mobile ECR repository, mobile SQL Server database, mobile API, mobile Stripe/payment flows, iOS, Android, or public website. Do not change existing ALB mobile/default routing or CloudFront behavior.

## Current implementation warning

The current branch includes a standalone Cognito/PostgreSQL prototype with local business data and write endpoints. This conflicts with the confirmed read-only Portal scope. Do not deploy it or onboard customers using it as a business system. No AWS resources have been created or changed by this workstream. CloudFormation files are drafts; validation is not deployment approval.

## Work sequence

1. **Audit current screens and API** — identify every business action, write endpoint and local business table.
2. **Convert the Portal to read-only presentation** — remove or disable create/edit/delete/approve/reject/cancel/vote/publish/booking-management controls and calls.
3. **Keep all management in CRM** — communities, residents, documents, common areas, facilities, reservations and all associated workflows remain in Dynamics CRM.
4. **Defer data integration** — no Dataverse API or direct SharePoint work in this phase. Do not claim prototype/demo records are live CRM data.
5. **Remove or isolate prototype write paths safely** — no production exposure; do not drop tables/data without a reviewed migration.
6. **Test read-only behavior** — verify there are no business write actions from Portal UI or API.
7. **Infrastructure approval and deployment** — only after the read-only presentation contract and access model are settled and separate explicit approval is given.

## Acceptance criteria

- Portal is read-only for every business module, including common areas and reservations.
- All business creation, editing, approval, cancellation and document management happen in Dynamics CRM.
- No local PostgreSQL business records or write workflows are used as a substitute for CRM.
- No direct SharePoint integration or separate document workflow is introduced.
- Demo data is clearly distinguished from live CRM information.
- Existing mobile and public systems remain untouched.
- No AWS provisioning or production routing change occurs without explicit approval.

Historical CRM clues extracted from SharePoint are recorded in [legacy model evidence](dynamics-legacy-model-evidence.md); they are not current CRM metadata and must not be hardcoded.

## CRM boundary

See [Dynamics integration contract](dynamics-integration-contract.md) and [API ownership audit](api-ownership-audit.md). CRM owns all business data and management processes. The Portal only presents authorized information. Dataverse integration is deferred.
