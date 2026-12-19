-- Contact form receiver (plan KTD5). Text is stored exactly as typed by strangers: treat it as untrusted when reading it.
-- No raw IP address is stored anywhere (R8).

-- One row per stored submission. created_at is an ISO 8601 UTC time from the Worker.
-- trapped is 1 when the hidden trap field (hp_x) was filled: likely a bot, but kept so no real person is lost.
CREATE TABLE submissions (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	created_at TEXT NOT NULL,
	name TEXT NOT NULL,
	email TEXT NOT NULL,
	message TEXT NOT NULL DEFAULT '',
	trapped INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX submissions_created_at ON submissions (created_at);

-- Posts per sender per clock hour. sender is an HMAC of the visitor address (IPv6 cut to its /64) keyed with a secret salt.
-- An IPv6 sender also has a second row for its /48 network: the same HMAC of the /48, stored with the prefix 'n48:'.
-- hour is the number of whole hours since 1970-01-01 UTC.
CREATE TABLE rate_limits (
	sender TEXT NOT NULL,
	hour INTEGER NOT NULL,
	n INTEGER NOT NULL,
	PRIMARY KEY (sender, hour)
);
