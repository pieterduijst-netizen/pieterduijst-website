Note, 2026-12-18: this log predates the short blue and white page (plan 2026-12-18-007); section names in it may no longer exist.

# Smoke checklist (unit U7, local part)

What this is: proof from a real browser that the built page works for a visitor. It covers steps 1
to 3 of U7 only. The real-phone and Cloudflare steps are at the end, under "Waiting for the owner".

Run date: 2026-12-18. Build: `npm run build`, served with `npm run serve` (port 4173).
Browser: branded Chrome, driven by `playwright-cli` (`run-code`). Viewports 390 x 650, 390 x 844,
1440 x 900, plus 320 x 640 for the scroll and overflow checks. Screenshots were saved in a temporary
folder outside the repository and are not part of the repo. Results use PASS, FAIL or NOT RUN. The
video and booking scenarios are not repeated here; see `tests/video.spec.md` and
`tests/booking.spec.md`.

## 1. Look of every section

- PASS. Screenshot of every section at 390 wide (hero, story, letter, recognise, how, call, timeline,
  faq, booking, closing, footer) viewed; no overflowing, overlapping or clipped text, no broken
  alignment, no image over text. (In element screenshots the sticky header sometimes appears on top
  of a section; that is the header following the scroll, not a fault.)
- PASS. The same sections at 1440 wide viewed; layout is the two-column design, nothing clipped.
- PASS. First screen at 390 x 650: headline (3 lines), line under it, the video panel and the
  "Book a free intro call" button are all visible without scrolling. The button's bottom edge is at
  626 px of 650 (KTD12).
- PASS. First screen at 1440 x 900: headline, button and the vertical video panel on the right.
- PASS. Contrast: computed text colour against its background colour for every visible text node
  (outside the video panels); no text is under 6:1 for normal size or 4.5:1 for large size, so all
  pass WCAG AA with margin. Text drawn by Chrome on the video (captions, controls) is not covered.
- PASS. The offer section is hidden, as intended, until price, currency, sessions and period are set.
  Not looked at here because it does not render.

## 2. No sideways scroll

- PASS. 320 wide: page width 320, no element extends past the right edge.
- PASS. 390 wide: page width 390, no element extends past the right edge.
- PASS. 1440 wide: page width 1440, no element extends past the right edge.

## 3. Page basics

- PASS. `lang="en"`, title "Pieter Duijst | 1-on-1 life coaching", a meta description, and the
  viewport tag are present.
- PASS. Exactly one `h1`; headings go h1, h2 (nine), h3 in order, no skipped level.
- PASS. The one `<img>` (the portrait) has alt text. The two videos have an `aria-label`, and their
  posters are shown by the video element. (If a testimonial video or image is added later, check
  its alt text again.)
- PASS. Every link, button, FAQ question and video has a name (visible text or `aria-label`); none
  is empty.
- PASS. Every booking button the page renders says "Book a free intro call" (three: header, hero,
  closing strip).

## 4. Keyboard

- PASS. Tab order from the top at 390 wide: brand link, header "Book a free intro call", the hero
  "Play" button, hero "Book a free intro call", the story "Watch my full story" button, the seven
  FAQ questions, the TikTok message link, the closing button, the footer TikTok link, then it leaves
  the page. Nothing skipped, nothing trapped, order matches the reading order. (The videos themselves
  are not tab stops until they have started; the Play button is the stop.)
- NOT RUN. The same tab order at 1440 wide. The markup is the same at both widths; only layout
  changes.
- PASS. Focus ring on every link, button, FAQ question: a 3 px solid ring offset by 3 px, orange on
  dark bands and black on light and orange bands (read from the computed style on each stop).
- FAIL, FIXED. Focus ring on the video: the ring was drawn outside the video panel, which clips
  with `overflow: hidden`, so a keyboard user saw no ring. Fix in `src/styles.css`:
  `.media-panel > video:focus-visible { outline-offset: -3px; }` draws it inside. Checked in a
  screenshot after starting the hero clip from the keyboard: orange ring visible all round.
