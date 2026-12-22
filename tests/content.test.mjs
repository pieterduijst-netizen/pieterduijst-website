// Content checks for unit U4: the real copy and the final page markup.
// They read the real template and the real content file, render them with the
// build's own renderer, and check the output as a visitor (or the next unit) sees it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { render } from '../scripts/build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const template = readFileSync(join(ROOT, 'src/template.html'), 'utf8');
const contentRaw = readFileSync(join(ROOT, 'content/content.json'), 'utf8');
const content = JSON.parse(contentRaw);

const clone = (o) => JSON.parse(JSON.stringify(o));
const withContent = (fn) => { const c = clone(content); fn(c); return c; };
const page = (c = content) => render(template, c);

const BOOK_LABEL = 'Book a free intro call';
const LOAD_LABEL = 'Show available times';

// The page as it is now, and the page once Pieter has supplied everything.
const full = (c) => {
  c.offer.price = '1.200';
  c.offer.currency = 'EUR';
  c.offer.sessions = '8';
  c.offer.period = 'over 3 months';
  c.testimonials.items = [{ quote: 'A real quote.', name: 'Anna Example', role: 'Client' }];
  c.contact.email = 'pieter@example.com';
  c.contact.bookingLink = 'https://cal.com/pieter/intro';
};
// The "default" state is the page with the launch values emptied, built from a clone, so filling in
// the real content file (booking link, email, price, testimonials) never breaks these tests.
const empty = (c) => {
  c.offer.price = '';
  c.offer.sessions = '';
  c.offer.period = '';
  c.testimonials.items = [];
  c.contact.email = '';
  c.contact.bookingLink = '';
};
const STATES = { default: page(withContent(empty)), full: page(withContent(full)) };
// The story plays the 44 second clip for now (relative path, local testing). The tests of its player
// markup run on a clone with it set; STORY_OFF is the clone with story.video emptied, which shows a still.
const STORY_VIDEO = 'https://pub-7512fb4c6115419eb572249c72949b61.r2.dev/story-beach.mp4';
const storyOnContent = withContent((c) => { empty(c); c.story.video = STORY_VIDEO; });
const STORY_ON = page(storyOnContent);
const storyOffContent = withContent((c) => { empty(c); c.story.video = ''; });
const STORY_OFF = page(storyOffContent);
// The recognise video is not recorded yet (empty in the real content). The tests of its player markup
// run on clones with it switched on; ALL_ON has the story video on as well, so every panel is there.
const RECOGNISE_VIDEO = '/video/recognise.mp4';
const recogniseOnContent = withContent((c) => { empty(c); c.recognise.video = RECOGNISE_VIDEO; });
const RECOGNISE_ON = page(recogniseOnContent);
const allOnContent = withContent((c) => { empty(c); c.story.video = STORY_VIDEO; c.recognise.video = RECOGNISE_VIDEO; });
const ALL_ON = page(allOnContent);

// --- small HTML helpers (no dependencies) -----------------------------------

const decode = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const textOf = (html) => decode(html
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
/** Visible text plus alt text and labels a screen reader would read. */
const readable = (html) => `${textOf(html)} ${[...html.matchAll(/\b(?:alt|aria-label|title|content)="([^"]*)"/g)].map((m) => decode(m[1])).join(' ')}`;

/** The markup of one page section, found by its data-section value. */
function section(html, id) {
  const start = html.search(new RegExp(`<(section|footer)\\b[^>]*data-section="${id}"`));
  if (start < 0) return null;
  const tag = html.slice(start + 1, html.indexOf(' ', start));
  const end = html.indexOf(`</${tag}>`, start);
  return html.slice(start, end + tag.length + 3).replace(/<!--[\s\S]*?-->/g, '');
}
const header = (html) => html.slice(html.indexOf('<header'), html.indexOf('</header>') + 9);
const headings = (html) => [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({ level: Number(m[1]), text: textOf(m[2]) }));
// The header button also carries a short label for narrow phones (only one of the two is displayed);
// `label` is the full label, `short` the short one when present.
const SHORT = /<span class="button__short">([\s\S]*?)<\/span>/;
const bookButtons = (html) => [...html.matchAll(/<a\b([^>]*\bdata-action="book"[^>]*)>([\s\S]*?)<\/a>/g)]
  .map((m) => ({ attrs: m[1], label: textOf(m[2].replace(SHORT, '')), short: (m[2].match(SHORT) || [])[1], href: (m[1].match(/\bhref="([^"]*)"/) || [])[1] }));
const titles = (html) => [
  ...headings(html).map((h) => h.text),
  ...[...html.matchAll(/<p class="label">([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1])),
  ...[...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map((m) => textOf(m[1])),
  ...[...html.matchAll(/<title>([\s\S]*?)<\/title>/g)].map((m) => textOf(m[1])),
];
const removeVideos = (html) => html.replace(/<video\b[\s\S]*?<\/video>/g, '');
const SECTION_IDS = ['hero', 'story', 'recognise', 'faq', 'booking', 'footer'];
const sectionIds = (html) => [...html.matchAll(/data-section="([^"]+)"/g)].map((m) => m[1]);
const ids = (html) => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const hrefs = (html) => [...html.matchAll(/\bhref="#([^"]*)"/g)].map((m) => m[1]);

// --- AE6 / R19: plain words in headings ------------------------------------

test('AE6: no headline or section title contains "I AM", "abundance" or "consciousness"', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const list = titles(html);
    assert.ok(list.length > 10, `${state}: expected many titles, found ${list.length}`);
    for (const t of list) {
      assert.ok(!/\bI\s*\.?\s*AM\b/.test(t), `${state}: title uses "I AM": "${t}"`);
      assert.ok(!/abundan/i.test(t), `${state}: title uses "abundance": "${t}"`);
      assert.ok(!/conscious/i.test(t), `${state}: title uses "consciousness": "${t}"`);
    }
  }
});

test('"I AM" appears in body text only after a plain version in the same section', () => {
  for (const html of Object.values(STATES)) {
    const text = textOf(html);
    const at = text.search(/\bI AM\b/);
    if (at < 0) continue;
    assert.ok(at > text.indexOf(content.hero.headline), 'I AM appears before the page headline');
  }
});

// --- R2: one booking button label ------------------------------------------

test('R2: every booking button says "Book a free intro call" and scrolls to #booking', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const buttons = bookButtons(html);
    assert.ok(buttons.length >= 3, `${state}: expected at least 3 booking buttons, found ${buttons.length}`);
    for (const b of buttons) {
      assert.equal(b.label, BOOK_LABEL, `${state}: booking button labelled "${b.label}"`);
      assert.equal(b.href, '#booking', `${state}: booking button "${b.label}" links to ${b.href}`);
    }
  }
});

// One booking button in the header, the hero, my story, who this is for and the questions. The booking
// strip and the footer carry none.
const BOOK_SECTIONS = ['hero', 'story', 'recognise', 'faq'];
test('booking buttons sit in the header, the hero, my story, who this is for and the questions, and nowhere else', () => {
  const where = (html) => {
    const found = bookButtons(header(html)).length ? ['header'] : [];
    for (const m of html.matchAll(/<(?:section|footer)\b[^>]*data-section="([^"]+)"/g)) {
      const n = bookButtons(section(html, m[1])).length;
      for (let i = 0; i < n; i++) found.push(m[1]);
    }
    return found;
  };
  for (const [state, html] of Object.entries(STATES)) assert.deepEqual(where(html), ['header', ...BOOK_SECTIONS], state);
  assert.equal(bookButtons(header(STATES.default)).length, 1, 'one in the header');
});

test('the "Show available times" control is not a booking button', () => {
  const html = STATES.full;
  const booking = section(html, 'booking');
  const load = booking.match(/<button\b([^>]*\bdata-booking-load\b[^>]*)>([\s\S]*?)<\/button>/);
  assert.ok(load, 'booking section has a data-booking-load button');
  assert.equal(textOf(load[2]), LOAD_LABEL);
  assert.ok(!/data-action="book"/.test(load[1]));
  assert.ok(!bookButtons(html).some((b) => b.label === LOAD_LABEL));
  assert.match(load[1], /type="button"/);
});

// --- hero --------------------------------------------------------------------

test('the hero is the page hero: first section, its heading is the one h1 and the headline from the content', () => {
  const html = STATES.default;
  assert.equal(sectionIds(html)[0], 'hero');
  const hero = section(html, 'hero');
  assert.match(hero, /^<section data-section="hero" class="band band--tone hero" id="hero">/);
  const h1s = hero.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g);
  assert.equal(h1s.length, 1, 'one h1 in the hero');
  assert.equal(textOf(h1s[0]), content.hero.headline);
  assert.match(h1s[0], /^<h1 class="hero__title">/);
  assert.ok(/data-action="book"/.test(hero), 'booking button in the hero');
  assert.ok(!('letter' in content), 'the letter is gone from the content');
});

