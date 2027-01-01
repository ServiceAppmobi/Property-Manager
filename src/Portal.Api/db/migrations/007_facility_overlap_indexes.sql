-- Support tenant/facility/time overlap checks used by booking and closure APIs.
CREATE INDEX IF NOT EXISTS ix_portal_bookings_active_facility_range
    ON portal_bookings (tenant_id, facility_key, starts_at, ends_at)
    WHERE status IN ('pending', 'approved');

CREATE INDEX IF NOT EXISTS ix_portal_facility_blocks_facility_range
    ON portal_facility_blocks (tenant_id, facility_key, starts_at, ends_at);
