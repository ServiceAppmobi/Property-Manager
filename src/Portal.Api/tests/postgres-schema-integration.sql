\set ON_ERROR_STOP on

-- Run only against the disposable PostgreSQL database created by CI.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portal_app') THEN
    CREATE ROLE portal_app NOLOGIN;
  END IF;
END $$;

\ir ../db/migrations/001_initial_tenant_schema.sql
\ir ../db/migrations/002_portal_domain_schema.sql
\ir ../db/migrations/003_runtime_role_grants.sql
\ir ../db/migrations/004_case_visibility_index.sql
\ir ../db/migrations/005_nullable_announcement_publication.sql
\ir ../db/migrations/006_announcement_publication_consistency.sql
\ir ../db/migrations/007_facility_overlap_indexes.sql
\ir ../db/migrations/008_vote_creation_grants.sql
\ir ../db/migrations/009_case_status_history.sql
\ir ../db/migrations/010_common_areas.sql
\ir ../db/migrations/011_booking_status_history.sql
\ir ../db/migrations/012_tenant_time_zone.sql
\ir ../db/migrations/013_reservation_modules_and_resources.sql

-- Seed two tenants and records as the disposable database owner.
-- The migration intentionally leaves time zones unset until a manager configures them.
INSERT INTO portal_tenants (id, name, country_code) VALUES
 ('10000000-0000-0000-0000-000000000001', 'Synthetic tenant A', 'BR'),
 ('20000000-0000-0000-0000-000000000002', 'Synthetic tenant B', 'MX');

INSERT INTO portal_user_tenant_memberships (tenant_id, cognito_sub, role) VALUES
 ('10000000-0000-0000-0000-000000000001', 'integration-user-a', 'manager'),
 ('20000000-0000-0000-0000-000000000002', 'integration-user-b', 'resident');

INSERT INTO portal_cases (id, tenant_id, reference, title, created_by_sub) VALUES
 ('10000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000001', 'CASE-A', 'Tenant A case', 'integration-user-a'),
 ('20000000-0000-0000-0000-000000000022', '20000000-0000-0000-0000-000000000002', 'CASE-B', 'Tenant B case', 'integration-user-b');

INSERT INTO portal_bookings
 (id, tenant_id, facility_key, resident_sub, starts_at, ends_at, party_size)
VALUES
 ('10000000-0000-0000-0000-000000000033',
  '10000000-0000-0000-0000-000000000001', 'pool', 'integration-user-a',
  now() + interval '2 days', now() + interval '2 days 1 hour', 2);

INSERT INTO portal_common_areas
 (id, tenant_id, name, description, capacity, created_by_sub)
VALUES
 ('10000000-0000-0000-0000-000000000044',
  '10000000-0000-0000-0000-000000000001', 'pool', 'Community pool', 20, 'integration-user-a');

INSERT INTO portal_facility_blocks
 (id, tenant_id, facility_key, starts_at, ends_at, reason, created_by_sub)
VALUES
 ('10000000-0000-0000-0000-000000000055',
  '10000000-0000-0000-0000-000000000001', 'pool',
  now() + interval '5 days', now() + interval '5 days 1 hour', 'Maintenance', 'integration-user-a');

-- Tenant B has its own rows so the RLS assertions prove isolation against real data.
INSERT INTO portal_bookings
 (id, tenant_id, facility_key, resident_sub, starts_at, ends_at, party_size)
VALUES
 ('20000000-0000-0000-0000-000000000066',
  '20000000-0000-0000-0000-000000000002', 'terrace', 'integration-user-b',
  now() + interval '3 days', now() + interval '3 days 1 hour', 1);

INSERT INTO portal_common_areas
 (id, tenant_id, name, description, capacity, created_by_sub)
VALUES
 ('20000000-0000-0000-0000-000000000077',
  '20000000-0000-0000-0000-000000000002', 'terrace', 'Tenant B terrace', 10, 'integration-user-b');

INSERT INTO portal_facility_blocks
 (id, tenant_id, facility_key, starts_at, ends_at, reason, created_by_sub)
