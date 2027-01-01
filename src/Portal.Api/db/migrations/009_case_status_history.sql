-- Auditable tenant-scoped history for case status transitions.
CREATE TABLE IF NOT EXISTS portal_case_status_history (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    case_id uuid NOT NULL,
    previous_status text NOT NULL CHECK (previous_status IN ('open','in_progress','resolved','closed')),
    new_status text NOT NULL CHECK (new_status IN ('open','in_progress','resolved','closed')),
    changed_by_sub text NOT NULL,
    changed_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, case_id)
      REFERENCES portal_cases (tenant_id, id) ON DELETE CASCADE
);

ALTER TABLE portal_case_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_case_status_history FORCE ROW LEVEL SECURITY;
CREATE POLICY case_status_history_tenant_boundary ON portal_case_status_history
    USING (tenant_id::text = current_setting('app.tenant_id', true))
    WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

CREATE INDEX IF NOT EXISTS ix_portal_case_status_history_case_time
    ON portal_case_status_history (tenant_id, case_id, changed_at DESC);

GRANT UPDATE ON portal_cases TO portal_app;
GRANT SELECT, INSERT ON portal_case_status_history TO portal_app;
