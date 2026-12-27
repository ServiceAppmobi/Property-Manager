-- Immutable lifecycle history for Portal-owned reservations.
CREATE TABLE IF NOT EXISTS portal_booking_status_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    booking_id uuid NOT NULL,
    previous_status text CHECK (
      previous_status IS NULL OR previous_status IN ('pending','approved','rejected','cancelled','completed')
    ),
    new_status text NOT NULL CHECK (
      new_status IN ('pending','approved','rejected','cancelled','completed')
    ),
    changed_by_sub text NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, booking_id)
      REFERENCES portal_bookings(tenant_id, id) ON DELETE RESTRICT,
    UNIQUE (tenant_id, id)
);

ALTER TABLE portal_booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_booking_status_history FORCE ROW LEVEL SECURITY;
CREATE POLICY portal_booking_status_history_tenant_boundary
ON portal_booking_status_history
USING (tenant_id::text = current_setting('app.tenant_id', true))
WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

CREATE INDEX IF NOT EXISTS ix_portal_booking_history_booking_time
ON portal_booking_status_history (tenant_id, booking_id, changed_at DESC);

-- Runtime history writes are limited to insert/read; no update/delete is granted.
GRANT SELECT, INSERT ON portal_booking_status_history TO portal_app;
