---
title: Pieter Duijst Coaching Site - Plan
type: feat
date: 2026-12-18
topic: pieter-coaching-site
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-brainstorm
execution: code
---

# Pieter Duijst Coaching Site - Plan

## Goal Capsule

- **Objective:** Launch a one-page personal website for Pieter Duijst that turns visitors from his TikTok into booked free intro calls for 1-on-1 life coaching.
- **Product authority:** Benjamin decides scope and wording. Pieter supplies the price, an email address, a Cal.com account, and later his own recorded videos and testimonials.
- **Authority order:** Product Contract requirements win on behavior. Key Technical Decisions win on mechanism. Units override neither.
- **Priority:** Speed of launch over completeness.
- **Execution profile:** Static site, no server code, no database. Prove the build with automated checks and the page with browser checks at phone and desktop width.
- **Stop conditions:** Stop and ask Benjamin before any step that changes the Cloudflare account, publishes the page, or sends anything to Pieter or anyone else. Stop if a requirement cannot be met without server code.
- **Launch gate:** The page is not published until the hero clip, the price and the booking account are in place and Pieter has approved the copy.
- **Tail ownership:** Benjamin commits and deploys. Nothing is committed, pushed or deployed without his request for that action.

---

## Product Contract

**Product Contract preservation:** changed: added R22 to R27 and reworded R2 and R12, all approved by Benjamin on 2026-12-18. R22 to R25 close gaps found in flow analysis. R26 and R27 record his direction on visual style and stand-in media. No earlier requirement lost meaning. After document review on 2026-12-18, with no scope change: R3 names the short cut as the hero clip, F1 gained the tap that shows the calendar, AE9 says "pauses", the "company details" decision states how it bounds R25, and Dependencies gained two confirmations and a contact address for Pieter to supply. Changed after review, approved by Benjamin on 2026-12-18: R3 gained the line under the headline, and R21 gained the pinned-video script.

### Summary

A single English-language page that opens with Pieter telling his story on video, explains his 1-on-1 life coaching in plain words, shows one offer with a visible price, and lets the visitor book a free intro call without leaving the page. Its look follows the coaching pages of tonyrobbins.com. His TikTok profile links to it.

### Problem Frame

Pieter coaches full time since leaving Qlik, and his only live audience is TikTok (`@pduijst`, 52 videos, 1,167 followers). A viewer who likes a video has nowhere to go: the profile has no bio and no link, and his old site `pieterduijst.com` is offline with the domain on registrar hold.

When the old site was live it could not sell. It had no price, no package and no booking button, its contact page was empty, and it led with abstract wording ("High Performance Consciousness", "360 degrees of abundance"). The TikTok data shows the same split: his life story and the money-versus-meaning theme reach people (one video at 75,380 views, story videos at 2,000 to 7,000), while abstract spiritual videos get 300 to 600 views.

None of the comparable coaches studied opens a page with a story video, so that part is untested in this niche.

### Key Decisions

- **Life coaching, not business coaching.** The career is backstory and proof, not the product. Governs R7, R13. (session-settled: user-directed — chosen over positioning him as an ex-CEO who coaches leaders: Pieter does not want to coach business topics)
- **The page opens with his story on video.** Governs R3, R4, R5. (session-settled: user-directed — chosen over a text-led page like every comparable site uses: Benjamin wants the story told by Pieter himself)
- **A short cut sits above the full video.** Governs R3. (session-settled: user-approved — chosen over only the 3-minute video at the top: few visitors watch three minutes before they know what the page is about)
- **A new site replaces the old one.** (session-settled: user-directed — chosen over repairing the WordPress site: Pieter is making a new one)
- **Company details and similar basics are left out of this work.** Bounds R25: only a short privacy note is included, and company and legal pages are deferred. (session-settled: user-directed — chosen over including legal and company pages now: launch speed is the main goal)
- **The first step is a free intro call.** Governs R9, R10, R15. (session-settled: user-approved — chosen over a paid first session or an application form: nearly every comparable coach starts with a free call)
- **The price is visible on the page.** Governs R11, R24. (session-settled: user-approved — chosen over hiding the price behind a call: a visible price builds trust and the old site had none)
- **The visual style follows tonyrobbins.com.** Governs R26. (session-settled: user-directed — chosen over an undefined style: Benjamin named that site as the reference for how the page should look)
- **His own TikTok videos and photos stand in until he records new material.** Governs R27. (session-settled: user-directed — chosen over empty placeholders: real footage of Pieter exists and performs)
- **Plain words lead, his spiritual vocabulary follows.** Governs R7, R19.
- **No health claims.** Governs R20.
- **The site does not resemble bentinhomassaro.com in look or wording.** A Dutch HBO Max documentary series about him was released in September 2026, so a visible likeness is a reputational risk. Governs R19.

### Actors

- A1. Visitor: arrives on a phone from a TikTok video, usually inside TikTok's in-app browser, knows little about Pieter, and trusts slowly.
- A2. Pieter: the coach. Takes the intro calls and delivers the coaching himself.
- A3. Benjamin: builds and maintains the site by directing AI, and is the only person who publishes changes.

### Requirements

**Page shape**

- R1. The site is one page in English, designed for a phone first.
- R2. One button label, "Book a free intro call", is used on every booking button the page itself renders, including a button that stays reachable at the top.

**Story and video**