- FAIL, FIXED. Sticky header covering the focused control: tabbing backwards (Shift+Tab) up through
  the FAQ left "How long does it take?" at 37 px from the top, under the 64 px header. Fix in
  `src/styles.css`: `a, button, summary, video { scroll-margin-top: var(--header-h); }`. Rechecked
  with twelve Shift+Tab steps: every stop is at 69 px or lower. (A page-wide `scroll-padding-top`
  was tried first and rejected: with the existing `[id] { scroll-margin-top }` rule it counted the
  header twice and pushed every booking jump 64 px too far.)
- PASS. FAQ: Enter opens and closes a question, Space opens and closes it (tested on the first
  question).
- PASS. Spacebar on the started video pauses it (controls reachable by keyboard).

## 5. Tap targets and the sticky header

- FAIL, FIXED. Tap target size at 390 wide: the TikTok message link in the booking section was 247 x
  21 px. Fix in `src/styles.css`: `.booking__fallback p > a:only-child` is now a flex box with
  `min-height: var(--tap)` (44 px). Rechecked: every link, button and FAQ question is at least 44 x
  44 px. Not changed: links written inside a sentence (the direct Cal.com link and the email link
  that appear once those settings are filled in) stay inline text, which WCAG 2.5.8 allows; look at
  them on the real phone.
- PASS. Each "Book a free intro call" button (header, hero, closing) lands the booking section so
  its label starts 40 px below the sticky header and its heading is fully visible. Measured after
  the click at 390 x 844, 390 x 650, 320 x 640 and 1440 x 900: header bottom 64 px (80 px at 1440),
  heading top at 143 to 144 px (201 px at 1440).

## 6. Reduced motion

- PASS. With `prefers-reduced-motion: reduce`: `scroll-behavior` is `auto`, no running animations,
  no transition on any link or button, and a booking-button click jumps straight to the section
  (150 ms after the click it is already at the final position).
- PASS. Without the preference: `scroll-behavior` is `smooth`.

## 7. First screen: weight, requests, timing

Measured at 390 x 844 on a fresh load with the cache off, before any tap. The local server sends
files uncompressed; Cloudflare will compress the HTML, CSS and JS, so real bytes will be a little
lower.

- PASS. Weight: 327,652 bytes (about 320 KiB) in 10 network requests. Chrome also lists 3 `data:`
  images (its own video-control icons); they are not network requests.
- PASS. Requests: the page `/` (14,421 B), `styles.css` (29,604), `site.js` (9,503), two posters
  `hero-poster.jpg` (82,165) and `story-poster.jpg` (75,432), two caption files `hero.vtt` (1,267)
  and `story.vtt` (3,943), three fonts `InterTight-latin-var.woff2` (45,115),
  `Inter-latin-var.woff2` (48,459), `IBMPlexMono-Regular-Latin1.woff2` (17,743). The browser also asks
  for `/favicon.ico` (see below).
- PASS. Heaviest files: `hero-poster.jpg` 82 KB, `story-poster.jpg` 75 KB, `Inter-latin-var` 48 KB,
  `InterTight-latin-var` 45 KB, `styles.css` 30 KB. The two posters are 48 percent of the bytes.
- PASS. No video bytes before a tap: zero requests to `/video/` or any `.mp4`.
- PASS. No third-party request before a tap: every request goes to the page's own address. No
  analytics beacon is loaded (the token is empty).
- PASS. No cookie, no local storage and no session storage set before a tap.
- PASS. Timing with no throttling: first paint 60 ms, page load done at 33 ms (local, only a
  baseline).
- PASS. Timing on a throttled "slow 4G" profile (1.6 Mbit/s down, 750 kbit/s up, 150 ms delay),
  three runs, cache off: first contentful paint 0.81 to 0.82 s, largest paint (the hero poster) about
  1.75 s, load done about 1.84 s.
- PASS. Timing on a throttled "slow 3G" profile (400 kbit/s, 400 ms delay), three runs: first
  contentful paint 2.8 to 2.9 s, largest paint (the hero poster) 6.9 s, load done about 7.1 s.
  Throttling was set through Chrome's network emulation in the `playwright-cli` session; it works
  (the numbers change with the profile). The plan sets no timing target; the 6.9 s on slow 3G is
  recorded as a known limit, mainly the 157 KB of posters.