VALUES
 ('20000000-0000-0000-0000-000000000088',
  '20000000-0000-0000-0000-000000000002', 'terrace',
  now() + interval '6 days', now() + interval '6 days 1 hour', 'Tenant B maintenance', 'integration-user-b');

-- Validate publication-state constraints for drafts and published announcements.
INSERT INTO portal_announcements (tenant_id, title, body, is_published, published_at)
VALUES ('10000000-0000-0000-0000-000000000001', 'Draft', 'Draft body', FALSE, NULL);
INSERT INTO portal_announcements (tenant_id, title, body, is_published, published_at)
VALUES ('10000000-0000-0000-0000-000000000001', 'Published', 'Published body', TRUE, now());

DO $$
BEGIN
  BEGIN
    INSERT INTO portal_announcements (tenant_id, title, body, is_published, published_at)
    VALUES ('10000000-0000-0000-0000-000000000001', 'Invalid draft', 'Body', FALSE, now());
    RAISE EXCEPTION 'Publication constraint accepted a draft timestamp';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO portal_announcements (tenant_id, title, body, is_published, published_at)
    VALUES ('10000000-0000-0000-0000-000000000001', 'Invalid published', 'Body', TRUE, NULL);
    RAISE EXCEPTION 'Publication constraint accepted a published row without timestamp';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END $$;

-- Exercise the real migration-created RLS policies and runtime grants.
SET ROLE portal_app;
DO $$
BEGIN
  IF (SELECT count(*) FROM portal_cases) <> 0 THEN
    RAISE EXCEPTION 'Cases are visible without tenant context';
  END IF;
END $$;

BEGIN;
SELECT set_config('app.user_sub', 'integration-user-a', TRUE);
UPDATE portal_tenants SET time_zone = 'America/Sao_Paulo'
WHERE id = '10000000-0000-0000-0000-000000000001';
DO $$BEGIN
  IF (SELECT time_zone FROM portal_tenants
      WHERE id = '10000000-0000-0000-0000-000000000001') <> 'America/Sao_Paulo' THEN
    RAISE EXCEPTION 'Runtime community time-zone update grant failed';
  END IF;
  IF (SELECT time_zone FROM portal_tenants
      WHERE id = '20000000-0000-0000-0000-000000000002') IS NOT NULL THEN
    RAISE EXCEPTION 'Community time-zone update affected another tenant';
  END IF;
END $$;

