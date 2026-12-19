---
title: Short Blue and White Page - Plan
type: feat
date: 2026-12-18
topic: short-blue-white-page
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
---

# Short Blue and White Page - Plan

## Goal Capsule

- **Objective:** Cut the Pieter Duijst page from twelve sections to four (hero, who this is for, my story, FAQ) plus header, a short booking strip and footer, in blue and white only.
- **Product authority:** Benjamin decides scope and wording.
- **Authority order:** Product Contract requirements win on behavior. Key Technical Decisions win on mechanism. Units override neither.
- **Execution profile:** Static site, no server code. Prove it with `npm test` and with browser screenshots at desktop and phone width.
- **Stop conditions:** Stop and ask Benjamin before deleting media files, publishing, deploying or sending anything. Stop and re-plan if the hero cannot fit the first screen without dropping something R2 names.
- **Tail ownership:** Benjamin commits and deploys. Nothing is committed or pushed without his request.

---

## Product Contract

### Summary

The page is too long. It becomes: a blue hero that fits the first screen, a "who this is for" section with a video window, the story, the FAQ, and a short booking strip above the footer. Every surface is blue or white.

### Problem Frame

The current page mirrors a long reference home page section by section (twelve sections, black, white, blue and photo bands). Benjamin finds it too long and wants the blue opening band's look carried through the whole page. This replaces the earlier rule that the page must match the reference section for section (`docs/plans/2026-12-18-001-feat-pieter-coaching-site-plan.md`, R26).

### Requirements

**Revision 2, Benjamin, 2026-12-18:** the 44 second clip is removed from the page. "My story" moves to second place, directly under the hero, on white: the heading "My story", then one large wide picture that fills most of the content width at 1440 (it becomes the story video once Benjamin has made it), then the six story words with their text under it. "Who this is for" with its video window follows, now on blue. Order and bands: hero blue, story white, who this is for blue, FAQ white, booking strip blue, footer white. This overrides R5, R7, KTD3 and the earlier revision where they differ.

**Revision, Benjamin, 2026-12-18 (after seeing the built page):** the clip leaves the first screen. The hero's first screen is the portrait on the left and, to its right, the headline, the line and the booking button. The 44 second clip sits under that, still inside the hero on the blue band, centred. This replaces the clip position in R2, R3, KTD5, KTD6 and the diagram. With the clip gone from the first screen the portrait is shown on phones too, above the text, and the headline, line and button stay on the first phone screen.

- R1. Page, section, header and footer backgrounds use two colours only: the blue of the opening band (`--color-tone`, `#a4c6ee`) and white. No black, photo or accent bands. Black text, black buttons and the dark overlay on a video picture are not backgrounds and stay (KTD3, KTD4).
- R2. The hero is the first section and fits the first screen under the header at desktop sizes (1440 x 900 and 1280 x 720): his portrait on the left as today, the headline, one line and the booking button in the middle, and the 44 second clip on the right.
- R3. On a phone (390 x 844) the hero's headline, line, booking button and the top of the clip with its play control are on the first screen.
- R4. Hero text is `hero.headline` as the page's only h1, `hero.subline`, and the booking button. The letter text is removed from the page.
- R5. "Who this is for" follows the hero: the heading and the six lines as a list on the left, a video window on the right.
- R6. The "who this is for" video is not recorded yet. Until a path is set in `content/content.json` the window shows a still with a short "video coming" label. Once a path is set it becomes a tap-to-play player like the hero clip, with no template change.
- R7. "My story" follows, with the same content and behaviour as today.
- R8. The FAQ follows, unchanged in content.
- R9. A short booking strip sits between the FAQ and the footer. It is the target of every booking button and keeps the calendar loading for when a booking link is filled in. While no booking link is set (today), the strip says so plainly and offers the TikTok message link as its main action; it does not show a heading that promises times to pick.
- R10. Removed from the page: the card carousel, the statement band, the old black video section, "who this is not for", the facts block, the big booking card, "how it works" and the closing band.
- R11. Header and footer link only to sections that exist.
- R12. The statement that this is not therapy stays on the page (footer).
- R13. The page works without scripts as it does today: links, story and FAQ open, videos show native controls.

