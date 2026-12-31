-- Normalized reservation configuration and resource model.
-- Existing facility_key-based bookings/blocks remain readable and are not rewritten.
-- Apply with the dedicated migration owner after migrations 001-012.

CREATE TABLE IF NOT EXISTS portal_reservation_module_settings (
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    module_key varchar(40) NOT NULL CHECK (module_key IN (
      'pool','gym','ev_charger','guest_parking','spa_sauna',
      'courts_fields','community_hall','grill_garden','coworking','work_room'
    )),
    enabled boolean NOT NULL DEFAULT FALSE,
    time_zone_id varchar(100),
    booking_horizon_days integer NOT NULL DEFAULT 30 CHECK (booking_horizon_days BETWEEN 1 AND 730),
    minimum_lead_time_minutes integer NOT NULL DEFAULT 0 CHECK (minimum_lead_time_minutes BETWEEN 0 AND 525600),
    cancellation_deadline_minutes integer NOT NULL DEFAULT 0 CHECK (cancellation_deadline_minutes BETWEEN 0 AND 525600),
    requires_approval boolean NOT NULL DEFAULT TRUE,
    operating_hours jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(operating_hours) = 'object'),
    policy_version integer NOT NULL DEFAULT 1 CHECK (policy_version > 0),
    updated_by_sub text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, module_key)
);

ALTER TABLE portal_reservation_module_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_reservation_module_settings FORCE ROW LEVEL SECURITY;
CREATE POLICY portal_reservation_module_settings_tenant_boundary
    ON portal_reservation_module_settings
    USING (tenant_id::text = current_setting('app.tenant_id', true))
    WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

CREATE TABLE IF NOT EXISTS portal_reservation_resources (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    module_key varchar(40) NOT NULL,
    name varchar(120) NOT NULL,
    description varchar(2000) NOT NULL DEFAULT '',
    capacity integer NOT NULL DEFAULT 1 CHECK (capacity BETWEEN 1 AND 10000),
    is_exclusive boolean NOT NULL DEFAULT TRUE,
    is_active boolean NOT NULL DEFAULT TRUE,
    slot_duration_minutes integer NOT NULL DEFAULT 60 CHECK (slot_duration_minutes BETWEEN 5 AND 1440),
    maximum_reservation_minutes integer NOT NULL DEFAULT 240 CHECK (maximum_reservation_minutes BETWEEN 5 AND 10080),
    turnover_buffer_minutes integer NOT NULL DEFAULT 0 CHECK (turnover_buffer_minutes BETWEEN 0 AND 1440),
    maximum_party_size integer NOT NULL DEFAULT 1 CHECK (maximum_party_size BETWEEN 1 AND 10000),
    attributes jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(attributes) = 'object'),
    module_options jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(module_options) = 'object'),
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, module_key, name),
    FOREIGN KEY (tenant_id, module_key)
      REFERENCES portal_reservation_module_settings(tenant_id, module_key) ON DELETE RESTRICT
);

ALTER TABLE portal_reservation_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_reservation_resources FORCE ROW LEVEL SECURITY;
CREATE POLICY portal_reservation_resources_tenant_boundary
    ON portal_reservation_resources
    USING (tenant_id::text = current_setting('app.tenant_id', true))
    WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

CREATE INDEX IF NOT EXISTS ix_portal_reservation_resources_tenant_module_active
    ON portal_reservation_resources (tenant_id, module_key, is_active, name);

-- Nullable links preserve all legacy facility_key-based rows without guessing mappings.
ALTER TABLE portal_bookings
    ADD COLUMN IF NOT EXISTS module_key varchar(40),
    ADD COLUMN IF NOT EXISTS resource_id uuid,
    ADD COLUMN IF NOT EXISTS idempotency_key varchar(100);

ALTER TABLE portal_bookings
    ADD CONSTRAINT fk_portal_bookings_reservation_resource
    FOREIGN KEY (tenant_id, resource_id)
    REFERENCES portal_reservation_resources(tenant_id, id)
    ON DELETE RESTRICT;

ALTER TABLE portal_bookings
    ADD CONSTRAINT ck_portal_bookings_module_key
    CHECK (module_key IS NULL OR module_key IN (
      'pool','gym','ev_charger','guest_parking','spa_sauna',
      'courts_fields','community_hall','grill_garden','coworking','work_room'
    ));

CREATE UNIQUE INDEX IF NOT EXISTS ux_portal_bookings_idempotency
    ON portal_bookings (tenant_id, resident_sub, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

ALTER TABLE portal_facility_blocks
    ADD COLUMN IF NOT EXISTS module_key varchar(40),
    ADD COLUMN IF NOT EXISTS resource_id uuid;

ALTER TABLE portal_facility_blocks
    ADD CONSTRAINT fk_portal_facility_blocks_reservation_resource
    FOREIGN KEY (tenant_id, resource_id)
    REFERENCES portal_reservation_resources(tenant_id, id)
    ON DELETE RESTRICT;

ALTER TABLE portal_facility_blocks
    ADD CONSTRAINT ck_portal_facility_blocks_module_key
    CHECK (module_key IS NULL OR module_key IN (
      'pool','gym','ev_charger','guest_parking','spa_sauna',
      'courts_fields','community_hall','grill_garden','coworking','work_room'
    ));

CREATE INDEX IF NOT EXISTS ix_portal_bookings_tenant_module_resource_range
    ON portal_bookings (tenant_id, module_key, resource_id, starts_at, ends_at)
    WHERE resource_id IS NOT NULL AND status IN ('pending','approved');

CREATE INDEX IF NOT EXISTS ix_portal_facility_blocks_tenant_module_resource_range
    ON portal_facility_blocks (tenant_id, module_key, resource_id, starts_at, ends_at)
    WHERE resource_id IS NOT NULL;

GRANT SELECT, INSERT, UPDATE ON portal_reservation_module_settings TO portal_app;
GRANT SELECT, INSERT, UPDATE ON portal_reservation_resources TO portal_app;
GRANT SELECT, INSERT ON portal_bookings TO portal_app;
GRANT UPDATE (module_key, resource_id, idempotency_key) ON portal_bookings TO portal_app;
GRANT SELECT, INSERT ON portal_facility_blocks TO portal_app;
GRANT UPDATE (module_key, resource_id) ON portal_facility_blocks TO portal_app;
