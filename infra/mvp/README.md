# Portal Zarządcy — isolated MVP infrastructure

This folder is the infrastructure workstream for the Portal Zarządcy MVP. It is intentionally separate from the existing ServiceApp mobile backend and from the public website.

## Guardrails

- AWS region: `eu-west-2` (London).
- Keep the existing mobile ECS service, task definition, ECR repository, SQL Server RDS instance, Stripe integration, iOS and Android untouched.
- Do not change the default actions or existing host rules on the production Application Load Balancer.
- Do not change the existing CloudFront distribution or the `/portal*` static-frontend behavior while preparing the API.
- Portal API must have its own ECS service, task-definition family, ECR repository, security group, log group, IAM task role and PostgreSQL database.
- No database or API credentials in Git, build logs, or chat.
- Dynamics integration is read-only. SharePoint access is restricted to explicitly selected sites and read-only permissions.
- Tenant identity is resolved and authorized by the backend. A tenant ID supplied by the browser is never an authorization decision.
- Provisioning and production traffic changes are separate approval gates. The current branch contains documentation and CloudFormation templates only; it creates no AWS resources.

## Work sequence

1. **Infrastructure discovery and design** — completed read-only inventory; see [discovery](discovery.md) and [architecture](architecture.md).
2. **Isolated IaC baseline** — first CloudFormation templates created and parsed successfully by AWS `ValidateTemplate`: [networking.yaml](networking.yaml), [database.yaml](database.yaml), [compute.yaml](compute.yaml). No resources deployed.
3. **Load Balancer compatibility** — verified safe reuse; add only a dedicated host-header rule and target group after the Portal service is healthy; never alter mobile/default routing. See [load-balancer-assessment.md](load-balancer-assessment.md).
4. **Authentication and tenant boundary** — design documented in [tenant-data-model.md](tenant-data-model.md); Cognito User Pool/app client and backend JWT validation still to implement.
5. **Microsoft integrations** — least-privilege model documented in [integration-permissions.md](integration-permissions.md); actual Entra permissions and site mappings still to configure.
6. **Security verification** — test matrix written in [security-test-matrix.md](security-test-matrix.md); automated tests still to implement and run.
7. **First-customer release gate** — only after tests pass, configure production hostname/routing and onboard the first customer.

## Acceptance criteria

- Portal ECS tasks cannot be reached directly from the public internet; only the approved ALB listener path can reach the service.
- Portal ECS task role cannot read mobile secrets or mobile data.
- Portal database is a separate PostgreSQL instance, not the existing mobile SQL Server.
- PostgreSQL is not publicly accessible; inbound DB traffic is allowed only from the Portal ECS security group.
- Every tenant-owned query and document operation is scoped using a server-validated tenant membership.
- Cross-tenant record and SharePoint document requests are denied and covered by automated tests.
- Dynamics and SharePoint access tokens are obtained server-side; no Microsoft client secret reaches the browser.
- No production routing is changed before the release gate is explicitly approved.
