---
title: "feat: Hero story link and livelier buttons"
type: feat
date: 2026-12-18
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
product_contract_source: ce-plan-bootstrap
execution: code
depth: lightweight
---

# feat: Hero story link and livelier buttons

## Summary

Give the hero a second, quieter way in ("Watch my story (0:44)", which scrolls to the story video). Make every booking button feel clickable with an arrow and a small hover lift. Add a soft shadow under the sticky header. This follows mockups 2 and 5 from the review on 18 Dec 2026 (`/tmp/pieter-shots/mock.mjs`, local only).

## Problem Frame

The hero has one black button and nothing else, so a visitor who is not ready to book has no next step. All buttons are flat black pills that change only slightly on hover. The header blends into the white sections below it when scrolling.

## Requirements

- R1. The hero shows a text link "Watch my story (0:44)" beside the booking button. It goes to `#story` and uses the same smooth scroll as the nav links.
- R2. The link text lives in `content/content.json`. It is not written into the template.
- R3. Every `.button` shows a trailing arrow. On hover (pointer devices only) the button lifts about 1px and gets a soft shadow, and the arrow nudges right.
- R4. Screen readers do not announce the arrow.
- R5. With reduced motion turned on, nothing moves. The lift and the nudge are off, and the colour still changes on hover.
- R6. The sticky header gets a soft shadow under it. It keeps its white surface.
- R7. No new claims about call length, languages or reply time. The palette stays blue and white. All existing tests pass.

## Key Technical Decisions

- KTD1. **Arrow via CSS `::after` with empty alt text** (`content: "→" / ""`). This covers every button, including Send and the header pill, without touching the markup, and keeps the arrow silent for screen readers (R4). Browsers without alt-text support for `content` fall back to the visible arrow only.
- KTD2. **The link is a plain styled `<a>`, not a second button.** One primary action per screen keeps the booking button dominant. It goes in a new wrapper row with the button, which wraps under 440px.
- KTD3. **The hover lift uses `transform` and `box-shadow` only**, inside the existing `@media (hover: hover)` block. Transitions go in the existing `prefers-reduced-motion: no-preference` block (R5). Shadows are not surfaces, so the design test's two-surface rule is unaffected.
- KTD4. **The header shadow is a `box-shadow` on `.site-header`.** No scroll script and no new background. The surface tests check `background` only.

## Implementation Units

### U1. Hero story link

**Goal:** add R1 and R2.
**Requirements:** R1, R2, R7
**Files:** `content/content.json`, `src/template.html`, `src/styles.css`, `tests/content.test.mjs` or `tests/site.test.mjs` (wherever hero markup is asserted)
**Approach:**
1. Add `hero.storyLink` ("Watch my story (0:44)") to the content.
2. In the hero, wrap the booking button and a new `<a class="text-link" href="#story">` in a `.hero__actions` row. Render the link only when `story.paragraphs` exists, using the template's existing `{{#if}}` pattern.
3. Style the row with flex, a gap and wrap. Style the link as underlined black text, with at least a 44px tap height.

**Patterns to follow:** the `.booking__tiktok` link styling and the existing `{{#if}}` blocks in `src/template.html`.
**Test scenarios:**
- The built `dist/index.html` hero contains one link to `#story` with the content text.
- The hero still has exactly one `data-action="book"` button.
- When `story.paragraphs` is empty, the link is not rendered.

**Verification:** screenshots at 1440 and 390 wide. The link sits beside the button on desktop and wraps cleanly on phone, and the whole hero still fits the first screen on a 390×844 phone.

### U2. Button arrow and hover lift

**Goal:** add R3, R4 and R5.
**Requirements:** R3, R4, R5, R7
**Dependencies:** none
**Files:** `src/styles.css`, `tests/design.test.mjs`
**Approach:**
1. Add `.button::after` with an arrow and empty alt text (KTD1). The button already has a `gap`.
2. Under `hover: hover`, add the lift and shadow to `.button:hover` and the nudge to `.button:hover::after`.
3. Extend the existing motion block's transition list with `box-shadow`, and transition `transform` on `::after`. The reduce-motion block already kills all transitions. Also add `transform: none` for hover there.

**Test scenarios:**
- The design test asserts that `.button::after` has a `content` value with empty alt text.
- The reduced-motion block resets the button's hover transform.
- The existing focus-visible and contrast tests still pass.

**Verification:** hover in a real browser shows the lift and the nudge. The `prefers-reduced-motion: reduce` emulation shows no movement.

### U3. Header shadow

**Goal:** add R6.
**Requirements:** R6, R7
**Files:** `src/styles.css`
**Approach:** add a soft `box-shadow` to `.site-header`, alongside the existing border.
**Test expectation:** none. This is styling only, and the existing surface tests cover the background.
**Verification:** a screenshot mid-scroll shows the header separated from the white story band.

## Scope Boundaries

- No reviews section, booking steps, trust line or pull quote. Those need Pieter's real input (review items 1, 3 and 5).
- No scroll-reveal animation.

## Verification Contract

- `npm test` passes.
- `npm run build` reports 0 warnings.
- Screenshots at 1440×900 and 390×844 are taken, and both are checked with reduced motion turned on.

## Definition of Done

U1–U3 are in place, and the Verification Contract passes. Screenshots are shown to Benjamin. Nothing is committed or deployed without his go-ahead.
