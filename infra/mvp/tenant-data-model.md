# Portal — system of engagement and Dynamics CRM system of record

## Architecture decision

The Portal is the sole operational interface for property managers. Property managers must create, enter, view and manage all community data through the Portal; they are never expected to sign in to Dynamics CRM and must not receive CRM credentials, URLs, roles or direct access.

Dynamics CRM is the back-office system of record and supervision platform used only by authorized Hexagon and ServiceApp employees. The Portal API integrates with CRM server-to-server using its protected service identity. CRM records and relationships remain authoritative for CRM-owned business entities, but every manager-facing workflow is initiated and completed in the Portal.

Cognito authenticates Portal users only. The Portal API validates the authenticated user and enforces business authorization. The browser never calls Dynamics directly.

## Data ownership and write path

| Data / process | Authoritative owner | Manager workflow |
|---|---|---|
| Communities / management organizations | Dynamics CRM | Create and maintain through Portal forms and workflows; Portal API writes to CRM |
| CRM contacts / residents / owners / managers | Dynamics CRM | Create and maintain through Portal; Portal API writes to CRM |
| Community membership, manager role and access | Dynamics CRM | Provision automatically through Portal onboarding; no CRM login required |
| Buildings / properties / units / addresses | Dynamics CRM | Enter and maintain through Portal; Portal API writes to CRM |
| Cases, announcements, proposals and votes | Dynamics CRM | Manager-facing create/update/read workflows through Portal; API writes to CRM where the CRM process owns the record |
| Common-area inventory, facilities and configuration | Portal operational domain | Full management in Portal |
| Facility availability, schedules, time blocks and calendars | Portal operational domain | Full management in Portal |
| Reservations / bookings and lifecycle | Portal operational domain | Full management in Portal |
| Portal operational audit records | Portal operational domain | Record actor, community, action, target, timestamp and outcome |

PostgreSQL may store Portal operational data, indexes, caches and minimal tenant projections needed for isolation and foreign keys. It must not become an independent shadow CRM for communities, contacts, memberships or business permissions. CRM-backed projections are not authoritative and must be reconciled from CRM.

## Community onboarding requirements

1. A newly authenticated user with zero community memberships enters the normal Portal start page.
2. The Portal presents a complete create-community workflow, not a dead-end message or instruction to contact a CRM administrator.
3. The user enters the community, organization, country, address and responsible manager details through Portal forms.
4. The Portal API validates the request, checks for duplicate communities/contacts, and creates or links the appropriate CRM account and contact records using the protected server-side CRM connection.
5. The API assigns the creator the manager role in CRM and establishes the account/contact relationship required by the existing membership resolver.
6. Only after CRM confirms the records and relationships does the API return success and expose the new community in the user's membership list.
7. The Portal then opens the new community's management workspace. Subsequent logins resolve the same membership from CRM.
8. Failed or partial CRM operations must be handled safely and logged; the Portal must never claim success if CRM did not commit the required records.

## Security requirements

- No manager-facing direct Dynamics CRM access, credentials, connection strings or CRM URLs.
- All CRM reads/writes happen server-side through the Portal API's protected service identity.
- Do not trust browser-supplied roles, CRM record IDs or community IDs as proof of access.
- Enforce authenticated-user ownership and authorization on every onboarding and community operation.
- Prevent duplicate account/contact creation and duplicate onboarding submissions with idempotency and server-side duplicate checks.
- Do not expose internal CRM errors, record IDs beyond what the Portal needs, or service credentials to the browser.
- Record an audit trail for community creation and manager assignment.
- Keep CRM as the authoritative source for CRM-owned entities and memberships; keep calendars, availability, reservations and facility operations in PostgreSQL.

## Implementation guardrails

- Use typed, domain-specific Portal endpoints and Portal forms. Do not expose generic CRM record CRUD.
- Do not ask managers to contact Hexagon/ServiceApp staff to manually create their initial community.
- Do not create a community or membership solely in PostgreSQL.
- Do not make direct browser-to-CRM calls.
- Preserve the existing Premium Blue design system and existing Portal screens.
- Do not expose a create form until the API can persist the full workflow and verify CRM success.
