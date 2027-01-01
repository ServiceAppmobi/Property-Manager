-- Apply with a dedicated migration/owner identity, not the runtime application role.
-- PostgreSQL 13+ provides gen_random_uuid() natively; no extension is required.

CREATE TABLE IF NOT EXISTS portal_tenants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 180),
    country_code char(2) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS portal_user_tenant_memberships (
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    cognito_sub text NOT NULL,
    role text NOT NULL CHECK (role IN ('manager', 'board', 'security', 'accountant', 'resident')),
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, cognito_sub)
);

CREATE TABLE IF NOT EXISTS portal_cases (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    reference text NOT NULL,
    title varchar(180) NOT NULL,
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, reference),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_announcements (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    title varchar(180) NOT NULL,
    body text NOT NULL,
    is_published boolean NOT NULL DEFAULT false,
    published_at timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id)
);

ALTER TABLE portal_user_tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_user_tenant_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY membership_self_read ON portal_user_tenant_memberships
    FOR SELECT USING (cognito_sub = current_setting('app.user_sub', true));

ALTER TABLE portal_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_cases FORCE ROW LEVEL SECURITY;
CREATE POLICY cases_tenant_boundary ON portal_cases
    USING (tenant_id::text = current_setting('app.tenant_id', true))
    WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

ALTER TABLE portal_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_announcements FORCE ROW LEVEL SECURITY;
CREATE POLICY announcements_tenant_boundary ON portal_announcements
    USING (tenant_id::text = current_setting('app.tenant_id', true))
    WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true));

CREATE INDEX IF NOT EXISTS ix_portal_cases_tenant_created
    ON portal_cases (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_portal_announcements_tenant_published
    ON portal_announcements (tenant_id, is_published, published_at DESC);

-- Provision the runtime role separately. It must not own these tables, be superuser,
-- or have BYPASSRLS. Grant only SELECT/INSERT needed by the currently implemented API.
