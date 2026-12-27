-- Allow drafts to remain genuinely unpublished until a manager/board publishes them.
ALTER TABLE portal_announcements
    ALTER COLUMN published_at DROP NOT NULL,
    ALTER COLUMN published_at DROP DEFAULT;
