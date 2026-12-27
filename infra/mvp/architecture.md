# Portal Zarządcy — read-only presentation architecture

## Governing decision

Dynamics 365 CRM is the sole system of record and management interface for every property-management process: communities, buildings, apartments, owners, residents, documents, common areas, facilities, reservations, availability, approvals, statuses and history.

The Portal is a read-only presentation channel. It displays authorized CRM information and current statuses. It does not create, edit, delete, approve, reject, cancel, publish, vote or otherwise manage business records. Common-area management and reservations are not exceptions; their complete management remains in CRM.

Resident documents and files continue to be managed inside Dynamics CRM through the existing CRM document handling. No Portal document module or direct SharePoint integration is in scope. Dataverse/API integration is deferred.

## Target request flow

```text
Browser / Portal UI
  | user authentication (if/when enabled)
  v
Portal presentation layer
  | read-only display contract
  | no business write commands
  v
Approved CRM presentation/read integration (future phase)
  | Dynamics CRM authoritative records and permissions
  v
Read-only Portal screens

All create/update/delete/approve/reject/cancel operations:
  User / authorized staff -> Dynamics CRM only
```

No live CRM integration is assumed to exist in the current prototype. Until an approved read-only integration is implemented, any local sample data must be clearly labelled as demo data.

## System ownership

| Domain | Owner | Portal responsibility |
|---|---|---|
| Communities / management organizations | Dynamics CRM | Read-only display |
| Buildings, properties, units, addresses | Dynamics CRM | Read-only display |
| Owners, residents, tenants, managers, contacts | Dynamics CRM | Read-only display |
| Contact details and communication history | Dynamics CRM | Read-only display where authorized |
| Cases, categories, priorities, assignments, statuses and history | Dynamics CRM | Read-only display |
| Announcements, proposals, voting and approvals | Dynamics CRM | Read-only display |
| Resident document records and physical files | Dynamics CRM and its existing document handling | No separate Portal document workflow |
| Common areas, facilities and reservations | Dynamics CRM | Read-only display |
| Availability, time blocks, reservation decisions and history | Dynamics CRM | Read-only display |
| Portal business writes | Dynamics CRM only | No write operations from Portal |

## Presentation and access

- Authentication does not itself grant business access.
- Display only information the user is authorized to see under the existing CRM security model.
- Do not use browser role selectors, local memberships or hardcoded tenant data as production authorization.
- Do not make local copies of CRM business records authoritative.
- Until a supported CRM read path is approved, keep the UI in clearly identified demo/read-only mode.

## Prototype retirement

The existing branch contains local PostgreSQL tenant/membership, case, announcement, proposal, voting, booking and facility-block structures and API writes. These are prototype scaffolding and conflict with the target read-only model. Isolate or remove their runtime exposure through reviewed code changes. Do not blindly delete persisted data or deploy the current write-capable API.

## Infrastructure boundaries

- AWS region: `eu-west-2`.
- Keep the existing mobile ECS service, task definition, ECR repository, SQL Server, mobile API, Stripe integration, iOS and Android untouched.
- Do not change existing ALB default action, mobile host rules, listeners, security groups or CloudFront distribution as part of this design.
- Any future Portal infrastructure requires separate approval. No resource provisioning or production routing is authorized by this document.
- Do not create a Canadian backend or use Canadian infrastructure.

## Release gates

1. Audit every Portal screen, action, API route and database write.
2. Remove/disable all business write actions from the Portal.
3. Agree and implement a read-only CRM presentation path in a later phase.
4. Verify displayed data is filtered by CRM permissions.
5. Verify Portal cannot mutate business data.
6. Complete security review and rollback plan.
7. Obtain explicit approval before provisioning resources or changing production traffic.

## Explicitly out of scope

Mobile ServiceApp ECS, mobile SQL Server, mobile API, iOS, Android, PIX, mobile Stripe/payment flows, public website, Dataverse integration in this phase and direct SharePoint integration.