- R3. The first screen shows a plain-language headline, one line under it that names Pieter and says he offers 1-on-1 life coaching, a short video cut of 30 to 45 seconds with Pieter's face (the hero clip), and the booking button.
- R4. The story is told as text directly below the hero. The full story video is off until Pieter records a new one (Benjamin, 2026-12-18); when it exists it sits above the story text.
- R5. Videos start only when the visitor taps them, show captions, and do not slow the first screen.
- R6. A short letter from Pieter states that this is his own experience and the visitor should take what makes sense to them.

**Who it is for**

- R7. A section describes the visitor's situation in the visitor's own words: having what people chase and still feeling empty or stuck.
- R8. The same section says who the coaching is not for and that it is not therapy or medical treatment.

**Offer and first step**

- R9. A "how it works" section shows the path: free intro call, then weekly video calls of 60 to 90 minutes with Pieter.
- R10. A section describes the free intro call: what is discussed, that the visitor speaks with Pieter himself, that there is no pressure, and that the visitor does not need to have it figured out first.
- R11. One coaching offer is shown with its price, currency, number of sessions and period.
- R12. Price, video sources, testimonials and text are changed in one place, and Benjamin publishes the change.

**Proof**

- R13. A short timeline presents his life and career as facts: childhood, the tech career with named employers, burnout at 42, coaching since about 2009.
- R14. Testimonials appear only from real, named people who agreed to be quoted, and the section is hidden while there are none.

**Booking**

- R15. The visitor picks a time for the free intro call on the page and receives a confirmation.
- R16. Booking asks for name, email and an optional phone number, and nothing more.
- R17. A FAQ answers at least: how long it takes, the language, what happens if it is not a fit, whether it is therapy, and why not just watch the videos.
- R18. The footer gives an email address, links to his TikTok, and the line that coaching is not medical treatment.

**Wording and trust**

- R19. Headlines and section titles use plain language. Terms such as "I AM", "abundance" and "consciousness" appear only in body text after the plain version.
- R20. The page makes no health, anti-ageing or cure claims and promises no specific results.

**Connection to TikTok**

- R21. The launch deliverable includes ready-to-paste TikTok bio text and the link to the page, for Pieter to add to `@pduijst`, and a short script for one pinned TikTok video in which he invites viewers to book a free intro call through the link in his bio. Pieter records and posts it himself.

**Booking resilience**

- R22. When the calendar cannot load, shows no free times, or is blocked, the visitor sees Pieter's email address and a direct link to the booking page in its place.
- R23. The booking confirmation shows the time in the visitor's own time zone and contains the video-call link and a link to reschedule or cancel, and the visitor gets one reminder before the call.
- R24. The offer section is hidden while no price is set.
- R25. A short privacy note beside the calendar says which details are collected, why, and which booking service receives them.

**Look and media**

- R26. The layout follows the home page of tonyrobbins.com closely (Benjamin, 2026-12-18: "almost copy exact html and layout of home page"): section order, band rhythm, container widths, panel shapes, heading layouts and sizes as mapped in `research/design-reference/home-blueprint.md` section 4. It is built with our own markup and styles and freely licensed fonts, and reuses none of that site's code files, images, logo, text or paid font.
- R27. Until Pieter records new material, the hero clip, story video and portraits come from his own TikTok videos and old-site photos, shown in their vertical format.

### Key Flows

- F1. From video to booked call
  - **Trigger:** A1 taps the link in Pieter's TikTok bio.
  - **Actors:** A1, A2
  - **Steps:** The first screen loads with headline, short cut and button. A1 watches or scrolls, reads who it is for and how it works, and taps the button. The page scrolls to the booking section. A1 taps to show the calendar, picks a time and enters name and email. A1 sees a confirmation and A2 receives the booking.
  - **Outcome:** A free intro call is on Pieter's calendar.
  - **Covered by:** R1, R2, R3, R9, R10, R15, R16, R23

- F2. The visitor who does not watch video
  - **Trigger:** A1 has sound off or little time.
  - **Actors:** A1
  - **Steps:** A1 reads the headline, the text version of the story, the offer and the price, then books.
  - **Outcome:** The page works without any video being played.
  - **Covered by:** R4, R5, R7, R11

- F3. Updating content
  - **Trigger:** A2 decides a new price, delivers a new video or gets a testimonial.
  - **Actors:** A2, A3
  - **Steps:** A3 changes the value in one place and publishes.
  - **Outcome:** The page shows the new content with the layout unchanged.
  - **Covered by:** R12, R14, R24

- F4. The calendar does not load
  - **Trigger:** A1 reaches the booking section inside an in-app browser that blocks the calendar.
  - **Actors:** A1
  - **Steps:** A1 taps to load the calendar. It does not appear in time. The page shows the email address and the direct booking link.
  - **Outcome:** A1 can still reach Pieter.
  - **Covered by:** R22

### Acceptance Examples

- AE1. **Covers R14.** Given no testimonials have been supplied, when the page loads, then no testimonial section, heading or empty space appears.
- AE2. **Covers R5.** Given a visitor on a phone with sound off, when the page loads, then no video plays by itself, and when the visitor taps the short cut, then it plays with captions visible.
- AE3. **Covers R4, R5.** Given the video cannot load, when the visitor scrolls, then the story text, the offer and the booking button are still usable.
- AE4. **Covers R15, R16.** Given a visitor picks a time and enters only name and email, when they confirm, then the booking succeeds without a phone number.
- AE5. **Covers R12.** Given Pieter changes the price, when the new value is entered in one place and published, then every place the price appears shows the new value.
- AE6. **Covers R19.** Given the finished page, when its headlines and section titles are read alone, then none contains "I AM", "abundance" or "consciousness".
- AE7. **Covers R22.** Given the calendar is blocked, when the visitor taps to load it, then the email address and the direct booking link appear within about eight seconds.
- AE8. **Covers R24.** Given no price is set, when the page loads, then no offer section, heading or empty space appears, and the booking button still works.
- AE9. **Covers R5.** Given the short cut is playing, when the visitor taps the full story video, then the short cut pauses.

