-- Run after creating the login/credential for the Portal runtime identity.
-- The role must be a non-owner, non-superuser role without BYPASSRLS.
-- Keep the credential in AWS Secrets Manager; never commit it here.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portal_app') THEN
    RAISE EXCEPTION 'Create the portal_app runtime role using the approved credential/IAM procedure before applying grants.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'portal_app' AND (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
  ) THEN
    RAISE EXCEPTION 'portal_app must not be superuser, BYPASSRLS, CREATEROLE, or CREATEDB.';
  END IF;
END $$;

-- Grant CONNECT on the selected database separately by its exact database name.
-- Execute GRANT CONNECT on the named database as a DBA.
GRANT USAGE ON SCHEMA public TO portal_app;

-- First implemented API slice only.
GRANT SELECT ON portal_user_tenant_memberships, portal_tenants TO portal_app;
GRANT SELECT, INSERT ON portal_cases TO portal_app;
GRANT SELECT, INSERT ON portal_announcements TO portal_app;
GRANT SELECT, INSERT ON portal_proposals TO portal_app;
GRANT SELECT, INSERT, UPDATE ON portal_bookings TO portal_app;
GRANT SELECT, INSERT ON portal_booking_status_history TO portal_app;
GRANT SELECT, INSERT ON portal_facility_blocks TO portal_app;
GRANT SELECT ON portal_votes, portal_vote_options TO portal_app;
GRANT SELECT, INSERT ON portal_vote_ballots TO portal_app;

-- No write privileges on votes, vote options, account settings, messages, or
-- videoconferences. Booking and facility-block inserts are explicitly granted
-- above because those request workflows are implemented. Tenant administration
-- remains migration-owner only.
