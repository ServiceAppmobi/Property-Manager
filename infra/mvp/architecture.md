# Portal Zarządcy — target architecture

## Governing decision

Dynamics 365 / Dataverse manages all community, building, apartment, owner, resident and resident-document processes. The Portal is a frontend and workflow channel over CRM, not a second CRM. Dynamics owns document records, relationships and workflows; physical files remain in the existing SharePoint repository integrated with CRM.

PostgreSQL is limited to common-area management and reservation operations: calendars, availability, booking rules, closures, conflict prevention and reservation history, plus minimal technical integration checkpoints/audit. It must not duplicate any CRM-managed community, building, apartment, owner, resident, resident-document, membership, case, status, assignment or history data.

The existing implementation in this branch still contains a standalone Cognito/PostgreSQL tenant and case model. It is prototype code, not the target architecture and must not be deployed or onboarded to customers until refactored against verified CRM metadata.

## Target request flow

```text
Browser / Portal UI
  | Cognito authentication (identity only)
  v
Portal API on dedicated ECS Fargate service
  | validate token; map immutable subject to CRM identity
  | resolve community/property access and business permissions from CRM
  | authorize every requested record/action
  +-----------------------> Dynamics 365 / Dataverse
  |                         authoritative business data/processes
  |
  +-----------------------> SharePoint / Microsoft Graph
  |                         documents linked to authorized CRM records
  |
  +-----------------------> Portal PostgreSQL (only approved native transactions)
                            no duplicate CRM master data or case workflow
```

## System ownership

| Domain | Owner | Portal responsibility |
|---|---|---|
| Communities / management organizations | Dynamics 365 | Read and display authorized records |
| Buildings, properties, units, addresses | Dynamics 365 | Read and display authorized records |
| Owners, residents, tenants, managers, contacts | Dynamics 365 | Resolve identity and display authorized records |
| Contact details and communication history | Dynamics 365 | Use existing CRM records/processes |
| Cases, categories, priorities, assignments, statuses and history | Dynamics 365 | Invoke only verified existing CRM operations |
| Business rules, queues, SLAs, approvals and automation | Dynamics 365 | Reuse; do not reproduce in Portal |
| Resident document records, metadata, relationships and processes | Dynamics 365; physical files in integrated SharePoint | Access only through an authorized CRM relationship |
| Common-area management and reservations | Portal-native scope outside CRM | PostgreSQL operational records for calendars, availability, booking rules, closures, conflicts and reservation history |
| Integration checkpoints / technical audit | Portal operational store | Store minimal technical state |

## Authentication and authorization

- Cognito may authenticate the user; it is not the authority for business roles or community access.
- Map the immutable Cognito `sub` to an existing CRM identity/contact through an explicitly verified mapping. Never map by email alone.
- Resolve community, property and unit access plus roles/permissions from Dynamics relationships and configured security rules.
- A tenant/community identifier supplied by the browser is a selector only, never proof of access.
- Re-check authorization on every request. Any cache must have a documented, bounded invalidation window; revoked CRM access must stop working within that window.
- Fail closed when identity mapping, CRM authorization or record scope cannot be verified.
- Do not use the current Portal-local membership table or UI role selector as a production authorization source.

## Dynamics integration

- Discover the actual Dataverse environment, tables, columns, relationships, choices, status transitions, ownership and security scope before implementing routes.
- Inventory workflows, plugins, Power Automate flows, queues, SLAs and audit history.
- Map each Portal screen/action to verified CRM metadata and an existing supported operation.
- Begin read-only. Add narrowly scoped write privileges only for specific approved Portal actions, preserving CRM validation, automation and audit.
- Do not guess logical names, fields, option values or endpoints.

## SharePoint integration

- Reuse existing sites, libraries, folders, content types and CRM document links.
- Prefer Microsoft Graph `Sites.Selected` with read access only to approved sites.
- Authorize document access through the related CRM record before requesting Graph content.
- Never trust browser-supplied drive/item IDs alone; never expose Graph app credentials or access tokens to the browser.

## Portal operational data

The sole Portal-native business domain is common-area management and reservations. PostgreSQL may store the operational data needed for calendars, availability, booking rules, closures/blocks, conflict prevention and reservation history. Do not use it for any community, building, apartment, resident, owner, resident-document or other community-management process already handled in Dynamics. Keep physical files in the existing SharePoint repository and use CRM document relationships. Minimal technical integration state/audit is also allowed. Any cache/projection of CRM data must be rebuildable, source-stamped and governed by a refresh/invalidation policy.

## Infrastructure boundaries

- AWS region: `eu-west-2`.
- Keep the existing mobile ECS service, task definition, ECR repository, SQL Server, mobile API, Stripe integration, iOS and Android untouched.
- Do not change the existing ALB default action, mobile host rules, listeners, security groups or CloudFront distribution as part of this design.
- Any future Portal compute/database resources must be isolated and separately approved. No resource provisioning or production routing is authorized by this document.
- Do not create a Canadian backend or use Canadian infrastructure.

## Release gates

1. Recover and validate the Portal source/build context.
2. Complete authorized Dynamics metadata and workflow discovery.
3. Complete SharePoint structure and CRM document-link discovery.
4. Verify immutable identity mapping and CRM-derived authorization.
5. Produce a module-by-module mapping before implementing CRM-backed operations.
6. Confirm each proposed PostgreSQL entity is genuinely Portal-native.
7. Pass API, cross-community, CRM permission, document access and workflow tests.
8. Complete security review and rollback plan.
9. Obtain explicit approval before provisioning resources or changing production traffic.

## Explicitly out of scope

Mobile ServiceApp ECS, mobile SQL Server, mobile API, iOS, Android, PIX, mobile Stripe/payment flows, public website and existing CloudFront routing. This architecture does not authorize changes to Dynamics or SharePoint.
