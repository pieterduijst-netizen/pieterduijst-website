# Design spec: visual reference from tonyrobbins.com

Studied 2026-12-18. Pages: Home `/`, `/results-coaching`, `/business-coaching` (same template as results-coaching). `/life-coaching` is a 404, and relationship coaching lives on another domain (go.tonyrobbins.com), so neither was studied.

Method: rendered computed styles read with playwright-cli (`eval` of `getComputedStyle` and `getBoundingClientRect`) at 390 px and 1440 px, plus reading the downloaded CSS. Where a value came only from CSS and not from a live reading, it is marked (CSS). Nothing here is guessed; unknown means "not measured" (last section).

Paths
- Source for study (git-ignored, never run or reuse): `research/design-reference/tonyrobbins-source/` (home.html, results-coaching.html, business-coaching.html, css/, js/)
- Screenshots: `research/design-reference/screenshots/` (name pattern `page-width-part.png`)

## 1. Overall character in one paragraph

Large, very tight, medium-weight grotesque headlines; pure black and pure white bands that alternate; huge rounded (16 px) photo or video panels; pill buttons; small monospace uppercase labels with a dot; almost no colour except one warm orange (#ff9700) used in the hero gradient and one call strip. Calm, lots of white space, generous 80 px section padding on desktop. The feel is "premium editorial", not "loud sales page".

## 2. Fonts

| Role | Font on their site | Loaded from | Licence | Free equivalent |
|---|---|---|---|---|
| All headings, body, buttons, nav (`--font-sans`, family name `sans`) | **Suisse Int'l** (Swiss Typefaces): weights 100, 400, 500, 600 | Self-hosted woff2 via Next.js `next/font/local` (`/_next/static/media/SuisseIntl_*.woff2`), `font-display: swap`, Arial fallback with size-adjust | **Commercial** (paid licence, confirmed on swisstypefaces.com; only a limited trial exists). Do not use or copy the files. | **Inter** (SIL OFL) for body and UI; **Inter Tight** (SIL OFL) for headlines, because their headlines are tracked at -0.05em and Inter Tight is built for tight setting. Both are neo-grotesques like Suisse. Load from Google Fonts or, better for privacy and speed, self-host the woff2 files (download once, host on Cloudflare). |
| Small uppercase labels, "NEXT EVENT", "DIGITAL" (`--font-mono`, family `mono`) | **IBM Plex Mono** Medium (file name IBMPlexMono_Medium); computed weight shows 400 | self-hosted woff2 | **SIL Open Font License** (free) | Use IBM Plex Mono as is (Google Fonts, 400). |
| Declared but not seen in use on the pages studied (`--font-plex`, family `plexSans`) | IBM Plex Sans Regular | self-hosted woff2 | SIL OFL (free) | Not needed. |

Notes
- The logo "TONY ROBBINS" is an image/SVG wordmark, wide-tracked caps. Not a font to copy. Pieter's name can be set in Inter 600/700 caps with 0.15em tracking if a wordmark look is wanted.
- The "COACHING" badge in the hero is logo artwork (condensed italic). Do not imitate.
- Suggested loading: two files only, Inter variable (400-600) and Inter Tight variable (500-600), plus IBM Plex Mono 400 if labels are used. `font-display: swap`, preload the first two. Keep weights to 400 and 500 mostly.

## 3. Type scale

Their sizes are fluid (CSS `clamp`), so values differ at every width. Measured values at 390 and 1440 below. Headline tracking is a percentage of size: roughly -0.05em for big headlines (e.g. 75.2 px gives -3.76 px = -0.05em), -0.05em for H3-level too. Headline weight is always 500 (never bold). Colour: white on dark bands, black on light bands. Body weight 400.

| Role | Phone 390: size / line-height / tracking | Desktop 1440: size / line-height / tracking | Weight | Case | Family |
|---|---|---|---|---|---|
| Hero headline (`text-xxxl`) | 48 / 43.2 (0.9) / -2.4 px | 75.2 / 67.7 (0.9) / -3.76 px | 500 | none | sans |
| Section headline large (`h2-large`, e.g. "Break through, break free") | 39.8 / 39.8 (1.0) / -1.99 px | 60.8 / 60.8 (1.0) / -3.04 px | 500 | none | sans |
| Section headline, two-line variant (e.g. "With the right guidance...") | 39.8 / 35.8 (0.9) / -1.99 px | 60.8 / 54.7 (0.9) / -3.04 px | 500 | none | sans |
| Sub-headline (`text-xl`, e.g. "Get consistent, sustainable results") | 29.85 / 29.85 / -1.49 px | 45.6 / 45.6 / -2.28 px | 500 | none | sans |
| Small headline / card title H3 / FAQ question (`text-md`) | 21.15 / 21.15 (FAQ: 26.4) / -1.06 px | 24 / 24 (FAQ: 30) / -1.2 px | 500 | none | sans |
| Product-row headline (`text-lg`, "Explore products") | 24 / 24 / -1.2 px | 34.4 / 34.4 / -1.72 px | 500 | none | sans |
| Hero / strip subtext | 16 / 24 | 19.46 / 29.2 (1.5) | 400 | none | sans |
| Body (prose) | 16 / 24 | 19.46 / 29.2 | 400 | none | sans |
| Small text (captions, footer notes, "Alexandra, Personal Coach") | 14 / 21 | 14.6 / 21.9 | 400 | none | sans |
| Mono label ("KEY BENEFITS", "FREQUENTLY ASKED QUESTIONS") | 12.8 / 19.2 (22.4 in section header) | 14 / 21 (24.5 in section header) | 400 | uppercase | mono |
| Button label | 12.8 / 19.2, tracking +0.32 px | 14.6 / 21.9, tracking +0.37 px (0.025em) | 500 | none | sans |
| Nav link (desktop) | n/a (menu: 16 / 24) | 14 / 21 | 500 | none | sans |
| Mobile menu link | 16 / 24 | n/a | 500 | none | sans |
| Dropdown link (desktop) | n/a | 16 / 24 | 500 | none | sans |
| Quote, big band (home testimonial) | 29.85 / 29.85 / -1.49 px | 45.6 / 45.6 / -2.28 px | 500 | none | sans |
| Quote, small card (video testimonial caption) | 16 / 20 | 19.46 / 24.3 | 500 | none | sans |
| Quote attribution small | 14 / 21, 60% opacity | 14.6 / 21.9, 60% opacity | 400 | none | sans |
| Person name under big quote | 16 / 24 | 16 / 24 | 700 | none | sans |
| Stat number ("300%") | 29.85 / 29.85 / -1.49 px | 45.6 / 45.6 / -2.28 px | 500 | none | sans (70% opacity) |
| Stat caption | 16 / 20 | 19.46 / 24.3 | 500 | none | sans (70% opacity) |
| Footer link | 16 / 24 | 16 / 24 | 500 | none | sans |
| Footer small / legal | 14 / 21, 40% white | 14.6 / 21.9, 40% white | 400 | none | sans |

Fluid formulas (CSS): base `clamp(1rem, .34vw + .91rem, 1.25rem)`; headline xxxl `clamp(2.25rem, 2vw + 2rem, 4.5rem)` at the lower set and `clamp(3rem, 3vw + 2rem, 6rem)` at the larger set. For Pieter's page use a simple fluid scale instead: hero `clamp(2.5rem, 8vw + 0.5rem, 4.5rem)` with line-height 0.92 and tracking -0.04em; body 1.0625rem (17 px) minimum for a 68-year-old's audience and for his readers, rather than their 16 px on phone.

## 4. Colour palette

Pure neutrals, one accent. Tokens from their CSS (`--tr-*`), confirmed by computed colours.

| Hex | Token | Used for |
|---|---|---|
| #000000 | `--tr-black` | Dark band background, nav bar, footer, headlines on light, dark button |
| #FFFFFF | `--tr-white` | Light band background, primary pill button on dark, text on dark |
| #232325 | `--tr-black-1` | Cards on dark band (product cards), active filter pill on dark |
| #303134 | `--tr-black-2` | Hover for dark cards and arrow buttons |
| #F6F6F7 | `--tr-white-1` | Secondary pill button on light ("Contact Us"), icon tile behind benefit icons, carousel arrow buttons |
| #DADBDF | `--tr-white-2` | Hover state of light grey surfaces |
| #FF9700 | inline style | The one accent: call-to-action strip background; diagonal gradient `transparent 50% to #ff9700 100%` in hero bottom-right |
| #E5E7EB (gray-200) | Tailwind | Hairline between FAQ rows (1 px) |
| #0570DE | focus | Focus ring: 3 px `#0570de40` glow + border colour `#0570de` (CSS) |
| #2764FF | `--tr-blue` | Defined, not seen in the pages studied |
| about #E40014 | red-600 | Sale price on product cards only (not to copy) |
| Overlays | | Black gradient bottom-to-top `from-black/80` over hero media; `from-black` at 50% opacity over image tiles; white/10 glass pill (backdrop blur) for play button; black 15% overlay on the video band |

Body text on light is pure black (the CSS prose token says #364153 but rendered text measured rgb(0,0,0)). Secondary text is made with opacity (60 to 70 percent black or white), not separate greys.

Contrast (WCAG 2.x, computed)

| Pair | Ratio | AA normal text (4.5) | AA large (3) |
|---|---|---|---|
| White on #000 | 21.0 | pass | pass |
| Black on #FFF | 21.0 | pass | pass |
| White on #232325 | 15.7 | pass | pass |
| Black on #F6F6F7 | 19.4 | pass | pass |
| Black 70% on white (mono labels, stat text) | 8.5 | pass | pass |
| Black 60% on white (attribution) | 5.7 | pass | pass |
| White 70% on black | 9.9 | pass | pass |
| White 40% on black (footer small text) | 3.7 | **fail** | pass |
| Black on #FF9700 | 9.7 | pass | pass |
| White on #FF9700 | 2.2 | **fail** | **fail** |
| Red #E40014 on white | 4.9 | pass | pass |
| Red on #232325 | 3.2 | **fail** | pass |
| Focus #0570DE on white / on black | 4.8 / 4.4 | pass / fail | pass |

Lessons: their footer small text fails AA, so use at least 60% white (7.4:1) in Pieter's footer. Never put white text on the orange; their strip uses black on orange (9.7:1). The hero text sits white on a photo with a dark gradient: for Pieter use a stronger gradient, and check contrast per image.

Suggested for Pieter (original, not theirs): keep the neutral black/white discipline, but swap the orange for one warm accent of his own, and test every pairing the same way.

## 5. Spacing system

- Container (`.wrapper`): max-width 1600 px, centred; side padding 20 px on phone and tablet, 40 px from 1024 px up (measured 20 at 390, 40 at 1440). Hero uses the "wide" wrapper: 10 px side padding on phone, 20 px from 768 px, so the hero panel nearly touches the screen edges.
- Inner content grids cap at `max-w-7xl` (1280 px) and `max-w-6xl`/`5xl` for text blocks. Prose max 65ch.
- Section vertical padding: 40 px top and bottom on phone, 80 px on desktop (breakpoint 768 px). Full-bleed media bands (video band, final call-to-action): 128 px phone, 224 px desktop. CTA strip: 20 px phone and desktop, thin.
- Gaps: grid gap 20 px phone, 40 px desktop; carousel card gap 20 px; stacked text rhythm `space-y-5` = 20 px; heading to paragraph about 16-20 px.
- Grid: benefits grid 1 column on phone, 2 at 768, 3 at 1024 (3 x 400 px with 40 px gaps at 1440). Intro text: 1 column, then 2 columns at 1024 (headline left, paragraphs right, about 50/50). FAQ: stacked on phone, then 2 columns at 1024 (title and button left, accordion on right starting at x 740 of 1440).
- Breakpoints (Tailwind v4 defaults): 640, 768, 1024, 1280, 1536 px. Main switches at 768 (type steps, section padding) and 1024 (multi-column).
- Sticky header height: 64 px phone, 80 px desktop. Hero height = viewport height minus header (`100svh - nav`): measured 780 px at 390x844 and 820 px at 1440x900 (includes 20 px bottom padding).
- Radius scale: 16 px for photos, video, cards (`rounded-2xl`); 12 px for icon tiles (56 x 56); 8 px for the dropdown panel and logo badge; 9999 px (pill) for buttons and filter chips.

## 6. Components

### Navigation and sticky header
- `position: sticky; top: 0; z-index: 40`, solid black, no blur, no shadow, 80 px high desktop / 64 px phone. Stays on screen while scrolling (checked through the full page at both widths); no hide-on-scroll or size change seen.
- Desktop: wordmark left (about 190 px wide), six links centred (About, Programs, Events, Coaching, Explore, Shop) each with a small chevron, 14 px / 500 white, padding about 12 px each side; right side: search icon (32 px button), "Log in" (text), "Start now" pill (white on black, about 99 x 43 px).
- Dropdown (hover or click): white panel with 8 px radius, 16 px gap below the bar, about 320 x 200 px, links black 16 px / 500 spaced 40 px apart, chevron flips up.
- Phone: wordmark left, search icon, small white "Start now" pill (85 x 34, 12.8 px label), hamburger (24 px). Opening replaces the page with a full-screen black panel: 1 px grey rule under the bar, six accordion rows (16 px / 500, 40 px pitch, chevrons right), two big pills pinned at the bottom (white "Start now", near-black #171717 "Log in", each about 160 x 44 px). The icon changes to an X. Page scroll is locked while open.
- For Pieter: one-page site, so a slim bar with name left and the "Book a free intro call" pill right is enough. No hamburger needed; at most 3 anchor links hidden on phone.

### Hero (coaching pages)
- Not full-bleed: a black section with the media in a rounded (16 px) panel inset 10 px (phone) or 20 px (desktop) from the screen edge. Panel fills the screen below the header. Text is bottom-left, on the media.
- Media: autoplay muted looping `<video>` with `object-cover`. Overlays, stacked: (1) black to transparent gradient from the bottom, starting at 25% from the top, 80% black at the bottom; (2) diagonal gradient from transparent at 50% to #ff9700 at the bottom right corner. Padding inside: 20 px phone, 40 px desktop.
- Content stack (max-width 672 px desktop, full width phone), 20 px apart: small label (white dot 8 px + mono uppercase 14 px "RESULTS COACHING"), headline 75 / 48 px, 2 to 3 lines, then a 2-line paragraph at 19.5 / 16 px, then the white pill button.
- A black badge (logo art) sits bottom right, 220 px wide desktop / 128 px phone. Do not copy.
- On the home page the hero is different: centred text, "text-center", the media is a portrait crop on phone and wide on desktop (they serve different art direction per width, confirmed in screenshots).
- Second hero style: full-bleed video band (no radius) with centred white headline and one button, 128/224 px padding, black 15% overlay (home "Master every area of your life", and the final call-to-action band that repeats on each page).

### Buttons
- Primary on dark: white background, black label, 1 px white border, fully round, padding 16 x 32 px desktop / 12 x 24 px phone, label 14.6 / 12.8 px medium, tracking +0.025em, gap 8 px for icon. Height 56 px desktop (hero), about 48 px phone.
- Primary on light: black background, white label (CTA strip).
- Secondary on light: #F6F6F7 background, black label ("Contact Us", "Meet Tony Robbins"). Secondary on dark: white at 10% over the media with backdrop blur, white label ("Watch", "Watch video"). Dark chip: #232325.
- Hover (CSS): primary background goes to 80% opacity of itself, `transition: all 0.5s ease` (class `duration-500`); glass buttons go from 10% to 20% white; grey tiles step one shade darker (#F6F6F7 to #DADBDF).
- Focus (CSS): 3 px ring `rgba(5,112,222,.25)` with border #0570DE, and a 2 px black outline on some links. Always keep a visible focus ring on Pieter's buttons.
- Header button is smaller: 14 px label, padding about 12 x 18 px.
- Filter chips: pill, 1 px border, 16 px text, padding 8 x 16 px.

### Cards
- Product card (dark band): #232325, 16 px radius, 350 wide, product image top, small mono category label (50% opacity), 19.5 px / 500 title, price, a round white arrow button 40 px bottom right.
- Benefit item (light band): 56 x 56 px #F6F6F7 tile, 12 px radius, 24 px line icon centred, then 24 px / 500 title (16 px below tile), then 19.5 px body at 80 to 100% black. No border, no shadow, no card background. 3 columns desktop.
- Image tiles (marquee row): 16 px radius, height `clamp(200px, 40vw, 400px)`, varying widths, 16 px gap, caption lowercase 24 px at bottom left over a bottom gradient. Slow continuous marquee (about 50 s per loop), pauses on hover.

### Video block with play button
- Testimonial video cards: portrait 2:3, 380 px wide desktop, about 350 px wide on phone, 16 px radius, video `object-cover`. Play control is a glass pill at top-left (20 px in): white 10% fill, backdrop blur, play triangle 24 px + "Watch" label. Phone: always visible. Desktop: hidden until hover (fades in over 0.5 s). Clicking opens a modal player (Vimeo). Autoplay is not used for these.
- Hero video autoplays muted and loops, with no controls and no play button.
- Below each card: quote in 16-19 px / 500 with 20 px line height 1.25, then attribution "Name, Role" in 14 px at 60% opacity.

### Testimonial block
- Two types: (a) carousel of video cards on white band with heading "See what others are saying" (60.8 / 40 px) top left and two round 40 px arrow buttons (#F6F6F7) top right (desktop). Cards scroll horizontally (Swiper), next card peeks at the right edge. (b) Home only: full-bleed photo band (min height 100vh minus nav), person photo left, giant white quote 45.6 px / 500 on the right (left-aligned on desktop, centred on phone), then a row of four small round (64 px) portraits with name (bold 16 px) and a one-line description; the inactive ones are dimmed, the active one is full white.
- For Pieter: testimonials hidden when empty, so use pattern (a) simplified: one text quote card layout is also fine; when real clients appear, portrait 2:3 video thumbnails fit his vertical phone videos exactly.

### FAQ accordion
- Radix accordion. Each row: 1 px bottom border #E5E7EB (no top, no side borders, no background), question button full width, padding 16 px top and bottom, question 24 px / 500 desktop (21 px phone), tracking -0.05em, a small chevron (16 px, 2 px stroke) at the far right that rotates 180 degrees when open. Row heights about 63 px (single line) closed. Open answer: body size 19.5 / 29 px black, padding below about 24 px.
- Motion: open and close animate height in 0.2 s ease-out (`accordion-down`/`accordion-up`); the chevron rotates in 0.2 s. Hover: underline on the question. All items can close; one open at a time was seen (not confirmed).
- Layout: left column mono label with dot + big "FAQs" + a secondary pill "Contact Us"; right column the list (desktop). Stacked on phone.

### Statistics or number strips
- On home and the coaching page: big number (45.6 / 29.85 px, 500, 70% opacity) over a caption (19.5 / 16 px, 500, 70% opacity), left aligned, in rows of three or four, separated only by whitespace. Used on both dark and light bands. Their numbers are marketing claims ("300%", "81%"); Pieter should not copy figures.

### Forms
- Not seen on the coaching pages themselves: "Schedule your session" opens an external form (HubSpot) in a modal or new page, per the earlier content study. Not opened here and not measured. The only inputs measured were in the cookie banner. See "Could not see".

### Footer
- Black band, thin white-20% rules. Above the footer links a 1 px rule. Link columns: 2 columns on phone, 3 plus a right-hand info block on desktop; links 16 px / 500 white, 40 px pitch. Right block: two small headings (14.6 px / 500 with chevron) and grey text (40% white). Bottom row: language selector, "Privacy Policy" and "Terms of Service" at 40% white, copyright, address, social icons (7 icons, 20 px white). Padding about 80 px top.

### Call-to-action strip
- Full-width #FF9700 band, 20 px vertical padding, grid 2/3 + 1/3 on desktop: left headline "Get a free 30-minute strategy session" (34.4 px / 600 desktop, 24 px phone, black), right one sentence + black pill button. It is the only strongly coloured block on the page, placed after the long benefits section.

## 7. Imagery style

- Photos and video are always real people or real places: natural colour, warm light, no heavy filters, shallow depth, faces large. Sizes: wide landscape for desktop hero (16:9 to 16:10 panel), the same video cropped by `object-cover` to a tall panel on phone (so the subject must be near the centre).
- Radius 16 px on everything. Never full-bleed except the two video bands.
- Tints: only a bottom-up black gradient for text legibility (80% to 0), and the orange corner wash on the hero. The home testimonial band colours the background with one flat colour sampled from the person's photo (for example soft purple), a good idea for Pieter: one flat tone from his portrait.
- Aspect ratios defined in CSS: portrait 2:3, video 16:9, landscape 4:3, letterbox 2:1. Testimonial portraits 2:3; round avatars 1:1, 64 px.
- Coach portraits: Tony appears large in the home hero and testimonial photos, looking at camera or slightly away, smiling, mid-chest crop, text never over the face (text sits low-left; face is upper centre/right).

## 8. Motion

Few, simple effects.
- Hover transitions: buttons 0.5 s `ease` (all properties); chevrons and accordion 0.15 to 0.2 s; links `duration-500` opacity change. Dropdown opens on hover on desktop.
- Easing tokens in CSS: `cubic-bezier(0.4, 0, 0.2, 1)` (ease-in-out), `cubic-bezier(0, 0, 0.2, 1)` (ease-out), and `cubic-bezier(0.16, 1, 0.3, 1)` (a soft expo-out, used twice).
- Accordion height 0.2 s ease-out. Spinner, ping and pulse keyframes exist but are loader details.
- Autoplaying background video in the hero and in the video band; image marquee at about 50 s per loop; Swiper carousels with arrow buttons and a thin progress bar under product rows.
- Scroll effects: none seen on the coaching page (no elements start hidden or shifted at load; header does not change on scroll). A `whileInView` animation call exists in one script chunk but I found no element using it on the pages studied.
- `prefers-reduced-motion` is honoured for hover transforms (CSS). Pieter's page should stop autoplay video and marquee under reduced motion.

## 9. Section rhythm of the coaching page (results-coaching)

Desktop y positions measured at 1440; phone heights in brackets.

| # | Section | Background | Notes |
|---|---|---|---|
| 1 | Hero in rounded panel: label, headline, 2 lines, button | black frame, video panel | 820 (780) px high, button #1 |
| 2 | Thin black spacer (20 px) | black | 205 px high including blank; 20 px padding |
| 3 | Intro: headline left, 2 paragraphs right, then marquee of image tiles | white | 80 px top, 0 bottom |
| 4 | "Key benefits": mono label, centred headline, 6 benefits 3 x 2 | white | |
| 5 | "With the right guidance, anything is possible": text and 8 "Watch" video cards (carousel) | white | |
| 6 | CTA strip "Get a free 30-minute strategy session" + button #2 | orange #FF9700 | thin, 202 px |
| 7 | Seasonal offer block (discount, product shot) | black | promotional; do not copy |
| 8 | "See what others are saying": 380 px portrait video carousel | white | |
| 9 | FAQ 2 columns | white | contains "Contact Us" secondary button |
| 10 | Video band, centred headline "Get the guidance you need..." + button #3 | video, dark overlay | 685 px, 224 px padding |
| 11 | "Explore products and programs": filter chips, product cards | black | |
| 12 | Footer | black | |

Pattern: black frame, white long middle, one orange accent strip, white FAQ, dark video closer, black footer. The call-to-action button repeats three times (hero, orange strip, final video band) plus the permanent "Start now" in the header. Light and dark bands alternate in blocks, not strictly every section. Each section opens with the same head: optional mono label with dot, then headline, then body.

## 10. How the site is built (background only)

Next.js (App Router, Turbopack chunks) on a CDN, content in Sanity (images from cdn.sanity.io), videos from their own CDN (cdnsnty.tonyrobbins.com) and Vimeo for the modal videos. Tailwind CSS v4 utility classes with CSS variables for themes (`theme--dark` and `theme--light` swap the `--tr-primary` and `--tr-contrast` tokens, which makes every band two-colour by one class). Radix UI accordion, Swiper carousels, react-fast-marquee, lucide icons, a Framer-Motion-style animation library in one chunk, OneTrust cookie banner, HubSpot and Calendly code in scripts. Fonts self-hosted via `next/font`.

The idea worth borrowing for plain HTML: one pair of CSS variables (`--bg`, `--fg`) flipped by a class on each `<section>`.

## 11. Mapping: Pieter's sections to Tony Robbins patterns

Pieter's videos are vertical 9:16 phone videos. Their hero is built for wide media; phone is the primary device for Pieter, so the vertical video can be the hero media on phone almost as is.

| Pieter section | Tony Robbins pattern | Notes for a phone-first vertical layout |
|---|---|---|
| Header | Sticky black bar, wordmark left, white pill right | 64 px high, name left, "Book a free intro call" pill right (pill 34 px high is too small for touch; use 44 px). No menu. |
| Hero: headline, short video, "Book a free intro call" | Rounded (16 px) media panel inset 10 px, label dot, 48 px headline bottom-left over a bottom gradient, pill button | Phone: put the 9:16 video as the panel itself (aspect 9:16 would be taller than the screen: cap at `min(100svh - 64px, 150vw)` and `object-fit: cover`, or use 4:5 crop). Headline can sit above the video on black (safer than over a face), button directly below. Desktop (1440): two columns, headline + button left, the vertical video panel right, 9:16 at about 420 x 746 px, 16 px radius, on a black band. Never stretch or crop a vertical video into a 16:9 panel; also do not fill the side areas with a blurred copy of the same video unless it is purely decorative and aria-hidden. Poster image first, video starts muted on tap or in view; show a play pill. |
| Full story video with text | Rounded video card with glass "Watch" pill + 2-column text/video row | White band. Phone: video card 2:3 or 9:16 full width, text below. Desktop: text left, video 380-420 px wide right. |
| Short letter | Intro block "headline left, paragraphs right" | One column, 19.5 / 17-18 px body, max 65ch, signed with a name. No card. |
| "Do you recognise this" | Benefit grid with icon tile + 24 px title + body (key benefits) | Single column on phone, each item a 56 px tile with a simple line icon (or none), then a short line. 3 columns desktop. Use mono label "RECOGNISE THIS?". |
| How it works | Same icon-tile grid, or numbered steps | Numbers 1-3 in the mono label style instead of icons; vertical list on phone. |
| What happens on the free call | Orange-strip style callout (their "free 30-minute strategy session") | Use a single flat accent band with black text and the button. Keep honest: no urgency. |
| One offer with price | No equivalent (they hide prices); use the dark product card pattern (#232325, 16 px radius) | Dark card, price in 45.6 px / 29.85 px headline style, what is included as a list, one button. Show the price openly. |
| Life timeline | No direct equivalent; use the image-tile marquee row or the stat strip | A vertical timeline on phone (year in mono label, one line of text, 1 px #E5E7EB line). Static, no auto-moving marquee. |
| Testimonials (hidden when empty) | Portrait 2:3 video card carousel with name and role under it | Empty means the section element is not rendered at all, with no heading. One card per swipe step on phone, peek of next. |
| FAQ | Radix-style accordion, hairline rows, question 21 px, chevron | Use native `<details>`/`<summary>` for no-JS; tap target at least 56 px high. |
| Booking calendar | Their "Schedule your session" flow goes external; the closing video band is the stage | Closing band: dark, centred 40 px headline, then the calendar embed in a white 16 px card. Do not hide the booking behind a pop-up on phone. |
| Footer | Black footer, links 16 px, small grey legal | Name, contact, privacy, copyright. Small text white at 60% or more (their 40% fails). |

## 12. Do not copy

- Logo, wordmark, brand name, "Tony Robbins Coaching" badge, any text copy such as "Reach your biggest goals faster", "Get a free 30-minute strategy session", "Break through, break free", "Schedule your session".
- Photos, videos, thumbnails and stills; the people in them; the Sanity or CDN URLs.
- Suisse Int'l font files (commercial). IBM Plex Mono and Inter are free if you want them.
- The exact orange hex and orange diagonal hero wash as a brand mark (use your own accent).
- Hard-sell elements: seasonal discount blocks ("Save up to 45%", "Holiday Season & Exclusive Gifts"), red crossed-out prices, "Offers now available" urgency lines, celebrity proof, big numeric claims (300%, 81%), a product shop, countdowns.
- Downloaded CSS and JS: study only. Write new CSS from scratch.

## 13. Could not see or measure

- Form fields: the booking or contact form is behind a button that opens an external flow; I did not open it (per instructions). Input height, border, focus and error styles are not measured.
- Logo wordmark spacing (image); the hero overlay gradients were read from source, not sampled for pixel colour.
- Live hover and focus states were not captured visually (a hover test via the CLI did not hold the pointer); hover and focus values come from the CSS rules and class names, so treat them as (CSS).
- Scroll-linked animation and reveal-on-scroll: not seen on the pages studied, but I did not exhaustively watch every section while scrolling; the video-band parallax, if any, is not confirmed.
- Modal video player look, Swiper drag and snapping behaviour, marquee speed other than the 49.6 s CSS variable.
- Tablet widths (768 and 1024): not captured; breakpoints are from CSS.
- Home page content is seasonal (Christmas hero, holiday offers). The "Next event" card and events carousel were not measured in detail.
- Page `/life-coaching` is a 404 (screenshots of it were removed); relationship coaching is on another domain and was not studied. Business coaching was only screenshotted and its section list taken, not measured in full; it uses the same template.
- Cookie banner (OneTrust) was dismissed with "Reject All" to take clean screenshots; its styling is not part of this spec. The round cookie icon at bottom left appears in the screenshots; it is not part of the design.
- Full-page screenshots are very tall (up to 12,000 px); section-by-section screenshots exist for desktop home (`home-1440-y*.png`) and results-coaching (`results-1440-y*.png`, `results-390-*.png`).
