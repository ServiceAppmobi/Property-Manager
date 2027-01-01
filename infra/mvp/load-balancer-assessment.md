# Portal API — Load Balancer reuse assessment

Read-only checks on 2026-12-27. No listener, target group, certificate or DNS record was changed.

## Verified facts

- Existing ALB `eu-mobile-prod-lb` is active and internet-facing in `vpc-80de98e8`.
- HTTPS listener is on port 443 and has an issued ACM certificate covering:
  - `propertiesplatform.com`
  - `*.propertiesplatform.com`
  - `www.propertiesplatform.com`
- The certificate is valid until 2027-06-02.
- The listener also has a separate issued certificate for `api.serviceapp.mobi`.
- The current explicit HTTPS host rule is `api.serviceapp.mobi` → `serviceapp-net10-api-ip`; the default action forwards to the existing target group.
- Existing Route 53 hosted zone `propertiesplatform.com` is present. It already contains mobile API aliases to this ALB, but no `portal-api.propertiesplatform.com` record was found.
- The ALB security group allows public inbound HTTP/80 and HTTPS/443. It must remain unchanged for this Portal workstream.
- The ALB currently has two healthy target groups: an EC2/instance target group and the mobile API IP target group.

## Result

**Safe reuse is feasible, but not yet activated.**

Use `portal-api.propertiesplatform.com` as a dedicated Portal API host. The existing wildcard certificate covers this hostname. The Portal service must receive traffic through its own target group and its own host-header listener rule.

## Required change set — only after the Portal task is healthy

1. Create a new ALB target group in `vpc-80de98e8`, target type `ip`, using the actual container port and verified health endpoint from the recovered application source.
2. Create a listener rule on the existing HTTPS/443 listener with condition `Host: portal-api.propertiesplatform.com`, forwarding only to the new Portal target group.
3. Do not edit the existing `api.serviceapp.mobi` rule.
4. Do not edit HTTP/80 rules or either listener's default action.
5. Do not change the ALB security group, certificate attachment, or existing target groups.
6. Verify the new target is healthy and test the Portal hostname before creating or enabling public DNS.
7. Add a Route 53 alias for `portal-api.propertiesplatform.com` to this ALB only at the production release gate.

## Rollback

- Remove/disable only the Portal host-header rule.
- Remove the Portal DNS alias if it has been created.
- Leave all existing listeners, default actions, certificates, mobile rules and target groups untouched.

## Open dependency

The application source must be recovered before selecting the target-group port, health-check path, container health check, and task-definition environment. Do not guess these values.
