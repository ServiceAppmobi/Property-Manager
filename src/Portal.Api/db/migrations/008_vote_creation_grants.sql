-- Add write permissions only for the manager/board-protected poll creation API.
-- The API still enforces role membership and tenant RLS in the request transaction.
GRANT INSERT ON portal_votes, portal_vote_options TO portal_app;