- FAIL, NOT FIXED. No favicon: `/favicon.ico` returns 404 (one extra request, an error in the
  console, blank tab icon). The fix is a new icon file plus a `<link>` in the template, which is a
  new asset and not a small fix.
- FAIL, NOT FIXED (known limit, small). The story video's poster (75 KB) and both caption files
  load before any tap although the story video is far below the first screen. A video poster cannot
  be loaded lazily with a plain `poster` attribute; fixing it means changing how the page sets the
  poster, which touches `src/site.js`. Not done.

## Fixes made in this pass

All in `src/styles.css`; `npm test` stays at 84 passing, 0 failing; `npm run build` reports 0
warnings.

1. Focus ring on the video panel is drawn inside the panel (it was clipped).
2. Focused controls keep a header's height of space above them when the browser scrolls to them
   (`scroll-margin-top` on `a`, `button`, `summary`, `video`).
3. The standalone TikTok message link in the booking section has a 44 px tap target.

## Waiting for the owner

Not done in this pass. These need Benjamin, a Cloudflare action, or a real device.

- Create the R2 bucket, turn on its public `r2.dev` address and upload the two videos with content
  type `video/mp4` (U7 step 4). Changes the Cloudflare account; needs Benjamin's yes.
- Put the two video addresses in `content/content.json`, rebuild, run the publish check, and deploy
  a preview with `cf previews deploy ./dist` (U7 step 5). Record the preview address here.
- Open the preview from a link inside TikTok's in-app browser on an iPhone and on an Android phone,
  on mobile data; run F1 and F4; confirm both videos play with captions (U7 step 6).
- The real test booking: with Pieter's Cal.com account and Benjamin's go-ahead (it sends emails);
  check the confirmation (time zone, video link, reschedule and cancel links) and that the
  `utm_source=tiktok&utm_medium=bio` tags show on the booking.
- The cookie and storage listing after that booking (page and calendar frame); if anything beyond
  what the booking needs appears, KTD9 goes back to Benjamin.
- Video playback on a real iPhone in Safari, including inline play, captions and the sound.

## U9 layout pass (2026-12-18)

The page was rebuilt on the reference home page layout (`research/design-reference/home-blueprint.md`
section 4). Sections 1 to 7 above describe the earlier layout; where they name the old shape (video
under the headline on phones, the thin orange closing strip, "the one `<img>`"), this pass replaces
them. Same set-up: `npm run build`, the running preview on port 4173, `playwright-cli` in Chrome.
Screenshots in `/tmp/pieter-u9/` (outside the repo).

- PASS. First screen at 390 x 650: headline (365 to 478 px), line (494 to 542), booking button (558
  to 606) and the play pill (80 to 124) are all inside the screen, on the clip's poster. The clip is
  cropped from the top on short screens, so the headline starts below his mouth.
- PASS. First screen at 390 x 844 and 320 x 640: the same four items visible.
- PASS. First screen at 1440 x 900: one rounded panel 20 px from the edges, blurred poster behind,
  headline, line and button bottom-left, the vertical clip (405 x 720) in the right slot with its
  play pill.
- PASS. No sideways scroll at 320, 390 and 1440 (page width equals the window; the step cards swipe
  inside their own row on phones).
- PASS. Hero clip at 390 x 844: tapping "Play (0:44)" plays it in place with sound, captions and the
  browser's controls; the headline, line and button are hidden while it plays (CSS `:has(.is-playing)`).
- PASS. Booking, with a stand-in page rendered from a copy of the content with a made-up Cal.com link
  (content file untouched) and every `cal.com` request blocked or left hanging: no Cal.com request
  before the tap; "Show available times" moves the state from `idle` to `loading` (calendar area and
  loading line shown in the grey card) and, when blocked, to `timedout` with the "did not load" line,
  the direct link, the email and the button back; the fallback stays visible throughout.
