# Home page layout blueprint (reference: tonyrobbins.com home)

Studied 2026-12-18. Companion to `design-spec.md` (tokens, buttons, FAQ, colours). This file covers the HOME page only: its section order, grids, proportions and sizes, and how Pieter's content fits into that structure.

**What this is and is not.** It is a layout grammar: section rhythm, grid proportions, type scale, spacing, component shapes and responsive behaviour, written as measurements and as neutral outlines of my own. It is not a copy of their HTML, CSS, text or art. The rebuild should feel as close in structure and scale as possible while staying recognisably Pieter's own site: his name as the wordmark, his own accent colour (not their orange), his own words, his own footage, and none of their signature artwork or motifs (see section 6). That also keeps the result legally clean.

## 0. Method and legend

- Live page opened with playwright-cli at 1440x900 and 390x844 (no forms touched, nothing accepted). Rendered values read with `getComputedStyle` and `getBoundingClientRect`. The live page matched the saved page section for section (same y positions as the saved screenshots, same seasonal hero), except the product grid, which failed to render live ("something went wrong" box), so its values come from the saved screenshot only.
- **(M)** measured from computed styles on the live page. **(S)** estimated from screenshots (saved or my own). **(C)** from the saved CSS or from `design-spec.md`.
- y values are from the top of the section unless stated; x from the left edge of the viewport.
- Their font is Suisse Int'l; sizes below are for that face. Inter Tight runs very slightly wider at the same size and tracking, so headings may need -0.01em more tracking to land on the same line breaks.
- My temporary screenshots are in `/tmp/tr-bp/` (outside the repo): `p390-hero.png`, `p390-quote.png`, `own-1440-first.png`, `own-1440-full.png`, `own-390-first.png`, `own-390-full.png`.

### Global grid (applies to every section)

| Item | 1440 | 390 |
|---|---|---|
| Wrapper | max-width 1600, side padding 40 → content 1360 wide (x 40 to 1400) (M) | side padding 20 → content 350 wide (M) |
| "Wide" wrapper (hero only) | side padding 20 → panel 1400 wide (M) | side padding 10 → panel 370 wide (M) |
| Standard section padding | 80 top, 80 bottom (M) | 40 top, 40 bottom (M) |
| Full-bleed media band padding | 224 top, 224 bottom (M) | 128 top, 128 bottom (M) |
| Grid gap | 40 (2-column grids), 20 (card rows, stat grids), 10 (portrait card carousels) (M) | 40 between stacked blocks, 20 inside (M) |
| Two common splits | 660 / 660 with 40 gap (halves); 907 / 453 (two thirds / one third, no gap, the third has its own 80 left padding for text) (M) | always one column |
| Main breakpoints | 768 (type steps, section padding 40→80), 1024 (columns), (C) | |
| Radii | 16 media panels and cards; 12 square image and podcast cover; 8 small thumbs and logo tiles; pill for all buttons (M) | same (M) |

### Type scale used on the home page (M)

| Role | 1440 size / line height / tracking | 390 | Weight | Notes |
|---|---|---|---|---|
| Display (hero, feature card title) | 75.2 / 67.68 (0.9) / -3.76 (-0.05em) | 48 / 43.2 / -2.4 | 500 | sentence case |
| H2 section | 60.8 / 60.8 (one line) or 54.72 (0.9, multi-line) / -3.04 | 39.8 / 39.8 or 35.82 / -1.99 | 500 | |
| Big quote, featured title, stat number | 45.6 / 45.6 / -2.28 | 29.85 / 29.85 / -1.49 | 500 | numbers at 70% colour |
| Row-head H3 (podcast) | 34.4 / 34.4 / -1.72 | 24 / 24 / -1.2 | 500 | |
| Row-head H2 (carousel heads) | 30 / 36 / -1.5 | 30 / 36 / -1.5 | 500 | does not shrink |
| Small heading ("featured in" style) | 24 / 30 / -1.2, 60% | 21.15 / 26.4 | 400 | |
| Body lead | 19.456 / 29.184 | 16 / 24 | 400 | |
| Card caption, quote under card, stat caption | 19.456 / 24.32 | 16 / 20 | 500 | |
| List row title (podcast list) | 19.456 / 19.456 / -0.97 | 16 / 16 / -0.8 | 400 | |
| Link next to row head | 16 / 24 | 16 / 24 | 500 | with 16 px chevron |
| Small / attribution / footer info | 14.608 / 21.912 | 14 / 21 | 400 | |
| Mono label | 14 / 21, uppercase, tracking 0 (meta rows -0.35) | 12.8 / 19.2 | 400 | IBM Plex Mono; 8 px round dot before it, 8 px gap |
| Button label | 14.608 / 21.912, +0.365 tracking | 12.8 / 19.2 | 500 | |

Colours: pure #000 and #fff bands; #232325 dark surface; #f6f6f7 light surface; #dadbdf hairlines on grey; #e5e7eb hairlines on white; text secondary by opacity (70%, 60%, 40%). (M)

---

## 1. Section inventory, top to bottom

Desktop y and height at 1440 (M); phone height at 390 (M). Page height 1440: 11,289 including footer; 390: about 12,490.

