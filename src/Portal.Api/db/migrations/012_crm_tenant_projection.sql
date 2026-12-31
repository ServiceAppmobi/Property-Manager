-- CRM is the source of truth for tenant identity and membership.
-- portal_tenants is only a minimal operational FK/RLS projection keyed by the CRM account GUID.
-- The legacy portal_user_tenant_memberships table is retained for data safety but is no longer read.
GRANT INSERT (id, name, country_code) ON portal_tenants TO portal_app;
GRANT UPDATE (name, country_code) ON portal_tenants TO portal_app;
