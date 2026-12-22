// Checks for units U5 (video) and U6 (booking): the built page and src/site.js.
// Behaviour itself is proven in a real browser (tests/video.spec.md, tests/booking.spec.md);
// these are the cheap static guarantees that must never regress.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { render } from '../scripts/build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const template = readFileSync(join(ROOT, 'src/template.html'), 'utf8');
const content = JSON.parse(readFileSync(join(ROOT, 'content/content.json'), 'utf8'));
const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8');
const SITE_JS = join(ROOT, 'src/site.js');
const siteJs = () => {
  assert.ok(existsSync(SITE_JS), 'src/site.js exists');
  return readFileSync(SITE_JS, 'utf8');
};

/** The source of one function, cut by matching braces (so it never depends on which function comes next). */
function fnBody(src, name) {
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, `function ${name} exists in site.js`);
  const open = src.indexOf('{', src.indexOf(')', at));
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(at, i + 1);
  }
  assert.fail(`function ${name} has no closing brace`);
}

const clone = (o) => JSON.parse(JSON.stringify(o));
// Rendered page with HTML comments removed (the template documents its hooks in comments).
const page = (fn) => { const c = clone(content); if (fn) fn(c); return render(template, c).replace(/<!--[\s\S]*?-->/g, ''); };
const withLink = (c) => { c.contact.bookingLink = 'https://cal.com/someone/intro'; c.contact.email = 'someone@example.com'; };

// --- video markup --------------------------------------------------------------

const storyOn = (c) => { c.story.video = '/video/hero.mp4'; };
const storyOff = (c) => { c.story.video = ''; };
const recogniseOn = (c) => { c.recognise.video = '/video/recognise.mp4'; };
const allOn = (c) => { storyOn(c); recogniseOn(c); };

test('U5: the hero clip and the story clip are on by default and the recognise video is off; each can be switched', () => {
  const count = (fn) => [...page(fn).matchAll(/<video\b/g)].length;
  const heroOff = (c) => { c.hero.video = ''; };
  assert.equal(count(), 2, 'the hero clip and the story clip');
  assert.equal(count(heroOff), 1, 'hero video emptied: the story clip only');
  assert.equal(count(storyOff), 1, 'story video emptied: the hero clip only');
  assert.equal(count((c) => { heroOff(c); storyOff(c); }), 0, 'both emptied: no video on the page');
  assert.equal(count(storyOn), 2, 'hero and story video');
  assert.equal(count((c) => { heroOff(c); storyOff(c); recogniseOn(c); }), 1, 'recognise video alone');
  assert.equal(count(recogniseOn), 3, 'hero, story and recognise video');
  assert.equal(count(allOn), 3, 'hero, story and recognise video');
});

test('U5: no video autoplays and every video has preload="none"', () => {
  const html = page(allOn);
  const videos = [...html.matchAll(/<video\b([^>]*)>/g)].map((m) => m[1]);
  assert.equal(videos.length, 3, 'hero, story and recognise video');
  for (const attrs of videos) {
    assert.ok(!/\bautoplay\b/.test(attrs), 'no autoplay');
    assert.match(attrs, /\bpreload="none"/);
  }
  assert.ok(!/\bautoplay\b/i.test(html));
});

test('U5: without scripts the video is playable: controls in the markup and the body starts as no-js', () => {
  const html = page(allOn);
  for (const m of html.matchAll(/<video\b([^>]*)>/g)) assert.match(m[1], /\bcontrols\b/, 'video has controls in the markup');
  assert.match(html, /<body\b[^>]*\bclass="no-js"/, '<body> starts with the no-js class');
});

test('U5: with no-js the play pill and gradient are hidden, so nothing sits dead on top of the video', () => {
  const rule = css.match(/\.no-js \.media-panel__play[^{]*\{[^}]*\}/);
  assert.ok(rule, 'a .no-js .media-panel__play rule exists');
  assert.match(rule[0], /display:\s*none/);
  assert.match(css, /\.no-js \.media-panel::after/);
});

// --- site.js -----------------------------------------------------------------------