| # | Name | Band | y / h at 1440 | h at 390 |
|---|---|---|---|---|
| R1 | Sticky header | black | 0 / 80 | 64 |
| R2 | Hero media panel | black frame, rounded photo/video panel | 80 / 820 | 996 (panel 760 + card below) |
| R3 | Portrait card carousel (events) | black | 900 / 718 | 648 |
| R4 | Statement band (centred, full-bleed video) | video, dark overlay | 1618 / 701 | 531 |
| R5 | Stacked big words + square media | white | 2319 / 820 | 728 |
| R6 | Big quote band with person switcher | full-bleed photo / sampled colour | 3139 / 962 | 780 |
| R7 | About: heading, two-thirds media panel + one-third text, logo row + small video tile | white | 4101 / 1074 | 1290 |
| R8 | Results: heading/arrows left, text + stats right, portrait video cards | white | 5175 / 1367 | 1200 |
| R9 | Centred intro + wide feature card carousel | white | 6542 / 1271 | 1001 |
| R10 | Split block: accent tile + heading, stats/text/buttons + wide video | black | 7813 / 930 | 1161 |
| R11 | Product grid with filter chips | white | (not rendered live) about 1,150 (S) | about 1,400 (S) |
| R12 | Podcast: grey panel, featured player + episode list | white, grey panel | 8889 / 1126 | 1702 |
| R13 | Closing statement band (centred, full-bleed image) | image, dark overlay | 10015 / 762 | 507 |
| R14 | Footer | black | 10777 / 512 | about 900 (S) |

Rhythm: dark, dark, dark media → white → colour photo → white, white, white → black → white, white → dark media → black. Dark blocks open and close the page; the middle is long and white, broken once by a full-bleed colour band and once by a black split block. Buttons that lead to the main action appear in R1, R2, R4, R13 (and R10).

### R1. Sticky header
See section 2.

### R2. Hero media panel
- Purpose: one big emotional image with headline, one line, one button; a small "next" card in the bottom-right corner.
- Band: section black, 820 tall = 100svh minus header (M). Inside, the wide wrapper (padding 0 20 20 at 1440; 0 10 20 at 390) holds one panel 1400 x 800, radius 16, fallback fill #232325 (M).
- Media: image (or muted looping autoplay video on other seasons) absolutely filling the panel, `object-fit: cover`, centred (M). Overlay: gradient from the bottom up, a seasonal dark-blue (rgb 2,40,134) at 0% to transparent at 100% (M); on the coaching pages the same slot is black 80% (C). Art direction: a portrait crop is served on phone, wide on desktop (S).
- Content row (absolute, bottom of the panel): 1400 wide, 317 tall, padding 40, flex row, `align-items: flex-end`, `justify-content: space-between`, gap 20 (M).
  - Left text block max-width 896 (M): headline Display 75.2/67.68 white, left-aligned, one line here (854 wide); 40 below it a line of 19.456/29.184 white; 40 below that a white pill 139 x 56 (padding 16 x 32, label 14.6/500 black) (M).
  - Right card column 384 wide (M): mono label row (8 px coloured dot, label 14/21 uppercase white), then a 384 x 216 (16:9) card radius 12, white 10% fill, autoplaying muted looping video under a logo image (160 x 90) at bottom-left with 20 px padding (M). The whole card is a link.
- Phone (M, own screenshot `p390-hero.png`): panel 370 x 760, text centred at the bottom: headline 48/43.2 centred (330 wide, two lines), line 14/21 centred, pill 114 x 45 centred; 20 px between text items. The corner card moves out of the panel: it sits below it, full content width 350, 16:9 (197 tall), label above it.
- Motion: none on scroll. Card video autoplays muted, loops (M). Pill hover: background to 80% (C).

### R3. Portrait card carousel
- Purpose: a row of tall cards, one per event, each a looping clip with logo art and one centred line.
- Band: black, padding 80/80 (40/40 phone) (M).
- Head row (M): 1360 x 40, flex `space-between`, `align-items: center`. Left group (max 448, gap 20): row-head H2 30/36 white + text link 16/24 500 with chevron (white 70%, S). Right: two round arrow buttons 40 x 40, #232325, 24 px chevron icon, gap 8.
- Track (M): starts 40 below the head row; cards 300 x 450 (2:3), gap 10, radius 16, white 10% fill, overflowing past the right edge (next card cut off = carousel cue). Card: video `object-fit: cover` (autoplay off; plays on hover, S), dark gradient from the bottom (S); content column at the bottom, padding 24 40, centred: logo art 160 wide, 20 below it a line 16/24 white 70%, centred, max 220 wide.
- Pagination: dots 8 px, gap 8, centred, 20 below the cards (M); active dot white, others grey (S).
- Phone (M): head row stacks (link under heading, arrows hidden), cards keep 300 x 450, first card at x 20, swipe.

### R4. Statement band (full-bleed video)
- Purpose: one centred sentence + one line + main button over moving footage.
- Band: full-bleed (no wrapper radius), 701 tall at 1440 (224 padding top/bottom), 531 at 390 (128/128) (M). Video absolutely positioned, cover, autoplay muted loop (M). Overlay: black layer over the whole band (M); opacity about 15% (C/S).
- Content (M): centred column max 768: H2 60.8/60.8 white centred; 20 below, line 19.456/29.184 white centred (two lines); 40 below, white pill 134 x 56.
- Phone (M): H2 39.8/39.8, text 16/24, both 350 wide, pill 109 x 45.

