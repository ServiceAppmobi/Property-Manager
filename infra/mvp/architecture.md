# Portal Zarządcy — split ownership architecture

## Governing decision

The Portal and Dynamics CRM have separate, explicit ownership boundaries:

- **Portal-owned:** common areas and the complete reservation/calendar domain. The Portal provides full operational management because these functions are not available in CRM.
- **CRM-owned:** communities, buildings, properties, units, residents, owners, contacts, resident documents and all other property-management processes not explicitly assigned to the Portal below.
- **Presentation:** the Portal may display CRM-owned information where authorized. It must not take over CRM-owned management workflows.

The Portal is not globally read-only. Its common-area and reservation modules are operational modules.

## Functional ownership

| Domain / operation | System of record and management owner | Portal responsibility |
|---|---|---|
| Communities / management organizations | Dynamics CRM | Display authorized data |
| Buildings, properties, units, addresses | Dynamics CRM | Display authorized data |
| Owners, residents, tenants, managers, contacts | Dynamics CRM | Display authorized data |
| Contact details and communication history | Dynamics CRM | Display authorized data |
| Cases, categories, priorities, assignments, statuses and history | Dynamics CRM | Display authorized data; no management actions |
| Announcements, proposals, voting and approvals | Dynamics CRM | Display authorized data; no management actions |
| Resident document records and physical files | Dynamics CRM and its existing document handling | Display authorized information only; no separate document workflow |
| Common areas and facilities (inventory, descriptions, configuration and management) | Portal | Full management |
| Facility availability, schedules and time blocks | Portal | Full management |
| Reservations / bookings and their lifecycle | Portal | Full management |
| Reservation calendars and availability views | Portal | Full management |
| Reservation approval and cancellation | Portal | Full management |
| Reservation history and operational status | Portal | Full management and display |
| CRM-owned business writes | Dynamics CRM | No Portal write commands |
| Portal-owned common-area/reservation writes | Portal | Authorized Portal operations |

## Target request flow

```text
Browser / Portal UI
  | authentication and Portal authorization
  v
Portal application and API
  | Portal-owned domain: common areas, facilities, calendars, reservations
  | CRM-owned domains: display only; CRM integration is a future phase
  v
Portal-owned persistence for common-area/reservation operations

Future, separately approved CRM presentation/read integration
  | read-only display of CRM-owned information
  v
Dynamics CRM (authoritative for CRM-owned domains)
```

No live CRM integration is assumed to exist in the current prototype. Dataverse/API integration is deferred. Until a separately approved read-only CRM presentation path exists, CRM-owned data must not be represented as live; demo data must be clearly labelled.

## Data and security boundaries

- Portal-owned common-area and reservation records must have a single authoritative Portal data store; do not duplicate them in CRM.
- PostgreSQL may persist only Portal-owned operational data for common areas, facilities, calendars, reservations, availability, approvals, cancellations and audit history. It must not become a shadow CRM for CRM-owned domains.
- CRM-owned records, resident documents, CRM roles and CRM workflows must not be recreated as Portal business records.
- Authentication alone does not grant access. Enforce tenant/community membership and role authorization server-side for Portal-owned operations; never trust browser role selectors or caller-supplied tenant IDs as proof of access.
- Keep an audit trail for reservation creation, approval, cancellation and common-area configuration changes.
- Resident files remain managed inside CRM through its existing document handling. No separate Portal document module or direct SharePoint integration is in scope.

## Prototype correction

The existing branch contains local PostgreSQL tenant/membership, case, announcement, proposal, voting, booking and facility-block structures and API writes. Some of these are incorrectly scoped:
- Local bookings and facility blocks are Portal-owned concepts and may be retained/refined as Portal domain data.
- Common-area inventory/configuration and complete calendar/reservation workflows must be represented as Portal-owned domain capabilities.
- Local memberships, cases, announcements, proposals and voting must not be treated as replacements for CRM-owned records.
- Audit and refactor the current API/UI before production; do not blindly delete persisted data or migrations.

## Infrastructure boundaries

- AWS region: `eu-west-2`.
- Keep the existing mobile ECS service, task definition, ECR repository, SQL Server, mobile API, Stripe integration, iOS and Android untouched.
- Do not change existing ALB default action, mobile host rules, listeners, security groups or CloudFront distribution as part of this design.
- The initial Portal infrastructure was provisioned after explicit owner approval on 31 December 2026. It uses a dedicated Portal ALB and DNS endpoint; existing mobile ALB listeners, target groups and routing remain untouched. Any further production infrastructure or routing changes require separate approval.
- Do not create a Canadian backend or use Canadian infrastructure.

## Release gates

1. Audit every Portal screen, action, API route and database write against the split ownership table above.
2. Keep full common-area and reservation/calendar management in the Portal.
3. Ensure CRM-owned modules are presentation-only in the Portal.
4. Verify tenant isolation, role authorization and audit history for Portal-owned operations.
5. Defer Dataverse/API and direct SharePoint integration until separately approved.
6. Complete security review and rollback plan.
7. Obtain explicit approval before provisioning resources or changing production traffic.

## Explicitly out of scope

Mobile ServiceApp ECS, mobile SQL Server, mobile API, iOS, Android, PIX, mobile Stripe/payment flows, public website, Dataverse integration in this phase and direct SharePoint integration.