// Benjamin chose the hero words on 2026-12-18: two questions to the visitor. The line no longer has
// to name Pieter or the coaching; the header and the page title carry his name.
test('the hero says the headline, then the line from the content file directly under it', () => {
  const hero = section(STATES.default, 'hero');
  const h = hero.match(/<h1 class="hero__title">([\s\S]*?)<\/h1>/);
  assert.ok(h);
  assert.equal(textOf(h[1]), content.hero.headline);
  const after = hero.slice(hero.indexOf('</h1>'));
  const line = after.match(/<p\b[^>]*>([\s\S]*?)<\/p>/);
  assert.ok(line, 'a line directly under the headline');
  assert.equal(textOf(line[1]), content.hero.subline);
});

// The hero is the first screen: his clip (or, with hero.video empty, his portrait), the headline, line
// and booking button. Revision 3 (2026-12-19): the owner put his "Meaning in Life" clip in the hero.
const heroOffContent = withContent((c) => { empty(c); c.hero.video = ''; });
const HERO_OFF = page(heroOffContent);

test('hero with the clip on (as shipped): a tap-to-play 9:16 player in the frame, then the headline, line and booking button', () => {
  const hero = section(STATES.default, 'hero');
  const at = (re) => hero.search(re);
  const order = [at(/<div class="hero__media">/), at(/<div class="hero__text">/), at(/<h1 class="hero__title"/), at(/<p class="lead"/), at(/data-action="book"/)];
  order.forEach((i, n) => assert.ok(i > 0, `missing in the hero: part ${n}`));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the player first in the markup, then the text');
  assert.ok(!/hero__portrait/.test(hero), 'no portrait while the clip is on');
  const panel = hero.match(/<div class="media-panel video-frame" data-video="hero">([\s\S]*?)<\/div>/);
  assert.ok(panel, 'the player in the shared white frame');
  const video = panel[1].match(/<video\b([^>]*)>([\s\S]*?)<\/video>/);
  assert.ok(video, 'video element');
  assert.ok(!/\bautoplay\b/.test(video[1]));
  assert.match(video[1], /\bpreload="none"/);
  assert.match(video[1], /\bplaysinline\b/);
  assert.match(video[1], /\bcontrols\b/);
  assert.match(video[1], new RegExp(`aria-label="${content.hero.videoLabel}"`));
  assert.match(video[2], new RegExp(`<source src="${content.hero.video}" type="video/mp4">`));
  assert.equal(/<track\b/.test(video[2]), content.hero.captions !== '', 'a captions track only when hero.captions is set');
  // The poster is on the first screen, so it is a plain (not lazy) image under the poster-less video.
  assert.match(panel[1], new RegExp(`<img src="${content.hero.poster.replace(/\./g, '\\.')}" alt="" decoding="async">`));
  assert.match(panel[1], new RegExp(`data-video-play>${content.hero.playLabel.replace(/[()]/g, '\\$&')}</button>`));
  assert.match(hero, /<p class="small" data-video-error="hero" hidden>/);
  assert.ok(hero.trimEnd().endsWith('</div>\n</section>'), 'the text block is the last thing in the hero');
});