### R5. Stacked big words + square media
- Purpose: a list of life areas as huge words, image on the right.
- Band: white, padding 80/80 (40/40 phone) (M).
- Grid (M): 2 columns 660 / 660, gap 40, rows vertically centred (left content block 500 tall sits centred against the 660 image).
- Left (M): mono label row (8 px black dot, 14/21 uppercase black), 40 below it a list of 7 rows; each row is a link, flex row gap 24, padding 4 0, height 63: word set as H2-size 60.8/54.72 (-3.04) black, followed by a grey pill (#f6f6f7, padding 12 x 24, label 16/24 500, with arrow) that is hidden until hover (S: not visible in screenshots).
- Right (M): image 660 x 660 (1:1), radius 12, cover.
- Phone (M): one column; list rows centred (words centred in the 350 column), words 39.8/35.82, row height 44; image below the list at 350 x 263 (4:3), several images stacked as a crossfade (S: changes per hovered/tapped word).

### R6. Big quote band with person switcher
- Purpose: one large testimonial quote over a full-bleed photo of the person, with a row of four round portraits to switch person.
- Band: full-bleed, min-height 100svh minus nav (measured 962 because content is taller), background colour fallback (sampled dark tone), photo absolutely filling the band, cover; the photo is a cut-out person on a flat colour sampled from the photo (S, `home-1440-y3139.png`). Padding 80/80, content aligned to the bottom (flex `align-items: flex-end`) (M).
- Grid (M): wrapper (padding 0 40, max 1600) with a 5-column grid of 240, gap 40. Quote and switcher occupy columns 3 to 5 (x 600, 800 wide); the person's face fills columns 1 to 2.
- Quote (M): 45.6/45.6 (-2.28) white 500, left-aligned, hanging opening quote mark (S). Four quotes are stacked in the same spot; one visible at a time (crossfade, S).
- Switcher (M): 40 below the quote, grid 4 x 185, gap 20. Each item centred column: 64 px round photo; 16 below, name 16/24 700 white; description 14.6/21.9 white 70%. Inactive items dimmed (about 40% opacity, S), active full white. Clicking switches quote and background (S); auto-advance not confirmed.
- Phone (M, `p390-quote.png`): photo 390 x 557 at the top, content overlaps from y 315: quote 29.85/29.85 centred, 350 wide; switcher becomes a horizontal row with the active item centred (180 px pitch), others cut off at the edges.

### R7. About block (heading, two-thirds panel, one-third text)
- Purpose: introduce the person: big question heading, large photo panel, short paragraph and secondary button; below, a press-logo row and a small video tile.
- Band: white, 80/80 (40/40 phone) (M).
- Heading (M): H2 60.8/54.72, max-width 896, two lines, left. 40 below it:
- Row 1 (M): media panel 907 x 510 (16:9, two thirds), photo of the person cut out on a flat sampled colour, radius 16. Right third 453: text column padded 80 left, vertically centred: paragraph 19.456/29.184 black, about 293 wide (narrow measure, 8 lines); 16 below, secondary pill #f6f6f7, 202 x 56, label 14.6 500 black.
- Row 2 (M): left 907: small heading 24/30 400 at 60% black, 20 below a 4-column logo grid (211 x 57 each, gap 8, grey logos). Right 453 x 255: black tile radius 16 with autoplay muted looping video and a centred glass pill (white 10%, `backdrop-filter: blur(8px)`, padding 16 x 32, play icon 24 + label white, 183 x 56).
- Shape detail (M): the two rows interlock with concave "inverted corners" made of 80 px squares and circles (panel colour + page colour) so that the photo panel and the video tile look cut from one sheet. This is a signature motif; do not reuse it (section 6).
- Phone (M): heading 39.8/35.82 → paragraph 16/24 → pill → photo 350 x 350 (1:1 crop) → video tile 350 x 197 with pill 157 x 48 → small heading 21.15 → logos 2 x 2 (171 x 47, gap 8).

### R8. Results block (stats + portrait video cards)
- Purpose: proof: heading, paragraph, two big numbers, button; then a carousel of portrait testimonial videos.
- Band: white, 80/80 (40/40) (M).
- Top grid (M): 3 equal columns of 453 (no gap). Left spans 2 columns (907): flex column `space-between`, 409 tall: H2 60.8/54.72 (max 672) at top, two arrow buttons (40 round #f6f6f7, gap 8) at the bottom. Right column 453: paragraph 19.456/29.184 black (6 lines); 20 below a 2-column stat grid (217 each, gap 20): number 45.6/45.6 at 70% black, caption 19.456/24.32 500 at 70% black; 40 below a secondary pill #f6f6f7 148 x 56.
- Card track (M): 40 below the grid. Cards 380 x 570 (2:3), gap 20, radius 16, black 5% fill, video cover (autoplay off). Glass pill "watch" style 140 x 56 at 20/20 inside the top-left (white 10%, blur 8px); on desktop it fades in on hover (C). A small logo image (150 x 84) at the bottom-left inside the card. Under each card, 16 below: quote 19.456/24.32 500 black, then attribution line 14.6/21.9 (name + role).
- Phone (M): one column: heading, paragraph 16/24, stats (165 + 165, gap 20; number 29.85, caption 16/20), pill; cards 350 x 525, pill 119 x 48 (padding 12 x 24), quote 16/20; swipe.

### R9. Centred intro + wide feature card carousel
- Purpose: a centred section opener, then one big 16:9 card per upcoming event.
- Band: white, 80/80 (40/40) (M).
- Opener (M): H2 60.8/60.8 centred, max 1024; 20 below a 2-line paragraph 19.456/29.184 centred, max 1024.
- Head row (M): 80 below the opener, same as R3 head row but on white (black text, arrows #f6f6f7).
- Feature card (M): 40 below the head row, 1360 x 765 (16:9), radius 16, image cover, bottom gradient (S). Content at the bottom-left with 40 padding: label row (coloured 8 px dot + mono 14 uppercase white), 20 below, Display headline 75.2/67.68 white max 768; 20 below, paragraph 19.456/29.184 white max 551; then a row (padding-top 20, gap 40): white pill + three meta columns (mono 14 uppercase white 70% label over a 19.456 500 white value). Bottom-right at 40 inset: black logo tile 220 wide, radius 8, padding 32. Next card starts 10 to the right (off screen). Dots below (S).
- Phone (M): opener 39.8 centred + 16/24 paragraph; card 350 x 525 (2:3 crop), headline 39.8/35.82, paragraph 14/21 (207 wide), pill and logo tile 88 wide at the bottom.

### R10. Split block (accent tile + heading, text + wide video)
- Purpose: introduce one service line: brand tile and heading on top, numbers/paragraph/two buttons beside a wide video.
- Band: black, 80/80 (40/40) (M).
- Row 1 (M): 1360 x 255: accent tile 453 x 255, radius 16, padding 40, holding logo art centred; heading H2 60.8/54.72 white, 40 to the right of the tile, vertically centred.
- Row 2 (M): left column 453 with padding 40 (text at x 80, 373 wide): stat grid 2 x 177 gap 20 (numbers 45.6 white 70%, captions 19.456/24.32 500 white 70%); 20 below, paragraph 19.456/29.184 white (5 lines); 20 below, two full-width dark pills (#232325, S) 373 x 59, 20 apart, white label centred. Right: video panel 907 x 510 (16:9), radius 16, autoplay muted loop, centred glass pill 140 x 56.
- Same inverted-corner join between tile and video as R7 (do not reuse).
- Phone (M): heading first (39.8/35.82), tile 350 x 197, video 350 x 350 (1:1 crop) with centred pill 119 x 48, stats 165/165, paragraph 16/24, buttons full width stacked.

### R11. Product grid (not rendered live; from `home-1440-full.png`, all (S))
- White; centred mono label with dot, H2 about 60.8 centred, 2-line paragraph centred (max about 1024); a row of filter chips (pill, 1 px border, 16 px label, first one filled black) left and a "shop all" link right; a row of about five product cards about 255 wide, each a light grey (#f6f6f7) tile with radius 16 holding the product image, then mono category, title, price and a 40 px round black arrow button at the right. Phone: one card about 300 wide per view, swipe.

### R12. Podcast block
- Band: white, 80/80 (40/40) (M).
- Head row (M): H3 34.4/34.4 (-1.72) left, text link 16/24 500 with chevron right, flex `space-between`.
- Panel (M): 40 below; a list element that is a grey (#f6f6f7) rounded panel, radius 16, padding 40, grid 2 x 616, gap 48.
  - Left, featured item (M): centred column max 448, padding 16: cover 256 x 256 radius 12 with shadow (0 20 25 -5 black 10%, 0 8 10 -6 black 10%); 32 below, meta row (two mono 14 uppercase items, -0.35 tracking); 8 below, title 45.6/45.6 centred black; progress bar 6 px tall pill, black 10%; time labels 14/21 both ends; control row with a 72 px white round play button in the middle, 40 px skip buttons and 24 px icons either side.
  - Right, episode list (M): rows 616 x 113, flex row gap 16, padding 16 0, 1 px bottom border #dadbdf: thumb 80 x 80 radius 8; text column: mono meta row, title 19.456/19.456 (-0.97) 400 black (2 lines); at far right a grey pill "listen" button 108 x 46 (#f6f6f7, 1 px same-colour border, padding 10 x 16, label 14/14 500 +0.35, icon 24).
- Phone (M): panel one column (310 inner), featured title 29.85 centred, list rows: thumb 80 left, title 16/16, pill below the title (97 x 38, padding 6 x 12).

### R13. Closing statement band
- Same pattern as R4 (M): full-bleed, 224/224 (128/128 phone), image cover (here a still), dark overlay (darker than R4; about 40 to 50%, S). Centred: H2 60.8/60.8 white two lines (450 wide text in a 768 column), 20 below a 2-line paragraph 19.456/29.184, 40 below a white pill 148 x 56. Phone: H2 39.8, paragraph 16/24, pill 122 x 45.
- The footer's top rule follows directly under this band (no gap band in between).

### R14. Footer
See section 2.

---

## 2. Navigation and footer

### Desktop header (1440)
- `position: sticky; top: 0; z-index: 40`; black; 80 tall; full-width with 40 side padding; no border, shadow or blur; never changes on scroll (M, C).
- Left (M): wordmark image 188 x 16 at x 40, y 32 (white, wide-tracked caps). Pieter's version: his name set in Inter 600, uppercase, tracking about 0.15em, 16 px cap height, white (own artwork, not theirs).
- Centre (M): nav 598 wide, centred in the bar; six links 14/21 500 white, padding 8 x 12, each with a 20 px chevron after the label, 37 tall.
- Right (M): search icon button 32 round (icon 24) at x 1177; "log in" text link 76 x 43; primary pill 99 x 43 (white, black label 14.6/500, padding about 11 x 17).
- Dropdown (M, `nav-1440-dropdown-open.png`): white panel under the bar, radius 8, links 16/24 500 black with padding 8 x 12, radius 4 hover fill (#f6f6f7, C), 40 px pitch; chevron flips (C).

### Phone header (390) (M)
- 64 tall; wordmark 175 x 16 at x 20; search 32; white pill 85 x 33 (12.8 label); hamburger 32 at x 338.
- Open menu (`nav-390-open.png`, from design-spec): full-screen black, 1 px grey rule under the bar, accordion rows 16/24 500 at 40 px pitch with chevrons at the right, two large pills pinned at the bottom (white primary, #171717 secondary, about 160 x 44 each), icon turns into an X, page scroll locked.
- Pieter has one page and one action: keep the bar exactly (80/64 tall, 40/20 padding, wordmark left, pill right) and leave out the centre nav, search, log-in and hamburger. Pill on phone should be at least 44 tall (their 33 is below touch size).

### Footer (M)
- Black band directly after R13. Top: 1 px rule #232325 inside the wrapper (x 40 to 1400, not full-bleed).
- Main grid: 5 columns of 259, gap 16, padding 80 0. Columns 1 to 3: link lists, links 16/24 500 white, 40 px pitch (24 line + 16 gap). Column 4: empty (breathing space). Column 5: two info blocks, each a small heading 14.6/21.9 500 white with a chevron, then 8 below a paragraph 14.6/21.9 white 40%; 40 between blocks.
- Legal row: same 5-column grid, padding-bottom 40: column 1 language selector (16/24 500 + chevron); columns 2 to 4 a flex row (gap 32) of two legal links (14.6, grey) and the copyright, with an address line 8 below; column 5 a row of seven 20 px social icons, gap 12, right-aligned.
- Phone (C/S): link columns 2 per row, info blocks full width below, legal row stacked, icons left. Their 40% white fails contrast; use at least 60% (design-spec).
- For Pieter: column 1 his name and one line of what he does; column 2 contact (email, TikTok); column 3 page anchors (story, how it works, FAQ, booking); column 5 the health/therapy note at 60% white; legal row: copyright and privacy link.

---

## 3. Structure skeleton (neutral outlines, own names)

Shared CSS: `.wrap { max-width: 1600px; margin-inline: auto; padding-inline: 20px }` and from 1024 `40px`; `.band { padding-block: 40px }` from 768 `80px`; `.band--media { padding-block: 128px }` from 768 `224px`; `.band--dark { --bg:#000; --fg:#fff }`, `.band--light { --bg:#fff; --fg:#000 }`, `.band--tone { --bg: <tone sampled from Pieter's portrait> }`.

**S-header**
```
<header class="topbar">            sticky; top 0; z 40; height 64 / 80; flex; align-items center; justify-content space-between; padding-inline 20 / 40
  <a class="topbar__name">          uppercase, 600, tracking .15em
  <a class="pill pill--light">      white pill, min-height 44
```

**S-hero (R2)**
```
<section class="hero band--dark">        height calc(100svh - header); padding 0 10px 20px; from 768: 0 20px 20px
  <div class="hero__panel">              position relative; height 100%; border-radius 16px; overflow hidden; background #232325
    <img class="hero__bg" aria-hidden>   absolute inset 0; object-fit cover (desktop: blurred enlarged still; phone: the 9:16 poster itself)
    <div class="hero__shade">            absolute inset 0; linear-gradient(to top, rgba(0,0,0,.8), transparent 60%)
    <div class="hero__row">              absolute; inset-inline 0; bottom 0; padding 20 / 40; flex; align-items flex-end; justify-content space-between; gap 20
      <div class="hero__text">           max-width 896; flex column; gap 20 (40 between headline and line, 40 to button on desktop); phone: text-align center, align-items center
        <h1> <p class="lead"> <a class="pill pill--light">
      <figure class="hero__video">       desktop only in this slot: aspect-ratio 9/16; height (panel height - 80); border-radius 12; phone: becomes the panel media itself
        <video> <button class="glass-pill">
```

**S-cardrow (R3)**
```
<section class="band band--dark">
  <div class="wrap">
    <div class="rowhead">               flex; justify-content space-between; align-items center; margin-bottom 40
      <div class="rowhead__left">       flex; gap 20; align-items center (phone: column, align-items start, gap 10)
        <h2 class="h-row"> <a class="link-arrow">
      <div class="arrows">              flex; gap 8; hidden on phone
    <ol class="cards">                  flex; gap 10; overflow-x auto; scroll-snap-type x mandatory; scrollbar hidden
      <li class="card card--tall">      flex 0 0 300px; aspect-ratio 2/3; radius 16; position relative; overflow hidden; display flex; align-items flex-end
        <img|video class="card__media"> absolute; cover
        <div class="card__body">        relative; padding 24 40; text-align center; background linear-gradient(to top, rgba(0,0,0,.7), transparent)
```

**S-statement (R4 / R13)**
```
<section class="band--media band--dark statement">   position relative; overflow hidden; text-align center
  <img class="statement__bg" aria-hidden>           absolute inset 0; cover; (+ filter blur and scale if a small still is enlarged)
  <div class="statement__shade">                    absolute inset 0; background rgba(0,0,0,.15 to .5)
  <div class="wrap statement__inner">               relative; max-width 768 + padding; margin auto; flex column; align-items center; gap 20; button margin-top 20
    <h2> <p class="lead"> <a class="pill pill--light">
```

**S-halves (R5)**
```
<section class="band band--light">
  <div class="wrap halves">             grid; grid-template-columns 1fr (phone) / 1fr 1fr from 1024; gap 40; align-items center
    <div class="halves__text">          label row, then content; margin-top 40 between label and list
      <p class="label"> <ul class="bigwords">     rows: flex; gap 24; padding 4 0; h3 at H2 size
    <div class="halves__media">         aspect-ratio 1/1 (phone 4/3); radius 12; overflow hidden
```

**S-quoteband (R6)**
```
<section class="band band--tone quoteband">   position relative; min-height calc(100svh - header); display flex; align-items flex-end
  <img class="quoteband__person">              desktop: absolute, left 0, bottom 0, height 100%, object-fit contain/cover; phone: static, full width, top
  <div class="wrap quoteband__grid">           grid; 5 columns; gap 40 (phone: 1 column)
    <div class="quoteband__copy">              grid-column 3 / 6 (phone: 1 / -1; text-align center)
      <blockquote class="quote-xl">            45.6 / 29.85
      <div class="switcher">                   grid 4 columns, gap 20, margin-top 40 (phone: flex, overflow-x auto)
```

**S-about (R7)**
```
<section class="band band--light">
  <div class="wrap">
    <h2 class="h2" style="max-width:896px">    margin-bottom 40
    <div class="about__row">                    grid; 1fr (phone) / 2fr 1fr from 1024; no gap
      <div class="about__panel">                aspect-ratio 16/9 (phone 1/1); radius 16; overflow hidden; position relative
      <div class="about__text">                 padding-left 80 (desktop); align-self center; max-width 373; flex column; gap 16
```

**S-results (R8)**
```
<section class="band band--light">
  <div class="wrap">
    <div class="results__top">          grid; 1fr / 2fr 1fr; gap 0 desktop, 32 phone
      <div class="results__head">       flex column; justify-content space-between (heading top, arrows bottom)
      <div class="results__side">       paragraph; stats grid (2 columns, gap 20, margin-top 20); pill (margin-top 40)
    <ol class="cards cards--quote">     margin-top 40; flex; gap 20; overflow-x auto; snap
      <li class="card">                 flex 0 0 380px (phone 350px)
        <div class="card__media">       aspect-ratio 2/3; radius 16; position relative; glass pill absolute top 20 left 20
        <blockquote class="card__quote"> margin-top 16; 19.456/24.32 500
```

**S-feature (R9)**
```
<section class="band band--light">
  <div class="wrap">
    <header class="centred">            text-align center; max-width 1024; margin-inline auto; gap 20
    <div class="rowhead">               margin-top 80; as S-cardrow
    <article class="feature">           margin-top 40; aspect-ratio 16/9 (phone 2/3); radius 16; position relative; overflow hidden; display flex; align-items flex-end
      <img class="feature__bg">         absolute; cover; bottom gradient
      <div class="feature__body">       relative; padding 40 (phone 20); max-width 827
        <p class="label"> <h3 class="display"> <p> <div class="meta">   meta: flex; gap 40; label over value
```

**S-split (R10)**
```
<section class="band band--dark">
  <div class="wrap split">              grid; grid-template-columns 1fr 2fr; grid-template-rows auto auto
    <div class="split__tile">           row 1 col 1; aspect-ratio 16/9; radius 16; padding 40; own accent colour
    <h2 class="split__head">            row 1 col 2; align-self center; padding-left 40
    <div class="split__text">           row 2 col 1; padding 40; flex column; gap 20
    <div class="split__media">          row 2 col 2; aspect-ratio 16/9 (phone 1/1); radius 16; position relative
  phone: one column; order: head, tile, media, text
```

**S-greylist (R12)**
```
<section class="band band--light">
  <div class="wrap">
    <div class="rowhead"> <h2 class="h-lg"> <a class="link-arrow">
    <div class="greypanel">             margin-top 40; background #f6f6f7; radius 16; padding 40 (phone 20); grid 1fr / 1fr 1fr from 1024; gap 48
      <div class="greypanel__feature">  flex column; align-items center; text-align center; max-width 448; margin-inline auto; padding 16
      <ol class="greypanel__list">      rows: flex; gap 16; align-items center; padding 16 0; border-bottom 1px #dadbdf
        <li> <img 80x80 r8> <div> <p class="meta"> <p class="row-title"> </div> <a class="pill pill--grey">
```

**S-footer (R14)**
```
<footer class="band--dark">
  <div class="wrap">
    <div class="foot__grid">            border-top 1px #232325; padding 80 0; grid 2 columns (phone) / 5 columns (desktop); gap 16
    <div class="foot__legal">           grid same columns; padding-bottom 40; small text 14.6 at 60% white
```

---

## 4. Mapping table: reference section → Pieter's content

Pieter's content order stays as it is; each of his sections borrows the reference pattern that fits it best, chosen so that the page keeps the reference rhythm (dark open, long white middle broken by one colour band and one black block, dark media close).

| Pieter section (in order) | Reference pattern | Band | How to adapt (vertical 9:16 footage, small photos only) |
|---|---|---|---|
| Header | R1 | black | Name as wordmark left, one booking pill right. No centre nav. |
| Hero: headline, one line, 44 s vertical video with play, booking button | R2 | black frame | **Desktop:** same 1400 x (100svh - 100) panel, radius 16. Background = the hero poster enlarged, blurred (about 40 px) and darkened, `aria-hidden` (or a flat tone sampled from it). Headline, line and pill bottom-left in the 896 text block, exactly as R2. The 9:16 video goes into the right slot where R2 has its corner card: height = panel height - 80 (about 720), width about 405, radius 12, poster + glass play pill; 896 + 20 + 405 + 80 fits 1400 exactly. **Phone:** the panel itself is the video poster (370 x 760, `object-fit: cover` trims about 13% of the 9:16 width; keep his face in the upper half), text and pill centred at the bottom over the gradient, glass play pill top-left. Tapping play plays in place with controls and sound; hide the text overlay while playing. Captions stay. |
| Story (six paragraphs, no video) | R5 halves | white | Left half: mono label, H2, six paragraphs at 19.456/29.184 (16/24 phone, or 17 px per design-spec), max 65ch. Right half: a sticky (top: header + 40) media panel 660 wide with a 9:16 still from one of his videos centred on a flat sampled tone (panel 1:1 like R5, still 371 x 660 inside), or a 4:5 crop of the still. Phone: still below the text as 4:5. No big-words list here (that pattern is for short words). |
| Letter + portrait | R6 quote band | tone sampled from the portrait | Full-bleed band in one flat colour picked from his portrait (check text contrast; dark text if the tone is light). Portrait in columns 1 to 2, bottom-aligned, never upscaled past its native 920 px (on 1440 that is about 520 x 520 with radius 16, not a bleed cut-out). Letter in columns 3 to 5 (800 wide): heading at 45.6/45.6, paragraphs at 19.456/29.184, signature like the switcher name (16/24 700) with one line under it at 70%. No switcher. Phone: portrait 350 wide at the top, letter left-aligned below (centred quotes work for one sentence, not for a letter). |
| Does this sound like you + who this is not for | R5 halves | white | Left: label, H2, then the six items as a stacked list at 34.4/34.4 (24 phone) with 1 px #e5e7eb rules between rows (the 60.8 big-word size is too large for full sentences). Right half: instead of the square photo, a #f6f6f7 panel (radius 12, padding 40, 1:1 or auto height) holding "who this is not for" heading at 24/30 and its paragraphs. Phone: list, then the grey panel. |
| How it works (three steps) | R3 portrait card row | black | Head row: H2 30/36 + link "Book a free intro call" with chevron; no arrows (only three cards). Three cards in a 3-column grid on desktop (each 1360 - 40 / 3 = 440 wide, aspect 2:3 capped at 560 tall, or exactly 300 x 450 left-aligned like R3). Card fill: a 9:16 still from his videos with bottom gradient, or plain #232325 if stills are not distinct enough. Card body bottom-centred: big step number (45.6, white 70%), step title 24/24 500, one line 16/24 white 70%. Phone: horizontal swipe, 300 x 450, first card at x 20, dots under. |
| What happens on the free call | R10 split | black | Merge with How it works into one dark block, or keep it as the second dark band. Tile (row 1 col 1): his own accent colour, radius 16, holding three plain facts set in the stat style (for example "30 min", "video", "free"), no logo art. H2 to the right. Row 2: paragraphs left (373 wide, 19.456/29.184), booking pill under them; right: a 16:9 panel holding a vertical still centred on a blurred enlarged copy of the same still (aria-hidden), or a flat tone; never stretch the vertical still. Use plain square corners between tile and panel (no inverted corners). Phone: head, tile, paragraphs, pill (panel can be dropped). |
| Offer with price (hidden until a price exists) | R8 top grid | white | Left two thirds: H2 at top. Right third: description paragraph, stat grid with price (45.6, full black, not 70%), sessions and period as the two stats, includes as a short list, booking pill (primary black on white). No card track. |
| Life timeline | R12 grey panel list | white | Head row: H3 34.4 + nothing on the right. Grey #f6f6f7 panel radius 16 padding 40. Left: the featured item "now" with one small photo (256 x 256, radius 12, soft shadow), mono label (the year) and a 45.6 line. Right: the remaining facts as list rows: mono year label above, 19.456 line below, 1 px #dadbdf bottom border, no thumbnails or buttons (or an 80 px thumb only where a real photo exists). Phone: one column. |
| Testimonials (hidden until real ones exist) | R8 card track | white | Portrait video cards 380 x 570 (2:3) take his clients' vertical videos with a light crop; glass watch pill; quote 19.456/24.32 500 and attribution under each. If text only: same widths, #f6f6f7 card radius 16, quote at 24/30. Section absent when empty. |
| FAQ (seven questions) | No home counterpart: borrow R5 halves (and the coaching-page FAQ in design-spec) | white | Left half: mono label, H2, booking pill (secondary grey), sticky. Right half: accordion rows (1 px #e5e7eb bottom borders, 16 padding, question 24/24 500 desktop, 21 phone, 16 px chevron rotating 180). |
| Booking (privacy note, show times button, calendar area, email + direct link) | No home counterpart: borrow R9 (centred opener + wide card) | white | Centred opener: label, H2 60.8 centred, privacy note 19.456/29.184 centred max 1024, "show available times" pill centred, 40 below. Then a full-width card 1360 wide, radius 16, #f6f6f7, min-height 600/700, holding the calendar. Under or inside the card's bottom edge, a meta row in the R9 style (mono label over value, gap 40): "email" → address, "direct link" → booking page, so the fallback reads as structured info, not as small print. |
| Closing call-to-action strip | R13 closing band | dark media | Full-bleed, 224/128 padding, centred H2 60.8 + one line + white pill. Background: an enlarged, blurred, darkened still of Pieter (aria-hidden, 40 to 50% black overlay) or a flat dark tone. Replaces the current thin orange strip. |
| Footer | R14 | black | See section 2. |

Reference sections with no counterpart:

| Reference | Recommendation |
|---|---|
| R3 events carousel | Repurposed (How it works). Event logos, date carousel and dots beyond three items: drop. |
| R4 statement band | Drop as a separate band (Pieter has no standalone statement in his content). Its pattern is reused for the closing band, which is identical in build. |
| R6 person switcher (four avatars) | Drop (one person, one letter). Keep the full-bleed tone band. |
| R7 about block with press logos and video tile | Drop the logo row and the small video tile (no press, no fake proof). The two-thirds/one-third row is the fallback layout for the letter if the tone band does not work with his portrait. |
| R8 marketing stats | Drop the numbers. The stat grid is repurposed only for the price facts. |
| R9 event feature carousel | Repurposed as the booking card frame. No carousel. |
| R10 coaching split | Repurposed for the free call. No brand tile art, no two service buttons. |
| R11 product grid with filter chips | Drop entirely. |
| R12 podcast player | Repurposed as the timeline panel. No player controls. |

Personal sections with no home counterpart: FAQ (borrow R5 halves), booking (borrow R9), offer (borrow R8 top grid), timeline (borrow R12). All listed above.

---

## 5. Gap list: current build vs reference home (by visual impact)

Measured on the current build at 1440 and 390 (`/tmp/tr-bp/own-*.png`).

1. **Hero is a text page, not a media panel.** Now: black band, headline 75.2 in a 636 column on black at x 80, a 400 x 712 video floating at the right (x 960, y 134); phone: headline and line on black above a 263 x 467 video that does not fill the width, button below. Reference: one 1400 x 800 rounded panel filling the first screen, text sitting on the media at the bottom, phone panel 370 x 760 edge to edge. Change: build S-hero; desktop blurred-still background with the 9:16 video in the right slot; phone the video poster is the panel and the text sits on it.
2. **Strict black/white zebra, every band the same shape.** Now: 11 bands alternating black, white, black... each 80 padding with the same "label, H2 full width, text column" stack. Reference: grouped rhythm (dark top block, long white middle, one full-bleed colour band, one black split block, dark media closing band) and almost every section is a two-column composition with a big media or panel. Change: band colours as in the mapping table (white for story, recognise, offer, timeline, FAQ, booking; tone band for the letter; black for how/call; media band for closing), and give each section its pattern from section 4.
3. **Too narrow, too much side margin.** Now: side padding 80 and a 1280 content cap (headings start at x 80). Reference: 40 side padding and a 1600 cap, so at 1440 everything runs x 40 to 1400 (1360 wide); hero panel 20 from the edge. Change: wrapper padding 20/40, max 1600, hero wide wrapper 10/20. This alone makes the page feel like the reference.
4. **No large media or panels below the hero.** Now: story, recognise, how, call, timeline, FAQ, booking are text only; the only other image is a 920 square portrait. Reference: every white section carries a 660 square, 907 x 510, 380 x 570 or 1360 x 765 panel with radius 16. Change: add the panels listed in section 4 (stills from his vertical videos on sampled tones, the grey #f6f6f7 panels for "not for", timeline and booking).
5. **Closing is a thin orange strip, using their exact orange.** Now: 154 tall strip in #ff9700 with a 33.6 heading left and pill right. Reference: a 762 tall full-bleed media band with a centred 60.8 heading (R13), and #ff9700 is their brand colour. Change: S-statement closing band; pick Pieter's own accent for the few places one is needed (the call tile, focus ring).
6. **Headings all left at full width with the same stack.** Now: every H2 is in a 1280 wide box, left, preceded by a label. Reference: three heading layouts: left with max-width 896 (R7), left in a two-thirds column with something on the right (R8), and centred max 1024 with a paragraph (R9, R4, R13). Also a smaller row-head (30/36) with a link beside it for card rows. Change: use the layout given per section in section 4.
7. **Lists and steps look like documents.** Now: checklist with bullets at 24 px, three steps as three text columns with thin rules, timeline as a dotted vertical list. Reference shapes: stacked rows with hairlines in a half column, tall 2:3 cards in a row, list rows in a grey rounded panel. Change: recognise → S-halves with grey "not for" panel; how → S-cardrow; timeline → S-greylist.
8. **Footer is a single paragraph.** Now: 265 tall, one note and a TikTok link. Reference: 1 px rule, 80 padding, 5-column grid with link lists and info blocks, legal row. Change: S-footer with his content (section 2).
9. **Header details.** Now: name in mixed case 18 px, pill "Book a free intro call" 182 x 44 at phone (fills half the bar), side padding 80. Reference: wordmark caps with wide tracking, 40/20 padding, pill 99 x 43 desktop / 85 x 33 phone. Change: uppercase tracked name, 40/20 padding, shorter pill label on phone if it fits ("Book a call") at 44 tall.
10. **FAQ and booking are single narrow columns.** Now: FAQ list about 940 wide under a full-width heading; booking a heading with small text and a link. Reference-derived: FAQ in halves (head left sticky, accordion right), booking as centred opener + 1360 grey card. Change: as in section 4.
11. **Type is close already.** Display 75.2 and H2 60.8 match. Differences: hero headline line-height 71.44 (0.95) vs 67.68 (0.9); body is 19.2 vs 19.456 (fine); the row-head (30/36) and mid sizes (45.6 quote, 34.4 row heading) are not used. Change: line-height 0.9 for display and multi-line H2.

---

## 6. Do not copy

| Do not reuse | Use instead |
|---|---|
| Their text: headlines, lines, quotes, button labels, section names | Pieter's own words from `content/content.json` only. No paraphrases of their slogans. |
| Photos, video, stills, posters, avatars, logos of events and press, product shots, the people in them | Pieter's own vertical video stills and his few photos; blurred enlargements and sampled flat tones of those. |
| Wordmark, logo art, event logo art, the brand tile artwork in R10 | His name typeset in Inter (uppercase, tracked). No logo art. |
| Their accent orange #ff9700 (currently in `src/styles.css` as `--color-accent`) and the seasonal blue hero wash | One accent of Pieter's own (for example a warm tone sampled from his footage), tested for contrast. |
| The inverted-corner join between panels (R7, R10) and the 80 px concave-corner pieces | Plain gaps (20 or 40) between panels. |
| Their icons (lucide set as used, social icon artwork) | Draw simple own SVGs or use an open-licence icon set with its licence kept. |
| Suisse Int'l font files | Inter Tight (headings), Inter (body, buttons), IBM Plex Mono (labels), all SIL OFL and already in the project. |
| Their HTML, class names, CSS files, scripts, Next.js chunks, CDN or Sanity URLs | New markup and CSS written from this blueprint; the neutral class names in section 3 are mine. |
| Hard-sell elements: marketing percentages, celebrity proof, press logos, discounts, "now available" urgency, product shop, carousels of offers | Nothing; Pieter's page stays factual. |

---

## 7. Could not measure

- R11 product grid: the live page showed an error box in its place; all R11 values are screenshot estimates.
- Exact overlay opacities of R4 and R13 (the overlay layer was found but its opacity was not sampled), the event-card and feature-card bottom gradients, and the R6 inactive-item opacity: estimated from screenshots.
- Hover-only states (R5 grey "explore" pills, R8 watch pill fade-in, card video play on hover) were not triggered; taken from CSS and the earlier spec.
- Carousel behaviour (snap, drag, auto-advance of the R6 quote switcher) not observed in motion.
- Phone footer and phone open menu were not re-measured; values come from `design-spec.md` and saved screenshots.
- Tablet widths (768 to 1023) not checked; behaviour between the two measured widths follows the CSS breakpoints.
- The live home page is seasonal: hero image, gradient colour and the event cards will change; the structure measured here matched the saved copy exactly on 2026-12-18.
