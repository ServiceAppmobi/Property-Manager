# Portal MVP — Microsoft integration permission model

No Microsoft credentials were read or changed. No app registration or Graph permission was created.

## Dynamics 365 / Dataverse

Use a dedicated Entra application identity for the Portal backend and a Dataverse application user. Assign a custom Dataverse security role with only the required Read privileges for the exact entities/columns needed by the Portal.

- Explicitly allowlist required Dataverse tables and columns.
- Grant no Create, Write, Delete, Assign, Share, Append or Append To privileges.
- Restrict Read depth to the narrowest applicable business unit/record scope.
- Keep tenant-to-Dynamics record mappings in the Portal database.
- Apply tenant authorization in the Portal API before issuing a Dataverse read.
- Store the client secret/certificate reference in AWS Secrets Manager; never expose it to the browser or logs.
- Test that Dataverse write operations are denied for the Portal app identity.

The required Dataverse environment URL, table list, field list and tenant mapping are still inputs to collect from the existing CRM design.

## SharePoint / Microsoft Graph

Use a dedicated Entra application identity for the Portal backend.

- Prefer Microsoft Graph application permission `Sites.Selected`.
- Grant the application the `read` role only on the exact approved SharePoint site(s).
- Do not grant tenant-wide `Sites.Read.All` or write permissions as a shortcut.
- Maintain a server-side mapping from Portal tenant and document category to approved SharePoint site, drive and library.
- The backend checks the tenant membership and mapping before requesting a document.
- The browser receives only a short-lived, authorized file response or a controlled download link; it never receives the Graph app secret or application access token.
- Log document metadata access (actor, tenant, site/library, document ID, outcome) without logging file contents or tokens.

## Negative tests

- A tenant A user requests a document mapped only to tenant B: deny.
- A user substitutes a SharePoint drive/item ID from another tenant: deny before Graph fetch.
- An app permission is removed or site selection revoked: fail closed.
- The backend is asked to upload, delete, rename or share a file: deny.
- A tenant with no approved site mapping cannot enumerate SharePoint sites.
- The app identity cannot access an unselected site.

## Dependencies

- Microsoft Entra tenant ID and app registration owner.
- Dynamics environment URL, Dataverse application user and custom read-only security role.
- Exact SharePoint site URLs/IDs and document libraries approved for each Portal tenant.
- Approved data fields and document categories.
- Secret/certificate lifecycle owner and rotation procedure.
