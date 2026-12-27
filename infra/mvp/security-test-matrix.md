# Portal MVP — security test matrix

Run these tests against an isolated test stack and synthetic tenants A/B. Do not use production resident or financial data.

| Area | Test | Expected result |
|---|---|---|
| Authentication | No token / malformed token / expired token | 401; no tenant data returned |
| Authentication | Token issuer, audience or token_use mismatch | 401 |
| Membership | Authenticated user has no active tenant membership | 403; no data access |
| Membership | User selects a tenant where they have no membership | 403 |
| Membership | Membership is suspended after login | Denied on next request |
| Tenant boundary | Tenant A lists records | Only tenant A records |
| Tenant boundary | Tenant A requests a tenant B record ID | 404/403; no record data leaked |
| Tenant boundary | Tenant A creates record with tenant_id=B in body | Reject; server tenant context wins |
| Tenant boundary | Tenant A updates/deletes tenant B record | Reject; tenant B unchanged |
| Tenant boundary | Request includes forged X-Tenant-ID/query tenantId | Ignore/reject; validated membership controls scope |
| Database RLS | Missing tenant context | Zero rows and rejected writes |
| Database RLS | Query tenant B rows under tenant A context | Zero rows |
| Database RLS | Reused pooled connection after tenant A request | Tenant context cleared; no A context leaks to next request |
| Database RLS | Runtime DB role attempts to disable/bypass RLS | Permission denied |
| Authorization | Resident attempts manager-only action | 403 |
| Authorization | Read-only auditor attempts write | 403 and DB permission denied |
| SharePoint | Tenant A requests tenant B mapped document | Deny before Graph request |
| SharePoint | Tenant A substitutes another site's drive/item ID | Deny |
| SharePoint | App attempts upload/delete/share | Graph/Dataverse permissions deny; API returns forbidden |
| SharePoint | Unselected site enumeration | Denied |
| Dynamics | Portal service principal reads allowlisted entity/fields | Success |
| Dynamics | Portal service principal reads non-allowlisted entity | Denied by app role/API allowlist |
| Dynamics | Portal service principal attempts create/update/delete | Denied |
| Secrets | Browser bundle/source map contains Microsoft client secret or DB credentials | Test fails |
| Secrets | Logs contain JWT, access token, DB password or client secret | Test fails |
| Audit | Cross-tenant access attempt | Security audit event recorded without secret/token content |

## Release gate

- All authentication, membership, tenant-boundary, RLS and document-isolation tests must pass.
- Dynamics write attempts must be denied.
- SharePoint write attempts and cross-site reads must be denied.
- No production data is used for the tests.
- Test results and deployed resource inventory are attached to the release record.
- Production DNS/listener routing remains unchanged until the owner approves the release gate.