- PASS. `dist/` holds no `ff9700`, `Suisse`, `tonyrobbins` or `Robbins` (grep, and a test in
  `tests/build.test.mjs`).
- NOT RUN in this pass: keyboard order, reduced motion and the throttled timing of section 7. The
  page now loads more images below the first screen (all `loading="lazy"`); `media/site` in `dist/`
  is about 0.96 MB in total, of which `closing.jpg` is 212 KB.

## U9 review fixes (2026-12-18)

Same set-up. Screenshots in `/tmp/pieter-u9-fix/` (outside the repo). Widths now checked on every
layout pass: 320 x 640, 390 x 650, 390 x 844, 600 x 900, 768 x 1024 (tablet), 844 x 390 (phone on
its side), 1023 x 700, 1024 x 768, 1440 x 900 and 1920 x 1080.

- PASS. Hero from 600 px wide: blurred poster behind, the clip in the right slot at 9:16 with his
  face showing, headline, line, booking button and play pill all on the first screen. Clip sizes:
  272 x 484 at 768 x 1024, 152 x 270 at 844 x 390, 312 x 553 at 1023 x 700, 405 x 720 at 1440 x 900
  and 1920 x 1080 (never wider than 405 px).
- PASS. Hero under 600 px: the poster is the panel, text centred on it. At 320 x 640 the headline is
  3 lines and starts below his mouth; the header shows "PIETER DUIJST" in full and the short label
  "Book a call" (below 400 px).
- PASS. No sideways scroll at any of the widths above (page width equals the window).
- PASS. Hero clip at 390 x 844: "Play (0:44)" plays it with sound, captions and controls; the pill and
  gradient hide (`.is-playing`, and `.has-playing-video` on the section); Space pauses; at the end the
  pill comes back. (The headline no longer hides: the hero is now text first, clip under it.)
- PASS. Without scripts at 390 x 650 the booking button ends at 550 px, above the video's own control
  bar (ends 630 px).
- PASS. Keyboard focus on the play pill: white ring with a black edge, visible on the light wall
  (390) and the dark gradient (1440).
- PASS. Step cards at 390: Tab reaches the row (named by the section heading), the ring shows inside
  its edges, and the arrow keys scroll it.
- PASS. Free-call block: the photo is never larger than 771 x 550 (733 x 550 when cropped to 4:3 on
  narrower screens); at 1440 the photo sits centred in a dark panel as tall as the text. Under
  1280 px the block is stacked.
- PASS. Booking at 390 and 1440 with no booking link: the privacy note does not mention "Show
  available times".
- PASS. With no hero video (simulated in the page at 390) the poster shows as a plain picture under
  the text.

## Reference-clone pass (2026-12-18)

The page now mirrors the reference home page section by section, R1 header to R14 footer, with
FAQ as the one extra section between R12 and R13 (`tests/content.test.mjs` and
`tests/build.test.mjs` check the order). Sections 1 to 7 and the U9 notes above describe earlier
layouts; where they differ, this pass replaces them. Set-up: `npm run build`, a preview on port 4174
(`PORT=4174 node scripts/serve.mjs`), `playwright-cli` in Chrome. Side-by-side images of every
section against the reference screenshots, at 1440 and 390, are in `/tmp/pieter-clone/compare/`
(outside the repo).

- PASS. Section heights at 1440 are within 5% of the reference for R1 to R14. At 390, R2 (hero, no
  card under the panel, see below), R6, R8 and R12 differ by more, because the content is longer or
  shorter than the reference's; the layout itself matches.
- PASS. No sideways scroll at 320, 390, 768, 1024 and 1440 (page width equals the window). Fixed in
  this pass: the R10 tile made the page 356 px wide at 320, and the header was 1 px too wide there.
- PASS. First screen at 390 x 650, 768 x 1024, 1023 x 700 and 1440 x 900: his face, the headline, the
  line, the booking button and the play control are all inside the screen. At 390 x 650 the headline
  covers his mouth; his eyes and forehead show above it.
- PASS. Hero clip plays at 390 x 844 (fills the panel, text hidden while it plays) and at 1440 x 900
  (the card grows to 405 x 720 at 9:16).
