-- Portal MVP domain schema extension.
-- Apply after 001_initial_tenant_schema.sql using a dedicated migration owner.
-- Every tenant-owned table uses a forced RLS policy. Runtime requests must set
-- app.user_sub and app.tenant_id transaction-locally after membership validation.

CREATE TABLE IF NOT EXISTS portal_proposals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    title varchar(180) NOT NULL,
    description text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'submitted'
      CHECK (status IN ('submitted','under_review','approved','rejected','withdrawn')),
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_votes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    title varchar(180) NOT NULL,
    description text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'draft'
      CHECK (status IN ('draft','open','closed','published')),
    starts_at timestamptz,
    ends_at timestamptz,
    quorum_percent numeric(5,2) CHECK (quorum_percent BETWEEN 0 AND 100),
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_vote_options (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    vote_id uuid NOT NULL,
    label varchar(180) NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    FOREIGN KEY (tenant_id, vote_id) REFERENCES portal_votes(tenant_id, id) ON DELETE CASCADE,
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_vote_ballots (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    vote_id uuid NOT NULL,
    option_id uuid NOT NULL,
    voter_sub text NOT NULL,
    cast_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (tenant_id, vote_id) REFERENCES portal_votes(tenant_id, id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, option_id) REFERENCES portal_vote_options(tenant_id, id),
    UNIQUE (tenant_id, vote_id, voter_sub)
);

CREATE TABLE IF NOT EXISTS portal_bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    facility_key varchar(80) NOT NULL,
    resident_sub text NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    status text NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending','approved','rejected','cancelled','completed')),
    party_size integer NOT NULL DEFAULT 1 CHECK (party_size BETWEEN 1 AND 100),
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_account_settings (
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    setting_key varchar(100) NOT NULL,
    setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_by_sub text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (tenant_id, setting_key)
);

CREATE TABLE IF NOT EXISTS portal_facility_blocks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    facility_key varchar(80) NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    reason varchar(500) NOT NULL,
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    sender_sub text NOT NULL,
    recipient_sub text,
    subject varchar(180) NOT NULL DEFAULT '',
    body text NOT NULL,
    channel text NOT NULL DEFAULT 'in_app'
      CHECK (channel IN ('in_app','push')),
    sent_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS portal_videoconferences (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES portal_tenants(id),
    title varchar(180) NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    provider text NOT NULL DEFAULT 'external',
    provider_reference text,
    join_url text,
    created_by_sub text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at),
    UNIQUE (tenant_id, id)
);

-- Consistent tenant boundary across all newly introduced tables.
DO $$
DECLARE
    table_name text;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
      'portal_proposals','portal_votes','portal_vote_options','portal_vote_ballots',
      'portal_bookings','portal_account_settings','portal_facility_blocks',
      'portal_messages','portal_videoconferences'
    ]
    LOOP
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
      EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', table_name);
      EXECUTE format(
        'CREATE POLICY %I ON %I USING (tenant_id::text = current_setting(''app.tenant_id'', true)) WITH CHECK (tenant_id::text = current_setting(''app.tenant_id'', true))',
        table_name || '_tenant_boundary', table_name
      );
    END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS ix_portal_proposals_tenant_created
  ON portal_proposals (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_portal_votes_tenant_status
  ON portal_votes (tenant_id, status, starts_at);
CREATE INDEX IF NOT EXISTS ix_portal_bookings_tenant_starts
  ON portal_bookings (tenant_id, starts_at);
CREATE INDEX IF NOT EXISTS ix_portal_facility_blocks_tenant_range
  ON portal_facility_blocks (tenant_id, facility_key, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS ix_portal_messages_tenant_created
  ON portal_messages (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_portal_videoconferences_tenant_starts
  ON portal_videoconferences (tenant_id, starts_at);

-- Deliberately no broad GRANT here. Provision the runtime role separately and
-- grant only table/column operations required by implemented API routes.
