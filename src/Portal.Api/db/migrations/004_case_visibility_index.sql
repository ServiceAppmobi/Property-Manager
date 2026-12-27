-- Add an index for the privacy-filtered resident case list.
-- Apply with the migration/owner identity after migrations 001–003.
CREATE INDEX IF NOT EXISTS ix_portal_cases_tenant_creator_created
    ON portal_cases (tenant_id, created_by_sub, created_at DESC);
