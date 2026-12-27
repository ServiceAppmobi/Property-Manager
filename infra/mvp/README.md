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
3. **CRM and SharePoint metadata discovery** — blocked until authorized Dynamics metadata and SharePoint relationship information are available. Do not guess logical names, fields, processes or roles. Use [dynamics-mapping-template.md](dynamics-mapping-template.md) to record verified mappings.
4. **Refactor prototype authorization/data model** — resolve identity, community/property access and permissions from CRM. Remove local business membership and CRM-owned business/case authority. Keep PostgreSQL business data only for common-area management and reservations.
5. **API/UI mapping** — map each screen/action to a verified CRM read/command, SharePoint document relation or approved Portal-native transaction.
6. **Security and integration tests** — verify cross-community denial, CRM role revocation, SharePoint record-level access and existing CRM workflow behavior.
7. **Infrastructure approval and deployment** — only after the above gates and separate explicit approval.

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

## Dynamics 365 integration gate

See [Dynamics integration contract](dynamics-integration-contract.md). The current API's local cases, announcements, proposals, votes and membership tables are prototype scaffolding, not authoritative production data. Booking and facility-block authorization is also not production-ready until membership and scope checks are resolved through Dynamics. PostgreSQL is reserved for common-area operations and reservations. Do not deploy the current API as production until the CRM adapter, identity mapping, SharePoint access path and cross-community tests are implemented and verified.