SELECT set_config('app.tenant_id', '10000000-0000-0000-0000-000000000001', TRUE);
DO $$
BEGIN
  IF (SELECT count(*) FROM portal_cases) <> 1 OR
     (SELECT count(*) FROM portal_cases WHERE reference = 'CASE-B') <> 0 THEN
    RAISE EXCEPTION 'Actual schema RLS tenant isolation failed';
  END IF;
  IF (SELECT count(*) FROM portal_user_tenant_memberships) <> 1 THEN
    RAISE EXCEPTION 'Actual schema membership self-read policy failed';
  END IF;
  IF (SELECT count(*) FROM portal_common_areas) <> 1 OR
     (SELECT count(*) FROM portal_common_areas WHERE tenant_id = '20000000-0000-0000-0000-000000000002') <> 0 THEN
    RAISE EXCEPTION 'Common-area RLS tenant isolation failed';
  END IF;
  IF (SELECT count(*) FROM portal_bookings) <> 1 OR
     EXISTS (SELECT 1 FROM portal_bookings WHERE tenant_id = '20000000-0000-0000-0000-000000000002') THEN
    RAISE EXCEPTION 'Booking RLS tenant isolation failed';
  END IF;
  IF (SELECT count(*) FROM portal_facility_blocks) <> 1 OR
     EXISTS (SELECT 1 FROM portal_facility_blocks WHERE tenant_id = '20000000-0000-0000-0000-000000000002') THEN
    RAISE EXCEPTION 'Facility-block RLS tenant isolation failed';
  END IF;
  INSERT INTO portal_common_areas (tenant_id, name, description, capacity, created_by_sub)
  VALUES ('10000000-0000-0000-0000-000000000001', 'Gym', 'Fitness room', 12, 'integration-user-a');
  UPDATE portal_common_areas SET capacity = 15
  WHERE tenant_id = '10000000-0000-0000-0000-000000000001' AND name = 'Gym';
  UPDATE portal_common_areas SET is_active = FALSE
  WHERE tenant_id = '10000000-0000-0000-0000-000000000001' AND name = 'Gym';
  IF (SELECT capacity FROM portal_common_areas WHERE name = 'Gym') <> 15 OR
     (SELECT is_active FROM portal_common_areas WHERE name = 'Gym') <> FALSE THEN
    RAISE EXCEPTION 'Portal common-area create/update/deactivate permissions failed';
  END IF;
  BEGIN
    INSERT INTO portal_common_areas (tenant_id, name, created_by_sub)
    VALUES ('10000000-0000-0000-0000-000000000001', 'gYm', 'integration-user-a');
    RAISE EXCEPTION 'Case-insensitive duplicate common-area name was accepted';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;
  UPDATE portal_bookings SET status = 'approved'
  WHERE tenant_id = '10000000-0000-0000-0000-000000000001'
    AND facility_key = 'pool' AND status = 'pending';
  IF (SELECT status FROM portal_bookings WHERE facility_key = 'pool') <> 'approved' THEN
    RAISE EXCEPTION 'Portal booking lifecycle update grant failed';
  END IF;
  INSERT INTO portal_booking_status_history
    (tenant_id, booking_id, previous_status, new_status, changed_by_sub)
  SELECT tenant_id, id, 'pending', 'approved', 'integration-user-a'
    FROM portal_bookings
    WHERE tenant_id = '10000000-0000-0000-0000-000000000001' AND facility_key = 'pool';
  IF (SELECT count(*) FROM portal_booking_status_history) <> 1 OR
     EXISTS (SELECT 1 FROM portal_booking_status_history
             WHERE tenant_id = '20000000-0000-0000-0000-000000000002') THEN
    RAISE EXCEPTION 'Booking audit history insert or tenant RLS failed';
  END IF;
  IF (SELECT count(*) FROM portal_booking_status_history h
      JOIN portal_bookings b ON b.tenant_id = h.tenant_id AND b.id = h.booking_id
      WHERE b.tenant_id = '20000000-0000-0000-0000-000000000002') <> 0 THEN
    RAISE EXCEPTION 'Booking history exposed another tenant''s audit rows';
  END IF;
  DELETE FROM portal_facility_blocks
  WHERE tenant_id = '10000000-0000-0000-0000-000000000001'
    AND id = '10000000-0000-0000-0000-000000000055';
  IF EXISTS (SELECT 1 FROM portal_facility_blocks WHERE id = '10000000-0000-0000-0000-000000000055') THEN
    RAISE EXCEPTION 'Portal facility-block delete grant failed';
  END IF;
  UPDATE portal_cases SET status = 'in_progress' WHERE tenant_id = '10000000-0000-0000-0000-000000000001' AND reference = 'CASE-A';
  INSERT INTO portal_case_status_history (tenant_id, case_id, previous_status, new_status, changed_by_sub)
  SELECT tenant_id, id, 'open', 'in_progress', 'integration-user-a' FROM portal_cases WHERE tenant_id = '10000000-0000-0000-0000-000000000001' AND reference = 'CASE-A';
  IF (SELECT status FROM portal_cases WHERE reference = 'CASE-A') <> 'in_progress' OR (SELECT count(*) FROM portal_case_status_history) <> 1 THEN
    RAISE EXCEPTION 'Case status update or audit history grant/RLS failed';
  END IF;
  INSERT INTO portal_votes (tenant_id, title, description, status, starts_at, created_by_sub)
  VALUES ('10000000-0000-0000-0000-000000000001', 'Integration poll', 'Test', 'open', now(), 'integration-user-a');
  INSERT INTO portal_vote_options (tenant_id, vote_id, label, sort_order)
  SELECT tenant_id, id, 'Yes', 0 FROM portal_votes
  WHERE tenant_id = '10000000-0000-0000-0000-000000000001' AND title = 'Integration poll';
  IF (SELECT count(*) FROM portal_vote_options WHERE label = 'Yes') <> 1 THEN
    RAISE EXCEPTION 'Runtime poll creation grants or tenant RLS failed';
  END IF;
  INSERT INTO portal_vote_ballots (tenant_id, vote_id, option_id, voter_sub)
  SELECT o.tenant_id, o.vote_id, o.id, 'integration-user-a'
  FROM portal_vote_options o
  JOIN portal_votes v ON v.tenant_id = o.tenant_id AND v.id = o.vote_id
  WHERE v.tenant_id = '10000000-0000-0000-0000-000000000001'
    AND v.title = 'Integration poll' AND o.label = 'Yes';
  IF (SELECT count(*) FROM portal_vote_ballots) <> 1 THEN
    RAISE EXCEPTION 'Runtime ballot insert/read grants or tenant RLS failed';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM portal_bookings
    WHERE tenant_id = '10000000-0000-0000-0000-000000000001'
      AND facility_key = 'pool'
      AND status IN ('pending','approved')
      AND starts_at < now() + interval '2 days 30 minutes'
      AND ends_at > now() + interval '2 days 30 minutes'
  ) THEN
    RAISE EXCEPTION 'Facility overlap fixture was not visible to the authorized tenant';
  END IF;

  -- Reservation module configuration and resource isolation.
  INSERT INTO portal_reservation_module_settings
    (tenant_id, module_key, enabled, time_zone_id, updated_by_sub)
  VALUES ('10000000-0000-0000-0000-000000000001', 'pool', TRUE, 'Europe/Madrid', 'integration-user-a');
  INSERT INTO portal_reservation_resources
    (tenant_id, module_key, name, capacity, maximum_party_size, created_by_sub)
  VALUES ('10000000-0000-0000-0000-000000000001', 'pool', 'Main pool', 30, 30, 'integration-user-a');
  IF (SELECT count(*) FROM portal_reservation_module_settings) <> 1 OR
     (SELECT count(*) FROM portal_reservation_resources) <> 1 THEN
    RAISE EXCEPTION 'Reservation module/resource RLS isolation failed';
  END IF;
  UPDATE portal_bookings
    SET module_key = 'pool',
        resource_id = (SELECT id FROM portal_reservation_resources
                       WHERE tenant_id = '10000000-0000-0000-0000-000000000001'
                         AND name = 'Main pool'),
        idempotency_key = 'integration-booking-1'
    WHERE tenant_id = '10000000-0000-0000-0000-000000000001'
      AND facility_key = 'pool';
  IF NOT EXISTS (
    SELECT 1 FROM portal_bookings
    WHERE tenant_id = '10000000-0000-0000-0000-000000000001'
      AND module_key = 'pool' AND resource_id IS NOT NULL
      AND idempotency_key = 'integration-booking-1'
  ) THEN
    RAISE EXCEPTION 'Legacy booking could not be linked to a configured resource';
  END IF;
  BEGIN
    INSERT INTO portal_reservation_resources
      (tenant_id, module_key, name, created_by_sub)
    VALUES ('20000000-0000-0000-0000-000000000002', 'pool', 'Forged tenant resource', 'integration-user-a');
    RAISE EXCEPTION 'Reservation resource RLS accepted a cross-tenant insert';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    INSERT INTO portal_cases (tenant_id, reference, title, created_by_sub)
    VALUES ('20000000-0000-0000-0000-000000000002', 'FORGED', 'Cross tenant', 'integration-user-a');
    RAISE EXCEPTION 'Actual schema RLS accepted a cross-tenant insert';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;
COMMIT;
RESET ROLE;

DROP OWNED BY portal_app;
DROP ROLE portal_app;
