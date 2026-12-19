---
title: Cloudflare Preview Deploy on Pieter's Own Account - Plan
type: feat
date: 2026-12-18
topic: cloudflare-preview-deploy
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
---

# Cloudflare Preview Deploy on Pieter's Own Account - Plan

## Goal Capsule

- **Objective:** The built site is live on a `workers.dev` preview address on a new Cloudflare account that belongs to Pieter. The hero video plays from a public R2 address on the same account.
- **Product authority:** Benjamin decides scope and gives the go-ahead for each Cloudflare step.
- **Authority order:** Product Contract wins on behavior. Key Technical Decisions win on mechanism. Units override neither.
- **Execution profile:** Mostly operations. Prove each step against the live thing: `cf auth whoami`, the bucket listing, a request to the video address, and the page in a browser.
- **Stop conditions:**
  - Stop before every Cloudflare create, upload or deploy. Say in plain words what it does and whether it can be undone, then wait for Benjamin's yes.
  - Stop if `cf auth whoami` under the new profile shows the Clarity Automations account, or any account other than Pieter's.
  - Stop if R2 asks for a payment method or terms that only Benjamin or Pieter can accept in the dashboard.
  - Stop if `npm test`, the release build or `npm run check:publish` fails.
- **Tail ownership:** Benjamin commits and deploys. Nothing is committed or pushed without his request.

---

## Product Contract

### Summary

Put the current page online so Benjamin and Pieter can look at it on a real address, hosted on Pieter's own Cloudflare account and kept apart from Clarity Automations.

### Problem Frame

The page builds and passes its checks locally, but it is not online yet. The Cloudflare CLI on this Mac is signed in to Benjamin's Clarity Automations account. Pieter's site must not live there. The release build refuses a video address that is not `https:`, so the hero video needs a public home before the site can be built for release.

### Requirements

- R1. The site and its video live on a new Cloudflare account for Pieter. Nothing is created on the Clarity Automations account.
- R2. Benjamin's existing Clarity login on this Mac keeps working unchanged.
- R3. Only the hero video is uploaded. The story video stays off (owner decision in `docs/launch.md`), and the "who this is for" video does not exist yet.
- R4. The page is reachable on a `workers.dev` address and the hero video plays on it from the r2.dev address.
- R5. Only files that `npm run check:publish` allows are published.
- R6. The bio link placeholder in `docs/launch.md` gets the real preview address.

### Scope Boundaries

- No custom domain, no Cloudflare Web Analytics, no Cal.com setup, no test booking.
- The `sentral/` Worker is untouched.
- No commit or push.

### Deferred to Follow-Up Work

- Move the video to a custom domain on Pieter's domain before the real launch (r2.dev is rate-limited and meant for testing).
- Connect Pieter's domain to the Worker.
- Web Analytics token, Cal.com link, price and email (all listed in `docs/launch.md`, "Before launch").
- Hand the account over to Pieter fully (his email as owner, Benjamin as member), if he signs up with Benjamin's help.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Separate CLI profile, bound to this folder.** Create a named `cf` auth profile for Pieter's account and bind it to the site's worktree folder with `cf auth activate`. Every Cloudflare command in this plan also passes `--profile` explicitly, so a missing binding can never fall back to the Clarity login. (session-settled: user-directed — chosen over deploying under the Clarity account: Benjamin wants the site on Pieter's own account.)
- KTD2. **Benjamin creates the account in the browser.** The CLI cannot sign up. Benjamin (or Pieter with him) signs up, then completes the browser login that `cf auth create` opens.
- KTD3. **Hero video on R2 with its r2.dev address.** One bucket for the site's videos, public access through the managed r2.dev address, one object for the hero video with content type `video/mp4`. Good enough for a preview; a custom domain replaces it at launch (deferred). (session-settled: user-directed — chosen over a domain now: preview only for this step.)
- KTD4. **Assets-only deploy of `dist/`.** The site has no server code, so `cf deploy` with the `dist/` folder as its directory. Run `--dry-run` first and confirm the Worker name it will use. If the name would be something generic such as `dist`, give the Worker a clear name such as `pieter-duijst` through the smallest config `cf` accepts (decided at execution, see Open Questions).
- KTD5. **Only `hero.video` changes in content, unless the build or page proves `site.url` is needed (see Open Questions).** `content/content.json` `hero.video` becomes the r2.dev `https:` address. `story.video` and `recognise.video` stay empty.

### Open Questions

Deferred to implementation:

- Which Worker name `cf deploy ./dist` picks without a config file, and the smallest way to set it if needed.
- Whether R2 on the new account needs a payment method before the bucket can be created. If yes, stop (Goal Capsule).
- Whether `site.url` in `content/content.json` should be set to the preview address. Leave it empty unless the build or page needs it; it belongs to the domain step.

---

## Implementation Units

### U1. Pieter's account and CLI profile

**Goal:** The CLI can act on Pieter's new account from the site folder, while the Clarity login stays as it is.

**Requirements:** R1, R2. KTD1, KTD2.

**Dependencies:** none. Benjamin's signup comes first.

