# Portal Zarządcy — isolated MVP workstream

This folder documents the Portal Zarządcy workstream. It is separate from the ServiceApp mobile application and public website.

## Non-negotiable system boundaries

- Dynamics 365 / Dataverse manages all community, building, apartment, owner, resident and resident-document processes. The Portal is a frontend/workflow channel, not a parallel CRM. Dynamics owns document records, links and workflows; physical files remain in the existing integrated SharePoint repository. The only Portal-native business domain is common-area management and reservations.
- SharePoint remains the document repository linked to CRM records. Reuse its existing sites, libraries and CRM links.
- PostgreSQL is allowed for common-area management and reservations only: calendars, availability, booking rules, closures/blocks, conflict prevention and reservation history, plus minimal technical integration/audit state. Do not duplicate any CRM-managed community, building, apartment, owner, resident, resident-document, membership, case, status or process data.
- Cognito may authenticate users but must not define business roles or community access. Resolve immutable Cognito subject to CRM identity and CRM-authoritative permissions; fail closed if unresolved.
- Financial transactions for the Portal belong to the Hexagon DSD Ltd Stripe account, not SERVICEAPP S.L. No payment integration is authorized by this infrastructure work.
- Rollout planning: Brazil and Mexico first, then the wider Americas. Do not create or use a Canadian backend.
- AWS region: `eu-west-2` (London).

## Protected existing systems

Do not modify the mobile ECS service, mobile task definition, mobile ECR repository, mobile SQL Server database, mobile API, mobile Stripe/payment flows, iOS, Android, or public website. Do not change existing ALB mobile/default routing or CloudFront behavior.

## Current implementation warning

The current branch includes a standalone Cognito/PostgreSQL tenant and case implementation. This is prototype work only and is not aligned with the Dynamics-first target until refactored using verified CRM metadata. Do not deploy it or onboard customers using its local tenant, membership or case tables as business authority.

No AWS resources have been created or changed by this workstream. CloudFormation files are drafts; validation is not deployment approval. Provisioning, recurring spend and production traffic changes require separate explicit approval.

## Work sequence

1. **Read-only infrastructure/source discovery** — recorded in [discovery.md](discovery.md), [source-audit.md](source-audit.md) and [load-balancer-assessment.md](load-balancer-assessment.md).
2. **Target architecture decision** — Dynamics authority, SharePoint documents and narrow Portal-native operational storage documented in [dynamics-central-system-decision.md](dynamics-central-system-decision.md) and [architecture.md](architecture.md).
3. **Keep CRM-owned processes in CRM** — no Dataverse API, direct SharePoint access or Portal document workflow is being built in this phase. Resident files continue to be managed from Dynamics CRM.
4. **Refactor the Portal scope** — retain only common-area management and reservations as Portal-native business functionality. Do not create local copies of CRM memberships, communities, residents or processes.
5. **Strengthen reservation operations** — improve booking/facility-block validation, concurrency handling, tenant isolation tests and the related UI. The current local membership check remains prototype-only and is not production authorization.
6. **Retire prototype CRM modules safely** — isolate or disable local cases, announcements, proposals and voting; do not drop tables or data without a reviewed migration plan.
7. **Infrastructure approval and deployment** — only after the supported authorization boundary is settled and separate explicit deployment approval is given.

## Acceptance criteria

- No duplicate CRM master data or CRM-owned case lifecycle exists in Portal PostgreSQL.
- Cognito subject is mapped to a CRM identity without email-only matching.
- Community/property/unit access and business permissions come from CRM.
- Documents are accessed through authorized CRM relationships and existing SharePoint locations.
- PostgreSQL contains only common-area management/reservation operations and minimal technical integration state.
- Cross-community and unapproved-write tests pass.
- Existing mobile and public systems remain untouched.
- No AWS provisioning or production routing change occurs without explicit approval.

Historical CRM clues extracted from SharePoint are recorded in [legacy model evidence](dynamics-legacy-model-evidence.md); they are not current Dataverse metadata and must not be hardcoded.

## CRM boundary

See [Dynamics integration contract](dynamics-integration-contract.md) and [API ownership audit](api-ownership-audit.md). CRM remains authoritative for communities, residents, resident files and CRM-managed processes. This phase deliberately does not implement Dataverse, direct SharePoint access or a Portal document module. PostgreSQL is reserved for common-area operations and reservations. Current local membership authorization is prototype-only; do not deploy it as production authorization.
