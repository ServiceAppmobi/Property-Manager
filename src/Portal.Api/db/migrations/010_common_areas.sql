-- Portal-owned common areas and facilities.
-- Apply after migrations 001-009 with the dedicated migration owner.

CREATE TABLE IF NOT EXISTS portal_common_areas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    name varchar(120) NOT NULL,
    description varchar(2000) NOT NULL DEFAULT '',
    capacity integer CHECK (capacity IS NULL OR capacity BETWEEN 1 AND 10000),
    require_approval boolean NOT NULL DEFAULT TRUE,
    is_active boolean NOT NULL DEFAULT TRUE,
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, name)
);

ALTER TABLE portal_common_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_common_areas FORCE ROW LEVEL SECURITY;
CREATE POLICY portal_common_areas_tenant_boundary
    ON portal_common_areas
    USING (tenant_id::text = current_setting('app.tenant_id', true))
    WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

CREATE INDEX IF NOT EXISTS ix_portal_common_areas_tenant_active_name
    ON portal_common_areas (tenant_id, is_active, name);
CREATE UNIQUE INDEX IF NOT EXISTS ux_portal_common_areas_tenant_name_ci
    ON portal_common_areas (tenant_id, lower(name));

-- Only the runtime operations used by the typed common-area API are granted.
GRANT SELECT, INSERT, UPDATE, DELETE ON portal_common_areas TO portal_app;
-- Reservation approval/cancellation updates the Portal-owned booking lifecycle.
GRANT UPDATE ON portal_bookings TO portal_app;
GRANT DELETE ON portal_facility_blocks TO portal_app;
