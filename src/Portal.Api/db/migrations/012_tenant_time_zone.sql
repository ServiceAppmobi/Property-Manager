-- Community-local time zone is configured per tenant; NULL means not configured yet.
-- Never infer a time zone from country_code: Brazil and Mexico each span several zones.
ALTER TABLE portal_tenants
    ADD COLUMN IF NOT EXISTS time_zone text;

COMMENT ON COLUMN portal_tenants.time_zone IS
    'IANA time-zone identifier selected for this community; NULL until explicitly configured.';

GRANT UPDATE (time_zone) ON portal_tenants TO portal_app;