### Key Decisions

- **Booking buttons land on a short strip.** Governs R9. (session-settled: user-directed — chosen over removing all booking buttons or sending them to TikTok: the page keeps a way to make contact, and the calendar plugs in there later)
- **Short headline in the hero, letter removed.** Governs R4. (session-settled: user-directed — chosen over keeping the letter heading with one paragraph, or a headline with no line or button)
- **The reference-clone rule no longer applies to this page.** Governs R1, R10. (session-settled: user-directed — chosen over keeping the twelve-section reference structure: the page was too long)

### Scope Boundaries

- No new copy beyond the placeholder label and its content keys. Existing text is reused.
- No change to `sentral/`, the build script's behaviour, fonts or analytics.
- Media files in `media/` are not deleted, including stills only the removed sections used.

#### Deferred to Follow-Up Work

- Trimming `scripts/prepare-media.sh` so it stops generating stills for removed sections.
- Recording and adding the "who this is for" video.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **The new hero keeps the id and video name `hero`.** The `letter` section and the old black `hero` section merge into one `data-section="hero"` on the tone band. The site script, the `.has-playing-video` hook and several tests key on that name, so keeping it shrinks the change.
- KTD2. **"Who this is for" keeps the id `recognise`.** The nav label and content keys already use it. Its video uses new keys shaped like the story's (`recognise.video`, `poster`, `captions`, `videoLabel`, `playLabel`, plus a placeholder label). The placeholder window shows `recognise.poster`, set to an existing still in `media/site/`, so switching the video on changes one key and leaves no unused-media warning. A key named `video` gets the build's release check (https only) for free.
- KTD3. **Bands alternate: hero blue, who-for white, story blue, FAQ white, booking strip blue, footer white. Header white.** `:root` and `.site-header` move from the black surface group to white. Text and buttons stay black on both (black on `#a4c6ee` is 11.9:1).
- KTD4. **The video panel keeps its dark overlay styling.** The play pill and gradient sit on the picture and need contrast. This is not a band, so R1 does not apply to it. The placeholder window gets its own light styling so it never shows as a black box.
- KTD5. **The hero is rebuilt as a three-zone row from 1024px, not adjusted.** Today's band has a 60rem minimum height and an absolutely placed portrait, both of which defeat R2. Height is capped to the first screen (100svh minus header) and the clip is shown vertical (9:16, uncropped) and sized by height. Under 1024px, tablets included, the hero stacks with no height cap and the clip keeps today's 4:5 crop. The label above the clip (`hero.cardLabel`) is dropped to save height. The portrait keys move from `letter` to `hero`.
- KTD6. **Under 1024px the portrait is not shown in the hero.** The clip's poster already shows him, and R3 cannot be met with both. See Assumptions.
- KTD7. **The booking strip keeps `id="booking"`, `data-section="booking"`, `id="privacy"` and all five `data-booking-*` hooks.** The script returns silently if any is missing, which would kill the calendar without an error. The price line stays, shown only when the offer is complete.
- KTD8. **Dead code goes.** CSS blocks, script code (carousel) and content keys that only served removed sections are deleted, and their tests with them. The page was called too long "and everything", and nothing enforces keeping them. Keys that test setup writes into (`offer`, `contact`, `analytics`, `site`, `testimonials`) stay; deleting one crashes whole test files at load (`tests/build.test.mjs` setup, the `full` and `empty` helpers in `tests/content.test.mjs`).

### High-Level Technical Design

Hero at 1024px and up (height = first screen minus header):

```
+----------------------------------------------------------------+
| header (white)   Who this is for  My story  FAQ      [ Book ]   |
+--------------------+------------------------+------------------+
|                    |  h1 headline           |  +------------+  |
|   portrait         |  one line              |  |  44 s clip |  |
|   (fades into      |  [ Book a free call ]  |  |  (vertical)|  |
|    the blue)       |                        |  +------------+  |
+--------------------+------------------------+------------------+
```