**Files:** none in the repo. The profile lives in the CLI's own settings.

**Approach:**
1. Benjamin signs up for the new account in the browser and confirms its email.
2. With Benjamin's yes, create the named profile (`cf auth create`) and complete the browser login as the new account.
3. Bind the profile to the site worktree folder (`cf auth activate`).
4. Check `cf auth whoami` in the site folder (new account) and in another folder (still Clarity).

**Test scenarios:**
- In the site folder, `cf auth whoami --profile <name>` lists only Pieter's account.
- In a different folder, `cf auth whoami` still shows the Clarity Automations account.
- `cf auth list` shows both profiles.

**Verification:** Both checks show the right account. If the new profile shows Clarity, stop.

### U2. Video bucket and hero video

**Goal:** The hero video has a public `https:` address on Pieter's account.

**Requirements:** R1, R3. KTD3.

**Dependencies:** U1.

**Files:** none in the repo. Source file `media/video/hero.mp4` is read, not changed.

**Approach:**
1. With Benjamin's yes, create the bucket on Pieter's account.
2. With Benjamin's yes, turn on the bucket's r2.dev public address. This makes everything in the bucket readable by anyone with the address. It can be turned off again.
3. With Benjamin's yes, upload only `media/video/hero.mp4` with content type `video/mp4`.

**Test scenarios:**
- A request to the video address answers 200 with content type `video/mp4` and the file's size.
- A range request (first bytes only) answers 206, so the browser can start playback without loading the whole file.
- The bucket listing shows one object.

**Verification:** The video plays when its address is opened directly in a browser.

### U3. Release build with the hero address

**Goal:** A release build in `dist/` that points the hero at the r2.dev address and passes every local check.

**Requirements:** R3, R5. KTD4, KTD5.

**Dependencies:** U2.

**Files:**
- Modify: `content/content.json` (`hero.video` only)
- Test: `tests/build.test.mjs` (existing; already covers https video addresses in a release build)

**Approach:**
1. Set `hero.video` to the r2.dev address.
2. Run `npm test`, `npm run build:release`, `npm run check:publish`.
3. Run the deploy as a dry run under Pieter's profile and read which Worker name and which files it would upload.

**Test scenarios:**
- `npm test` passes unchanged.
- The release build succeeds and `dist/index.html` contains the r2.dev address for the hero and no `/video/` path.
- `npm run check:publish` reports OK: no `.mp4`, no dotfiles, nothing outside the allowlist.
- The dry run lists only the `dist/` files and uses the intended Worker name.

**Verification:** All three commands pass and the dry run shows nothing unexpected.

### U4. Deploy to workers.dev and check the live page

**Goal:** The page is live on the preview address and behaves as it does locally.

**Requirements:** R4, R6. KTD4.

**Dependencies:** U3.

**Files:**
- Modify: `docs/launch.md` (replace `<worker-address>` in the bio link with the real address)

**Approach:**
1. With Benjamin's yes, deploy `dist/` under Pieter's profile. A later deploy replaces it; deleting the Worker removes it.
2. Open the live address in a browser at 1440 x 900 and 390 x 844.
3. Fill the real address into the bio link line in `docs/launch.md`.

**Test scenarios:**
- The live page loads with no console errors and no failed requests.
- The hero video plays on tap and its request goes to the r2.dev address.
- The story and "who this is for" sections show their stills, as locally.
- Paths that should not exist (`/.env`, `/sentral/`, `/video/hero.mp4`) return 404.

**Verification:** Screenshots at both sizes match the local build, and the hero video plays.

---

## Verification Contract

- `npm test` passes.
- `npm run build:release` succeeds.
- `npm run check:publish` reports OK.
- `cf auth whoami` under the new profile shows only Pieter's account before any create, upload or deploy.
- Live checks from U2 and U4 pass in a real browser.

## Definition of Done

- Pieter's account holds one bucket with the hero video, and one Worker serving `dist/` on `workers.dev`.
- Nothing was created on the Clarity Automations account, and the Clarity login still works.
- The preview address is in `docs/launch.md`.
- Benjamin has the preview address and a short list of what each Cloudflare step created and how to undo it.
- Nothing committed or pushed.

## Risks

- **Wrong account.** A step runs against Clarity. Mitigated by KTD1 (explicit profile on every command) and the whoami stop condition.
- **R2 payment method.** R2 may require a card on the new account. Stop and hand that to Benjamin; it cannot be done from the CLI.
- **r2.dev throttling.** Fine for a preview; replaced before launch (deferred).
- **Public bucket.** Anything uploaded to the bucket is public. Only the hero video goes in.

## Sources & Research

- `docs/launch.md` (launch steps, what needs Benjamin's yes), `scripts/build.mjs` (release build refuses non-https videos), `scripts/check-publish.sh` (publish allowlist).
- `cf` 1.1.0: `cf auth create` / `cf auth activate` / `--profile`, `cf r2 buckets create`, `cf r2 buckets domains managed`, `cf r2 objects put`, `cf deploy [directory] --dry-run`.
- Cloudflare docs, R2 public buckets: r2.dev is "intended for non-production traffic" and rate-limited.