test('site.js is valid JavaScript and needs no module loader', () => {
  const src = siteJs();
  assert.doesNotThrow(() => new vm.Script(src, { filename: 'site.js' }));
  assert.ok(!/^\s*(import|export)\b/m.test(src), 'no import/export');
});

test('site.js names no third-party host other than Cal.com', () => {
  const src = siteJs();
  const hosts = [...src.matchAll(/\b(?:https?:)?\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)].map((m) => m[1].toLowerCase());
  for (const h of hosts) assert.match(h, /(^|\.)cal\.com$/, `unexpected host in site.js: ${h}`);
  assert.ok(hosts.includes('app.cal.com'), 'loads the embed from app.cal.com');
});

test('site.js never autoplays and does not change preload', () => {
  const src = siteJs();
  assert.ok(!/autoplay/i.test(src));
  assert.ok(!/\.preload\s*=|setAttribute\(\s*['"]preload/.test(src), 'site.js never sets preload');
});

test('site.js uses the documented Cal.com embed events and the eight-second timeout', () => {
  const src = siteJs();
  for (const name of ['linkReady', 'linkFailed', 'bookingSuccessfulV2']) assert.ok(src.includes(`'${name}'`), name);
  assert.match(src, /\b8000\b/);
  for (const p of ['utm_source', 'utm_medium', 'utm_campaign']) assert.ok(src.includes(p), p);
});

test('site.js only starts the calendar from the load control, never from the page booking buttons', () => {
  const src = siteJs();
  assert.ok(src.includes('data-booking-load'));
  assert.ok(!/data-action/.test(src), 'site.js does not touch the booking buttons');
  const booking = fnBody(src, 'setupBooking');
  assert.ok(booking.length > 100, 'setupBooking found');
  assert.ok(!/addEventListener\(\s*['"]scroll/.test(booking), 'the booking code does nothing on scroll');
  assert.ok(!/IntersectionObserver/.test(src), 'nothing loads when the section comes into view');
  assert.ok(!/addEventListener\(\s*['"]scroll/.test(src), 'the script listens to no scroll event at all');
  assert.match(booking, /querySelector\('\[data-booking-load\]'\)|querySelector\("\[data-booking-load\]"\)/, 'the load control is the only trigger');
});

test('the phone menu is a small, keyboard-usable addition that works without scripts', () => {
  const menu = fnBody(siteJs(), 'setupMenu');
  assert.match(menu, /aria-expanded/);
  assert.match(menu, /Escape/, 'Escape closes the menu');
  assert.match(menu, /\.hidden = false/, 'the menu button only appears when scripts run');
  const html = readFileSync(join(ROOT, 'src/template.html'), 'utf8');
  assert.match(html, /<button type="button" class="menu-button" data-menu-toggle aria-controls="site-nav" aria-expanded="false"[^>]*hidden>/);
});

test('phone menu: links follow the menu button in the DOM, Tab stays in the panel, the page behind is locked', () => {
  const html = readFileSync(join(ROOT, 'src/template.html'), 'utf8');
  assert.ok(html.indexOf('data-menu-toggle') < html.indexOf('<nav class="site-nav"'), 'menu button comes before the nav');
  const menu = fnBody(siteJs(), 'setupMenu');
  assert.match(menu, /'Tab'/, 'Tab is trapped while open');
  assert.match(menu, /menu-open/, 'a class locks the page behind');
  assert.match(readFileSync(join(ROOT, 'src/styles.css'), 'utf8'), /html\.menu-open\s*\{\s*overflow:\s*hidden/);
});

test('video play scrolls the clip into view and honours reduced motion', () => {
  const src = siteJs();
  assert.match(fnBody(src, 'setupVideos'), /scrollIntoView\(\{ block: 'nearest', behavior: reducedMotion\(\) \? 'auto' : 'smooth' \}\)/);
  assert.match(fnBody(src, 'reducedMotion'), /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(src, /behavior: 'smooth'/, 'smooth is never hard-coded');
});

test('tap to play covers every video panel on the page, and starting one pauses the others', () => {
  const videos = fnBody(siteJs(), 'setupVideos');
  assert.match(videos, /querySelectorAll\('\.media-panel\[data-video\]'\)/, 'every panel with data-video is set up, not a fixed list');
  for (const id of ['hero', 'story', 'recognise']) assert.ok(!videos.includes(`'${id}'`) && !videos.includes(`"${id}"`), `setupVideos does not single out "${id}"`);
  assert.match(videos, /\[data-video-play\]/);
  assert.match(videos, /addEventListener\('play', function \(\) \{\s*videos\.forEach\(function \(other\) \{\s*if \(other !== video && !other\.paused\) other\.pause\(\);/, 'a video that starts pauses the others');
  assert.match(videos, /data-video-error/, 'each panel finds its own error line by name');
  // The markup side: every panel on a page with both videos on has a play control and an error line of its own.
  const html = page(allOn);
  const ids = [...html.matchAll(/<div class="media-panel(?: video-frame)?" data-video="([^"]+)">/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['hero', 'story', 'recognise']);
  for (const id of ids) assert.ok(new RegExp(`data-video-error="${id}"`).test(html), `${id}: error line`);
  assert.equal((html.match(/data-video-play/g) || []).length, 3);
});

test('the script holds no carousel code, and nothing on the page asks for one', () => {
  const src = siteJs();
  assert.doesNotMatch(src, /carousel/i);
  assert.doesNotMatch(src, /setupCarousels|requestAnimationFrame|scrollTo\(/);
  assert.match(src, /\n  setupVideos\(\);\n  setupBooking\(\);\n  setupContactForm\(\);\n  setupMenu\(\);\n\}\)\(\);/, 'the script starts the video, booking, contact form and menu code and nothing else');
  const html = page(allOn);
  assert.ok(!/data-carousel/.test(html) && !/data-carousel/.test(template), 'no carousel hooks in the page or the template');
  assert.ok(!/\.dot\b|data-carousel|carousel/i.test(css), 'no carousel rules in the stylesheet');
});

// --- booking markup ----------------------------------------------------------------

const withoutLink = (c) => { c.contact.bookingLink = ''; c.contact.email = ''; };

test('U6: with an empty booking link the built page has no load control and no Cal.com address', () => {
  const html = page(withoutLink);
  assert.ok(!/data-booking-load(?![\w-])/.test(html));
  assert.ok(!/cal\.com\//i.test(html.replace(/Cal\.com/g, '')), 'no cal.com link in the page');
});

test('U6: with a booking link the page has one load control and still no Cal.com script', () => {
  const html = page(withLink);
  assert.equal((html.match(/data-booking-load(?![\w-])/g) || []).length, 1);
  assert.ok(!/<script[^>]*cal\.com/i.test(html), 'no Cal.com script in the page before the tap');
  assert.ok(!/<iframe/i.test(html), 'no iframe in the page before the tap');
  assert.match(html, /<a href="https:\/\/cal\.com\/someone\/intro" data-booking-direct>/, 'direct link renders');
  assert.match(html, /mailto:someone@example\.com/, 'email renders');
});

test('site.js lets the visitor retry: the load control comes back after a timeout, listeners and script are set up once', () => {
  const src = siteJs();
  assert.match(src, /load\.hidden = false/, 'the button is shown again after a timeout or failure');
  assert.ok(!/once:\s*true/.test(src), 'the click handler is not one-shot');
  assert.ok(/listening/.test(src) && /inlineQueued/.test(src), 'handlers and the inline call are registered once');
  assert.equal((src.match(/createElement\('script'\)/g) || []).length, 1, 'one place creates the embed script');
  assert.ok(/clearTimeout\(timer\);\s*\/\/ never two timers/.test(src), 'start clears the old timer');
});

test('site.js accepts only cal.com and app.cal.com (EU host unsupported) and warns once when a link is refused', () => {
  const src = siteJs();
  assert.match(src, /CAL_HOSTS = \['cal\.com', 'app\.cal\.com'\]/);
  assert.ok(!/cal\.eu/.test(src.replace(/^\s*\/\/.*$/gm, '')), 'no cal.eu in code');
  assert.equal((src.match(/console\.warn\(/g) || []).length, 1, 'exactly one warning');
});

test('site.js switches the captions on at the tap (the tracks are not default in the markup)', () => {
  const src = siteJs();
  assert.match(src, /mode = 'showing'/);
  assert.ok(/showCaptions\(video\)/.test(src.slice(src.indexOf("button.addEventListener('click'"))), 'showCaptions runs inside the click handler');
});

// --- contact form (plan 2026-12-18-008, U2) ----------------------------------------

test('contact form: the setup list includes the form setup', () => {
  assert.match(siteJs(), /\n  setupContactForm\(\);\n/);
});

test('contact form: the script posts to the form\'s own relative address and names no host for it', () => {
  const fn = fnBody(siteJs(), 'setupContactForm');
  assert.match(fn, /fetch\(form\.getAttribute\('action'\)/, 'the address comes from the form markup');
  assert.ok(!/https?:|\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(fn.replace(/^\s*\/\/.*$/gm, '')), 'no host in the form code');
  assert.match(page().match(/<form\b[^>]*>/)[0], /action="\/api\/contact"/, 'a relative address, no host');
});

test('contact form: it sends a JSON body with a JSON content type and disables the button while sending', () => {
  const fn = fnBody(siteJs(), 'setupContactForm');
  assert.match(fn, /method: 'POST'/);
  assert.match(fn, /'Content-Type': 'application\/json'/);
  assert.match(fn, /JSON\.stringify\(body\)/);
  for (const key of ['name', 'email', 'message', 'hp_x']) assert.ok(fn.includes(`'${key}'`), `${key} is sent`);
  assert.match(fn, /e\.preventDefault\(\)/);
  assert.match(fn, /button\.disabled = true/);
  assert.match(fn, /button\.disabled = false/);
});

test('contact form: every message is written with textContent, never as markup', () => {
  const fn = fnBody(siteJs(), 'setupContactForm');
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment/.test(fn), 'no markup is ever written');
  assert.ok((fn.match(/textContent =/g) || []).length >= 4, 'messages go through textContent');
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(siteJs().replace(/^\s*\/\/.*$/gm, '')), 'nowhere in site.js');
});

test('contact form: a failed request or an answer that is not the expected JSON shows the not-sent message with the TikTok link and clears nothing', () => {
  const fn = fnBody(siteJs(), 'setupContactForm');
  assert.match(fn, /function \(\) \{ return null; \} \/\/ not JSON/, 'an answer that is not JSON counts as a failure');
  assert.match(fn, /function \(\) \{ return null; \} \/\/ network failure/, 'a network failure counts as a failure');
  assert.match(fn, /\.catch\(function \(\) \{[\s\S]*?say\(text\('failed'\), true\)/, 'anything unexpected also ends in the failure message');
  assert.match(fn, /else \{\s*say\(text\('failed'\), true\);/, 'the default outcome is the failure message');
  assert.match(fn, /link\.href = tiktok\.href/, 'the TikTok link comes from the page');
  // Values are only reset on success, inside the success branch.
  assert.equal((fn.match(/form\.reset\(\)/g) || []).length, 1, 'one reset only');
  assert.match(fn, /data\.ok === true && result\.status === 200\) \{\s*form\.reset\(\)/, 'the reset is inside the success branch');
  assert.ok(!/\.value = ''/.test(fn), 'fields are never blanked another way');
});

test('contact form: invalid shows the field messages, rate_limited the try-later message, success replaces the form', () => {
  const fn = fnBody(siteJs(), 'setupContactForm');
  assert.match(fn, /data\.error === 'invalid' && fieldError\(data\.field\)/);
  assert.match(fn, /data\.error === 'rate_limited'\) \{\s*say\(text\('rate-limited'\), true\)/);
  assert.match(fn, /text\('error-' \+ field\)/);
  assert.match(fn, /form\.hidden = true;\s*done\.hidden = false/);
  assert.match(fn, /aria-invalid/);
});

test('contact form: a scripted run of the form code gives each outcome (fake page, fake answers)', async () => {
  const answers = [
    { status: 200, body: '{"ok":true}' },
    { status: 400, body: '{"ok":false,"error":"invalid","field":"email"}' },
    { status: 429, body: '{"ok":false,"error":"rate_limited"}' },
    { status: 500, body: '{"ok":false,"error":"failed"}' },
    { status: 405, body: '<html>Method not allowed</html>' },
    { status: 0, body: null }, // network failure
  ];
  const expected = ['done', 'field:email', 'say:rate-limited', 'say:failed', 'say:failed', 'say:failed'];
  const state = (answer) => {
    const el = (extra = {}) => ({ hidden: false, textContent: '', children: [], attrs: {}, listeners: {}, appendChild(c) { this.children.push(c); }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k] ?? null; }, addEventListener(t, f) { this.listeners[t] = f; }, focus() { this.focused = true; }, ...extra });
    const status = el(); const done = el({ hidden: true }); const button = el({ textContent: 'Send' });
    const lines = { name: el({ hidden: true }), email: el({ hidden: true }), message: el({ hidden: true }) };
    const inputs = { name: el({ value: 'A' }), email: el({ value: 'a@b.c' }), message: el({ value: 'hi' }), hp_x: el({ value: '' }) };
    const tiktok = el({ href: 'https://www.tiktok.com/@x', textContent: 'TikTok' });
    const form = el({ elements: inputs, reset() { this.wasReset = true; }, attrs: { action: '/api/contact', 'data-text-failed': 'FAILED', 'data-text-rate-limited': 'LATER', 'data-text-sending': 'SENDING', 'data-text-error-email': 'BAD EMAIL' } });
    form.querySelector = (q) => (q.includes('data-form-status') ? status : q.includes('submit') ? button : q.match(/data-form-error="(\w+)"/) ? lines[q.match(/data-form-error="(\w+)"/)[1]] : null);
    const section = { querySelector: (q) => (q.includes('data-contact-form') ? form : q.includes('data-form-done') ? done : q.includes('data-booking-tiktok') ? tiktok : null) };
    const calls = [];
    const document = { body: { classList: { add() {}, remove() {} } }, querySelector: (q) => (q.includes('data-section="booking"') ? section : null), createElement: () => el(), createTextNode: (t) => ({ text: t }), head: { appendChild() {} }, addEventListener() {}, documentElement: { classList: { toggle() {} } }, querySelectorAll: () => [], activeElement: null };
    const fetch = (url, opts) => { calls.push({ url, opts }); return answer.body === null ? Promise.reject(new Error('offline')) : Promise.resolve({ status: answer.status, json: () => { try { return Promise.resolve(JSON.parse(answer.body)); } catch (e) { return Promise.reject(e); } } }); };
    return { status, done, button, lines, inputs, form, calls, sandbox: { document, fetch, window: { fetch, location: { search: '' }, addEventListener() {} }, console } };
  };
  for (let i = 0; i < answers.length; i++) {
    const s = state(answers[i]);
    vm.runInNewContext(siteJs(), s.sandbox);
    let prevented = false;
    s.form.listeners.submit({ preventDefault() { prevented = true; } });
    assert.ok(prevented, 'the browser post is stopped');
    assert.equal(s.button.disabled, true, 'the button is disabled while sending');
    assert.equal(s.button.textContent, 'SENDING');
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(s.calls[0].url, '/api/contact');
    assert.equal(s.calls[0].opts.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(s.calls[0].opts.body), { name: 'A', email: 'a@b.c', message: 'hi', hp_x: '' });
    assert.equal(s.button.disabled, false, 'the button comes back');
    assert.equal(s.button.textContent, 'Send');
    const kind = expected[i];
    if (kind === 'done') {
      assert.equal(s.done.hidden, false); assert.equal(s.form.hidden, true); assert.ok(s.form.wasReset);
    } else {
      assert.ok(!s.form.wasReset, 'typed values stay');
      assert.equal(s.form.hidden ?? false, false, 'the form stays');
      if (kind.startsWith('field:')) {
        assert.equal(s.lines.email.textContent, 'BAD EMAIL'); assert.equal(s.lines.email.hidden, false); assert.equal(s.inputs.email.attrs['aria-invalid'], 'true');
      } else {
        const msg = kind === 'say:rate-limited' ? 'LATER' : 'FAILED';
        assert.equal(s.status.textContent, msg);
        assert.equal(s.status.children.length, 2, 'a space and the TikTok link');
        assert.equal(s.status.children[1].href, 'https://www.tiktok.com/@x');
      }
    }
  }
});

// --- fixes from the security review: trap name, status in view, double submit -----------------------------

const fakeForm = ({ fetchImpl, rect, innerHeight = 900, reduced = false, scrolls = [], check = null } = {}) => {
  const el = (extra = {}) => ({ hidden: false, textContent: '', children: [], attrs: {}, listeners: {}, appendChild(c) { this.children.push(c); }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k] ?? null; }, addEventListener(t, f) { this.listeners[t] = f; }, focus() { this.focused = true; }, ...extra });
  const scrollable = (name, extra = {}) => el({ name, getBoundingClientRect: () => rect, scrollIntoView(o) { scrolls.push({ name, o }); }, ...extra });
  const status = scrollable('status'); const done = scrollable('done', { hidden: true }); const button = el({ textContent: 'Send' });
  const lines = { name: scrollable('line-name', { hidden: true }), email: scrollable('line-email', { hidden: true }), message: scrollable('line-message', { hidden: true }) };
  const inputs = { name: el({ value: 'A' }), email: el({ value: 'a@b.c' }), message: el({ value: 'hi' }), hp_x: el({ value: '' }) };
  const tiktok = el({ href: 'https://www.tiktok.com/@x', textContent: 'TikTok' });
  const form = el({ elements: inputs, reset() {}, attrs: { action: '/api/contact', 'data-text-failed': 'FAILED', 'data-text-error-email': 'BAD EMAIL' } });
  form.querySelector = (q) => (q.includes('data-form-status') ? status : q.includes('submit') ? button : q.match(/data-form-error="(\w+)"/) ? lines[q.match(/data-form-error="(\w+)"/)[1]] : null);
  const section = { querySelector: (q) => (q.includes('data-contact-form') ? form : q.includes('data-form-done') ? done : q.includes('data-booking-tiktok') ? tiktok : null) };
  const calls = [];
  const fetch = (url, opts) => { calls.push({ url, opts }); return fetchImpl(); };
  const document = { body: { classList: { add() {}, remove() {} } }, querySelector: (q) => (q.includes('data-section="booking"') ? section : null), createElement: () => el(), createTextNode: (t) => ({ text: t }), head: { appendChild() {} }, addEventListener() {}, documentElement: { classList: { toggle() {} } }, querySelectorAll: () => [], activeElement: null };
  const window = { fetch, innerHeight, location: { search: '' }, addEventListener() {}, matchMedia: () => ({ matches: reduced }) };
  if (check) {
    window.turnstile = check;
    const find = form.querySelector;
    form.querySelector = (q) => (q.includes('data-form-check') ? el() : find(q));
  }
  vm.runInNewContext(siteJs(), { document, fetch, window, console });
  return { form, status, done, lines, inputs, calls, scrolls };
};
const answer = (status, body) => () => Promise.resolve({ status, json: () => Promise.resolve(body) });
const tick = () => new Promise((r) => setTimeout(r, 20));
const submit = (f) => f.form.listeners.submit({ preventDefault() {} });

test('contact form: a second submit while one is in progress sends nothing more (guard in the script, not only the disabled button)', async () => {
  let release;
  const f = fakeForm({ rect: { top: 100, bottom: 200 }, fetchImpl: () => new Promise((resolve) => { release = () => resolve({ status: 200, json: () => Promise.resolve({ ok: true }) }); }) });
  submit(f); submit(f); submit(f);
  await tick();
  assert.equal(f.calls.length, 1, 'one request for three quick submits');
  release();
  await tick();
  assert.equal(f.calls.length, 1);
  assert.equal(f.done.hidden, false, 'the one request finished normally');
  assert.match(fnBody(siteJs(), 'setupContactForm'), /if \(sending\) return;/, 'the guard is a flag, not the disabled button');
});

test('contact form: the status message is scrolled into view only when it is outside the window, smoothly unless reduced motion', async () => {
  const outside = fakeForm({ rect: { top: 950, bottom: 1000 }, fetchImpl: answer(500, { ok: false }) });
  submit(outside); await tick();
  assert.equal(outside.status.textContent, 'FAILED');
  assert.equal(outside.scrolls.length, 1);
  assert.equal(outside.scrolls[0].name, 'status');
  assert.equal(outside.scrolls[0].o.block, 'center');
  assert.equal(outside.scrolls[0].o.behavior, 'smooth');

  const reduced = fakeForm({ rect: { top: 950, bottom: 1000 }, reduced: true, fetchImpl: answer(500, { ok: false }) });
  submit(reduced); await tick();
  assert.equal(reduced.scrolls[0].o.behavior, 'auto', 'reduced motion: no smooth scrolling');

  const inside = fakeForm({ rect: { top: 200, bottom: 260 }, fetchImpl: answer(500, { ok: false }) });
  submit(inside); await tick();
  assert.equal(inside.scrolls.length, 0, 'already visible: no scrolling');

  const edge = fakeForm({ rect: { top: 839, bottom: 900.5 }, fetchImpl: answer(500, { ok: false }) });
  submit(edge); await tick();
  assert.equal(edge.scrolls.length, 1, 'touching the bottom edge counts as not in view');

  const net = fakeForm({ rect: { top: -80, bottom: -20 }, fetchImpl: () => Promise.reject(new Error('offline')) });
  submit(net); await tick();
  assert.equal(net.scrolls.length, 1, 'a network failure also brings the message into view');

  const limited = fakeForm({ rect: { top: 950, bottom: 1000 }, fetchImpl: answer(429, { ok: false, error: 'rate_limited' }) });
  submit(limited); await tick();
  assert.equal(limited.scrolls.length, 1, 'try-later message is brought into view');

  const sent = fakeForm({ rect: { top: 950, bottom: 1000 }, fetchImpl: answer(200, { ok: true }) });
  submit(sent); await tick();
  assert.equal(sent.done.focused, true);
  assert.equal(sent.scrolls[0].name, 'done', 'the confirmation is brought into view');
});

test('contact form: a field error moves focus to that field and brings its message into view', async () => {
  const f = fakeForm({ rect: { top: 950, bottom: 1000 }, fetchImpl: answer(400, { ok: false, error: 'invalid', field: 'email' }) });
  submit(f); await tick();
  assert.equal(f.inputs.email.focused, true, 'focus goes to the first field with an error');
  assert.equal(f.lines.email.textContent, 'BAD EMAIL');
  assert.deepEqual(f.scrolls.map((x) => x.name), ['line-email']);
});

test('contact form: the trap value is sent as hp_x and the old name is gone from the script', async () => {
  const f = fakeForm({ rect: { top: 0, bottom: 10 }, fetchImpl: answer(200, { ok: true }) });
  f.inputs.hp_x.value = 'bot';
  submit(f); await tick();
  assert.equal(JSON.parse(f.calls[0].opts.body).hp_x, 'bot');
  assert.ok(!/website/.test(siteJs().replace(/^\s*\/\/.*$/gm, '')), 'no "website" field name left in the script');
});

test('contact form: with the Turnstile check, no answer sends nothing; an answer is sent along, and renewed after the try', async () => {
  const run = async (value, reply) => {
    let resets = 0;
    const f = fakeForm({ rect: { top: 100, bottom: 200 }, fetchImpl: reply, check: { reset() { resets++; } } });
    f.form.attrs['data-text-check-failed'] = 'CHECK';
    f.inputs['cf-turnstile-response'] = { value };
    submit(f); await tick();
    return { ...f, resets };
  };
  const none = await run('', answer(200, { ok: true }));
  assert.equal(none.calls.length, 0);
  assert.equal(none.status.textContent, 'CHECK');
  const good = await run('tok', answer(200, { ok: true }));
  assert.equal(JSON.parse(good.calls[0].opts.body)['cf-turnstile-response'], 'tok');
  const refused = await run('tok', answer(403, { ok: false, error: 'check_failed' }));
  assert.equal(refused.status.textContent, 'CHECK');
  assert.equal(refused.resets, 1);
});
