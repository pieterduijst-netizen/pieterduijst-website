---
title: Contact Form and Receiver - Plan
type: feat
date: 2026-12-18
topic: contact-form-receiver
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
---

# Contact Form and Receiver - Plan

## Goal Capsule

- **Objective:** Give the booking strip a simple form (name, email, short message) whose submissions are stored in Benjamin's own Cloudflare D1 database, so every "Book a free intro call" button leads to a way to make contact.
- **Product authority:** Benjamin decides scope and wording. Pieter approves the privacy wording before launch.
- **Authority order:** Product Contract requirements win on behavior. Key Technical Decisions win on mechanism. Units override neither.
- **Execution profile:** One small Worker with D1 beside the static page. Prove the receiver with automated tests against a local database, and the form with a browser run against the local Worker.
- **Stop conditions:** Stop and ask Benjamin before anything that touches the Cloudflare account (creating the database, setting secrets, deploying), before installing dependencies, and before deleting files. Stop and re-plan if the local toolchain cannot serve the built page and the receiver from one local address.
- **Tail ownership:** Benjamin commits and deploys. Nothing is committed, pushed or deployed without his request.

---

## Product Contract

### Summary

The booking strip at the bottom of the page gets a three-field form. A receiver that belongs to the site stores each submission in D1. The visitor sees a clear confirmation, or a clear failure with the TikTok link, so no lead disappears silently.

### Problem Frame

Every booking button scrolls to the strip, but with no booking link and no email address the strip only links to TikTok. A visitor who is ready to talk has no way to leave their details. The page is static files, so a form needs something to receive it.

### Requirements

- R1. The booking strip shows a form with name, email and a short optional message, and a send button. It is the strip's main action while no booking link is set.
- R2. A valid submission is stored with the time it arrived. The visitor then sees a confirmation in place of the form.
- R3. If storing fails for any reason, the visitor is told it did not go through, keeps what they typed, and is offered the TikTok link.
- R4. Every storage failure is logged so it can be noticed. The log entry does not contain the visitor's name, email or message.
- R5. The form works without scripts: the browser posts it and the visitor gets a plain confirmation or failure page with a link back.
- R6. Invalid input is refused with a message next to the form that says what to fix: name missing, email not an email, text too long.
- R7. Automated submissions are limited: a hidden trap field, a limit per sender, and a daily ceiling for the whole form. A sender over the limit is told to try later or use TikTok.
- R8. The receiver stores no raw IP address.
- R9. The privacy line next to the form says truthfully what is collected, who reads it, why, how long it is kept and how to ask for deletion. The current sentence that says the page sends nothing is replaced.
- R10. Benjamin can read the stored submissions with one documented command.
- R11. When a booking link is set later, the calendar control still works and sits beside the form.
- R12. The static preview (`npm run serve`) still shows the page; there the form reports that it could not send, as in R3.

### Key Decisions

- **Submissions go to his own Cloudflare D1 database.** Governs R2, R8. (session-settled: user-directed — chosen over a third-party form service that emails Pieter, and over a form with no receiver: no third party sees the data)
- **The receiver belongs to the site itself.** Governs R2. (session-settled: user-approved — chosen over adding it to the private dashboard app in `sentral/`: that app must not get a public address)
- **Spam is handled with a trap field and limits kept in the database, no captcha now.** Governs R7. (session-settled: user-approved — chosen over adding a captcha: the form should stay easy)
- **Leads are read with a command for now.** Governs R10. (session-settled: user-approved — chosen over email notices now: that needs an address and mail setup, and comes later)

### Scope Boundaries

- Nothing is created or changed on the Cloudflare account. No deploy.
- No email notice, no list in `sentral/`, no captcha, no full privacy page.
- `sentral/` is not touched.

#### Deferred to Follow-Up Work

