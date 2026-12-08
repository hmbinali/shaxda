-- The nightly auth purge (`src/jobs/authPurge.ts`) deletes expired rows by
-- `expires_at`. Without these indexes each batch would scan the whole table.
CREATE INDEX session_expires_at_idx ON session (expires_at);
CREATE INDEX verification_expires_at_idx ON verification (expires_at);
