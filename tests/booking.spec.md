Note, 2026-12-18: this log predates the short blue and white page (plan 2026-12-18-007); section names in it may no longer exist.

# Booking browser scenarios (unit U6)

Run against `npm run build` + `npm run serve` (port 4173) with `playwright-cli open --browser=chrome`,
viewport 390 x 844. Requests collected with `page.on('request')`; Cal.com hosts blocked or answered
with `page.route`. The section's state is read from `data-booking-state` on
`[data-section="booking"]` (`idle`, `loading`, `ready`, `timedout`, `booked`), which `src/site.js` sets.

For scenarios 1 to 9 the content file temporarily had `contact.bookingLink`
`https://cal.com/placeholder-test-0000/intro` (a made-up user, no real account) and `contact.email`
`test@example.com`. Both were set back to empty afterwards and the file is byte-identical to before.
Page address for those runs: `/?utm_source=tiktok&utm_medium=bio&utm_campaign=launchtest&other=x`.

There is no Cal.com account yet, and Cal.com's docs name no public demo event for embed testing.
So the "ready", "late ready" and "booked" scenarios use a stand-in `embed.js` served by
`page.route` in place of Cal.com's script: it processes the same `Cal(...)` calls and fires the
documented events on a timer. They prove this page's state handling, not Cal.com's calendar.
Not run on a real phone or inside TikTok's in-app browser; that is U7's device pass.

Last run: 2026-12-18 (scenarios 13 and 14 added and run the same day).

## 1. Before the tap, nothing goes to the booking service

Steps: open the page. Tap every visible `[data-action="book"]` button. Scroll the whole page (15 x 700 px). Wait 1.5 s.

Expected: no request to any `cal.com` host; no `window.Cal`; no iframe; state stays `idle`.

Result: **passed**. Zero requests to any `*.cal.com` host; `typeof window.Cal` is `undefined`; no iframe; state `idle`. Cookies in the browser before the tap: none.

## 2. The privacy note is visible in every state

Steps: read `[data-booking-privacy]` in each state: idle (scenario 1), loading (3), timedout (4 and 7), ready (6 and 7), booked (9).

Expected: visible in idle, loading, timedout, ready and booked.

Result: **passed**. Visible in all five states.

## 3. Tapping "Show available times" shows the reserved area with the loading message

Steps: block nothing yet; route Cal.com to never answer (requests hang). Tap `[data-booking-load]`, wait 0.5 s.

Expected: state `loading`; the load control is gone; the calendar area shows at its reserved height with "Loading available times."; the direct link and email are visible below it.

Result: **passed**. State `loading`, load control hidden, calendar area 600 px high (`--calendar-min-h`), loading message visible, fallback block below the area with the direct link and email (screenshot checked).

## 4. With the calendar blocked, the email and booking link are visible after the timeout (AE7)

Steps: (a) route every `*.cal.com` request to fail (`blockedbyclient`), open the page, tap the load control. (b) Route every `*.cal.com` request to hang, open the page, tap the load control.

Expected: within about eight seconds the loading message and empty area are gone, the "did not load" line shows, and the direct link and email stay visible.

Result: **passed**. (a) The blocked `embed.js` raised a script error and the page reached `timedout` 76 ms after the tap. (b) With Cal.com hanging, `timedout` came 8.5 s after the tap (the eight-second timer plus polling). In both: calendar area and loading message hidden, "The calendar did not load. You can still book or reach me below." visible, direct link and email visible (screenshot checked).

## 5. With scripts disabled, the email and booking link are visible

Steps: new context with `javaScriptEnabled: false`, open `/#booking`.

Expected: privacy note, direct link and email visible; no dead "Show available times" button; no Cal.com request.

Result: **passed**. Privacy note, direct link (`https://cal.com/placeholder-test-0000/intro`) and email visible; the load control is hidden by the `.no-js` rule; calendar area hidden; zero Cal.com requests.

## 6. With the calendar ready, the email and booking link are still visible below it

Steps: block Cal.com except `https://app.cal.com/embed/embed.js`, which returns the stand-in that fires `linkReady` 1 s after `Cal("inline")`. Tap the load control, wait 2 s.

Expected: state `ready`; calendar shown, loading message gone; the fallback block below the calendar.

Result: **passed (stand-in embed)**. State `ready`, calendar area visible (600 px) with the iframe, loading and timeout lines hidden, fallback top below calendar bottom, direct link and email visible (screenshot checked).

## 7. A calendar that reports ready after the timeout still appears, and the email and link stay

Steps: as scenario 6, but the stand-in fires `linkReady` 11 s after the tap. Read the state at 9 s and at 12.5 s.

Expected: at 9 s `timedout`; at 12.5 s `ready` with the calendar shown and the timeout line gone; fallback visible throughout.

Result: **passed (stand-in embed)**. At 9 s: `timedout`, calendar hidden, timeout line visible, link and email visible. At 12.5 s: `ready`, calendar visible, timeout line hidden, link and email visible below the calendar.

