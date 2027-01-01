# Portal module-to-Dynamics mapping register

Status: awaiting authorized CRM metadata discovery. Do not fill logical names, fields, option values, workflow names or privileges from assumptions.

## Evidence required

Record the Dataverse environment URL and export/source of metadata, the date inspected, and the CRM owner who confirmed it. Include table logical names (not display labels), column logical names and types, lookup targets, relationship cardinality, choice integer values/labels, state/status transitions, ownership/security scope, and applicable plugins, Power Automate flows, queues, SLAs and audit behavior.

## Module mapping

| Portal module / action | Existing CRM table(s) and logical names | Fields / relationships | Existing command or workflow | CRM permissions / record scope | SharePoint relation | Classification |
|---|---|---|---|---|---|---|
| Sign-in and identity resolution | TBD | TBD | TBD | TBD | N/A | CRM identity mapping |
| Community / management dashboard | TBD | TBD | TBD | TBD | TBD | CRM read |
| Buildings / properties / units | TBD | TBD | TBD | TBD | TBD | CRM read |
| Residents / owners / contacts | TBD | TBD | TBD | TBD | TBD | CRM read |
| Cases: list and details | TBD | TBD | TBD | TBD | TBD | CRM read |
| Cases: create / update / assign / close | TBD | TBD | TBD | TBD | TBD | CRM command; verify existing process |
| Announcements / notices | TBD | TBD | TBD | TBD | TBD | CRM or existing content process; verify |
| Proposals / resolutions | TBD | TBD | TBD | TBD | TBD | CRM or Portal-native; verify |
| Votes / ballots | TBD | TBD | TBD | TBD | TBD | Classify with the relevant community process; do not assume Portal-native |
| Common-area management / reservations / closures | N/A unless CRM relationship is required | Portal operational fields TBD | Portal reservation workflow | CRM-derived community/user permissions | N/A unless a CRM-linked document exists | Portal-native PostgreSQL |
| Account / financial settings | TBD | TBD | TBD | TBD | TBD | CRM read/command; payment scope separately approved |
| Messages / communication history | TBD | TBD | TBD | TBD | TBD | CRM read/command; reuse existing history |
| Video conferences | TBD | TBD | TBD | TBD | TBD | Verify existing provider/process |
| Resident documents and attachments | Dynamics record/table TBD | CRM document metadata and relationships TBD | Existing CRM document process TBD | CRM record permissions | Existing SharePoint location linked from CRM | CRM-managed process; SharePoint file access |

## Per-operation approval checklist

For every write or state-changing action, record:
- [ ] Existing CRM operation identified and confirmed by CRM owner.
- [ ] Existing business rules, plugins, flows, queues, SLAs and audit behavior documented.
- [ ] Exact Dataverse privilege and record scope documented.
- [ ] No competing Portal-local status machine or duplicate business record.
- [ ] Negative tests cover unauthorized users, cross-community IDs and revoked access.
- [ ] Named owner approves the operation.

## Portal PostgreSQL eligibility

A proposed PostgreSQL table is eligible only when all are true:
1. CRM owner confirms no existing CRM entity/process owns the data or lifecycle.
2. The data is operationally native to Portal, not a copy of CRM master data.
3. Community scope is derived from CRM authorization on each request.
4. RLS and cross-community tests are implemented.
5. Retention, audit, backup and deletion behavior are documented.

If any item is unknown, classification remains **TBD — do not implement**.