Phone: headline, line, button, then the clip. No portrait.

### Assumptions

- Hiding the portrait under 1024px is acceptable (KTD6). If Benjamin wants it on phones, R3 needs relaxing.
- The placeholder still is an existing photo from `media/site/`; the label reads "Video coming soon". A visible placeholder can read as unfinished on a live page; Benjamin asked for the window, so it stays until the video exists.
- The story section keeps its current look (big words that open, still on the right) on the blue band.
- `tests/smoke.md`, `tests/booking.spec.md` and `tests/video.spec.md` are logs of past browser runs. They get a one-line note that they predate this change and are otherwise left.

### Risks

- **Fit on short screens.** A 1280 x 720 laptop leaves about 650px under the header. The clip and headline sizes must scale with height, not only width. Verified by screenshot, not by reading CSS.
- **Silent booking breakage** (KTD7). Covered by the existing booking markup tests, which stay.
- **Test rewrite hiding regressions.** About a third of the 138 tests name removed sections. Tests are deleted only where their subject is gone, and rewritten where the rule still applies (one h1, section order, band map, surface contrast, tap to play).

---

## Implementation Units

### U1. New page structure and content

**Goal:** The template renders header, hero, recognise, story, faq, booking strip, footer, and nothing else.

**Requirements:** R2, R4 to R13. KTD1, KTD2, KTD7.

**Dependencies:** none.

**Files:** `src/template.html`, `content/content.json`.

**Approach:**
1. Merge `letter` and the old `hero` into one `hero` section on the tone band: portrait, h1 from `hero.headline`, `hero.subline`, booking button, video panel `data-video="hero"` with its error line. Keep the no-video still variant.
2. Rebuild `recognise` as text left (heading, the items as a list, booking button) and a media column right: a player when `recognise.video` is set, otherwise the placeholder window. Follow the story section's if-video / unless-video pattern.
3. Keep `story` and `faq` markup. Drop `story.heading` use with the statement band.
4. Replace the booking card with the strip: heading, privacy line, load control, calendar area, fallback links, price line (KTD7). With no booking link: `booking.notOpen` as the lead line, the TikTok message link as the main action, and no `booking.heading`.
5. Remove the sections in R10. Set bands per KTD3.
6. Header and footer links: who this is for, my story, FAQ, booking, plus email and TikTok when set.
7. Content: add the `recognise` video keys and placeholder label. Delete keys no template reference uses, prune `_confirm` to match, keep the keys named in KTD8.

**Patterns to follow:** story section video block and `{{#section ... band=}}` use in `src/template.html`.

**Test scenarios:** covered in U3.

**Verification:** `npm run build` succeeds and `dist/index.html` has exactly the six `data-section` values hero, recognise, story, faq, booking, footer, in that order (the header carries none).

### U2. Blue and white styling, hero that fits the first screen

**Goal:** Every surface is blue or white and the hero meets R2 and R3.

**Requirements:** R1, R2, R3, R5, R6, R9. KTD3 to KTD6, KTD8.

**Dependencies:** U1.

**Files:** `src/styles.css`.

**Approach:**
1. Move `:root` and `.site-header` to the white surface. Remove the black, media and accent surfaces and the card surfaces once nothing uses them. Update the overview comment at the top of the file.
2. Rebuild the hero layout per KTD5 and KTD6. Retarget the no-script padding rule to the new first section.
3. Style `recognise` (list, media column, placeholder window) and the booking strip, reusing `.halves` and the kept calendar and state rules.
4. Restyle header and footer for a white surface (rules, menu panel, focus ring).
5. Delete the rule blocks of removed sections, including the two already orphaned ones.

**Execution note:** This is layout work; prove it with screenshots at 1440 x 900, 1280 x 720 and 390 x 844 rather than by unit tests.

