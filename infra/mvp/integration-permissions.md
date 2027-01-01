# Portal MVP — Dynamics and SharePoint integration permission model

## Current discovery status

No Dynamics/Dataverse credentials or metadata have been accessed or changed. The actual environment URL, table logical names, columns, relationships, business processes and security roles remain unverified. Do not invent these values or create an app registration until the authorized CRM owner supplies access and approves the scope.

## Dynamics 365 / Dataverse

Dynamics is the authoritative source for existing business entities and processes, including communities, properties, units, contacts, memberships/access, cases and case lifecycle where configured.

Target integration:

- Use a dedicated Entra application identity and Dataverse application user, subject to the existing tenant's security policy.
- Assign a custom Dataverse security role with only the minimum required privileges for verified Portal operations.
- Discover actual table logical names, columns, relationships, choice values, ownership and record-level security before implementation.
- Start with read-only privileges for the exact required tables and columns.
- Grant Create/Write or command privileges only when a specific Portal action is mapped to an existing CRM operation and explicitly approved.
- Do not grant broad Delete, Assign, Share, Append or Append To privileges by default. If a verified relationship operation requires one, document the exact operation and scope before requesting it.
- Reuse existing plugins, workflows, Power Automate flows, queues, SLAs, approvals and audit history. Do not implement a competing Portal-local status machine.
- Enforce record/community authorization before every request. Dataverse security remains an additional enforcement layer, not a substitute for Portal authorization.
- Keep credentials/certificate references server-side in an approved secret store. Never expose them to the browser, source control or logs.
- Test both allowed operations and explicit denial of all unapproved writes.

## SharePoint / Microsoft Graph

SharePoint is the authoritative document repository; existing CRM-to-document relationships and the current site/library structure must be reused.

- Discover the current sites, libraries, folders, content types and CRM document links before creating any new structure.
- Prefer Microsoft Graph application permission `Sites.Selected`.
- Grant only read access to explicitly approved sites. Do not request tenant-wide `Sites.Read.All` or write access as a shortcut.
- Maintain a server-side mapping from an authorized CRM record/document relationship to the permitted SharePoint resource.
- Authorize the CRM record and user's community/property scope before requesting a document.
- Never trust browser-supplied drive/item IDs without resolving them through the authorized CRM relationship.
- Do not return Graph application tokens or secrets to the browser.
- Log minimal access metadata (actor, CRM record reference, site/library reference, outcome and correlation ID), not file contents or tokens.

## Negative tests

- Unmapped user or user without CRM record access is denied.
- User from community A cannot read a CRM record or SharePoint document belonging to community B.
- Substituting a drive/item ID from another community is denied before Graph fetch.
- App identity cannot read an unselected SharePoint site.
- Upload, delete, rename, share or other document writes are denied unless separately mapped and approved.
- Unapproved Dataverse writes are denied.
- CRM access revocation is reflected within the documented authorization-cache window.
- A missing CRM-to-SharePoint relationship does not trigger broad site/library enumeration.

## Inputs required before implementation

- Authorized Entra tenant and Dynamics environment URL.
- Existing app-registration owner and approved authentication method.
- Dataverse table/column/relationship metadata export.
- Existing CRM roles, teams, business units, workflows, plugins, queues and SLAs relevant to Portal modules.
- Verified Cognito-subject-to-CRM-identity mapping method.
- Exact SharePoint site/library structure and CRM document relationships.
- Named business owner approval for each non-read-only operation.
- Secret/certificate lifecycle owner and rotation procedure.
