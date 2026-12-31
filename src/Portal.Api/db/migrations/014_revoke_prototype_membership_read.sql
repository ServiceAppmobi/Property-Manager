-- Runtime authorization is resolved from Dynamics CRM on every request.
-- Retain prototype membership rows and schema for audit/rollback safety, but prevent
-- the Portal runtime identity from reading them.
REVOKE SELECT ON portal_user_tenant_memberships FROM portal_app;
