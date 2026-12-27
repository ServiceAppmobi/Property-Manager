\set ON_ERROR_STOP on

-- Disposable PostgreSQL RLS integration test. Runs only in CI against synthetic data.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portal_app_rls_test') THEN
    CREATE ROLE portal_app_rls_test NOLOGIN;
  END IF;
END $$;

DROP TABLE IF EXISTS rls_test_cases;
DROP TABLE IF EXISTS rls_test_memberships;
DROP TABLE IF EXISTS rls_test_tenants;

CREATE TABLE rls_test_tenants (
  id text PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE rls_test_memberships (
  tenant_id text NOT NULL REFERENCES rls_test_tenants(id),
  cognito_sub text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (tenant_id, cognito_sub)
);
CREATE TABLE rls_test_cases (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES rls_test_tenants(id),
  created_by_sub text NOT NULL,
  title text NOT NULL
);

ALTER TABLE rls_test_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE rls_test_memberships FORCE ROW LEVEL SECURITY;
CREATE POLICY membership_self_read_test ON rls_test_memberships
  FOR SELECT USING (cognito_sub = current_setting('app.user_sub', true));

ALTER TABLE rls_test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE rls_test_cases FORCE ROW LEVEL SECURITY;
CREATE POLICY cases_tenant_boundary_test ON rls_test_cases
  USING (tenant_id = current_setting('app.tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true));

INSERT INTO rls_test_tenants VALUES ('tenant-a','Synthetic A'),('tenant-b','Synthetic B');
INSERT INTO rls_test_memberships VALUES
  ('tenant-a','resident-a',true),('tenant-b','resident-b',true);
INSERT INTO rls_test_cases VALUES
  ('case-a','tenant-a','resident-a','A private case'),
  ('case-b','tenant-b','resident-b','B private case');

GRANT SELECT ON rls_test_memberships, rls_test_cases TO portal_app_rls_test;
GRANT INSERT ON rls_test_cases TO portal_app_rls_test;

SET ROLE portal_app_rls_test;

-- No tenant context must expose no cases.
DO $$
BEGIN
  IF (SELECT count(*) FROM rls_test_cases) <> 0 THEN
    RAISE EXCEPTION 'RLS leak: cases visible without tenant context';
  END IF;
END $$;

-- Tenant A sees only its own row and only its own membership.
BEGIN;
SELECT set_config('app.user_sub','resident-a',true);
SELECT set_config('app.tenant_id','tenant-a',true);
DO $$
BEGIN
  IF (SELECT count(*) FROM rls_test_cases) <> 1 OR
     (SELECT count(*) FROM rls_test_cases WHERE id='case-a') <> 1 OR
     (SELECT count(*) FROM rls_test_cases WHERE id='case-b') <> 0 THEN
    RAISE EXCEPTION 'Tenant A isolation assertion failed';
  END IF;
  IF (SELECT count(*) FROM rls_test_memberships) <> 1 OR
     (SELECT count(*) FROM rls_test_memberships WHERE cognito_sub='resident-a') <> 1 THEN
    RAISE EXCEPTION 'Membership self-read assertion failed';
  END IF;
END $$;
COMMIT;

-- Transaction-local context must not leak into the next pooled-connection request.
DO $$
BEGIN
  IF COALESCE(current_setting('app.tenant_id',true),'') <> '' OR
     (SELECT count(*) FROM rls_test_cases) <> 0 THEN
    RAISE EXCEPTION 'Tenant context leaked after transaction';
  END IF;
END $$;

-- A tenant A session cannot insert a row into tenant B.
BEGIN;
SELECT set_config('app.tenant_id','tenant-a',true);
DO $$
BEGIN
  BEGIN
    INSERT INTO rls_test_cases(id,tenant_id,created_by_sub,title)
      VALUES ('forged-b','tenant-b','resident-a','forged');
    RAISE EXCEPTION 'RLS unexpectedly accepted cross-tenant insert';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL; -- Expected row-level security violation.
  END;
END $$;
ROLLBACK;

RESET ROLE;
DROP TABLE rls_test_cases;
DROP TABLE rls_test_memberships;
DROP TABLE rls_test_tenants;
DROP ROLE portal_app_rls_test;
