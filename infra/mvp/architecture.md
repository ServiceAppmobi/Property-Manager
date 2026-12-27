# Portal Zarządcy — MVP architecture

## Target shape

```text
Browser
  |
  | HTTPS, Cognito Authorization Code + PKCE
  v
Existing CloudFront /portal* static frontend (unchanged)
  |
  | HTTPS to portal-api.propertiesplatform.com
  v
Existing ALB HTTPS listener (new host rule only; default/mobile rules unchanged)
  |
  v
Portal target group (IP targets)
  |
  v
Dedicated Portal ECS Fargate service
  |-- Portal task role (least privilege)
  |-- CloudWatch log group
  |-- Secrets Manager references (no plaintext credentials)
  |-- Tenant resolver + authorization middleware
  |-- Dynamics read-only adapter
  |-- SharePoint read-only document adapter
  |
  v
Dedicated RDS PostgreSQL (not mobile SQL Server)
```

## Isolation boundaries

### Compute

- Separate ECR repository with immutable image tags and image scanning.
- Separate ECS task-definition family and ECS service.
- Separate task role and execution role; execution role pulls only the Portal image and retrieves only explicitly named Portal secrets.
- Separate task security group. Inbound application port only from the existing ALB security group. Do not expose the container port to public CIDRs.
- Separate CloudWatch log group with retention and encryption selected before production.
- Deployment circuit breaker and rollback enabled.

### Network

The current VPC is the default VPC and has no NAT Gateway or private subnets. The service must not inherit the mobile service's network assumptions.

Before provisioning, choose and document one of:
1. Private Portal task and DB subnets plus controlled outbound egress (NAT or a suitable egress proxy) for Microsoft Graph; or
2. A constrained MVP network pattern using the existing VPC, with a dedicated task security group, public IP assignment only if necessary for outbound Graph access, strict ALB-only inbound, and a non-public DB.

Option 1 is the preferred production posture. Do not change the existing ALB's VPC, listeners, default actions, or mobile target groups.

### Database

- New RDS PostgreSQL instance, DB subnet group, parameter group only if needed, and dedicated security group.
- No public accessibility.
- Encryption at rest and TLS in transit.
- Application DB user is not the master user; use a restricted runtime role.
- Schema migrations run separately from the web task startup.
- Tenant-owned tables include a non-null tenant key and supporting indexes.
- Use PostgreSQL Row-Level Security as defense in depth, with transaction-scoped tenant context; the API still enforces tenant membership and authorization.
- Automated tests must prove that missing tenant context fails closed and one tenant cannot read/write another tenant's rows.

### Authentication and tenant resolution

- Dedicated Cognito User Pool and public SPA app client (no client secret).
- Authorization Code Grant with PKCE.
- The backend validates JWT signature/JWKS, issuer, audience/client ID, token_use and expiry.
- Tenant membership is stored server-side. The resolver maps the authenticated subject to one or more authorized tenant memberships.
- The client may select among memberships only after the backend confirms membership.
- Never authorize using a browser-provided `tenantId`, URL parameter, header, or local storage value alone.
- Roles are tenant-scoped (e.g. owner, administrator, manager, resident, auditor); a global platform-support role, if later required, must be separately controlled and audited.

### Microsoft integrations

**Dynamics 365 / Dataverse**
- Server-to-server Entra application identity.
- Grant only the required application permission(s) and Dataverse security role.
- Read-only scope: query/list/read only; no create, update, delete, assign, share or action privileges.
- Store tenant/client credentials in Secrets Manager and rotate them through an approved process.
- Keep environment URL, entity allowlist and column allowlist in non-secret configuration.

**SharePoint / Microsoft Graph**
- Prefer `Sites.Selected` application permission.
- Grant the application read access only to the explicitly approved site(s); do not use tenant-wide `Sites.Read.All` unless a documented requirement makes selected-site access impossible and the owner separately approves it.
- Restrict document libraries/folders in the application allowlist.
- Authorize every document request against the tenant-to-site/library mapping held server-side.
- Do not return broad Graph drive IDs or access tokens to the browser.

## Deployment gates

1. Source recovered and build context confirmed.
2. Infrastructure template validated; no production resource changes.
3. Isolated resources created in a controlled test phase.
4. ECS task healthy through a non-production target group/hostname.
5. PostgreSQL connectivity and migration tests pass.
6. Cognito sign-in, token validation and tenant membership tests pass.
7. Dynamics read-only tests pass (write attempts are denied).
8. SharePoint selected-site read tests pass; cross-site and cross-tenant document requests are denied.
9. Security review and rollback plan approved.
10. Only then add/enable the production hostname rule and onboard first customers.

## Explicitly out of scope

- Mobile ServiceApp ECS service, task definition, ECR repository, SQL Server database and mobile API routes.
- iOS, Android, PIX, Stripe and existing mobile payment flows.
- Existing CloudFront distribution changes, public website changes and the existing `/portal*` frontend behavior.
- Any write access to Dynamics or SharePoint.