## 8. The visitor's source tag is passed into the embed

Steps: (a) In scenario 6, read what the page passed to `Cal("inline")`. (b) Real Cal.com: allow all requests, tap the load control with the real `embed.js`, wait 12 s, read the iframe address and the state log.

Expected: `utm_source`, `utm_medium`, `utm_campaign` from the page address reach the calendar address; other page parameters do not.

Result: **passed**. (a) Config was `utm_source=tiktok&utm_medium=bio&utm_campaign=launchtest&theme=light`; `other=x` was not passed. (b) The real embed created the iframe `https://app.cal.com/placeholder-test-0000/intro/embed?utm_source=tiktok&utm_medium=bio&utm_campaign=launchtest&theme=light&embedType=inline&embed=`. Because the user is made up, Cal.com answered 404 and the real embed fired the documented `linkFailed` event (`cal-inline` got `loading="failed"`, `data-error-code="404"`); the page went `loading` to `timedout` 0.6 s after the tap. Only `app.cal.com` was contacted; no other third-party host. Whether the tag shows on the booking record needs a real booking (scenario 11).

## 9. A completed booking moves the section to Booked and the fallback stays

Steps: in scenario 6, fire `bookingSuccessfulV2` from the stand-in.

Expected: state `booked`; calendar still shown; direct link and email still visible.

Result: **passed (stand-in embed; no real booking made)**. State `booked`, calendar visible, fallback visible.

## 10. With no booking link configured, the calendar is never requested and the fallback is shown

Steps: with the real content file (empty `bookingLink` and `email`), rebuild, open `/?utm_source=tiktok`, tap every booking button, scroll the whole page.

Expected: no load control, no direct link, no request to Cal.com, no `window.Cal`; the fallback text shows.

Result: **passed**. No load control, no direct link, no `data-booking-state` (the script does nothing in the section), `window.Cal` undefined, zero third-party requests. Fallback text: "The online calendar is not open yet. Until then, you can reach me directly." and "Send me a message on TikTok".

## 11. After a test booking, every cookie and storage entry is listed

Result: **not run: needs the owner's test account and go-ahead.** A real booking sends emails.
Partial observation from scenario 8b (no booking made): before the tap there were no cookies; after the real embed loaded, Cal.com set `__cf_bm` on `.cal.com` (Cloudflare's bot-management cookie). This must be weighed in the full listing against the no-cookie-banner decision in KTD9.

## 12. A booking with only name and email completes and the confirmation shows the visitor's time zone (AE4)

Result: **not run: needs the owner's test account and go-ahead.**

## 13. After a timeout or failure the "Show available times" button comes back, and a retry loads nothing twice

Steps (the content file temporarily had the made-up booking link from scenarios 1 to 9; set back to empty afterwards, file byte-identical): (a) route every `*.cal.com` request to abort, open the page, tap the load control, wait 0.6 s, tap it again twice more. (b) Route every `*.cal.com` request to hang forever, tap, wait 8.7 s, tap again, read the state at 0.5 s and at 8.8 s after the retry. (c) Block `*.cal.com`, tap, then swap the route for a stand-in `embed.js` that fires `linkReady` 0.3 s after `Cal("inline")`, tap again.

Expected: after each failure the state is `timedout`, the timeout line shows, the button is visible again; there is never more than one `embed.js` script element; a retry while the script still hangs does not request it again and does not queue a second `Cal("inline")`; the retry times out 8 s after the retry tap (one timer); a retry after a blocked script works once the host answers, with one iframe.

Result: **passed**. (a) State `timedout`, button visible, one script element after each attempt (the failed element is replaced, three attempts made three `embed.js` requests). (b) At 8.7 s `timedout` with the button back and one script; after the retry `loading` at 0.5 s with the button hidden, still one script and one queued `inline` call, no new request; `timedout` again by 8.8 s. (c) Retry gave state `ready`, `inline` called once, one iframe, calendar visible, button hidden. The stand-in embed proves this page's handling, not Cal.com's calendar.

## 14. A booking link that is not on cal.com or app.cal.com is refused with one warning and the fallback stays

Steps: content file temporarily with `bookingLink` `https://cal.eu/placeholder/intro`; open the page, read the console and the section.

Expected: no request to any Cal.com host; the load control is hidden because it could not work; the direct link and the fallback block are visible; exactly one console warning.

Result: **passed**. One warning ("Booking link is not on cal.com or app.cal.com, so the calendar is not loaded. The direct link stays."), load control hidden, direct link and fallback visible.

Note: Cal.com's EU host (`cal.eu`, `app.cal.eu`) is deliberately not supported. Cal.com's official embed pages (docs "Embeds" guide and help page "Embed Events") name neither the EU script host nor an EU `origin` value; only a third-party plugin readme mentions `app.cal.eu/embed/embed.js`. Add EU support only after it is confirmed against an `app.cal.eu` account.