- PASS. Booking, with a stand-in page rendered from a copy of the content with a made-up Cal.com link
  (content file untouched) and every `cal.com` request left hanging: the hero booking button lands
  `#booking` under the header; "Show available times" moves the state from `idle` to `loading`
  (calendar area and loading line shown), then to `timedout` after 8 s with the "did not load" line
  and the button back. With the requests refused instead, it goes straight to `timedout`.
- PASS. Phone menu at 390: the button shows only with scripts, Enter opens it (`aria-expanded`
  true, links listed), Escape closes it and returns focus to the button.
- PASS. R3 carousel at 1440: "Next" scrolls the row one page, the second dot becomes current, the
  "Previous" arrow is enabled.
- PASS. `dist/` holds no `ff9700`, `Suisse`, `tonyrobbins` or `Robbins`. Every image has width and
  height; all but the hero photo are `loading="lazy"`; the largest file is `hero-wide.jpg`, 217 KB.
- NOT RUN in this pass: keyboard tab order through the whole page, reduced motion, the throttled
  timing of section 7. `media/site` in `dist/` is now about 2.0 MB in total (more stills below the
  first screen, all lazy).

## Hero: centred clip, no background photo (2026-12-18)

The owner asked for a bigger, centred video under the heading and no background picture. The hero
is now one centred column on the black band: headline, line, booking button, the small "My story in
44 seconds" label, then the clip as a rounded rectangle (radius 16). This replaces the hero notes
above. Set-up: `npm run build`, the preview on port 4173, `playwright-cli` in Chrome. Screenshots in
`/tmp/pieter-hero/` (outside the repo).

- Shape: the clip is filmed 9:16 and his head moves through about half of the frame's height
  (top of head about 21%, bottom of the beard about 69%). A 16:9 crop shows only 32% of the height
  and 4:3 shows 42%, so both cut his forehead or chin. The rectangle is 4:5 on phones and 5:4 from
  768px, at most 1100px wide and never taller than the screen below the header.
- PASS. First screen, positions in px from the top: 390 x 650, headline 84-214, button 288-333,
  play pill 404-448; 1023 x 700, button 330-386, play pill 471-515; 1440 x 900, headline two lines
  (112-247), button 346-402, play pill 487-531, clip 965 x 772; 1920 x 1080, clip 1100 x 880;
  320 x 640, headline five lines, play pill 490-534; 768 x 1024, play pill 538-582; 844 x 390 (a
  phone on its side, smaller headline), button 274-330, the clip starts below the screen.
- PASS. No sideways scroll at 320, 390, 768, 844, 1023, 1440 and 1920.
- PASS. Poster crop at 1440 and 390: forehead to chin in view; at 5:4 the top of his head touches
  the top edge. While playing (checked at 0:05, 0:20 and 0:41 at 1440): forehead to chin in view;
  the captions sit over his beard.
- PASS. Play at 390 x 844 and 1440 x 900: the pill hides, `.is-playing` and `.has-playing-video` are
  set, sound and captions on; scrolled to the clip, the whole rectangle and the video's own controls
  are on screen and nothing covers them.
- PASS. With no hero video (simulated in the page at 390 and 1440) the poster shows as a plain
  picture in the same rectangle.
- PASS. `hero-wide.jpg` is no longer on the page or in `dist/`; the largest file in `dist/media/site`
  is now `closing.jpg`, 212 KB.

## Fix round 2 (2026-12-18)

- PASS. Phone menu at 390: after opening, Tab goes link by link, then wraps to the brand, the booking pill and the menu button; Escape closes and focus is on the menu button; `html` has `overflow: hidden` while open.
- PASS. Hero play at 1440 x 900 and 1440 x 700: the clip is fully on screen with controls on (scrolls into view if partly below).
- PASS. No script at 390: nav row ends at 109 px, headline starts at 129 px.
- PASS. 320 and 390: no sideways scroll; menu button 44 x 44; "Book a call" on one row.
- PASS. Reduced motion: carousel arrow jumps straight to the end of the row.
