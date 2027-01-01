# Portal MVP — verified AWS discovery

Read-only AWS inventory performed on 2026-12-27 in `eu-west-2`. No AWS resource was created or modified.

## Existing entry points

### Application Load Balancer

- ALB: `eu-mobile-prod-lb`
- ARN: `arn:aws:elasticloadbalancing:eu-west-2:214205820001:loadbalancer/app/eu-mobile-prod-lb/747c452f0f681ab5`
- VPC: `vpc-80de98e8`
- Scheme: internet-facing
- Listeners: HTTP/80 and HTTPS/443.
- HTTPS certificate: `propertiesplatform.com`, `*.propertiesplatform.com`, `www.propertiesplatform.com` (issued).
- Existing explicit host rule: `api.serviceapp.mobi` → `serviceapp-net10-api-ip`.
- Default listener action forwards to the existing mobile/legacy target group.

**Conclusion:** Reuse is technically feasible for a new hostname under `propertiesplatform.com`, for example `portal-api.propertiesplatform.com`, because the existing wildcard certificate covers it. The implementation must add a separate IP target group and a higher-priority host-header rule only. Do not edit the existing `api.serviceapp.mobi` rule or either listener's default action. Confirm DNS ownership and target-group health before routing.

### Existing CloudFront

- Distribution: `E2365677UZXRGS`
- Aliases: `serviceapp.mobi`, `www.serviceapp.mobi`.
- Existing `/portal*` behavior points to the S3 website origin `console-eu.serviceapp.mobi` with origin path `/portal-amplify`.
- Existing `/api/*` and `/health` behaviors point to a Lightsail origin.

**Conclusion:** Preserve this distribution and all current behaviors. Portal API routing should use the dedicated ALB hostname, not a change to the website's `/api/*` behavior.

## Existing ECS and ECR

- ECS cluster: `default`, ACTIVE.
- It currently contains one active Fargate service: `serviceapp-net10-mobile-api-parallel`.
- Mobile task definition: `serviceapp-net10-mobile-api:39`.
- Mobile task uses ECR repository `serviceapp-mobile-api`.
- Only one ECR repository was returned by the account inventory: `serviceapp-mobile-api`.

**Conclusion:** Create a new Portal ECR repository, a new task-definition family, separate task/execution roles, separate log group, separate security group and a new ECS service. Do not update or scale the mobile service and do not reuse its task definition or task role.

## VPC and networking

- VPC: `vpc-80de98e8` (`172.31.0.0/16`, default VPC).
- Four subnets were returned in eu-west-2a/b/c/d. All have public-IP-on-launch enabled.
- Main route table has a default route to an Internet Gateway.
- No NAT Gateway was found.
- The current mobile ECS service uses public subnets and `assignPublicIp=ENABLED`.

**Design implication:** The existing VPC does not currently provide private-subnet/NAT egress for Fargate. A secure Portal task needs an explicit egress design for Microsoft Graph (Dynamics and SharePoint). The MVP must not silently place tasks in public subnets with unrestricted ingress. Preferred design is private task/database subnets with controlled outbound access; if the MVP reuses the current VPC, the required subnet/egress components and cost must be reviewed before deployment.

## Database

- No PostgreSQL RDS instance was returned.
- Existing RDS is `izarzadcaprod2`, SQL Server Express, and is the mobile database. It is explicitly out of scope.
- Portal needs a new, separately named RDS PostgreSQL instance and DB subnet group.
- Target posture: `PubliclyAccessible=false`, storage encryption enabled, deletion protection enabled for production, backups enabled, dedicated DB security group allowing PostgreSQL only from the Portal task security group.

## Authentication

- `ListUserPools` returned zero Cognito User Pools in `eu-west-2`.
- Portal therefore needs its own authentication configuration (unless an explicitly approved existing identity provider is later selected).
- Browser clients must be public Cognito clients without a client secret; use Authorization Code + PKCE.
- Backend validates JWT signature, issuer, audience/client ID, token use and expiry.

## Security notes from inventory

- Existing mobile RDS security group allows SQL Server only from the EC2 and mobile ECS security groups.
- Other legacy security groups exist in the VPC, including groups with broad inbound SQL Server rules. They must not be reused for Portal resources.
- No existing Microsoft app credentials or secret values were read during this inventory.

## Not verified yet

- Exact ownership and DNS record state for `portal-api.propertiesplatform.com`.
- Whether the wildcard certificate is attached as the default or an additional certificate to the existing HTTPS listener (the listener currently reports the propertiesplatform certificate).
- Whether the S3 portal frontend is currently the authoritative source or an older mirror; this is a frontend/source-code audit item.
- Microsoft Entra app registration, Dynamics environment URL, required entities/columns, SharePoint site IDs and approved document libraries.
- PostgreSQL engine version/instance class/storage sizing and backup RPO/RTO.
- Application container build context, runtime port, health endpoint and required environment variables; derive these from the recovered source before defining the production task definition.