### Success Criteria

- A visitor on a phone understands who Pieter is and what he offers from the first screen, without playing the video.
- Reaching the booking section from the first screen takes one tap.
- Success is measured in intro calls booked from the page, not in followers. The research suggests a test period of 60 to 90 days.
- The page works in TikTok's in-app browser on an iPhone and an Android phone.

### Scope Boundaries

**Deferred for later**

- A Dutch version.
- A blog, resources page and email list or free download.
- Client stories as separate pages.
- Online payment for the coaching package. The intro call is free, and Pieter agrees payment with the client afterwards.
- Embedding a feed of his TikTok clips on the page.
- Company details, full legal pages and KvK information.

**Outside this product's identity**

- Business, leadership or executive coaching as the offer.
- A product ladder of courses, memberships, recorded retreats or group programs.
- Discounts, countdown timers, struck-through prices and upsells.
- Guru framing: titles such as "teacher" or "university", and claims about ultimate truth.

**Deferred to Follow-Up Work**

- Moving the site to `pieterduijst.com` once the registrar hold is lifted.
- Replacing the stand-in TikTok footage with a purpose-recorded hero clip and story video.
- Adaptive-quality video delivery for slow mobile data.

### Dependencies / Assumptions

- **Price:** Pieter sets it. Research on life coaches with comparable audiences points to a modest package, for example 8 sessions over 3 months at 1,200 to 2,500 euros or lower for first clients (`research/competitors-creator-coaches.md`). Assumption, not decided. The number of sessions and the period must agree with the weekly rhythm in R9, or R9 is reworded when Pieter decides.
- **Booking account:** Pieter creates a Cal.com account and connects his own calendar. Until then the booking section shows only the fallback from R22.
- **Copy approval:** Pieter confirms the story text, the timeline facts and the "coaching since about 2009" line before launch. Sources disagree on his retirement timing. He also confirms who the R7 section speaks to: in his own videos he names young people, fathers, husbands and managers, while the page assumes adults after burnout, loss or a milestone age.
- **Contact address:** Pieter supplies an email address meant for the site, not his main private inbox, because an address printed on a page collects spam.
- **Testimonials:** The three on the old site come from executive contacts and predate this framing. Assumption: none are shown at launch unless Pieter confirms them.
- **Buyer:** Assumed to be adults who feel empty or stuck after burnout, divorce, loss or a milestone age. No source gives the age of people who buy life coaching after short video, and no data exists on who has paid Pieter so far.
- **Selling from a small audience is unproven.** No source showed anyone selling 1-on-1 coaching from about 1,200 TikTok followers.
- **Legal wording:** The health-claim, "not therapy" and privacy-note guidance is a cautious reading of general rules and has not been checked against Dutch or EU law. Dutch rules usually also require business identity details on a commercial site; leaving them out is Pieter's risk.
- **Hosting account:** Assumed to be Benjamin's existing Cloudflare account.

### Outstanding Questions

**Open for Benjamin**

- Which headline leads. The working choice is "I had everything people chase, and it nearly broke me. Let's talk about what actually matters." Alternatives are in `research/competitors-creator-coaches.md` and `research/reference-tony-robbins.md`. U4 uses the working choice unless Benjamin picks another before launch. Review found it too long for one phone screen: the first sentence becomes the headline and the second moves to the line below it (see KTD12).

**Resolved by Benjamin on 2026-12-18**

- R3 requires one line under the headline that names Pieter and the offer. Review found that the first screen otherwise never says what is offered.
- R21 includes a script for one pinned TikTok video. Review found that a bio link alone reaches only the few viewers who open his profile.

### Sources / Research