test('hero with the clip off: the portrait, then the headline, line and booking button, and no video', () => {
  const hero = section(HERO_OFF, 'hero');
  const at = (re) => hero.search(re);
  const order = [at(/<img class="hero__portrait"/), at(/<div class="hero__text">/), at(/<h1 class="hero__title"/), at(/<p class="lead"/), at(/data-action="book"/)];
  order.forEach((i, n) => assert.ok(i > 0, `missing in the hero: part ${n}`));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'portrait first, then the text');
  const portrait = hero.match(/<img class="hero__portrait"([^>]*)>/)[1];
  assert.match(portrait, new RegExp(`src="${content.hero.portrait.replace(/\./g, '\\.')}"`));
  assert.match(portrait, /alt="Pieter Duijst, smiling into the camera, close up"/);
  assert.ok(!/<video\b|<track\b|<source\b|data-video|media-panel|hero__media/.test(hero), 'no player in the hero');
  assert.ok(!/hero__clip|hero__still|hero__card/.test(readFileSync(join(ROOT, 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')), 'no old hero clip rules are left in the styles');
});

test('the hero clip keys are in the content and its files exist', () => {
  assert.deepEqual(Object.keys(content.hero).filter((k) => !k.startsWith('_')).sort(), ['captions', 'facebookLink', 'headline', 'instagramLink', 'linkedinLink', 'playLabel', 'portrait', 'portraitAlt', 'poster', 'storyLabel', 'subline', 'video', 'videoLabel']);
  assert.ok(existsSync(join(ROOT, content.hero.poster)), 'the hero poster exists');
  if (content.hero.video.startsWith('/video/')) assert.ok(existsSync(join(ROOT, 'media', content.hero.video)), 'the hero clip exists in media/video/');
  if (content.hero.captions) assert.ok(existsSync(join(ROOT, content.hero.captions)), 'the hero captions exist');
});

test('R2: while a clip plays nothing covers it; site.js marks the section (no :has() needed)', () => {
  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  const js = readFileSync(join(ROOT, 'src/site.js'), 'utf8');
  // The play pill hides once the clip plays, so the video's own controls are free.
  assert.match(css, /\.media-panel\.is-playing \.media-panel__play\s*\{\s*display:\s*none;/);
  assert.ok(!/:has\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no rule depends on :has()');
  // The section class follows .is-playing: added at the tap, removed whenever the poster comes back.
  assert.match(js, /panel\.classList\.add\('is-playing'\);\s*if \(host\) host\.classList\.add\('has-playing-video'\);/);
  assert.match(js, /panel\.classList\.remove\('is-playing'\);\s*if \(host\) host\.classList\.remove\('has-playing-video'\);/);
});

test('R2: without scripts the story player keeps its own controls and nothing sits on them', () => {
  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  const story = section(STORY_ON, 'story');
  assert.match(story, /<video playsinline controls\b/, 'the video ships with its own controls');
  assert.match(css, /\.no-js \.media-panel::after,\s*\.no-js \.media-panel__play\s*\{\s*display:\s*none;/, 'pill and gradient hidden without scripts');
});

test('header: a short booking label for narrow phones, from content, shown instead of the long one', () => {
  assert.equal(content.cta.bookShort, 'Book a call');
  for (const html of Object.values(STATES)) {
    const [b] = bookButtons(header(html));
    assert.equal(b.label, BOOK_LABEL);
    assert.equal(textOf(b.short), content.cta.bookShort);
    // Only the header has the short label.
    assert.equal(bookButtons(html).filter((x) => x.short !== undefined).length, 1);
  }
  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  assert.match(css, /\.button__short\s*\{\s*display:\s*none;/);
  const narrow = css.match(/@media \(max-width: 439\.98px\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(narrow, 'a max-width 439.98px block');
  assert.match(narrow[1], /\.site-header \.button__long\s*\{\s*display:\s*none;/);
  assert.match(narrow[1], /\.site-header \.button__short\s*\{\s*display:\s*inline;/);
});

// --- R20: no health or result claims ---------------------------------------

const CLAIMS = [
  /\bcur(e|es|ed|ing)\b/i, /\bheal(s|ed|ing|er|ers)?\b/i, /\byounger\b/i, /\bguarantee/i, /\banti-?age?ing\b/i,
  /\brecover(y|ed|s)?\b/i, /\bdisease/i, /\bchronic\b/i, /\bdetox/i, /\bremed(y|ies)\b/i, /\blife-changing\b/i,
  /\btransform(s|ed|ation)?\b/i, /\b100 ?%/, /\bproven\b/i, /\bresults in\b/i, /\byou will (feel|be|find|get)\b/i,
  /\bstructured water\b/i, /\bbreakthrough\b/i,
];

test('R20: the page makes none of the listed health, anti-ageing, cure or result claims', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const text = readable(html);
    for (const re of CLAIMS) assert.ok(!re.test(text), `${state}: page contains ${re}: "${(text.match(re) || [])[0]}"`);
  }
});

// Caption cues: a cue's text lines are joined, because a phrase such as "you will find" can be
// split over two caption lines. Header, cue numbers and timestamps are not scanned.
const cues = (vtt) => {
  const out = [];
  let cur = null;
  vtt.split(/\r?\n/).forEach((raw, i) => {
    const text = raw.trim();
    if (/-->/.test(text)) { cur = { line: i + 1, time: text, parts: [] }; out.push(cur); return; }
    if (text === '') { cur = null; return; }
    if (cur) cur.parts.push(text);
  });
  return out.map((c) => ({ ...c, text: c.parts.join(' ') }));
};
// The page list above, plus two phrases the story video says that the page deliberately does not.
const CAPTION_CLAIMS = [...CLAIMS, /\bdepress(ed|ion)\b/i, /\buniversal truth\b/i];
const captionHits = (files, dir = join(ROOT, 'media/site')) => {
  const hits = [];
  for (const f of files) {
    for (const c of cues(readFileSync(join(dir, f), 'utf8'))) {
      for (const re of CAPTION_CLAIMS) if (re.test(c.text)) hits.push(`${f}:${c.line} [${c.time.split(' --> ')[0]}] "${c.text}" (${re})`);
    }
  }
  return hits;
};
// The caption files a built page actually references (<track src="media/site/...vtt">).
const referencedCaptions = (html) => [...new Set([...html.matchAll(/<track\b[^>]*\bsrc="media\/site\/([^"]+\.vtt)"/g)].map((m) => m[1]))].sort();

// The page as shipped plays the 44 second clip in the story, so it references media/site/hero.vtt and
// this check scans it. With story.video empty the page references no caption file at all.
test('R20: every caption file the built page references makes no listed health or result claim', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const files = referencedCaptions(html);
    // The story video has no captions yet (story.captions is empty); once it has, the page references them and nothing else.
    const expected = content.story.captions ? [content.story.captions.replace('media/site/', '')] : [];
    assert.deepEqual(files, expected, `${state}: the page references the story clip's captions (if any) and nothing else`);
    assert.deepEqual(captionHits(files), [], `${state}: a referenced caption file makes a listed claim`);
  }
  assert.deepEqual(referencedCaptions(STORY_OFF), [], 'with the story video off the page references no captions');
});

test('R20: the caption check fails when a referenced caption file contains a banned phrase (temporary fixture)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'captions-'));
  try {
    writeFileSync(join(dir, 'clean.vtt'), 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.000\nI come from a poor family.\n');
    writeFileSync(join(dir, 'bad.vtt'), 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:03.000\nThere is a singular,\nuniversal truth.\n\n2\n00:00:04.000 --> 00:00:06.000\nYou will not be depressed.\n');
    assert.deepEqual(captionHits(['clean.vtt'], dir), []);
    const hits = captionHits(['bad.vtt'], dir);
    assert.equal(hits.length, 2, hits.join('\n'));
    assert.ok(hits.some((h) => /universal truth/.test(h)) && hits.some((h) => /depress/.test(h)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('R20: the check follows the page: with the story or recognise video on it scans their captions, with them off it does not', () => {
  const storyVtt = content.story.captions.replace('media/site/', '');
  if (storyVtt) assert.ok(referencedCaptions(STORY_ON).includes(storyVtt));
  else assert.deepEqual(referencedCaptions(STORY_ON), [], 'the story video has no captions yet, so none are referenced');
  assert.ok(referencedCaptions(RECOGNISE_ON).includes('recognise.vtt'));
  assert.ok(referencedCaptions(ALL_ON).includes('recognise.vtt') && (!storyVtt || referencedCaptions(ALL_ON).includes(storyVtt)));
  if (storyVtt) assert.ok(!referencedCaptions(STORY_OFF).includes(storyVtt));
  assert.ok(!referencedCaptions(STORY_OFF).includes('recognise.vtt'));
  assert.ok(!referencedCaptions(STATES.default).includes('recognise.vtt'));
});

test('voice: no exclamation marks and no guru titles in visible text', () => {
  for (const html of Object.values(STATES)) {
    const text = readable(html);
    assert.ok(!text.includes('!'), `exclamation mark near "${text.slice(Math.max(0, text.indexOf('!') - 40), text.indexOf('!') + 1)}"`);
    assert.ok(!/\b(master|guru|teacher|enlightened|awakened one|university)\b/i.test(textOf(header(html)) + titles(html).join(' ')), 'guru title in a heading');
  }
});

// --- not therapy -------------------------------------------------------------

test('the not-therapy statement is in the footer, and the sections that once carried it are gone', () => {
  for (const html of Object.values(STATES)) {
    assert.match(textOf(section(html, 'footer')), /not therapy or medical treatment/i, 'the footer lacks the statement');
    assert.ok(!/data-section="notfor"/.test(html));
  }
  assert.match(content.footer.text, /not therapy or medical treatment/i);
});

// --- who this is for ---------------------------------------------------------

test('recognise with an empty video path: label, heading, the lines as a list, a booking button, and the "video coming" window', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const s = section(html, 'recognise');
    assert.match(s, /^<section data-section="recognise" class="band band--tone" id="recognise">/, state);
    assert.match(s, /<div class="wrap halves halves--centre">/, `${state}: halves layout`);
    assert.equal(textOf(s.match(/<p class="label">([\s\S]*?)<\/p>/)[1]), content.recognise.label);
    assert.equal(textOf(s.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)[1]), content.recognise.heading);
    const list = s.match(/<ul class="checklist">([\s\S]*?)<\/ul>/);
    assert.ok(list, `${state}: checklist`);
    const lines = [...list[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1]));
    assert.deepEqual(lines, content.recognise.items, `${state}: one list item per line, in order`);
    assert.ok(lines.length >= 4, 'at least four lines');
    assert.ok(s.indexOf('</ul>') < s.indexOf('data-action="book"'), `${state}: the booking button follows the list`);
    assert.ok(s.indexOf('class="halves__text"') < s.indexOf('class="halves__media"'), `${state}: text first, media second`);
    // The placeholder window.
    const figure = s.match(/<figure class="video-soon">([\s\S]*?)<\/figure>/);
    assert.ok(figure, `${state}: the placeholder window`);
    assert.match(figure[1], new RegExp(`<img src="${content.recognise.poster.replace(/\./g, '\\.')}" alt=""`));
    assert.equal(textOf(figure[1].match(/<figcaption class="video-soon__label">([\s\S]*?)<\/figcaption>/)[1]), content.recognise.videoSoon);
    assert.ok(!/<video\b|<track\b|<button\b|data-video|media-panel/.test(s), `${state}: no video element, play control or error line`);
    assert.ok(!/card__line|link-arrow|#notfor/.test(s), `${state}: no card row or link to a removed section`);
  }
});

test('recognise with a video path: one tap-to-play panel named for the section, with poster, captions and error line, and no placeholder', () => {
  const s = section(RECOGNISE_ON, 'recognise');
  assert.ok(!/video-soon/.test(s), 'the placeholder is gone');
  assert.equal((s.match(/<video\b/g) || []).length, 1);
  const panel = s.match(/<div class="media-panel" data-video="recognise">([\s\S]*?)<\/div>/);
  assert.ok(panel, 'media panel named recognise');
  assert.match(panel[1], new RegExp(`<img src="${content.recognise.poster.replace(/\./g, '\\.')}" alt="" loading="lazy"`), 'the poster is a lazy picture');
  assert.match(panel[1], new RegExp(`<video playsinline controls preload="none" aria-label="${content.recognise.videoLabel}"`));
  assert.match(panel[1], new RegExp(`<source src="${RECOGNISE_VIDEO}" type="video/mp4">`));
  const track = panel[1].match(/<track\b([^>]*)>/);
  assert.ok(track && /kind="captions"/.test(track[1]) && /srclang="en"/.test(track[1]), 'captions track');
  assert.match(track[1], new RegExp(`src="${content.recognise.captions.replace(/\./g, '\\.')}"`));
  assert.match(panel[1], new RegExp(`<button type="button" class="media-panel__play" data-video-play>${content.recognise.playLabel}</button>`));
  assert.match(s, new RegExp(`<p class="small" data-video-error="recognise" hidden>${content.videoError}</p>`));
  // The list, heading and button are the same with the video on.
  assert.deepEqual([...s.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1])), content.recognise.items);
  assert.ok(/data-action="book"/.test(s));
});

test('recognise.video, the still it shows meanwhile and the captions it will use are all there for switching it on', () => {
  assert.equal(content.recognise.video, '', 'not recorded yet');
  assert.match(content.recognise._videoNote, /not recorded yet/i);
  assert.ok(existsSync(join(ROOT, 'media/site', content.recognise.poster.replace('media/site/', ''))), 'the placeholder still exists in media/site/');
  assert.match(content.recognise.captions, /^media\/site\/[\w.-]+\.vtt$/);
  for (const k of ['videoLabel', 'playLabel', 'videoSoon']) assert.ok(String(content.recognise[k]).length > 3, `recognise.${k}`);
  // Switching it on changes one key and no template: the page with a path has the player, without it the still.
  assert.ok(!/<video\b/.test(section(STATES.default, 'recognise')));
  assert.match(section(RECOGNISE_ON, 'recognise'), /<video\b/);
});

// --- R17: FAQ ---------------------------------------------------------------

test('R17: the FAQ answers the five required questions', () => {
  const faq = section(STATES.default, 'faq');
  const questions = [...faq.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map((m) => textOf(m[1]));
  const need = {
    'how long it takes': /how long/i,
    'the language': /language/i,
    'not a fit': /not a fit/i,
    'therapy': /therapy/i,
    'why not just watch the videos': /videos/i,
  };
  for (const [topic, re] of Object.entries(need)) {
    assert.ok(questions.some((q) => re.test(q)), `no FAQ question about ${topic}; questions: ${questions.join(' | ')}`);
  }
  for (const q of questions) assert.ok(q.endsWith('?'), `"${q}" is not a question`);
});

// --- AE3: the page works without video --------------------------------------

test('AE3: with every video element removed, headline, story text, recognise lines and booking strip remain', () => {
  for (const [state, source] of Object.entries({ full: STATES.full, allOn: ALL_ON })) {
    const html = removeVideos(source);
    assert.ok(!/<video\b/.test(html));
    assert.match(html, /<h1\b/);
    assert.ok(textOf(html).includes(content.hero.headline), state);
    const story = textOf(section(html, 'story'));
    for (const p of content.story.paragraphs) assert.ok(story.includes(p), `${state}: story paragraph missing: "${p.slice(0, 40)}..."`);
    const recognise = textOf(section(html, 'recognise'));
    for (const item of content.recognise.items) assert.ok(recognise.includes(item), `${state}: recognise line missing: "${item.slice(0, 40)}..."`);
    assert.ok(bookButtons(html).length >= 3, state);
    assert.ok(section(html, 'booking'), state);
  }
});

test('R4: the story text tells the story of the story video', () => {
  const story = textOf(section(STATES.default, 'story'));
  for (const fact of [/dysfunctional/i, /alcoholic father/i, /CEO/, /at a cost/i, /church/i, /India/i, /inside/i, /meaning of life/i, /abundant life/i]) {
    assert.match(story, fact);
  }
});

// --- structure --------------------------------------------------------------

test('exactly one h1, it is the hero headline, and heading levels never skip', () => {
  for (const [state, html] of Object.entries({ ...STATES, allOn: ALL_ON })) {
    const list = headings(html);
    assert.equal(list.filter((h) => h.level === 1).length, 1, `${state}: one h1`);
    assert.equal(list[0].level, 1, `${state}: first heading is the h1`);
    assert.equal(list[0].text, content.hero.headline, `${state}: the h1 is the hero headline`);
    for (let i = 1; i < list.length; i++) {
      assert.ok(list[i].level <= list[i - 1].level + 1, `${state}: "${list[i].text}" (h${list[i].level}) follows h${list[i - 1].level}`);
    }
    for (const h of list) assert.ok(h.text.length > 0, `${state}: empty heading`);
  }
});

// The page is short: header, then hero, my story, who this is for, the questions, the booking strip and
// the footer. The header carries no data-section.
test('sections appear in the order hero, story, recognise, faq, booking, footer, after the header', () => {
  for (const [state, html] of Object.entries({ ...STATES, allOn: ALL_ON })) {
    assert.deepEqual(sectionIds(html), SECTION_IDS, state);
    assert.ok(html.indexOf('<header') < html.indexOf('data-section="hero"'), `${state}: the header comes first`);
    assert.ok(!/<header[^>]*data-section/.test(html), `${state}: the header carries no data-section`);
  }
});

test('header and footer link only to ids that are on the page, and to every section but the hero and footer', () => {
  for (const [state, html] of Object.entries({ ...STATES, allOn: ALL_ON })) {
    const have = ids(html);
    for (const target of hrefs(html)) assert.ok(have.has(target), `${state}: a link goes to #${target}, which is not on the page`);
    const head = hrefs(header(html));
    assert.deepEqual([...new Set(head)].sort(), ['booking', 'faq', 'hero', 'recognise', 'story'], `${state}: header links`);
    const foot = hrefs(section(html, 'footer'));
    assert.deepEqual([...new Set(foot)].sort(), ['booking', 'faq', 'privacy', 'recognise', 'story'], `${state}: footer links`);
    // The links follow the page order: my story before who this is for.
    assert.deepEqual(head, ['hero', 'booking', 'story', 'recognise', 'faq'], `${state}: header link order (brand, booking pill, then the nav)`);
    assert.deepEqual(foot, ['story', 'recognise', 'faq', 'booking', 'privacy'], `${state}: footer link order`);
    for (const id of SECTION_IDS) assert.ok(have.has(id), `${state}: id="${id}" exists`);
  }
});

test('the story gives his childhood with an alcoholic father, and the price of success (Pieter text, 2026-12-20)', () => {
  const t = textOf(section(STATES.default, 'story'));
  assert.doesNotMatch(STATES.default, /Haarlem/);
  assert.match(t, /alcoholic father/i);
  assert.match(t, /\b10 years old\b/);
  assert.match(t, /lost touch with my health/i);
});

test('the questions say what the plan says: a free intro call, then monthly calls of 60 to 90 minutes', () => {
  const faq = textOf(section(STATES.default, 'faq'));
  assert.match(faq, /free intro call/i);
  assert.match(faq, /once a month/i);
  assert.match(faq, /60 to 90 minutes/);
  assert.doesNotMatch(STATES.default, /weekly|once a week/i);
});

// --- no placeholders, no portrait-1 -----------------------------------------

test('no placeholder text in the output or the content file', () => {
  for (const html of Object.values(STATES)) {
    assert.ok(!/placeholder|lorem|\bTODO\b|\bTBD\b|xxx/i.test(readable(html)), 'placeholder text in the page');
  }
  assert.ok(!contentRaw.includes('[placeholder]'), 'content.json still has [placeholder]');
});

test('portrait-1.jpg (the same frame as the hero poster) is not referenced anywhere', () => {
  for (const html of Object.values(STATES)) assert.ok(!html.includes('portrait-1'));
  assert.ok(!contentRaw.includes('portrait-1'));
  assert.ok(!template.includes('portrait-1'));
});

test('every image has meaningful alt text', () => {
  for (const html of Object.values(STATES)) {
    // A video poster image is decorative: the video itself carries the aria-label.
    const panels = [...html.matchAll(/<div class="media-panel(?: video-frame)?" data-video="[^"]+">[\s\S]*?<\/div>/g)].map((p) => [p.index, p.index + p[0].length]);
    for (const m of html.matchAll(/<img\b[^>]*>/g)) {
      if (panels.some(([a, b]) => m.index > a && m.index < b)) { assert.match(m[0], /\balt=""/); continue; }
      // Decorative pictures (the hero still, the placeholder still) are hidden from screen readers on
      // purpose: an empty alt together with aria-hidden.
      if (/\balt=""/.test(m[0])) { assert.match(m[0], /\baria-hidden="true"/, `empty alt without aria-hidden: ${m[0]}`); continue; }
      const alt = (m[0].match(/\balt="([^"]*)"/) || [])[1];
      assert.ok(alt && alt.length > 10, `image without a useful alt: ${m[0]}`);
    }
  }
});

// --- video markup (behaviour comes in U5) -----------------------------------

test('R5: each video is tap-to-play: no autoplay, preload none, playsinline, poster, English captions switched on at the tap', () => {
  const html = ALL_ON;
  const c = allOnContent;
  const panels = [...html.matchAll(/<div class="media-panel(?: video-frame)?" data-video="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(panels, ['hero', 'story', 'recognise'], 'every video panel on the page (the hero has its own test above)');
  for (const id of panels.filter((p) => p !== 'hero')) {
    const wrap = html.match(new RegExp(`<div class="media-panel(?: video-frame)?" data-video="${id}">([\\s\\S]*?)</div>`));
    assert.ok(wrap, `${id}: media-panel wrapper with data-video`);
    const inner = wrap[1];
    const video = inner.match(/<video\b([^>]*)>([\s\S]*?)<\/video>/);
    assert.ok(video, `${id}: video element`);
    const attrs = video[1];
    assert.ok(!/\bautoplay\b/.test(attrs), `${id}: autoplay`);
    assert.match(attrs, /\bpreload="none"/);
    assert.match(attrs, /\bplaysinline\b/);
    const posterRe = c[id].poster.replace(/\./g, '\\.');
    // Both panels are below the first screen: the poster is a lazy image under a poster-less video.
    assert.ok(!/\bposter=/.test(attrs), `${id} video has no poster attribute`);
    assert.match(inner, new RegExp(`<img src="${posterRe}" alt="" loading="lazy"`), `${id} poster is a lazy image`);
    assert.match(video[2], new RegExp(`<source src="${c[id].video}" type="video/mp4">`));
    const track = video[2].match(/<track\b([^>]*)>/);
    if (!c[id].captions) {
      // A video without captions yet (the new story video, 2026-12-21): no track at all, never an empty src.
      assert.ok(!track, `${id}: no captions track while it has no captions`);
    } else {
      assert.ok(track, `${id}: captions track`);
      assert.match(track[1], /kind="captions"/);
      assert.match(track[1], /srclang="en"/);
      // No `default`: a default track is fetched before any tap. site.js switches the captions on at the tap.
      assert.ok(!/\bdefault\b/.test(track[1]), `${id}: track is not default, so captions are not fetched before the tap`);
      assert.match(track[1], new RegExp(`src="${c[id].captions.replace(/\./g, '\\.')}"`));
    }
    const play = inner.match(/<button\b([^>]*)>([\s\S]*?)<\/button>/);
    assert.ok(play, `${id}: play button`);
    assert.match(play[1], /type="button"/);
    assert.match(play[1], /class="media-panel__play"/);
    assert.match(play[1], /data-video-play/);
    assert.ok(textOf(play[2]).length > 3, `${id}: play button has a text label`);
    assert.match(html, new RegExp(`<p class="small" data-video-error="${id}" hidden>`), `${id}: its own error line`);
    assert.match(attrs, new RegExp(`aria-label="${c[id].videoLabel}"`), `${id}: the video is named`);
  }
  assert.ok(!/\bautoplay\b/.test(html));
});

test('posters are the agreed files', () => {
  // The story player is a vertical 9:16 window, so its poster and its still are the 720 x 1280 clip poster.
  assert.equal(content.story.poster, 'media/site/story-beach-poster.jpg');
  assert.equal(content.story.image, 'media/site/hero-poster.jpg');
  assert.equal(content.recognise.poster, 'media/site/how-1.jpg');
});

// --- the story video ----------------------------------------------------------

test('story video: Pieter\'s beach video (2026-12-21), with its poster and labels, no captions yet, and a truthful note', () => {
  assert.equal(content.story.video, 'https://pub-7512fb4c6115419eb572249c72949b61.r2.dev/story-beach.mp4');
  assert.match(content.story._note, /story-beach\.mp4/);
  assert.match(content.story._note, /no captions yet/i);
  assert.equal(content.story.poster, 'media/site/story-beach-poster.jpg');
  assert.equal(content.story.captions, '');
  assert.equal(content.story.videoLabel, 'Pieter Duijst tells his story on the beach, 4 minutes');
  assert.equal(content.story.playLabel, 'Play (3:59)');
  for (const f of [content.story.poster, content.story.image]) assert.ok(existsSync(join(ROOT, f)), `${f} exists`);
  assert.ok(existsSync(join(ROOT, 'media/video/story-beach.mp4')), 'the video exists');
  assert.ok(content.story.imageAlt.length > 20, 'the still has a real description');
});

// My story (2026-12-18): on white, right under the hero, built like who this is for: the heading and the
// the heading, six paragraphs as a checklist and a booking button in the text column, a 9:16 window in the media column, mirrored: the window on the left, the text on the right from 1024px.
const storyColumns = (story) => {
  const mediaAt = story.indexOf('<div class="halves__media">');
  return { text: story.slice(story.indexOf('<div class="halves__text">'), mediaAt), media: story.slice(mediaAt), mediaAt };
};

const checkStoryText = (state, story) => {
  assert.match(story, /^<section data-section="story" class="band band--white story" id="story">/, state);
  assert.match(story, /<div class="wrap halves halves--centre story__halves">/, `${state}: the same two-column structure as who this is for`);
  assert.ok(!/story__title|story__media|story__picture|media-panel--wide|video-soon|coming soon/i.test(story), `${state}: no leftovers of the wide layout or the placeholder`);
  assert.ok(!/class="label/.test(story), `${state}: no small label`);
  const { text, media, mediaAt } = storyColumns(story);
  assert.ok(story.indexOf('class="halves__text"') < mediaAt, `${state}: text first, media second`);
  // Text column: the section's h2, the six paragraphs as a list and the booking button.
  const h2s = story.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/g) || [];
  assert.equal(h2s.length, 1, `${state}: one h2 in the story`);
  assert.equal(h2s[0], `<h2>${content.story.heading}</h2>`, `${state}: the plain h2, the same style as who this is for`);
  assert.ok(text.includes(h2s[0]) && !media.includes('<h2'), `${state}: the heading is in the text column`);
  assert.ok(text.indexOf('<h2>') < text.indexOf('<ul class="checklist">'), `${state}: heading, then the list`);
  assert.equal(content.story.label, 'My story', 'the menu label stays short');
  assert.ok(!('words' in content.story), 'the story words are gone from the content');
  const items = [...text.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => decode(m[1]));
  assert.deepEqual(items, content.story.paragraphs, `${state}: the paragraphs, word for word, one list item each`);
  assert.equal(items.length, content.story.paragraphs.length, 'one list item per paragraph');
  assert.equal((text.match(/<ul class="checklist">/g) || []).length, 1, `${state}: one checklist in the text column`);
  assert.ok(!/<details|<summary|bigword/.test(story), `${state}: nothing to open in the story`);
  assert.ok(text.indexOf('</ul>') < text.indexOf('data-action="book"'), `${state}: the booking button comes after the list`);
  assert.match(text, new RegExp(`</ul>\\s*(<p class="story__book"><a href="[^"]+" target="_blank" rel="noopener">[^<]+</a></p>\\s*)?<a class="button" data-action="book" href="#booking">${content.cta.book}</a>\\s*</div>\\s*$`), `${state}: the same booking button as who this is for, last in the text column`);
  if (content.story.bookLink) assert.ok(text.includes('class="story__book"'), `${state}: the book link sits between the list and the button`);
  assert.ok(!/<ul|data-action/.test(media), `${state}: no list or button in the media column`);
  return { text, media };
};

test('story video on (as shipped): the text column holds the heading, the list and the booking button, the media column a 9:16 tap-to-play player with poster, captions, play button and error line', () => {
  for (const [state, html] of Object.entries({ ...STATES, on: STORY_ON })) {
    const story = section(html, 'story');
    const { media } = checkStoryText(state, story);
    assert.match(media, /^<div class="halves__media">\s*<div class="media-panel video-frame" data-video="story">/, `${state}: the player (in the shared white frame) is the first thing in the media column`);
    assert.match(media, new RegExp(`<img src="${content.story.poster.replace(/\./g, '\\.')}" alt="" loading="lazy"`));
    assert.match(media, new RegExp(`<source src="${STORY_VIDEO}" type="video/mp4">`));
    if (content.story.captions) assert.match(media, new RegExp(`<track kind="captions" src="${content.story.captions.replace(/\./g, '\\.')}" srclang="en"`));
    else assert.ok(!media.includes('<track'), `${state}: no captions track until the story video has captions`);
    assert.match(media, new RegExp(`<button type="button" class="media-panel__play" data-video-play>${content.story.playLabel.replace(/[()]/g, '\\$&')}</button>`));
    assert.match(media, new RegExp(`aria-label="${content.story.videoLabel}"`));
    assert.match(media, /<p class="small" data-video-error="story" hidden>/);
    assert.ok(!/story__still/.test(story), `${state}: no still when the video is on`);
    assert.equal((story.match(/<video\b/g) || []).length, 1);
    assert.equal((html.match(/<video\b/g) || []).length, 2, `${state}: the hero clip and the story are the only videos on the page`);
    assert.equal((html.match(/data-video-play/g) || []).length, 2, `${state}: one play button for the hero clip, one for the story`);
  }
});

test('story video off: the media column shows the still in the same 9:16 window, with no video, play button or error line', () => {
  const html = STORY_OFF;
  assert.ok(!/data-video="story"|data-video-error="story"/.test(html));
  assert.equal((html.match(/data-video-play/g) || []).length, 1, 'only the hero clip has a play button');
  assert.equal((html.match(/<video\b/g) || []).length, 1, 'the hero clip is the only video on the page');
  const story = section(html, 'story');
  assert.ok(!/<video\b|<button\b|<track\b|data-video/.test(story));
  const { media } = checkStoryText('off', story);
  const imgs = media.match(/<img\b[^>]*>/g) || [];
  assert.equal(imgs.length, 1, 'one picture');
  assert.match(imgs[0], new RegExp(`class="story__still video-frame" src="${content.story.image.replace(/\./g, '\\.')}" alt="${content.story.imageAlt}" width="720" height="1280" loading="lazy"`));
  assert.ok(!/story-poster|story\.vtt|story\.mp4|hero\.vtt|hero\.mp4/.test(html), 'no video file or captions referenced');
  assert.ok(!/data-section="statement"/.test(STATES.default), 'the statement band is gone');
});

test('the story styles: the same two columns from 1024px as who this is for; heading, window, list, button on phones; a 9:16 still; no wide frame', () => {
  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/media-panel--wide|story__picture|story__title|story__media/.test(css), 'the wide frame, the centred heading and the old picture rules are gone');
  assert.ok(!/bigword/.test(css), 'the big word rules are gone');
  assert.match(css, /\.halves\s*\{[^}]*display:\s*grid/);
  assert.match(css, /@media \(min-width: 1024px\)\s*\{\s*\.halves\s*\{[^}]*grid-template-columns:\s*repeat\(2/);
  assert.match(css, /\.story__halves > \.halves__text\s*\{\s*display:\s*contents/, 'under 1024px the text column joins the grid so the window can sit between heading and list');
  assert.match(css, /\.story__halves > \.halves__text > h2\s*\{\s*order:\s*1/);
  assert.match(css, /\.story__halves > \.halves__media\s*\{\s*order:\s*2/);
  assert.match(css, /\.story__halves > \.halves__text > \.checklist\s*\{\s*order:\s*3/);
  assert.match(css, /\.story__halves > \.halves__text > \.button\s*\{\s*order:\s*4/);
  assert.match(css, /@media \(min-width: 1024px\)\s*\{\s*\.story__halves > \.halves__text\s*\{\s*display:\s*block/, 'from 1024px the text column is the left column again');
  assert.match(css, /\.story__still\s*\{[^}]*aspect-ratio:\s*9 \/ 16;[^}]*object-fit:\s*cover/);
  // Mirrored: the media column is the first grid column from 1024px (order -1); the markup stays text first.
  assert.match(css, /@media \(min-width: 1024px\)\s*\{[^@]*\.story__halves > \.halves__media\s*\{\s*order:\s*-1/, 'from 1024px the window is placed left by grid order');
  // The window shares the frame of who this is for (.video-soon): one rule for the white frame, radius and shadow.
  assert.match(css, /\.video-soon,\s*\.video-frame\s*\{[^}]*border-radius:\s*calc\(var\(--radius-media\) \+ var\(--space-3\)\)[^}]*box-shadow/, 'one shared frame rule');
  assert.match(css, /\.media-panel\s*\{[^}]*aspect-ratio:\s*9 \/ 16/);
  assert.ok(!/\.still\b/.test(css), 'the old still rules are gone');
});

// --- booking markup (behaviour comes in U6) ---------------------------------

const BOOKING_HOOKS = ['data-booking-fallback', 'data-booking-timeout', 'data-booking-calendar', 'data-booking-loading', 'data-booking-privacy'];

test('the booking strip keeps id, data-section, the privacy id and every booking hook the script needs, with and without a booking link', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const booking = section(html, 'booking');
    assert.match(booking, /^<section data-section="booking" class="band band--tone strip" id="booking">/, state);
    assert.equal((html.match(/\bid="booking"/g) || []).length, 1, `${state}: one #booking`);
    assert.equal((html.match(/\bid="privacy"/g) || []).length, 1, `${state}: one #privacy`);
    assert.match(booking, /<p class="booking__privacy small" data-booking-privacy id="privacy">/);
    for (const hook of BOOKING_HOOKS) assert.ok(booking.includes(hook), `${state}: ${hook} missing`);
    for (const part of ['strip__row', 'strip__text', 'strip__title', 'strip__lead', 'strip__actions']) assert.ok(booking.includes(`class="${part}`), `${state}: .${part}`);
    assert.match(booking, /<h2 class="strip__title">/);
    assert.match(booking, /<p class="strip__lead">/);
    // The calendar area holds the loading line and is hidden until the tap.
    assert.match(booking, /<div class="booking__calendar" data-booking-calendar hidden>\s*<p class="booking__loading" data-booking-loading hidden>[^<]+<\/p>\s*<\/div>/);
  }
});

test('booking: reserved calendar and loading message hidden, fallback visible, with a booking link and an email', () => {
  const booking = section(STATES.full, 'booking');
  assert.match(booking, /<div class="booking__calendar" data-booking-calendar hidden>/);
  assert.match(booking, /<p class="booking__loading" data-booking-loading hidden>[^<]+<\/p>/);
  const fallback = booking.match(/<div class="booking__fallback" data-booking-fallback>([\s\S]*?)<\/div>/);
  assert.ok(fallback, 'fallback block');
  assert.ok(!/<div class="booking__fallback"[^>]*hidden/.test(booking), 'fallback is not hidden');
  assert.match(fallback[1], /href="mailto:pieter@example\.com"/);
  assert.match(fallback[1], /<a href="https:\/\/cal\.com\/pieter\/intro" data-booking-direct>/);
  assert.match(fallback[1], /data-booking-timeout hidden/);
  const note = textOf(booking.match(/<p\b[^>]*data-booking-privacy[^>]*>([\s\S]*?)<\/p>/)[1]);
  for (const word of [/name/i, /email/i, /phone/i, /optional|if you like|if you want/i, /Cal\.com/]) assert.match(note, word);
});

// Kept strict on purpose (the old booking card put the note above the control): a visitor reads what is
// sent to Cal.com before the tap that sends it.
test('booking: the privacy note comes before the load control', () => {
  const booking = section(STATES.full, 'booking');
  const privacy = booking.search(/data-booking-privacy/);
  const load = booking.search(/data-booking-load(?![\w-])/);
  assert.ok(privacy > 0 && load > 0);
  assert.ok(privacy < load, 'privacy note comes before the load control');
});

test('booking with no booking link: the not-open line, the form first, the TikTok link as a secondary link, no load control, no direct link, no "pick a time" heading', () => {
  const booking = section(STATES.default, 'booking');
  assert.ok(!/data-booking-load(?![\w-])/.test(booking));
  assert.ok(!/data-booking-direct/.test(booking));
  assert.ok(!booking.includes('cal.com'));
  assert.equal(textOf(booking.match(/<h2 class="strip__title">([\s\S]*?)<\/h2>/)[1]), content.booking.label);
  assert.equal(textOf(booking.match(/<p class="strip__lead">([\s\S]*?)<\/p>/)[1]), content.booking.notOpen);
  const actions = booking.match(/<div class="strip__actions">([\s\S]*)<\/div>\s*<\/div>\s*<div class="booking__calendar"/)[1];
  // The form is the first real element in the actions column (only the hidden confirmation may precede it).
  const first = actions.replace(/^\s*<p class="form__done"[^>]*hidden>[\s\S]*?<\/p>/, '');
  assert.match(first, /^\s*<form\b/, 'the form is the first element in strip__actions');
  assert.ok(!/<a class="button"/.test(actions), 'no link is styled as the main button any more');
  const tiktok = content.contact.tiktok.replace(/[.?]/g, '\\$&');
  assert.match(actions, new RegExp(`<p class="booking__tiktok"><a href="${tiktok}" data-booking-tiktok>${content.booking.tiktokLabel}</a></p>`), 'the TikTok link stays as a secondary link');
  assert.ok(actions.indexOf('</form>') < actions.indexOf('data-booking-tiktok'), 'the TikTok link comes after the form');
  assert.ok(!textOf(booking).includes(content.booking.heading), 'no heading that promises times to pick');
  assert.ok(!textOf(booking).includes(LOAD_LABEL));
  assert.match(booking, /data-booking-fallback/);
  assert.match(booking, /data-booking-privacy/);
  assert.ok(textOf(booking).length > 100);
});

// --- the contact form (docs/plans/2026-12-18-008-feat-contact-form-receiver-plan.md, U2) ---------------

const formOf = (html) => {
  const forms = [...section(html, 'booking').matchAll(/<form\b[\s\S]*?<\/form>/g)].map((m) => m[0]);
  assert.equal(forms.length, 1, 'exactly one form in the booking strip');
  return forms[0];
};
const attrsOf = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? '']));
const controls = (form) => [...form.matchAll(/<(input|textarea|button)\b([^>]*)>/g)].map((m) => ({ tag: m[1], ...attrsOf(m[2]) }));

test('form: one form posts to the relative endpoint with name, email and message fields, each labelled, and a send button', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const form = formOf(html);
    const open = attrsOf(form.match(/^<form\b([^>]*)>/)[1]);
    assert.equal(open.method, 'post', state);
    assert.equal(open.action, '/api/contact', `${state}: relative address, no host`);
    const c = controls(form);
    const by = (name) => c.find((x) => x.name === name);
    for (const [name, tag, label] of [['name', 'input', content.booking.form.labelName], ['email', 'input', content.booking.form.labelEmail], ['message', 'textarea', content.booking.form.labelMessage]]) {
      const f = by(name);
      assert.ok(f && f.tag === tag, `${state}: ${name} field`);
      assert.ok(f.id, `${state}: ${name} has an id`);
      const lab = form.match(new RegExp(`<label for="${f.id}">([\\s\\S]*?)</label>`));
      assert.ok(lab, `${state}: ${name} has a label`);
      assert.equal(textOf(lab[1]), label);
    }
    // The limits mirror the receiver: name 1-100, email up to 254 with type email, message up to 1000, optional.
    assert.ok('required' in by('name') && by('name').maxlength === '100');
    assert.ok(by('email').type === 'email' && 'required' in by('email') && by('email').maxlength === '254');
    assert.ok(!('required' in by('message')) && by('message').maxlength === '1000');
    const send = c.find((x) => x.tag === 'button');
    assert.equal(send.type, 'submit');
    assert.match(form, new RegExp(`<button type="submit" class="button">${content.booking.form.send}</button>`));
    assert.match(form, /<p class="form__status" data-form-status role="status"><\/p>/, `${state}: a status line for outcomes`);
  }
});

test('form: the trap field is present, not focusable, off autocomplete and hidden from assistive technology', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const form = formOf(html);
    const trap = form.match(/<div class="form__trap"([^>]*)>([\s\S]*?)<\/div>/);
    assert.ok(trap, `${state}: trap wrapper`);
    assert.match(trap[1], /aria-hidden="true"/, `${state}: hidden from assistive technology`);
    const input = controls(trap[2]).find((x) => x.name === 'hp_x');
    assert.ok(input, `${state}: the field is named hp_x`);
    assert.ok(!controls(form).some((x) => x.name === 'website'), `${state}: the old name is gone`);
    assert.ok('data-1p-ignore' in input, `${state}: 1Password ignores it`);
    assert.equal(input['data-lpignore'], 'true', `${state}: LastPass ignores it`);
    assert.equal(input.tabindex, '-1');
    assert.equal(input.autocomplete, 'off');
    assert.ok(!('required' in input) && !('value' in input), `${state}: empty and not required`);
  }
  // Hidden from sight in the stylesheet (and not display: none).
  const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
  const rule = css.match(/\.form__trap\s*\{([^}]*)\}/);
  assert.ok(rule, 'a .form__trap rule');
  assert.match(rule[1], /position:\s*absolute/);
  assert.match(rule[1], /clip-path:\s*inset\(50%\)/);
});

test('form: it sits in the booking section, first in the actions, and the privacy line comes before the send button', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const booking = section(html, 'booking');
    const actions = booking.indexOf('<div class="strip__actions">');
    assert.ok(booking.indexOf('<form') > actions, `${state}: the form is in the actions column`);
    assert.ok(!html.slice(0, html.indexOf('data-section="booking"')).includes('<form'), `${state}: no form outside the booking section`);
    const privacy = booking.indexOf('data-booking-privacy');
    const send = booking.indexOf('<button type="submit"');
    assert.ok(privacy > 0 && send > 0 && privacy < send, `${state}: privacy line before the send button`);
  }
});

test('form: the privacy line says what is collected, who reads it, why, where it is kept, for how long and how to ask for deletion, and no text says the page sends nothing', () => {
  for (const [state, html] of Object.entries(STATES)) {
    const m = section(html, 'booking').match(/<p\b[^>]*data-booking-privacy[^>]*>([\s\S]*?)<\/p>/);
    const note = textOf(m[1]);
    assert.match(note, /collects your name, email address and message/i, `${state}: what is collected`);
    assert.match(note, /I read them/i, `${state}: Pieter reads it`);
    assert.match(note, /Only I read them/i, `${state}: only Pieter has access`);
    assert.match(note, /only to reply to you about a call/i, `${state}: purpose`);
    assert.match(note, /stored with Cloudflare/i, `${state}: where it is kept`);
    assert.match(note, /deleted after 12 months/i, `${state}: retention`);
    assert.match(note, /deleted sooner, message me on TikTok/i, `${state}: how to ask for deletion`);
    assert.match(note, /to stop spam, a scrambled form of your internet address is kept for a short time/i, `${state}: the spam sentence`);
    assert.match(note, /do not share health or other sensitive details/i, `${state}: no sensitive details`);
    assert.ok(!/sends nothing|nothing is sent to (?!cal)/i.test(textOf(html)), `${state}: nothing on the page says the page sends nothing`);
  }
  assert.ok(!/sends nothing/i.test(contentRaw), 'the content file no longer holds that sentence');
});

test('form: all of its wording is in the content file, and the privacy lines are on the approval list', () => {
  const f = content.booking.form;
  for (const k of ['label', 'labelName', 'labelEmail', 'labelMessage', 'trap', 'send', 'sending', 'sent', 'failed', 'rateLimited', 'errorName', 'errorEmail', 'errorMessage']) {
    assert.equal(typeof f[k], 'string', `booking.form.${k}`);
    assert.ok(f[k].trim(), `booking.form.${k} is not empty`);
  }
  const html = formOf(STATES.default);
  for (const [attr, k] of [['sending', 'sending'], ['failed', 'failed'], ['rate-limited', 'rateLimited'], ['error-name', 'errorName'], ['error-email', 'errorEmail'], ['error-message', 'errorMessage']]) {
    assert.equal(decode(html.match(new RegExp(`data-text-${attr}="([^"]*)"`))[1]), f[k], `data-text-${attr} carries booking.form.${k}`);
  }
  assert.equal(textOf(section(STATES.default, 'booking').match(/<p class="form__done"[^>]*>([\s\S]*?)<\/p>/)[1]), f.sent);
  const keys = content._confirm.map((i) => i.key);
  for (const k of ['booking.privacy', 'booking.privacyNotOpen']) assert.ok(keys.includes(k), `${k} is on the approval list`);
  assert.match(content._confirm.find((i) => i.key === 'booking.privacyNotOpen').what, /12 months/);
  for (const k of ['booking.privacy', 'booking.privacyNotOpen']) assert.match(content._confirm.find((i) => i.key === k).what, /internet address/, `${k}: the approval note names the spam sentence`);
  assert.doesNotMatch(f.failed, /nothing was sent|did not go through/i, 'the failure text no longer claims nothing was sent');
  assert.match(f.failed, /may not have gone through/);
  assert.match(f.failed, /still here/);
  assert.match(f.failed, /try again/);
  assert.match(f.failed, /TikTok/);
});

test('form: with a booking link all five calendar hooks exist and the form is still there beside the load control', () => {
  const booking = section(STATES.full, 'booking');
  for (const hook of ['data-booking-load', 'data-booking-direct', 'data-booking-calendar', 'data-booking-loading', 'data-booking-timeout']) {
    assert.match(booking, new RegExp(`${hook}(?![\\w-])`), `${hook} exists`);
  }
  const form = formOf(STATES.full);
  assert.ok(form.includes('name="email"'));
  const actions = booking.match(/<div class="strip__actions">([\s\S]*)<\/div>\s*<\/div>\s*<div class="booking__calendar"/)[1];
  assert.match(actions.replace(/^\s*<p class="form__done"[^>]*hidden>[\s\S]*?<\/p>/, ''), /^\s*<form\b/, 'the form is still first');
  assert.ok(actions.indexOf('</form>') < actions.indexOf('data-booking-load'), 'the load control sits beside (after) the form');
});

test('booking: the privacy note names "Show available times" only when that button exists', () => {
  const note = (html) => {
    const m = section(html, 'booking').match(/<p\b[^>]*data-booking-privacy[^>]*>([\s\S]*?)<\/p>/g);
    assert.equal(m.length, 1, 'exactly one privacy note');
    assert.match(m[0], /id="privacy"/, 'the footer link target stays');
    return textOf(m[0]);
  };
  const withLink = note(STATES.full);
  assert.equal(withLink, content.booking.privacy);
  assert.ok(withLink.includes(LOAD_LABEL));
  const noLink = note(STATES.default);
  assert.equal(noLink, content.booking.privacyNotOpen);
  assert.ok(!noLink.includes(LOAD_LABEL), 'no mention of a button that is not there');
  assert.ok(!/\btap\b/i.test(noLink));
});

test('booking: with a booking link the load control and the direct link render', () => {
  const booking = section(STATES.full, 'booking');
  assert.equal((booking.match(/data-booking-load(?![\w-])/g) || []).length, 1);
  assert.match(booking, /<a href="https:\/\/cal\.com\/pieter\/intro" data-booking-direct>/);
  assert.ok(!/data-booking-load(?![\w-])[^>]*hidden/.test(booking), 'load control is not hidden in the markup');
  assert.ok(!textOf(booking).includes(content.booking.notOpen), 'the "not open yet" line is gone');
  assert.equal(textOf(booking.match(/<h2 class="strip__title">([\s\S]*?)<\/h2>/)[1]), content.booking.heading);
  assert.equal(textOf(booking.match(/<p class="strip__lead">([\s\S]*?)<\/p>/)[1]), content.booking.text);
  assert.ok(!/<a class="button"/.test(booking), 'the TikTok link is never a main button; the calendar control and the form are the actions');
  assert.match(booking, /<p class="booking__tiktok"><a href="[^"]+" data-booking-tiktok>/, 'the TikTok link stays as a secondary link');
});

test('booking: an empty email leaves no mailto link and no dangling text', () => {
  const html = STATES.default;
  assert.ok(!html.includes('mailto:'));
  const fallback = section(html, 'booking').match(/<div class="booking__fallback"[\s\S]*?<\/div>/)[0];
  for (const [id, s] of Object.entries({ 'booking fallback': fallback, footer: section(html, 'footer') })) {
    assert.ok(!/\be-?mail\b/i.test(textOf(s)), `${id}: mentions an email address that is not there: "${textOf(s)}"`);
    for (const p of s.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      assert.ok(!/[:,]\s*$/.test(textOf(p[1])), `${id}: paragraph ends mid-sentence: "${textOf(p[1])}"`);
    }
  }
  const withEmail = page(withContent((c) => { c.contact.email = 'hello@pieter.example'; }));
  assert.match(section(withEmail, 'booking'), /mailto:hello@pieter\.example/);
  assert.match(textOf(section(withEmail, 'footer')), /hello@pieter\.example/);
});

// --- _confirm list -----------------------------------------------------------

test('every fact Pieter must confirm is listed in _confirm with a key that exists', () => {
  const list = content._confirm;
  assert.ok(Array.isArray(list) && list.length >= 6, '_confirm list');
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), content);
  for (const item of list) {
    assert.equal(typeof item.key, 'string');
    assert.equal(typeof item.what, 'string');
    assert.ok(get(item.key) !== undefined, `_confirm key "${item.key}" does not exist in content.json`);
  }
  const keys = list.map((i) => i.key);
  assert.equal(new Set(keys).size, keys.length, 'no key is listed twice');
  for (const k of ['story.paragraphs', 'recognise.items', 'faq.items', 'hero.portrait', 'booking.notOpen', 'booking.privacy', 'footer.text']) assert.ok(keys.includes(k), `${k} not in _confirm`);
});

test('the content file no longer holds the groups of the removed sections, and keeps the ones the tests write into', () => {
  for (const gone of ['letter', 'how', 'call', 'timeline', 'closing', 'carousel', 'facts']) assert.ok(!(gone in content), `content.${gone} is dead and was removed`);
  for (const kept of ['offer', 'contact', 'analytics', 'site', 'testimonials']) assert.ok(kept in content, `content.${kept} stays (test setup writes into it)`);
  for (const k of ['timeline.items', 'how.steps', 'call.facts']) assert.ok(!content._confirm.some((i) => i.key === k), `_confirm no longer lists ${k}`);
});
