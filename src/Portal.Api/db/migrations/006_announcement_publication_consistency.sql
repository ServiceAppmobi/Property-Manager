-- Keep the publication flag and timestamp consistent for both legacy and new rows.
-- Older draft rows may have a timestamp from the former DEFAULT now() behavior.
UPDATE portal_announcements
SET published_at = CASE
    WHEN is_published THEN COALESCE(published_at, created_at)
    ELSE NULL
END;

ALTER TABLE portal_announcements
    ADD CONSTRAINT ck_portal_announcements_publication_state
    CHECK (
        (is_published = TRUE AND published_at IS NOT NULL)
        OR
        (is_published = FALSE AND published_at IS NULL)
    );