- `research/tiktok/tiktok-research.md` and `research/tiktok/videos.json`: all 52 videos with numbers, 35 transcripts, his own phrases for copy.
- `research/website.md`: the old site page by page and its weaknesses.
- `research/background.md`: career facts for the timeline (R13).
- `research/trends-and-framing.md`: what performs now, plain-language rewrites, health-claim risk.
- `research/landing-page-and-video.md`: page outline, video beat structure, booking tools, example sites.
- `research/competitors-creator-coaches.md`: twelve creator-led coaches, life coaching prices, TikTok bio drafts.
- `research/reference-tony-robbins.md`: the free-session flow and its wording (R10, R16, R17).
- `research/reference-bentinho-massaro.md`: the "start here" and letter pattern (R6), and the reputation risk.
- `research/design-reference/design-spec.md` and `research/design-reference/screenshots/`: measured typography, colour, spacing and components of tonyrobbins.com (R26).
- `media/pieter-source/INVENTORY.md`: his videos, stills and old-site photos, with the best file per page slot and hero-clip timings (R27).
- `research/competitors-executive-coaches.md`: kept for reference; its prices and positioning do not apply after the life-coaching decision.
- `research/social-accounts.md`: his accounts and which are confirmed.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Static files, no framework.** The page is plain HTML, CSS and a small amount of JavaScript, with no server code and no database. One page with no user accounts needs neither, and a non-coding owner is better served by fewer moving parts. Serves R1.
- KTD2. **One content file, rendered at build time.** All changeable content lives in `content/content.json`. A build script with no dependencies fills `src/template.html` and writes the finished page to `dist/`. Rendering at build time, not in the browser, keeps the text readable when scripts are blocked. Serves R12, R14, R24 and AE3.
- KTD3. **Hosted as Cloudflare Workers static assets, deployed with the `cf` CLI.** The repo has no Wrangler file, so `cf` applies (`cf` 1.1.0, `cf deploy` on the `dist/` folder). Cloudflare documents Workers static assets as the path for new projects. (session-settled: user-approved — chosen over other hosts: Benjamin's projects run on Cloudflare and he approved a static Cloudflare site)
- KTD4. **Videos are MP4 files in an R2 bucket, not static assets and not YouTube.** Workers static assets do not support range requests, which iPhone Safari needs to play video. R2 does, has free egress, and sets no cookies. Serves R5, R27. (session-settled: user-approved — chosen over YouTube: no adverts, no suggested videos, no cookies; the cost is no adaptive quality on slow data)
- KTD5. **Videos are H.264 with a poster image and no preloading.** Most source files are HEVC, which Chrome and Firefox often cannot play. `preload="none"` plus a poster means no video bytes load before the tap. Serves R5.
- KTD6. **Captions are WebVTT tracks, shown by default.** The recommended hero cut has no burned-in text, so a caption track keeps captions editable and correctable. Captions are machine-drafted and corrected by hand. Serves R5.
- KTD7. **Booking is a Cal.com inline embed that loads only after a tap.** The tap is on the booking section's own control, labelled "Show available times". The page's booking buttons only scroll to the section and never load the calendar. Cal.com's free plan covers reminders, an automatic video link, calendar sync and a page event on a completed booking. Loading on tap keeps the first screen fast and avoids setting third-party cookies before the visitor acts. Serves R15, R16, R23. (session-settled: user-approved — chosen over Calendly, TidyCal and Google appointment schedules: the others lack free reminders or a completed-booking event)
- KTD8. **The booking fallback is static HTML that stays visible.** The email address and direct booking link are in the page from the start and remain below the calendar in every state. After the tap a loading message shows in a reserved space. The calendar replaces it when the embed reports ready, and a short line pointing to the email and link replaces it after about eight seconds. A calendar that arrives late still appears. Cal.com's embed has no signal for a calendar with no free times, so keeping the fallback visible is what covers that case. This makes the blocked, slow, no-script and no-free-times cases the same case. Serves R22.
- KTD9. **Visits are counted with Cloudflare Web Analytics, bookings in Cal.com.** Web Analytics has no custom events and does not record link tags, so booked calls and their source are read from the booking tool. The TikTok bio link carries a source tag, and the page passes it into the Cal.com embed so each booking records it. A `workers.dev` address has no one-click analytics, so the page carries Cloudflare's beacon snippet with a site token held in the content file, left out while the token is empty. That beacon is the only tracking script, and no cookie banner is planned. Serves the booked-calls success criterion.
- KTD10. **Design tokens come from the measured reference, with free fonts.** Suisse Int'l is commercial, so headlines use Inter Tight and body text uses Inter. IBM Plex Mono is used for small labels as on the reference. Font files are hosted with the site, not loaded from a font service, so no visitor data goes to a third party. Serves R26.
- KTD11. **Orange carries black text only.** White on the reference's orange measures 2.2:1 and fails WCAG AA. Footer small text is at least 60 percent opacity for the same reason. Serves R26.
- KTD12. **Vertical video is the hero panel on phones and a right-hand column on desktop.** All source footage is 9:16. It is never stretched into a wide panel, and 720-pixel sources are shown no wider than about 400 pixels on desktop. On a phone the first screen stacks headline, then video panel, then button, and all three fit in a visible area of about 390 by 650 pixels below the sticky header: the headline takes at most four lines, and the video panel's height is capped with small-viewport units so the button is visible without scrolling. Serves R3, R27.
- KTD13. **Tests use the Node built-in test runner and `playwright-cli`.** Both are installed, so the project adds no dependencies. Build output is checked by unit tests; behaviour is checked in a real browser at 390 and 1440 pixels.
- KTD14. **The site launches on a `workers.dev` address.** `pieterduijst.com` is on registrar hold with unknown access. (session-settled: user-approved — chosen over waiting for the domain: launch speed is the main goal; the TikTok link is changed once when the domain moves)
- KTD15. **Raw source media and third-party reference code stay out of git and out of the deployed folder.** Only prepared, web-sized files are deployed. Prepared videos live in `media/video/`, which is git-ignored and never copied into `dist/`, because a video served as a static asset would not play on iPhone (KTD4).

### High-Level Technical Design

Build and delivery:

```mermaid
flowchart TB
  C[content/content.json] --> B[build script]
  T[src/template.html, styles, scripts] --> B
  M[media/pieter-source] --> P[media preparation]
  P --> A[posters, portraits, captions]
  P --> V[H.264 video files]
  A --> B
  B --> D[dist/]
  D -->|cf deploy| W[Cloudflare Workers static assets]
  V -->|upload| R[R2 bucket]
  W --> Page[Visitor's browser]
  R -->|video on tap| Page
  Cal[Cal.com] -->|calendar on tap| Page
```

Booking section states:

```mermaid
stateDiagram-v2
  [*] --> Idle: page loads
  Idle --> Loading: visitor taps Show available times
  Loading --> Ready: embed reports ready
  Loading --> TimedOut: about eight seconds pass
  TimedOut --> Ready: embed reports ready late
  Ready --> Booked: booking completed
  Booked --> [*]
```

| State | What the visitor sees |
|---|---|
| Idle | Privacy note, the "Show available times" control, email address and direct booking link |
| Loading | A loading message in a space of fixed minimum height, email and link |
| Ready | The calendar in that space, email and link below it |
| TimedOut | A line saying the calendar did not load and pointing to the email and link |
| Booked | Cal.com's confirmation, email and link below it |

The email address and direct booking link are visible in every state. A missing booking account keeps the section in `Idle` with no load control and no direct link, showing the email address only.

### Output Structure

```text
content/content.json          all changeable text, price, media paths, links
src/template.html             page markup with placeholders
src/styles.css                design tokens and components
src/site.js                   video and booking behaviour
src/fonts/                    Inter, Inter Tight, IBM Plex Mono (OFL)
scripts/build.mjs             renders content into dist/
scripts/serve.mjs             serves dist/ locally for browser checks
scripts/prepare-media.sh      cuts, converts and resizes source media
scripts/check-media.sh        confirms codec, size and duration of prepared media
media/site/                   prepared images, posters, captions
media/video/                  prepared videos for R2, not committed, never in dist/
tests/*.test.mjs              build, design and content checks
tests/video.spec.md           browser scenarios for video
tests/booking.spec.md         browser scenarios for booking
tests/smoke.md                device and accessibility checklist with results
dist/                         build output, not committed
docs/launch.md                TikTok bio text and launch checklist
```

### Assumptions

- Cal.com's booking form can be reduced to name, email and optional phone on the free plan. The API documents field replacement; the optional-phone setting was not confirmed.
- R2 serves partial responses that iPhone Safari accepts. The S3 API documents range support; behaviour on a real iPhone is unverified.
- An R2 bucket can be made public without a custom domain through its `r2.dev` address. Cloudflare marks that address as meant for development: it is rate-limited, has no caching, and its bandwidth may be throttled. Traffic from an account of about 1,200 followers is assumed to stay within that, and playback is proven on mobile data before launch.
- Cal.com's embed sets no cookies before the visitor taps to load it, and none after the tap beyond what the booking itself needs. U6 checks the second half.
- Cal.com's embed forwards a source tag to the booking on the free plan. Cal.com documents this for embeds; the free plan was not confirmed.

### Sequencing

U1 and U3 have no dependencies and can run in parallel. U2 needs U1. U4 needs U1, U2 and U3. U5 and U6 need U4. U7 needs U5 and U6. U8 needs U7 and the launch gate.

U7 is the first unit that touches the Cloudflare account: it creates the video bucket and a preview deploy so the page can be tested on real phones before launch. The preview address is not shared or linked anywhere. U8 is the production deploy.

### Risks

| Risk | Effect | Handling |
|---|---|---|
| Calendar blocked in TikTok's in-app browser | Bookings fail where most visitors are | KTD8 fallback; device test in U7 before launch |
| iPhone will not play video from the chosen host | Hero is dead on iPhone | Prove playback on a real iPhone in U8 before the page is announced; fall back to Cloudflare Stream |
| `r2.dev` rate limit after a viral video | Video stops loading | Poster and story text remain; move video to a custom domain or Stream |
| Source footage is soft, with wind noise | First impression suffers | Hero clip A chosen for clean picture and no burned-in text; listen before use; shot list in the inventory for replacement |
| A wrong deploy command or a loose build copy publishes raw media, reference code or another project's secrets file | Private files become public | The build copies only named folders; an allowlist check on `dist/` and the bucket runs before every deploy (Verification Contract) |
| Machine captions misquote him | Trust | Hand-correct captions in U3; Pieter approves copy before launch |
| Unverified Dutch legal requirements | Pieter's exposure | Stated in Dependencies; R25 note included; full legal pages deferred by decision |
| Another project's folder `sentral/` is present in this worktree | Wrong files committed or deployed | U1 excludes it from git and from `dist/`; Benjamin to resolve its origin |

---

## Implementation Units

### U1. Project skeleton and build

- **Goal:** A build that turns one content file and one template into a finished static page.
- **Requirements:** R12, R14, R24, AE1, AE5, AE8. KTD1, KTD2, KTD13, KTD15.
- **Dependencies:** none
- **Files:** `package.json`, `scripts/build.mjs`, `scripts/serve.mjs`, `content/content.json`, `src/template.html`, `tests/build.test.mjs`, `.gitignore`
- **Approach:**
  1. `content/content.json` holds every changeable value: texts per section, offer fields, testimonials list, image and caption paths, video addresses, booking link, email, TikTok link, analytics token.
  2. The build script replaces placeholders, repeats list blocks, and drops a whole section when its content is empty. It assigns each remaining section its black or white band by position after hidden sections are dropped, with the hero and footer fixed black.
  3. Output goes to `dist/`. The build copies only the page, styles, script, `src/fonts/` and `media/site/`, by name. It never copies `media/video/`, `media/pieter-source/`, `research/` or anything else.
  4. Add to the existing `.gitignore`, keeping its `research/design-reference/tonyrobbins-source/` rule: `dist/`, `media/pieter-source/tiktok/`, `media/video/`, `sentral/`, `.dev.vars`, `.env*`.
  5. Set the `name` in `package.json` to `pieter-duijst`. The `cf` CLI uses it as the Worker name, which becomes part of the public address. The folder name is misspelled and must not be used.
  6. `scripts/serve.mjs` is a small static file server with no dependencies, used by the browser checks.
- **Execution note:** Write the build tests first; they are the contract for content changes.
- **Test scenarios:**
  - Covers AE1. Empty testimonials list: the output contains no testimonial section or heading.
  - Covers AE8. Offer with no price: the output contains no offer section, and the booking button is present.
  - Covers AE5. Changing the price in the content file changes every occurrence in the output.
  - A full offer renders price, currency, number of sessions and period.
  - Two testimonials render two named quotes in order.
  - Text containing `<`, `&` or quotes is escaped in the output.
  - A placeholder with no matching content value fails the build with a message naming the key.
  - The build output contains no leftover placeholder markers.
  - `dist/` contains no `.mp4` file, no dotfile, and no file outside the allowlist of page, styles, script, fonts with licence files, and `media/site/` images and captions.
  - With testimonials and offer hidden, no two neighbouring sections share a band colour.
  - Link and media values that are not `https:`, `mailto:` or a relative path fail the build.
  - With an empty analytics token, the output contains no analytics snippet.
- **Verification:** The build produces `dist/index.html` from the content file, and all build tests pass.

### U2. Design system

- **Goal:** The visual language of the reference, as reusable styles.
- **Requirements:** R1, R2, R26. KTD10, KTD11.
- **Dependencies:** U1
- **Files:** `src/styles.css`, `src/fonts/`, `tests/design.test.mjs`
- **Approach:**
  1. Define tokens from `research/design-reference/design-spec.md`: palette, type scale for phone and desktop, spacing, radii, container width.
  2. Build the components the page needs: black and white bands, section opener with label and dot, pill buttons with hover and focus states, rounded media panel with bottom gradient, timeline, FAQ accordion, sticky header, a closing call-to-action strip in the accent orange with black text, footer.
  3. Self-host the three OFL font families with their licence files, and declare fallbacks so text shows before fonts load.
  4. Respect the reduced-motion setting.
- **Patterns to follow:** The mapping table in section 11 of the design spec, and its "Do not copy" list.
- **Test scenarios:**
  - Every text and background colour pair used meets WCAG AA contrast, computed from the token values.
  - No rule places white text on the accent orange.
  - The stylesheet references no font file outside `src/fonts/` and no external font service.
  - Buttons and links have a visible focus style.
- **Verification:** The design tests pass. The comparison with the reference screenshots is done once on the real page in U4, not on a separate sample page.

### U3. Media preparation

- **Goal:** Web-ready stand-in media cut from Pieter's own footage.
- **Requirements:** R3, R4, R5, R27. KTD5, KTD6, KTD12.
- **Dependencies:** none
- **Files:** `scripts/prepare-media.sh`, `scripts/check-media.sh`, `media/site/` (posters, portraits, `hero.vtt`, `story.vtt`), `media/video/` (the two prepared videos, git-ignored)
- **Approach:**
  1. Cut the hero clip from candidate A in `media/pieter-source/INVENTORY.md` (44 seconds, no burned-in text), and convert it to H.264 with sound levelled.
  2. Prepare the story video from the same source file, starting where his own story begins, converted to H.264.
  3. Export posters and portraits from the stills. The two posters use different frames so the hero and story panels do not look the same.
  4. Draft captions with the local speech-to-text tool, then correct them against the audio by hand.
  5. Resize every image to the sizes the layout uses.
- **Execution note:** This is media processing; verify by playing the results, not by unit tests.
- **Test expectation:** none -- the unit produces media files, with no code behaviour to assert. `scripts/check-media.sh` confirms codec, size and duration.
- **Verification:** Both videos play in Safari, Chrome and Firefox, each caption line matches the spoken words, the poster shows his face clearly, and every prepared file is under 25 MiB.

### U4. Page sections and copy

- **Goal:** The complete page, top to bottom, with real copy.
- **Requirements:** R1 to R4, R6 to R11, R13, R17 to R20, R26, R27, AE3, AE6. KTD12.
- **Dependencies:** U1, U2, U3
- **Files:** `src/template.html`, `content/content.json`, `tests/content.test.mjs`
- **Approach:**
  1. Lay out the sections in this order: sticky header, hero, story with text, letter, "do you recognise this", how it works, the free call, offer, timeline, testimonials, FAQ, booking, footer.
  2. Write the copy from his own words in the transcripts and the plain-language rewrites in the research, and mark each fact that needs Pieter's confirmation in the content file.
  3. Place the vertical video per KTD12, including its first-screen budget, and keep headline text off his face.
  4. Put a booking button in the header, in the hero, directly after the offer, and in the closing strip before the footer. Each one scrolls to the booking section, lands below the sticky header, and jumps without animation when reduced motion is on.
  5. Use the working headline from Outstanding Questions, split per KTD12, unless Benjamin picks another.
- **Patterns to follow:** Section rhythm in section 9 of the design spec; the free-session wording in `research/reference-tony-robbins.md`.
- **Test scenarios:**
  - Covers AE6. No headline or section title in the output contains "I AM", "abundance" or "consciousness".
  - Every booking button rendered by the page carries the label "Book a free intro call". The "Show available times" control inside the booking section is not a booking button.
  - At 390 by 650 pixels the headline, the line under it, the video panel and the hero booking button are all visible without scrolling.
  - The line under the headline contains Pieter's name and the words "1-on-1" and "coaching".
  - The output contains none of a listed set of health and result claims (for example "cure", "heal", "younger", "guarantee").
  - The page contains the "not therapy or medical treatment" statement in the who-it-is-for section and the footer.
  - The FAQ contains the five required questions.
  - Covers AE3. With all video elements removed from the output, the headline, story text, offer and booking button remain.
  - The page has exactly one top-level heading, and section headings descend without skipping a level.
- **Verification:** The page reads as a complete story at 390 and 1440 pixels with no placeholder text, every requirement in the list has a visible counterpart, and screenshots of each section match the reference screenshots in rhythm, type and button shape.

### U5. Video behaviour

- **Goal:** Tap-to-play video that never blocks the page.
- **Requirements:** R5, AE2, AE3, AE9. KTD5, KTD6.
- **Dependencies:** U4
- **Files:** `src/site.js`, `src/template.html`, `tests/video.spec.md`
- **Approach:**
  1. Show the poster with a play control; load and play the video on tap, inline, with sound on and captions on.
  2. After the tap, use the browser's own video controls for pause, sound, captions and fullscreen. No custom player is built.
  3. Pause any other playing video when one starts.
  4. When a clip ends, show its poster again with a replay control.
  5. On a load error, keep the poster and show a short line pointing to the story text.
  6. Browser tests use local video files from `media/video/`; the R2 addresses are used only on the preview and live pages.
- **Test scenarios:**
  - Covers AE2. On load at 390 pixels, no video is playing and no video data has been requested.
  - Covers AE2. Tapping the hero clip starts playback with captions visible.
  - Covers AE9. Starting the story video pauses the hero clip.
  - Covers AE3. With the video address unreachable, tapping shows the fallback line and the rest of the page still scrolls and responds.
  - The play control is reachable and operable by keyboard, and has a text label.
- **Verification:** The scenarios pass in a real browser run at phone width.

### U6. Booking

- **Goal:** A calendar on the page that fails safely.
- **Requirements:** R15, R16, R22, R23, R25, AE4, AE7. KTD7, KTD8.
- **Dependencies:** U4
- **Files:** `src/site.js`, `src/template.html`, `content/content.json`, `tests/booking.spec.md`, `docs/launch.md`
- **Approach:**
  1. Render the email address, the direct booking link and the privacy note as static HTML. The privacy note sits above the "Show available times" control, because that tap is what first contacts the booking service.
  2. Load the calendar only when the visitor taps "Show available times", and follow the state diagram and state table above. Reserve a fixed minimum height for the calendar so the page does not jump.
  3. Pass the source tag from the page address into the embed so the booking records where the visitor came from.
  4. Record the Cal.com settings Pieter's account needs in `docs/launch.md`: fields limited to name, email and optional phone; video link; one reminder; reschedule and cancel links; his available hours; and no analytics, pixel or tag-manager apps on the account or the intro-call event.
  5. With no booking link in the content file, keep the section in `Idle` with the email address only.
- **Execution note:** The test booking needs a Cal.com account that Benjamin creates or approves. A real test booking sends confirmation emails, so each one needs his go-ahead at the time.
- **Test scenarios:**
  - Covers AE7. With the calendar script blocked, the email and booking link are visible after the timeout.
  - With scripts disabled, the email and booking link are visible.
  - With no booking link configured, the calendar is never requested and the fallback is shown.
  - Before the visitor taps, no request goes to the booking service.
  - The privacy note is visible in every state.
  - With the calendar ready, the email and booking link are still visible below it.
  - With a calendar that reports ready after the timeout, the calendar appears and the email and link stay.
  - After a test booking, every cookie and storage entry set by the page and the calendar frame is listed. If any is not needed for the booking itself, stop and take the no-cookie-banner decision in KTD9 back to Benjamin.
  - Covers AE4. With a test account, a booking with only name and email completes and the confirmation shows the visitor's time zone.
- **Verification:** A test booking arrives in the calendar with a video link, and a blocked calendar shows the fallback.

### U7. Accessibility, speed and device pass

- **Goal:** Proof that the page works for a real visitor on a real phone.
- **Requirements:** R1, R5, success criteria. KTD13.
- **Dependencies:** U5, U6
- **Files:** `tests/smoke.md`, `docs/launch.md`
- **Approach:**
  1. Run the page in a browser at 390 by 650, 390 and 1440 pixels and capture screenshots of every section.
  2. Check keyboard order, focus visibility, tap-target size, contrast, reduced motion, and that the sticky button does not cover content.
  3. Measure the first screen's weight and load time on a slow mobile profile.
  4. Create the R2 bucket with the `cf` CLI's logged-in session, turn on its public `r2.dev` address, and upload the two prepared videos with content type `video/mp4`. No R2 access keys are created or stored, and the bucket holds only those two files.
  5. Write the two video addresses into `content/content.json`, rebuild, run the publish check from the Verification Contract, and deploy a preview with `cf previews deploy ./dist`. Record the preview address in `tests/smoke.md`.
  6. Open the preview from a link inside TikTok's in-app browser on an iPhone and an Android phone, on mobile data, and run F1 and F4. Confirm both videos play with captions.
- **Execution note:** Steps 4 and 5 change the Cloudflare account. Each needs Benjamin's approval at the time, with a plain-language description of what it does and whether it can be undone. Step 6 needs real phones and Benjamin. The preview address is not shared with Pieter or linked anywhere.
- **Test expectation:** none -- this unit verifies existing behaviour and adds no feature code. Its checklist and results are recorded in `tests/smoke.md`.
- **Verification:** Every checklist item is marked with its result, and each failure is fixed or listed as a known limit.

### U8. Launch

- **Goal:** The page live, measured, and linked from TikTok.
- **Requirements:** R21, success criteria. KTD3, KTD4, KTD9, KTD14.
- **Dependencies:** U7, and the launch gate in the Goal Capsule
- **Files:** `docs/launch.md`
- **Approach:**
  1. Review the changes against the security rules in `~/.claude/CLAUDE.md` and run the publish check from the Verification Contract. Report any breach to Benjamin before deploying.
  2. Deploy with `cf deploy ./dist`, always naming the folder. Record the full `workers.dev` address in `docs/launch.md`.
  3. Add that address in Cloudflare Web Analytics, copy the site token into `content/content.json`, rebuild and deploy again.
  4. Confirm video playback on a real iPhone on mobile data from the live address, and run F1 and F4 once more inside TikTok's in-app browser.
  5. Write the TikTok bio text, the tagged link and the pinned-video script in `docs/launch.md` for Benjamin to pass to Pieter.
- **Execution note:** Steps 2 and 3 change the Cloudflare account. Each needs Benjamin's approval at the time, with a plain-language description of what it does and whether it can be undone. Nothing is sent to Pieter by the agent.
- **Test expectation:** none -- deployment and configuration. Verified against the live address.
- **Verification:** The live address serves the page, both videos play on an iPhone, a test booking completes, a visit shows in Web Analytics, and `docs/launch.md` holds the bio text and link.

### U9. Rebuild layout on the reference home page

- **Goal:** The page reads as the reference home page at 1440 and 390 pixels, with Pieter's content.
- **Requirements:** R26, R4, R27. KTD10, KTD11, KTD12.
- **Dependencies:** U1 to U7 (local part). Runs before U8.
- **Files:** `src/template.html`, `src/styles.css`, `src/site.js` (only the hero overlay hiding while playing), `content/content.json` (new short labels only), `scripts/prepare-media.sh` and `media/site/` (stills for panels), `tests/design.test.mjs`, `tests/build.test.mjs`, `tests/content.test.mjs`, `tests/smoke.md`
- **Approach:** Follow `research/design-reference/home-blueprint.md` sections 2 to 5 section by section:
  1. Wrapper 20/40 padding with a 1600 cap; header with tracked uppercase name and small pill.
  2. Hero as one rounded media panel filling the first screen (inset 20/10), text and pill bottom-left, the vertical video in the right slot on desktop; on phone the panel is the video poster with text on it.
  3. Story in halves with a sticky still panel; letter on a full-bleed tone band with portrait; "sounds like you" in halves with a grey "not for" panel.
  4. How it works as three tall cards on black; free call as the black split block with a fact tile.
  5. Offer as two-thirds heading plus stat grid; timeline as a grey panel list; FAQ in halves; booking as centred opener plus wide grey card holding the calendar.
  6. Closing as a full-bleed dark media band with centred heading; five-column footer.
  All existing hooks (`data-video`, `data-booking-*`, `data-action="book"`, `data-section`) keep their names so `src/site.js` behaviour is unchanged. Hidden sections (offer without price, testimonials) stay hidden.
- **Correction (Benjamin, 2026-12-18, after seeing the first U9 build):** "take his whole front page exactly, only change text and images, and check screenshots against each other". The page now carries every reference home section R1 to R14 in the reference's own order and geometry, each filled with Pieter's content; the approach list above is superseded where it differs. FAQ is the only added section. A section is done only when its screenshot matches the reference screenshot side by side at 1440 and 390.
- **Patterns to follow:** existing template syntax in `scripts/build.mjs`; surface colour model in `src/styles.css`.
- **Test scenarios:** build passes with empty launch values; hero panel holds headline, line, booking button and play button; every band class matches the mapping; no reference text, image or font name in `dist/`; first screen at 390x650 shows headline, line and booking button; booking and video browser specs still pass.
- **Verification:** `npm test` passes; screenshots of every section at 1440 and 390 sit side by side with `research/design-reference/screenshots/home-*`; `tests/smoke.md` rerun.

---

## Verification Contract

| Gate | Command or method | Applies to |
|---|---|---|
| Build | `npm run build` produces `dist/index.html` with no errors | U1, U4 |
| Unit and content checks | `npm test` (Node built-in test runner, `tests/*.test.mjs`) passes | U1, U2, U4 |
| Browser behaviour | `playwright-cli` run at 390 and 1440 pixels covering the U5 and U6 scenarios | U5, U6, U7 |
| Media check | `ffprobe` confirms H.264, expected duration and size under 25 MiB for each prepared video | U3 |
| Visual check | Screenshots of every section at both widths compared with `research/design-reference/screenshots/` | U4, U7 |
| Device check | F1 and F4 run inside TikTok's in-app browser on an iPhone and an Android phone, on mobile data | U7 (preview), U8 (live) |
| Security rules | Before deploy, review the changes against `~/.claude/CLAUDE.md` security rules and confirm no keys, no server code and no database were added | U7, U8 |
| Publish check | Before every deploy: list `dist/` and run `cf deploy ./dist --dry-run`; fail on any file outside the allowlist (page, styles, script, fonts with licence files, `media/site/` images and captions), on any dotfile, `.dev.vars`, `.env` or source map, and on anything from `sentral/`, `media/pieter-source/`, `media/video/` or `research/`. List the R2 bucket and confirm it holds only the two prepared videos | U7, U8 |

---

## Definition of Done

- Every requirement R1 to R27 has a visible counterpart on the page or in `docs/launch.md`, and every acceptance example passes.
- All gates in the Verification Contract pass, with results recorded.
- The page contains no placeholder text, and every fact marked for Pieter's confirmation is confirmed or removed.
- The launch gate is met: hero clip, price and booking account are in place, and Pieter has approved the copy.
- No code, image, logo, text or font file from tonyrobbins.com is in `src/`, `media/site/` or `dist/`.
- The repository contains no raw source video, no build output, and nothing from the unrelated `sentral/` folder.
- The deployed folder and the R2 bucket contain only allowlisted files, and no access key or token other than the public analytics site token is in the repository.
- Experiments and abandoned attempts are removed from the diff.
- Per unit: its Verification line is true and its test scenarios pass.
