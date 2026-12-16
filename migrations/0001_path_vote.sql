-- One row per Google account (voter-g1:{hash}) or per browser that voted before sign-in (voter-v3:{id}).
-- No account id, name, email or IP is stored. choice becomes 'replaced' once an account takes over a browser's vote.
CREATE TABLE path_votes (
  voter TEXT PRIMARY KEY,
  choice TEXT NOT NULL CHECK (choice IN ('qingjiao', 'jiaoqing', 'replaced')),
  day TEXT NOT NULL DEFAULT '',
  writes INTEGER NOT NULL DEFAULT 0,
  -- Id of the request that last wrote this row; empty for rows copied from the old database.
  written_by TEXT NOT NULL DEFAULT ''
) WITHOUT ROWID;

-- Running totals, so showing the result reads two rows instead of every vote.
-- The triggers run inside the same transaction as the vote, so totals cannot drift from the rows.
CREATE TABLE path_vote_totals (
  choice TEXT PRIMARY KEY,
  votes INTEGER NOT NULL
) WITHOUT ROWID;

INSERT INTO path_vote_totals (choice, votes) VALUES ('qingjiao', 0), ('jiaoqing', 0);

CREATE TRIGGER path_votes_added AFTER INSERT ON path_votes
BEGIN
  UPDATE path_vote_totals SET votes = votes + 1 WHERE choice = NEW.choice;
END;

CREATE TRIGGER path_votes_changed AFTER UPDATE OF choice ON path_votes WHEN OLD.choice <> NEW.choice
BEGIN
  UPDATE path_vote_totals SET votes = votes - 1 WHERE choice = OLD.choice;
  UPDATE path_vote_totals SET votes = votes + 1 WHERE choice = NEW.choice;
END;

CREATE TRIGGER path_votes_removed AFTER DELETE ON path_votes
BEGIN
  UPDATE path_vote_totals SET votes = votes - 1 WHERE choice = OLD.choice;
END;

-- Remembered sign-ins, shared by online activities. token_key holds the activity name and the token's hash.
CREATE TABLE sessions (
  token_key TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX sessions_expiry ON sessions (expires_at);
