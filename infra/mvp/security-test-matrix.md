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
| Database RLS | CI PostgreSQL synthetic tenant A/B test | Tenant A cannot read tenant B; missing context returns zero rows; forged cross-tenant insert is rejected |
| Database RLS | Transaction-local context after commit | No tenant context remains for the next pooled-connection request |
| Database RLS | Query tenant B rows under tenant A context | Zero rows |
| Database RLS | Reused pooled connection after tenant A request | Tenant context cleared; no A context leaks to next request |
| Database RLS | Runtime DB role attempts to disable/bypass RLS | Permission denied |
| Authorization | Resident attempts manager-only action | 403 |
| Case privacy | Resident requests case list | Only cases created by that resident are returned |
| Case privacy | Accountant or security requests case list | Only cases created by that user are returned |
| Case privacy | Manager or board requests case list | All cases in the active tenant are returned; no other tenant's cases |
| Case privacy | Resident attempts to infer another resident's case by changing tenant header | Membership and tenant RLS still apply; no cross-tenant case data |
| Authorization | Read-only auditor attempts write | 403 and DB permission denied |
| Proposals | Resident submits proposal to own tenant | Created; visible only to members of that tenant |
| Proposals | User submits proposal while selecting a tenant without membership | 403; no row inserted |
| Bookings | Two users request overlapping time for same facility | Only first valid reservation request is accepted; second receives conflict |
| Bookings | Booking overlaps a facility closure | 409; no booking inserted |
| Bookings | Resident lists bookings | Only their own bookings |
| Bookings | Security/manager lists bookings | Only bookings in the active tenant |
| Voting | Resident casts ballot for an open poll | One ballot inserted |
| Voting | Same user submits second ballot for same poll | 409; original ballot unchanged |
| Voting | Ballot references option from another poll or tenant | Rejected; no ballot inserted |
| Voting | Poll is draft/closed/outside its voting window | Ballot rejected |
| Announcements | Resident attempts to publish announcement | 403; no row inserted |
| Announcements | Board/manager publishes announcement | Visible only in own tenant after publication |
| Facility blocks | Security/manager creates a future closure | Created only in active tenant |
| Facility blocks | Closure overlaps a pending/approved booking | 409; no closure inserted |
| Facility blocks | Closure overlaps another closure | 409; no duplicate overlapping closure inserted |
| Facility blocks | Booking and closure requests race for the same facility/time | Shared transaction advisory lock serializes both paths; at most one succeeds |
| Facility blocks | Resident attempts to create closure | 403; no row inserted |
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