**Test scenarios:** Test expectation: none here -- styling; the surface and contrast rules are asserted in U3.

**Verification:** Screenshots at the three sizes show R2 and R3 met, no black band anywhere, and the placeholder window as a light framed still with its label.

### U3. Script cleanup and tests for the new page

**Goal:** `npm test` passes and asserts the new structure.

**Requirements:** all. KTD8.

**Dependencies:** U1, U2.

**Files:** `src/site.js`, `tests/build.test.mjs`, `tests/content.test.mjs`, `tests/design.test.mjs`, `tests/site.test.mjs`.

**Approach:**
1. Remove the carousel code from the script and its tests.
2. Delete tests whose subject is gone. Rewrite those whose rule still holds.
3. Do not weaken a kept rule to make it pass; if a kept rule fails, report it as a finding against U1 or U2.
4. Superseded by KTD5 and KTD6, so replaced rather than kept: in `tests/design.test.mjs` the "hero clip is a large rounded rectangle" and "hero is one centred column" tests, and in `tests/content.test.mjs` the hero tests that forbid an image in the hero or expect the clip label.
5. `tests/site.test.mjs` slices the script by function name; once the carousel function is gone those slices go wrong silently, so the tests that use them are rewritten, not trimmed.

**Test scenarios:**
- Section order is exactly hero, recognise, story, faq, booking, footer (header first).
- Band map matches KTD3; no section renders a black, media or accent band.
- The page has one h1, it is `hero.headline`, and heading levels do not skip.
- Hero with a video path: portrait, h1, line, booking button and a `data-video="hero"` panel, portrait first and clip last. With an empty path: the still variant and no video element.
- Hero styles: from 1024px a row capped to the first screen with a 9:16 clip; under 1024px no portrait and a 4:5 clip.
- Booking strip with no booking link: not-open line, TikTok link, no load control and no "pick a time" heading.
- `recognise` with an empty video path: placeholder window with its label, no video element, no play control. With a path: one tap-to-play panel named for the section, with poster, captions and error line.
- Release build fails when `recognise.video` is set to a non-https path.
- Tap to play covers every video panel on the page, and starting one pauses the others.
- Every booking button reads `cta.book`, points to `#booking`, and there are at least three.
- The booking strip has `id="booking"`, `data-section="booking"`, `id="privacy"` and all five booking hooks; with a booking link the load control shows, without one the not-open text shows.
- Header and footer contain no link to an id that is not on the page.
- The not-therapy statement appears in the footer.
- Every surface rule that remains declares the full variable set, and text contrast on blue and white passes the existing WCAG checks.
- The script holds no carousel code.

**Verification:** `npm test` passes with zero failures and zero skipped; the count of deleted, rewritten and new tests is reported.

### U4. Docs

**Goal:** Written guidance matches the page.

**Requirements:** R6, R10.

**Dependencies:** U1.

**Files:** `docs/launch.md`, `tests/smoke.md`, `tests/booking.spec.md`, `tests/video.spec.md`.

**Approach:** Update the lines in `docs/launch.md` that describe removed sections, and add how to switch on the "who this is for" video. Add the one-line dated note to the three logs.

**Test scenarios:** Test expectation: none -- documentation.

**Verification:** No line in `docs/launch.md` describes a section that is gone.

---

## Verification Contract

- `npm test`: zero failures.
- `npm run build`: succeeds with no warnings about missing media.
- Browser check of the built page at 1440 x 900, 1280 x 720 and 390 x 844: hero fit (R2, R3), no black bands (R1), hero clip plays on tap, placeholder shows, story and FAQ open, booking buttons scroll to the strip, menu opens on the phone width.
- An independent read-only review of all changes against this plan.

## Definition of Done

- All four units meet their Verification lines.
- Every requirement R1 to R13 is checked against the built page, with a screenshot for R1, R2, R3 and R6.
- Every item in the Verification Contract is done, including the independent read-only review.
- Nothing is committed, pushed or deployed.
