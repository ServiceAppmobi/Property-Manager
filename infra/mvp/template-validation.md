# Portal MVP infrastructure template validation

Validated against AWS CloudFormation in `eu-west-2` on 2026-12-27 using the service `ValidateTemplate` API. These checks parse the templates and identify template-level validation issues; they do not create or modify resources.

| Template | Result | Notes |
|---|---|---|
| `networking.yaml` | PASS | 9 parameters; separate private subnets, per-AZ NAT, task/DB security groups and DB subnet group. Application port is deliberately required and has no default. |
| `database.yaml` | PASS | 8 parameters; PostgreSQL 18.3, `db.t4g.micro` default, gp3 storage, encryption, managed master password, private-only access, backup retention and deletion protection. |
| `compute.yaml` | PASS | 4 parameters; immutable ECR, image scan on push, dedicated IAM roles/log group, Fargate task definition and IP target group used by the separate Portal API ALB. ECS service is deployed by the Portal API workflow. |

## Verified account compatibility

- PostgreSQL engine version `18.3` is the current default engine version returned by RDS in `eu-west-2`.
- `db.t4g.micro`, `db.t4g.small` and `db.t4g.medium` are orderable for PostgreSQL 18.3 with gp3 in `eu-west-2`.
- The selected private subnet CIDRs `172.31.64.0/20` and `172.31.80.0/20` do not overlap the four existing VPC subnets discovered in the account.
- The existing ALB security group is referenced only; no rule on it is changed.

## Validation limitations

- `cfn-lint` and `cfn-guard` are not installed in the current working environment. They were not installed or downloaded.
- AWS `ValidateTemplate` does not replace full resource-property linting or security-policy evaluation.
- The original template validation was read-only on 27 December 2026. The owner subsequently approved deployment on 31 December 2026. The `portal-premium-blue-network`, `portal-premium-blue-database`, `portal-premium-blue-auth` and `portal-premium-blue-api-compute` stacks are now deployed; the dedicated ALB, DNS alias, ECS cluster/service and GitHub deploy role are also live. The API target group health check is `/health/ready` and is healthy.
- Before deployment, run the approved local CloudFormation validator and cfn-guard, then perform account-aware pre-deployment checks.

## Deployment blockers

- Recover a complete Portal API build context and confirm the actual container image, port and unauthenticated health-check path.
- Confirm the Portal API's DB schema/migrations and provision a non-master application DB role.
- Finalize the Cognito sign-in attributes and callback URLs before creating the user pool.
- Obtain the approved Entra/Dynamics environment and SharePoint site/library mappings.
- Confirm the intended MVP NAT availability/cost posture before creating two NAT Gateways.

## Production gate

The database template defaults to single-AZ for isolated MVP validation. Multi-AZ is supported by the selected RDS class, but the first-customer release must explicitly review HA, backup recovery, monitoring, connection limits and RTO/RPO. Do not treat the current template validation as production readiness.
