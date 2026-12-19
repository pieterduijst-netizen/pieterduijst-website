Note, 2026-12-18: this log predates the short blue and white page (plan 2026-12-18-007); section names in it may no longer exist.

# Video browser scenarios (unit U5)

Run against `npm run build` + `npm run serve` (port 4173, local videos under `/video/`) with
`playwright-cli open --browser=chrome` (branded Chrome, which plays H.264; Playwright's own
Chromium does not), viewport 390 x 844. Network requests were collected with `page.on('request')`.
Not run on a real phone or inside TikTok's in-app browser; that is U7's device pass.

Last run: 2026-12-18.

Note: the story video is switched off in the content (`story.video` is empty, owner's decision of 2026-12-18). Scenarios about the story video (3, 4 and 5 below) apply only when it is switched on again; with it off, only the hero clip exists on the page.

## 1. Nothing loads or plays before a tap (AE2)

Steps: open `/` at 390 px. Wait 1.5 s. Scroll the whole page with the mouse wheel (20 x 800 px). List every request and read the state of both videos.

Expected: no request to `/video/`; both videos paused at 0 with `readyState` 0; the play pill shows on both.

Result: **passed**. Requests were only the page, `styles.css`, `site.js`, the two posters, three fonts, the two `.vtt` caption files and the portrait. No `/video/` request. Both videos `paused: true`, `currentTime 0`, `readyState 0`, pill `display: flex`, body class `js`.

## 2. Tapping the hero clip plays it inline with sound and captions (AE2)

Steps: from scenario 1, click `[data-video="hero"] [data-video-play]`. Wait 2.5 s.

Expected: the hero video plays inline, not muted, captions showing, the browser's own controls on, the pill and gradient gone, focus on the video. The story video is not requested.

Result: **passed**. `paused: false`, `currentTime 2.23`, `muted: false`, `controls` present, `.is-playing` set, pill `display: none`, caption track `showing` with 1 active cue, focus on the video. `/video/hero.mp4` requested, `/video/story.mp4` not. Screenshot showed the caption line "Personally, I come from a poor family," above Chrome's control bar.

Note (hero layout): the hero is now the headline, line and button, then the clip as a large centred rectangle. After the tap the clip scrolls into view (`scrollIntoView({block:'nearest'})`, instant under reduced motion) so its controls and captions are on screen; checked at 1440 x 900 and 1440 x 700.

## 3. Starting the story video pauses the hero clip (AE9)

Steps: with the hero playing, scroll to the story video and click its play pill. Wait 2.5 s. Then start the hero again through its own controls (`video.play()`), wait 1 s.

Expected: the hero pauses when the story starts; the story pauses when the hero starts again.

Result: **passed**. After the story tap: hero `paused: true` (at 2.36 s), story `paused: false`. After restarting the hero: hero playing, story `paused: true`.

## 4. When a clip ends, its poster and play control come back

Steps: pause the story; seek the hero to 0.6 s before its end and play. Wait 2.5 s. Then click the pill again.

Expected: after the end the pill and gradient are back, controls are off, the poster shows; tapping the pill replays from the start.

Result: **passed**. After the end: `.is-playing` removed, `controls` removed, pill `display: flex`, `currentTime 0`; the screenshot showed the poster image (`media/site/hero-poster.jpg`) with "Play (0:44)". The tap replayed (`paused: false`, `currentTime 1.42`). Note: Chrome re-read the start of the file after the reset (`readyState` 4), so the replay is not a zero-byte state.

## 5. With the video address unreachable, the fallback line shows and the page keeps working (AE3)

Steps: route `**/video/hero.mp4` to fail with `addressunreachable`. Open `/`, tap the hero pill, wait 2 s. Then open the first FAQ item, tap the header's booking button, tap the story video's pill. Finally remove the route and tap the hero pill again.

Expected: the poster stays, the pill comes back, controls are off, the `[data-video-error="hero"]` line shows; the FAQ opens, the booking button scrolls to `#booking`, the story video still plays; a later tap retries.

Result: **passed**. Hero after the failure: `paused: true`, `controls` off, no `.is-playing`, pill back, `readyState 0`, focus back on the pill, error line visible: "The video did not load. The same story is written out on this page." FAQ item opened; the header button set `#booking` with the section top at 64 px (just under the sticky header); the story video played. With the route removed, the retry tap played the hero and hid the error line.

## 6. The play control is a labelled button that works from the keyboard

Steps: open `/`. Read the hero pill's element, type and accessible name. Press Tab until it has focus; note the focus outline. Press Enter. Then press Space.

Expected: a real `<button type="button">` with a text name; reachable by Tab; visible focus; Enter starts playback; keyboard control passes to the video.

Result: **passed**. `BUTTON`, `type="button"`, accessible name "Play (0:44)" (aria snapshot `- button "Play (0:44)"`). Reached on the 3rd Tab (after the header's two links), outline `solid 3px`. Enter started playback with controls on and focus moved to the video. Space then paused it through the video's own controls.

## 7. Without JavaScript the video is still playable and nothing sits on top of it

Steps: new browser context with `javaScriptEnabled: false`, 390 px. Open `/`. Read both panels. Click the browser's own play button at the bottom left of the hero video. Wait 2.5 s.

Expected: `<body class="no-js">`; both videos carry `controls`; pill and gradient hidden; no video bytes before the play press; the video then plays with captions.

Result: **passed**. Body class `no-js`; both videos `controls`; pill and `::after` gradient `display: none`; screenshot showed the poster with Chrome's control bar and no pill. No `/video/` request before the press. After pressing play: `paused: false`, `currentTime 2.44`, caption track `showing` with 1 active cue; one `/video/` request.