- Email notice to Pieter for each submission.
- A list of submissions in `sentral/`.
- Turnstile, if spam gets through.
- Security headers file for the site (`_headers`).
- Automatic deletion of old submissions and old limit-counter rows; until then deletion is a documented manual command, run once a month.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **A new folder `receiver/` holds the Worker, with its own `package.json`, cf CLI config, migrations and tests, shaped like `sentral/`.** The cf toolchain is per config file and builds through Vite, so the Worker cannot live as a bare file beside `dist/`. The root keeps its dependency-free build and `node --test`.
- KTD2. **One Worker serves the built page and the receiver.** Static files come from the root build output; the Worker runs first only for `/api/*`. One address means a same-origin post, so no cross-origin rules are needed. A request outside `/api/` that still reaches the Worker (unknown address, a post to `/`) is handed to the assets binding, so visitors get the normal not-found answer, never the JSON shape.
- KTD3. **Deploy changes from `cf deploy ./dist` to deploying the `receiver/` project.** The directory form is for asset-only projects and fails once a Worker exists. The deploy order is fixed: root `npm run build:release`, then `npm run check:publish`, then set the salt secret, then build and deploy from `receiver/`, with the publish check also run against the folder the receiver uploads. `docs/launch.md` is updated; nothing is deployed in this work.
- KTD4. **One endpoint, `POST /api/contact`.** The page script sends a JSON body with a JSON content type and gets JSON back. Any other post (a plain browser form post, R5) gets a small HTML page. The content type is the only signal. HTML pages exist for every outcome: confirmation, 400 with the field message, 429 with try-later text, 500 and 503 with the not-sent text; each has the TikTok link where the requirement asks for it and a link back. HTML pages contain fixed text only, never a submitted value, and are served as `text/html; charset=utf-8`. Any other method or path under `/api/` gets a JSON 404 or 405.
- KTD5. **Two tables: submissions, and a counter per sender and time window.** The sender key is a hash of the visitor's address with a secret salt (R8). The address is taken only from `CF-Connecting-IP`; an IPv6 address is cut to its /64 network before hashing; a request without that header is refused as a failure. No other header is trusted. The window is the clock hour, and the handler takes the current time from its caller so tests can pin it. The limit check and count are one atomic statement. The daily ceiling counts submissions stored in the last 24 hours.
- KTD6. **Limits: 3 per sender per hour, 200 per day for the whole form.** Chosen as generous for a real person and tight for a script. They are constants in one place. When the daily ceiling refuses a post, one structured warning is logged (no personal data), because real leads may be bouncing. Per-sender refusals are logged as a count only.
- KTD7. **A filled trap field gets the normal confirmation and is not stored.** A bot learns nothing; only a count is logged.
- KTD8. **Input bounds:** name 1 to 100 characters, email up to 254 with a basic shape check, message up to 1000, request body up to 10 KB. The size cap is enforced before the whole body is read. Text is trimmed and stored as given; it is never placed into SQL text, only bound (Benjamin's rule).
- KTD9. **Every database call is wrapped; a failure is logged as one structured error line with the route and the error's name or code (not its message, which could carry input), and returns a failure the form shows (R3, R4).** Logging is switched on in the config, as `sentral/` does, with invocation logs off so request details are not recorded.
- KTD10. **The salt is a Cloudflare secret, read from `.dev.vars` locally.** No key or salt in code. The root `.gitignore` pattern `.dev.vars` has no leading slash, so it already covers `receiver/.dev.vars`; the root file is not edited. With the salt missing or shorter than 32 characters the endpoint stores nothing, logs one configuration error and answers 503 with the not-sent text, as `sentral/` does for its missing key.
- KTD13. **The read and delete commands never put a name or email into SQL text.** Reading is one fixed query. Deleting is by numeric id only. The docs say that stored text is written by strangers and must be treated as untrusted when it is read in an AI session.
- KTD14. **The receiver keeps its public `workers.dev` address and turns preview addresses off.** This differs from `sentral/`, which hides its address on purpose; that line is not copied.
- KTD11. **Code in `receiver/` is written in English,** matching the site's own code and tests. `sentral/` is Norwegian, but it is a separate app.
- KTD12. **The form posts to a relative address and the page script names no host,** which the existing "no host except cal.com" test already requires.

### High-Level Technical Design

```mermaid
flowchart TD
  A[Visitor sends form] --> B{Body under 10 KB and fields valid?}
  B -- no --> B1[400: say what to fix]
  B -- yes --> C{Trap field filled?}
  C -- yes --> C1[Confirmation, nothing stored, count logged]
  C -- no --> D{Sender under 3 per hour and form under 200 per day?}
  D -- no --> D1[429: try later or use TikTok]
  D -- yes --> E[Store submission in D1]
  E -- ok --> F[Confirmation]
  E -- database error --> G[Log error without personal data, 500: not sent, TikTok link]
  D -- database error --> G
```

### Assumptions

- Submissions are kept 12 months, then deleted by hand with a documented command. Benjamin or Pieter may choose another period; the number sits in the privacy text.
- Until an email address exists, the privacy line names Pieter's TikTok as the way to ask for deletion.
- The message field is optional.
- The cf config has no option for an asset folder; under Vite the root `dist/` becomes the static source through Vite's `publicDir` (`../dist`) or a copy step. The build side is confirmed in the installed packages. Not confirmed: that the local run answers `/` with the page from a folder outside `receiver/`. If it does not, the root build output is copied in as a build step.
- The privacy line says Pieter reads the messages and that they are stored with Cloudflare. Benjamin also has access to the account as the person who runs the site; the line says so unless he answers otherwise. The line asks visitors not to share health or other sensitive details in the form.
- Without scripts, "keeps what they typed" (R3) holds through the browser's back button; the failure page says to go back.
- `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` runs on D1 (it is SQLite syntax, not confirmed by a doc page). If it does not, the counter uses a batch of two statements in one transaction.

### Risks

- **Personal data in logs.** A careless error log could print the submission. R4 and a test forbid it.
- **Privacy wording is a legal text in practice.** The plan gives truthful plain wording, not legal advice; it goes on Pieter's approval list (`_confirm`) and should be read by him before launch.
- **Counter rows grow.** One row per sender per hour. Acceptable at this volume; cleanup is part of the deferred deletion work.
- **Shared addresses.** Several people behind one network share a sender key, so the fourth in an hour is refused. The refusal points to TikTok.
- **New dependencies.** `receiver/` needs the cf CLI packages installed, the same ones `sentral/` uses. Installing needs Benjamin's yes.

---

## Implementation Units

### U1. Receiver Worker with D1

**Goal:** A tested Worker that accepts, limits and stores submissions and serves the built page locally.

**Requirements:** R2 to R8, R10, R12. KTD1 to KTD11.

**Dependencies:** none.

**Files:** `receiver/package.json`, `receiver/cloudflare.config.ts`, `receiver/vite.config.ts`, `receiver/vitest.config.ts`, `receiver/tsconfig.json`, `receiver/.gitignore` (ignores `node_modules/`), `receiver/src/worker.ts`, `receiver/migrations/0001_contact.sql`, `receiver/test/contact.test.ts`, `receiver/test/sql.d.ts`.

**Approach:**
1. Set up the folder after `sentral/` (config shape, local-only D1, logging on with invocation logs off), with static assets and worker-first for `/api/*`. Unlike `sentral/`, keep the public address on and preview addresses off (KTD14).
2. Write the migration for the two tables (KTD5).
3. Write the endpoint following the flow in the design: salt check, size cap, parse form or JSON body, validate, trap field, limits, store, respond in the shape the content type selects (KTD4).
4. Confirm the two assumptions about static source and the counter statement, and record what was found in the config comments.

**First local run (in this order):** (1) root `npm run build` so `dist/` exists; (2) install the packages in `receiver/`, after Benjamin's yes; (3) create `receiver/.dev.vars` with a random salt of at least 32 characters; (4) apply `migrations/0001_contact.sql` to the local database the local run uses, and confirm with a table listing that it landed in that same store (if the cf command writes elsewhere, use the Local Explorer route `sentral/` uses); (5) start the local run in `receiver/`.

**Execution note:** Write the receiver tests first; the rules are security rules and each one is a named scenario below.

**Patterns to follow:** `sentral/cloudflare.config.ts`, `sentral/src/worker.ts` (JSON helper, error wrapper, bound SQL), `sentral/test/api.test.ts` (real local D1, migration loaded as raw SQL, fake binding to simulate a database failure).

**Test scenarios:**
- A valid form post stores one row with name, email, message and time, and returns the confirmation.
- A valid JSON post from the page script returns JSON success.
- A plain browser form post (not a JSON content type) returns an HTML confirmation page with a link back, served as `text/html; charset=utf-8`.
- Plain form posts that fail get HTML pages: 400 with the field message, 429 with try-later text and the TikTok link, 500 with the not-sent text and the TikTok link; each has a link back.
- A name containing `<script>` never appears in any response body, HTML or JSON.
- Two IPv6 addresses in the same /64 share one limit; two in different /64 do not.
- A spoofed `X-Forwarded-For` does not change the sender key; a request without `CF-Connecting-IP` is refused and stores nothing.
- With the salt missing or under 32 characters: 503, nothing stored, exactly one configuration error logged.
- The 201st post in 24 hours logs exactly one warning without personal data.
- GET on an unknown address outside `/api/` is passed to the assets binding and does not return the JSON shape.
- Limit scenarios run with a pinned time; a post in the next clock hour succeeds again.
- Missing name, malformed email, name over 100, message over 1000: each returns 400 naming the field, and stores nothing.
- An empty message is accepted.
- A body over 10 KB is refused without being read into the database.
- A filled trap field returns the normal confirmation and stores nothing.
- The fourth post from one sender within an hour returns 429 and stores nothing; a post from another sender still succeeds.
- With 200 rows stored in the last 24 hours the next post returns 429.
- The stored sender key is not the address, and differs when the salt differs.
- Text containing quotes and SQL fragments (`'); DROP TABLE`) is stored exactly as typed and the tables still exist.
- A database that throws on write: the response is 500 with the failure shape, exactly one error line is logged, and that line contains neither the name, the email nor the message.
- A database that throws on the limit check behaves the same.
- GET on the endpoint returns 405; an unknown path under `/api/` returns a JSON 404.
- No module-level mutable state: two requests handled in a row give results that depend only on the database.

**Verification:** The receiver tests pass; a local run serves the built page and accepts a post at the same address.

### U2. Form on the page

**Goal:** The strip shows the form and handles every outcome.

**Requirements:** R1, R2, R3, R5, R6, R9, R11, R12. KTD4, KTD12.

**Dependencies:** none for building; U1 for the end-to-end check in U3.

**Files:** `src/template.html`, `src/styles.css`, `src/site.js`, `content/content.json`, `tests/content.test.mjs`, `tests/site.test.mjs`, `tests/design.test.mjs`, `tests/build.test.mjs`.

**Approach:**
1. Add the form to the strip: labelled fields, the trap field hidden from people and from assistive technology, send button, a status line for outcomes. It is a real `form` posting to the relative endpoint so R5 holds.
2. In the script, take over the submit when scripts run: disable the button while sending, show confirmation, validation messages or the failure with the TikTok link, and keep typed values on failure. Network failure and a non-JSON answer count as failure (this is what the static preview gives, R12).
3. Replace the privacy sentences with truthful ones for the form and, when a booking link is set, the calendar (R9). Add the new text keys and put the privacy line on Pieter's approval list.
4. Keep every calendar hook and the privacy id; with a booking link the calendar control shows beside the form (R11).
5. Style the form for the blue band: white fields, black text, visible focus, errors readable, one column on phones.

**Patterns to follow:** the booking code in `src/site.js` (finds its markup by data attributes, writes a state attribute, shows a fallback on failure); the strip markup and `booking.*` keys.

**Test scenarios:**
- The strip contains one form posting to the relative endpoint with name, email and message fields, each with a label, and a send button.
- The trap field is present, not focusable and hidden from assistive technology.
- The form is inside the booking section, and the privacy line comes before the send button.
- The privacy line states what is collected, who reads it, the purpose, the retention period and how to ask for deletion, and no text on the page says the page sends nothing.
- With a booking link set: all five calendar hooks exist and the form is still there.
- The script posts only to a relative address, names no host other than cal.com, and its setup list includes the form setup.
- The script sends a JSON body with a JSON content type, and writes every message with `textContent`, never as markup.
- The no-link booking test changes: the form is the first element in `strip__actions`, and the TikTok link stays in the strip as a secondary link, no longer the main button.
- Form fields set their background and text colour directly and declare no `--bg`, so the "exactly these surface selectors" test still holds.
- The script shows the failure state with the TikTok link when the request fails or the answer is not the expected JSON, and does not clear the fields.
- The script shows field messages for a 400 and the try-later message for a 429.
- Form fields meet the existing contrast and focus rules on the blue surface.
- Existing rules still hold: at least three booking buttons pointing to `#booking`, one h1, section order.

**Verification:** `npm test` passes; the page builds with 0 warnings.

### U3. Local end-to-end check and docs

**Goal:** The whole path is proven locally and the guidance matches.

**Requirements:** R2, R3, R5, R10, R12. KTD3.

**Dependencies:** U1, U2.

**Files:** `docs/launch.md`, `receiver/README.md`.

**Approach:**
1. Follow the "First local run" list in U1, then submit the form in a browser: success, a validation error, the limit, and a no-script post.
2. Read the stored rows back with the command that will be documented (KTD13), and record which cf command reaches the same local store as the local run.
3. Update `docs/launch.md`: the deploy order (KTD3, salt secret before deploy), creating the database as a step for Benjamin, how to read submissions and delete by id, the monthly deletion of rows older than the stated period (submissions and counter rows), the note that stored text is untrusted, and that Pieter approves the privacy line. Add a short `receiver/README.md` with the first local run list.

**Test scenarios:** Test expectation: none -- this unit runs the checks the other units define; it adds no code.

**Verification:** Screenshots of each outcome; the stored rows shown by the documented command match what was typed.

---

## Verification Contract

- Receiver tests in `receiver/`: zero failures.
- Root `npm test`: zero failures, zero skipped. `npm run build`: 0 warnings.
- Browser run against the local Worker at 1440 x 900 and 390 x 844: success, validation error, limit reached, failure with the receiver stopped, and a post with scripts off.
- A search of `receiver/src` shows no SQL built by joining strings with input, no key or salt literal, and no module-level counters.
- An independent read-only review with a security focus.

## Definition of Done

- All three units meet their Verification lines and every item in the Verification Contract is done.
- R1 to R12 are each checked, with a screenshot for R2, R3, R5 and R6.
- Nothing is committed, pushed, deployed or created on the Cloudflare account.
