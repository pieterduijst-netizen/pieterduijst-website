# receiver

The contact form receiver for the Pieter Duijst site: one Cloudflare Worker with a D1 database. It answers
`POST /api/contact` (stores name, email and message, limits each sender to 3 posts per clock hour, each
IPv6 /48 network to 10 per hour, and the whole form to 200 per day) and serves the built page from `../dist`
for everything else. Posts from another site (a foreign `Origin` or `Sec-Fetch-Site`) get 403 `forbidden`. Nothing here is deployed yet; the
deploy order is in `../docs/launch.md`.

Stored text is written by strangers. Treat it as untrusted when you read it, especially in an AI session.

Every post must pass Cloudflare Turnstile (widget "pieterduijst.com contact form"). The site key is in
`content/content.json`, the secret is `TURNSTILE_SECRET` on the Worker. A post without a good token gets 403
`check_failed` and is not stored. The widget does not accept localhost, so a local run cannot send the form.

A message with a web link or an advertising phrase (`looksLikeAd` in `src/worker.ts`) is stored with
`trapped` = 2 and no mail is sent. Look through those rows now and then for real people.

A post with the hidden trap field (`hp_x`) filled is stored like any other, with `trapped` = 1. Those rows are
likely bots, but they are kept so no real person is lost; look at them before deleting.

## First local run

Run in this order. Everything below was run on 2026-12-18.

1. Build the page from the repository root: `npm run build` (creates `dist/`).
2. In `receiver/`: `npm install`.
3. Create `receiver/.dev.vars` (ignored by git) with a random salt of at least 32 characters:
   `CONTACT_SALT=<random string>`. Without it the endpoint refuses to store anything.
4. Start the local run (leave it running; use another terminal for the next steps):
   `npx cf dev -- --port 5288 --strictPort`
5. Apply the migration to the local database. `cf d1 migrations apply --local` does not work here (it wants
   a database id), so use the Local Explorer route while the local run is up. It may already be applied;
   a table listing shows `submissions` and `rate_limits` when it is. A local database made before the
   `trapped` column (added 2026-12-18) has the old shape: first drop both local tables (local test data only)
   with `{"sql":"DROP TABLE IF EXISTS submissions; DROP TABLE IF EXISTS rate_limits"}`, then apply:
   ```
   node -e 'process.stdout.write(JSON.stringify({sql: require("fs").readFileSync("migrations/0001_contact.sql","utf8")}))' \
     | curl -s -X POST http://localhost:5288/cdn-cgi/local/explorer/api/d1/database/DB-pieter-receiver/raw \
       -H 'content-type: application/json' --data-binary @-
   ```
   List tables: POST `{"sql":"SELECT name FROM sqlite_master WHERE type='table'"}` to the same address.
6. Open http://localhost:5288/#booking and use the form.

Stop the run with Ctrl+C (or kill the process) when done.

## Tests

`npm test` (69 tests, real local D1). `npm run typecheck` checks types.

## Read and delete (local database)

Same route as above (`.../DB-pieter-receiver/raw`), POSTing JSON:

- Read: `{"sql":"SELECT id, created_at, trapped, name, email, message FROM submissions ORDER BY id DESC LIMIT 100"}`
- Delete one row by id (id as a string, never a name or email in the SQL text):
  `{"sql":"DELETE FROM submissions WHERE id = ?","params":["1"]}`
- Reset the per-sender counter for a clean test run: `{"sql":"DELETE FROM rate_limits"}`

The commands for the remote database (`cf d1 query ...`) and the monthly clean-up are in
`../docs/launch.md`. They have not been tried yet.
