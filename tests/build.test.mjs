import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, readdirSync, statSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { spawnSync } from 'node:child_process';

import { render, build } from '../scripts/build.mjs';
import { createServer } from '../scripts/serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const template = readFileSync(join(ROOT, 'src/template.html'), 'utf8');
// The real content with the launch values emptied (and local video paths), so filling in the real
// content file before launch does not change what these tests build.
const baseContent = JSON.parse(readFileSync(join(ROOT, 'content/content.json'), 'utf8'));
Object.assign(baseContent.contact, { email: '', bookingLink: '' });
Object.assign(baseContent.offer, { price: '', sessions: '', period: '' });
baseContent.testimonials.items = [];
baseContent.site.url = '';
baseContent.analytics.token = '';
// The story plays the 44 second clip for now; a relative path is fine for a local build.
baseContent.story.video = '/video/hero.mp4';
baseContent.hero.video = '/video/hero-meaning.mp4';
// The build mechanics are tested with the fixture's poster and captions for the story clip; the
// shipped story video (no captions yet) is checked in content.test.mjs.
baseContent.story.poster = 'media/site/hero-poster.jpg';
baseContent.story.captions = 'media/site/hero.vtt';

const clone = (o) => JSON.parse(JSON.stringify(o));
const withContent = (fn) => { const c = clone(baseContent); fn(c); return c; };
const page = (c = baseContent) => render(template, c);

const fullOffer = (c) => {
  c.offer.price = '1.234';
  c.offer.currency = 'EUR';
  c.offer.sessions = '8';
  c.offer.period = '3 months';
};
const twoTestimonials = (c) => {
  c.testimonials.items = [
    { quote: 'First quote here.', name: 'Anna Alpha', role: 'Teacher' },
    { quote: 'Second quote here.', name: 'Bram Beta', role: 'Engineer' },
  ];
};
const bands = (html) =>
  [...html.matchAll(/data-section="([^"]+)" class="band band--(\w+)[" ]/g)].map((m) => ({ id: m[1], band: m[2] }));

function walk(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, base));
    else out.push(p.slice(base.length + 1));
  }
  return out;
}

// Build a throwaway project root with the real template/content and some junk files.
function makeRoot({ withAssets = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'pieter-build-'));
  mkdirSync(join(root, 'src'), { recursive: true });
  mkdirSync(join(root, 'content'), { recursive: true });
  writeFileSync(join(root, 'src/template.html'), template);
  writeFileSync(join(root, 'content/content.json'), JSON.stringify(baseContent));
  if (withAssets) {
    writeFileSync(join(root, 'src/styles.css'), 'body{}');
    writeFileSync(join(root, 'src/site.js'), '//js');
    writeFileSync(join(root, 'src/favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    writeFileSync(join(root, 'src/notes.txt'), 'must not be copied');
    mkdirSync(join(root, 'src/fonts'), { recursive: true });
    writeFileSync(join(root, 'src/fonts/Inter.woff2'), 'f');
    writeFileSync(join(root, 'src/fonts/OFL.txt'), 'licence');
    writeFileSync(join(root, 'src/fonts/.DS_Store'), 'x');
    writeFileSync(join(root, 'src/fonts/stray.mp4'), 'x');
    mkdirSync(join(root, 'media/site'), { recursive: true });
    writeFileSync(join(root, 'media/site/hero-poster.jpg'), 'j');
    writeFileSync(join(root, 'media/site/hero.vtt'), 'WEBVTT');
    writeFileSync(join(root, 'media/site/.hidden'), 'x');
    writeFileSync(join(root, 'media/site/clip.mp4'), 'x');
    writeFileSync(join(root, 'media/site/notes.md'), 'x');
    mkdirSync(join(root, 'media/video'), { recursive: true });
    writeFileSync(join(root, 'media/video/hero.mp4'), 'v');
    mkdirSync(join(root, 'media/pieter-source'), { recursive: true });
    writeFileSync(join(root, 'media/pieter-source/raw.mov'), 'r');
    mkdirSync(join(root, 'research'), { recursive: true });
    writeFileSync(join(root, 'research/secret.md'), 's');
    writeFileSync(join(root, '.env'), 'KEY=1');
    writeFileSync(join(root, '.dev.vars'), 'KEY=1');
  }
  return root;
}

// --- offer and testimonials: no card or section of their own any more ---------

const sectionOf = (html, id) => {
  const at = html.search(new RegExp(`<(?:section|footer)\\b[^>]*data-section="${id}"`));
  assert.ok(at >= 0, `section ${id} is on the page`);
  const tag = html.slice(at + 1, html.indexOf(' ', at));
  return html.slice(at, html.indexOf(`</${tag}>`, at));
};
const priceLine = (html) => [...sectionOf(html, 'booking').matchAll(/<p class="booking__price">([\s\S]*?)<\/p>/g)];

test('offer and testimonials in the content add no card, section or quote to the page', () => {
  const html = page(withContent((c) => { fullOffer(c); twoTestimonials(c); }));
  for (const gone of ['id="offer"', 'data-offer', '<blockquote', 'class="testimonial"', 'id="testimonials"']) assert.ok(!html.includes(gone), `${gone} is not on the page`);
  for (const text of ['First quote here.', 'Anna Alpha', baseContent.testimonials.heading, baseContent.offer.heading]) assert.ok(!html.includes(text), `"${text}" is not on the page`);
  assert.ok(!bands(html).some((b) => ['offer', 'testimonials'].includes(b.id)));
});

test('AE8: without a price the booking button is still present and working, and no offer shows', () => {
  const html = page();
  assert.ok(!html.includes('id="offer"'));
  assert.ok(!html.includes(baseContent.offer.heading));
  assert.match(html, /data-action="book"/);
  assert.match(html, /id="booking"/);
  assert.match(html, /<a[^>]*data-action="book"[^>]*href="#booking"/);
  assert.equal(priceLine(html).length, 0, 'no price line without a price');
  // Booking buttons only scroll to #booking; the booking link itself is the direct link in the fallback.
  const withLink = page(withContent((c) => { c.contact.bookingLink = 'https://cal.com/pieter/intro'; }));
  assert.match(withLink, /<a[^>]*href="https:\/\/cal\.com\/pieter\/intro"[^>]*data-booking-direct/);
  assert.match(withLink, /<a[^>]*data-action="book"[^>]*href="#booking"/);
  assert.ok(!withLink.includes('id="offer"'));
});

test('a full offer shows its price and currency once, in the booking strip', () => {
  const html = page(withContent(fullOffer));
  const lines = priceLine(html);
  assert.equal(lines.length, 1);
  assert.match(lines[0][1], /EUR 1\.234$/);
  assert.ok(html.indexOf('EUR 1.234') > html.indexOf('data-section="booking"'), 'inside the booking strip');
});

test('AE5: changing the price changes its one occurrence on the page', () => {
  const a = page(withContent((c) => { fullOffer(c); c.offer.price = '1111'; }));
  const b = page(withContent((c) => { fullOffer(c); c.offer.price = '2222'; }));
  assert.equal(a.split('1111').length - 1, 1, 'the price appears once');
  assert.ok(!b.includes('1111'));
  assert.equal(b.split('2222').length - 1, 1);
});

// --- escaping, placeholders, markers ---------------------------------------

test('text containing < & and quotes is escaped', () => {
  const html = page(withContent((c) => {
    c.hero.headline = '<script>alert("x")</script> Tom & "Jerry" it\'s';
    c.site.title = 'A "quoted" <title>';
  }));
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; Tom &amp; &quot;Jerry&quot; it&#39;s'));
  assert.ok(html.includes('A &quot;quoted&quot; &lt;title&gt;'));
});

test('a placeholder with no content value fails the build and names the key', () => {
  assert.throws(() => render('<p>{{hero.nothing}}</p>', baseContent), /hero\.nothing/);
  assert.throws(() => render('<p>{{nope.deeper}}</p>', baseContent), /nope\.deeper/);
  assert.throws(
    () => render(template, withContent((c) => { delete c.hero.headline; })),
    /hero\.headline/,
  );
  assert.throws(
    () => render('{{#each faq.items}}{{missingField}}{{/each}}', baseContent),
    /missingField/,
  );
});

test('the contact form text lives in the content: a missing key fails the build, and a quote in a text cannot break out of its attribute', () => {
  for (const key of ['sent', 'failed', 'rateLimited', 'errorEmail', 'sending', 'labelName', 'send']) {
    assert.throws(() => render(template, withContent((c) => { delete c.booking.form[key]; })), new RegExp(`booking\\.form\\.${key}`), key);
  }
  const html = page(withContent((c) => { c.booking.form.failed = 'Say "hi" <b>x</b>'; }));
  const form = html.match(/<form\b[^>]*>/)[0];
  assert.match(form, /data-text-failed="Say &quot;hi&quot; &lt;b&gt;x&lt;\/b&gt;"/);
  assert.ok(!html.includes('<b>x</b>'));
});

test('the built page has the form on every build, with the script and the booking link set or empty', () => {
  for (const link of ['', 'https://cal.com/pieter/intro']) {
    const html = page(withContent((c) => { c.contact.bookingLink = link; }));
    assert.equal((html.match(/<form\b/g) || []).length, 1);
    assert.match(sectionOf(html, 'booking'), /<form class="form" method="post" action="\/api\/contact"/);
  }
});

test('a section condition on a key that does not exist fails and names the key', () => {
  assert.throws(() => render('{{#section x when=typo.key}}a{{/section}}', baseContent), /typo\.key/);
});

test('unclosed or mismatched blocks fail the build', () => {
  assert.throws(() => render('{{#each faq.items}}a', baseContent), /each/);
  assert.throws(() => render('{{#if site.name}}a{{/each}}', baseContent), /each|if/);
  assert.throws(() => render('a{{/if}}', baseContent), /if/);
});

test('the output has no leftover placeholder markers, in default and full states', () => {
  for (const html of [page(), page(withContent((c) => { fullOffer(c); twoTestimonials(c); c.analytics.token = 'abc123'; c.contact.bookingLink = 'https://cal.com/x'; c.contact.email = 'p@example.com'; }))]) {
    assert.ok(!/\{\{|\}\}/.test(html));
    assert.ok(!html.includes('undefined'));
    assert.ok(!html.includes('[object Object]'));
  }
});

test('an empty list renders no items and does not fail', () => {
  const html = render('<ul>{{#each recognise.items}}<li>{{.}}</li>{{/each}}</ul>', withContent((c) => { c.recognise.items = []; }));
  assert.equal(html, '<ul></ul>');
});

test('rendering does not change the content object', () => {
  const c = clone(baseContent);
  render(template, c);
  assert.deepEqual(c, baseContent);
});

// --- page structure ---------------------------------------------------------

// The header (no data-section), then six sections: hero, my story, who this is for, questions, the
// booking strip and the footer (docs/plans/2026-12-18-007-feat-short-blue-white-page-plan.md).
const ORDER = ['hero', 'story', 'recognise', 'faq', 'booking', 'footer'];
const sectionIds = (html) => [...html.matchAll(/data-section="([^"]+)"/g)].map((m) => m[1]);

test('default page has the six sections in order, one h1 (the hero headline), and a sticky header', () => {
  const html = page();
  assert.deepEqual(sectionIds(html), ORDER);
  assert.deepEqual(bands(html).map((b) => b.id), ORDER);
  assert.ok(html.indexOf('<header') < html.indexOf('data-section="hero"'), 'the header comes first');
  assert.ok(!/<header[^>]*data-section/.test(html), 'the header carries no data-section');
  assert.equal(html.split('<h1').length - 1, 1);
  assert.match(sectionOf(html, 'hero'), new RegExp(`<h1 class="hero__title">${baseContent.hero.headline.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h1>`));
  assert.match(html, /<header[^>]*class="[^"]*site-header/);
  assert.match(html, /<html lang="en">/);
});

test('full page keeps the same order: the offer, testimonials and every video add no sections', () => {
  const html = page(withContent((c) => { fullOffer(c); twoTestimonials(c); c.recognise.video = '/video/recognise.mp4'; c.contact.bookingLink = 'https://cal.com/pieter/intro'; c.contact.email = 'p@example.com'; }));
  assert.deepEqual(sectionIds(html), ORDER);
  assert.deepEqual(bands(html).map((b) => b.id), ORDER);
});

test('the sections that were removed are not on the page', () => {
  const html = page();
  for (const id of ['letter', 'statement', 'notfor', 'facts', 'call', 'how', 'timeline', 'closing']) assert.ok(!html.includes(`data-section="${id}"`), `${id} is gone`);
  assert.ok(!/data-carousel|class="cards|class="product/.test(html), 'no card row or carousel markup');
});

// --- bands ------------------------------------------------------------------

// Two colours only: the blue of the opening band (tone) and white. Bands alternate: hero blue, my
// story white, who this is for blue, questions white, booking strip blue, footer white.
const BAND_MAP = {
  hero: 'tone', story: 'white', recognise: 'tone', faq: 'white', booking: 'tone', footer: 'white',
};

test('every section carries the band the page plan gives it, in every combination', () => {
  for (const withOffer of [false, true]) {
    for (const withTestimonials of [false, true]) {
      const list = bands(page(withContent((c) => {
        if (withOffer) fullOffer(c);
        if (withTestimonials) twoTestimonials(c);
      })));
      assert.equal(list.length, ORDER.length);
      for (const { id, band } of list) {
        assert.equal(band, BAND_MAP[id], `offer=${withOffer} testimonials=${withTestimonials}: ${id} is ${band}, mapping says ${BAND_MAP[id]}`);
      }
    }
  }
});

test('the band rhythm is blue and white only, alternating; no black, photo or accent band', () => {
  const seq = bands(page()).map((b) => b.band);
  assert.deepEqual(seq, ['tone', 'white', 'tone', 'white', 'tone', 'white']);
  for (const band of seq) assert.ok(['tone', 'white'].includes(band), `unexpected band ${band}`);
  for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1], 'neighbouring bands differ');
  assert.ok(!/band--(black|media|accent)/.test(page()), 'no black, media or accent band class anywhere on the page');
});

test('band colours are fixed per section: showing the offer or testimonials changes no other band', () => {
  const without = bands(page());
  const withBoth = bands(page(withContent((c) => { fullOffer(c); twoTestimonials(c); })));
  for (const { id, band } of without) assert.equal(withBoth.find((b) => b.id === id).band, band, id);
});

test('the build knows the tone and media bands and still rejects an unknown band', () => {
  assert.match(render('{{#section x band=tone}}<i class="{{band}}"></i>{{/section}}', baseContent), /band--tone/);
  assert.match(render('{{#section x band=media}}<i class="{{band}}"></i>{{/section}}', baseContent), /band--media/);
  assert.throws(() => render('{{#section x band=orange}}a{{/section}}', baseContent), /Unknown band "orange"/);
});

test('{{@nn}} gives at least two digits, so a tenth step reads 10, not 010', () => {
  const c = clone(baseContent);
  c.faq.items = Array.from({ length: 11 }, () => ({ question: 'q', answer: 'a' }));
  assert.equal(render('{{#each faq.items}}{{@nn}} {{/each}}', c), '01 02 03 04 05 06 07 08 09 10 11 ');
  assert.throws(() => render('{{@nn}}', c), /outside/);
});

test('{{#if @last}} and {{#unless @last}} pick out the last item of a list', () => {
  const html = render('{{#each faq.items}}{{#if @last}}[{{@n}}]{{/if}}{{#unless @last}}{{@n}},{{/unless}}{{/each}}', baseContent);
  const n = baseContent.faq.items.length;
  assert.equal(html, `${Array.from({ length: n - 1 }, (_, i) => `${i + 1},`).join('')}[${n}]`);
  assert.throws(() => render('{{#if @last}}x{{/if}}', baseContent), /@last/);
});

// --- links and media --------------------------------------------------------

test('{{list.@i}} reads the same position in another list, and {{#each list from=...}} skips items', () => {
  const c = { a: ['x', 'y', 'z'], b: [{ t: 'one' }, { t: 'two' }, { t: 'three' }, { t: 'four' }], words: ['A', 'B'] };
  assert.equal(render('{{#each words}}{{.}}={{b.@i.t}};{{/each}}', c), 'A=one;B=two;');
  assert.equal(render('{{#each b from=2}}{{t}}{{@n}};{{/each}}', c), 'three1;four2;');
  assert.equal(render('{{#each b from=words}}{{t}};{{/each}}', c), 'three;four;', 'from=<list> starts after that list');
  assert.equal(render('{{#each words}}{{a.@i}}{{/each}}', c), 'xy');
});

test('link and media values that are not https:, mailto: or a relative path fail the build', () => {
  const bad = [
    ['contact', 'bookingLink', 'http://cal.com/x'],
    ['contact', 'tiktok', 'javascript:alert(1)'],
    ['story', 'video', 'ftp://example.com/a.mp4'],
    ['story', 'poster', 'data:image/png;base64,AAAA'],
    ['story', 'image', 'data:image/png;base64,AAAA'],
    ['story', 'captions', '//evil.example/a.vtt'],
    ['story', 'portrait', 'file:///etc/passwd'],
    ['story', 'video', 'http://localhost:4173/video/story.mp4'],
    ['story', 'image', '../secret.jpg'],
    ['hero', 'portrait', '../secret.jpg'],
    ['recognise', 'video', 'http://example.com/recognise.mp4'],
    ['recognise', 'poster', 'data:image/png;base64,AAAA'],
    ['recognise', 'captions', '//evil.example/a.vtt'],
  ];
  for (const [section, key, value] of bad) {
    assert.throws(
      () => render(template, withContent((c) => { c[section][key] = value; })),
      new RegExp(`${section}\\.${key}`),
      `${section}.${key}=${value} should fail`,
    );
  }
});

test('https:, mailto: and relative link and media values are accepted', () => {
  const html = page(withContent((c) => {
    c.contact.bookingLink = 'https://cal.com/pieter/intro';
    c.contact.tiktok = 'https://www.tiktok.com/@pduijst';
    c.story.video = 'https://pub-123.r2.dev/story.mp4';
    c.hero.video = 'https://pub-123.r2.dev/hero-meaning.mp4';
    c.recognise.video = 'https://pub-123.r2.dev/recognise.mp4';
    c.story.image = 'media/site/hero-poster.jpg';
    c.contact.email = 'pieter@example.com';
  }));
  assert.ok(html.includes('https://pub-123.r2.dev/story.mp4'));
  assert.ok(html.includes('https://pub-123.r2.dev/recognise.mp4'));
  assert.ok(html.includes('mailto:pieter@example.com'));
});

test('empty link and media values are allowed', () => {
  assert.doesNotThrow(() => render(template, withContent((c) => { c.story.video = ''; c.recognise.video = ''; c.contact.tiktok = ''; })));
});

test('an invalid email address fails the build', () => {
  assert.throws(() => render(template, withContent((c) => { c.contact.email = 'not an email'; })), /contact\.email/);
});

// --- analytics --------------------------------------------------------------

test('with an empty analytics token the output has no analytics snippet', () => {
  const html = page();
  assert.ok(!html.includes('cloudflareinsights'));
  assert.ok(!html.includes('data-cf-beacon'));
});

test('with a token the page carries the beacon snippet exactly once', () => {
  const html = page(withContent((c) => { c.analytics.token = 'tok123'; }));
  assert.equal(html.split('cloudflareinsights.com/beacon.min.js').length - 1, 1);
  assert.ok(html.includes('tok123'));
});

// --- dist output ------------------------------------------------------------

test('build writes dist/index.html and copies only allowlisted files', () => {
  const root = makeRoot();
  try {
    const res = build({ root, outDir: join(root, 'dist') });
    const files = walk(join(root, 'dist')).sort();
    assert.deepEqual(files, [
      'favicon.svg',
      'fonts/Inter.woff2',
      'fonts/OFL.txt',
      'index.html',
      'media/site/hero-poster.jpg',
      'media/site/hero.vtt',
      'site.js',
      'styles.css',
    ]);
    assert.ok(!files.some((f) => f.endsWith('.mp4')));
    assert.ok(!files.some((f) => f.split('/').some((p) => p.startsWith('.'))));
    assert.ok(Array.isArray(res.warnings));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('build removes stale files from an earlier dist', () => {
  const root = makeRoot();
  try {
    mkdirSync(join(root, 'dist'), { recursive: true });
    writeFileSync(join(root, 'dist/old.mp4'), 'x');
    build({ root, outDir: join(root, 'dist') });
    assert.ok(!existsSync(join(root, 'dist/old.mp4')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('build succeeds with a warning when styles, script, fonts and media/site are absent', () => {
  const root = makeRoot({ withAssets: false });
  try {
    const res = build({ root, outDir: join(root, 'dist') });
    assert.deepEqual(walk(join(root, 'dist')), ['index.html']);
    for (const name of ['styles.css', 'site.js', 'fonts', 'media/site', 'favicon.svg']) {
      assert.ok(res.warnings.some((w) => w.includes(name)), `warning for ${name}`);
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('build fails on invalid content and leaves no half-written page', () => {
  const root = makeRoot();
  try {
    const bad = clone(baseContent);
    bad.contact.bookingLink = 'http://insecure.example';
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(bad));
    assert.throws(() => build({ root, outDir: join(root, 'dist') }), /contact\.bookingLink/);
    assert.ok(!existsSync(join(root, 'dist/index.html')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the real project builds from the real content file', () => {
  const out = mkdtempSync(join(tmpdir(), 'pieter-real-'));
  try {
    build({ root: ROOT, outDir: out });
    assert.ok(existsSync(join(out, 'index.html')));
    assert.ok(!walk(out).some((f) => f.endsWith('.mp4') || f.split('/').some((p) => p.startsWith('.'))));
  } finally { rmSync(out, { recursive: true, force: true }); }
});

// --- fix 1: release mode ----------------------------------------------------

const httpsVideos = (c) => { c.story.video = 'https://video.example/story.mp4'; c.hero.video = 'https://video.example/hero-meaning.mp4'; };

test('release: a video address that is not https: fails and names the key', () => {
  const root = makeRoot();
  try {
    assert.throws(() => build({ root, outDir: join(root, 'dist'), release: true }), (e) => /story\.video/.test(e.message) && /hero\.video/.test(e.message) && /https/.test(e.message));
    assert.ok(!existsSync(join(root, 'dist/index.html')), 'nothing is written when the release check fails');
    // the normal build is unchanged
    assert.doesNotThrow(() => build({ root, outDir: join(root, 'dist') }));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('story video off: no warning about the unused story poster and captions; with it on and the files missing there is one', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { c.story.video = ''; c.story.poster = 'media/site/story-poster.jpg'; c.story.captions = 'media/site/story.vtt'; })));
    const off = build({ root, outDir: join(root, 'dist') });
    assert.ok(!off.warnings.some((w) => /story-poster|story\.vtt/.test(w)), off.warnings.join('\n'));
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { c.story.poster = 'media/site/story-poster.jpg'; c.story.captions = 'media/site/story.vtt'; })));
    const on = build({ root, outDir: join(root, 'dist') });
    assert.ok(on.warnings.some((w) => /story-poster/.test(w)));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('release: an empty story.video is not an error (only a set, non-https value is)', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { httpsVideos(c); c.story.video = ''; })));
    assert.doesNotThrow(() => build({ root, outDir: join(root, 'dist'), release: true }));
    assert.ok(!existsSync(join(root, 'dist/media/site/story-poster.jpg')) && !existsSync(join(root, 'dist/media/site/story.vtt')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('release: a recognise.video that is not https: fails and names the key; https or empty passes', () => {
  const root = makeRoot();
  try {
    const set = (recognise) => writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { httpsVideos(c); c.recognise.video = recognise; })));
    set('/video/recognise.mp4');
    assert.throws(() => build({ root, outDir: join(root, 'dist'), release: true }), (e) => /recognise\.video/.test(e.message) && /https/.test(e.message) && !/story\.video/.test(e.message));
    assert.ok(!existsSync(join(root, 'dist/index.html')), 'nothing is written when the release check fails');
    assert.doesNotThrow(() => build({ root, outDir: join(root, 'dist') }), 'the normal build only checks the address shape');
    set('https://video.example/recognise.mp4');
    assert.doesNotThrow(() => build({ root, outDir: join(root, 'dist'), release: true }));
    set('');
    assert.doesNotThrow(() => build({ root, outDir: join(root, 'dist'), release: true }), 'an empty recognise.video is not an error');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('recognise video off: its captions stay out of dist and raise no warning; with it on they are copied', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'media/site/how-1.jpg'), 'p');
    writeFileSync(join(root, 'media/site/recognise.vtt'), 'WEBVTT');
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { c.recognise.video = ''; c.recognise.image = ''; })));
    const off = build({ root, outDir: join(root, 'dist') });
    assert.ok(!off.warnings.some((w) => /recognise\.vtt/.test(w)), off.warnings.join('\n'));
    assert.deepEqual(walk(join(root, 'dist/media')).sort(), ['site/hero-poster.jpg', 'site/hero.vtt', 'site/how-1.jpg'], 'the still the placeholder shows is shipped, its captions are not');
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { c.recognise.video = '/video/recognise.mp4'; })));
    build({ root, outDir: join(root, 'dist') });
    assert.deepEqual(walk(join(root, 'dist/media')).sort(), ['site/hero-poster.jpg', 'site/hero.vtt', 'site/how-1.jpg', 'site/recognise.vtt']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('story video off: its captions are not copied to dist even when the file exists; the still is', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => { c.story.video = ''; })));
    build({ root, outDir: join(root, 'dist') });
    assert.deepEqual(walk(join(root, 'dist/media')).sort(), ['site/hero-poster.jpg'], 'the still is shipped (hero.vtt exists in the fixture, but nothing references it)');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('release: https video addresses and all assets present build fine', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent(httpsVideos)));
    const res = build({ root, outDir: join(root, 'dist'), release: true });
    assert.ok(existsSync(join(res.outDir, 'index.html')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('release: a missing site.js, styles.css or src/fonts/ fails instead of warning', () => {
  for (const [label, remove] of [['src/site.js', 'src/site.js'], ['src/styles.css', 'src/styles.css'], ['src/fonts', 'src/fonts']]) {
    const root = makeRoot();
    try {
      writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent(httpsVideos)));
      rmSync(join(root, remove), { recursive: true, force: true });
      assert.throws(() => build({ root, outDir: join(root, 'dist'), release: true }), (e) => e.message.includes(label), label);
      assert.doesNotThrow(() => build({ root, outDir: join(root, 'dist') }), `${label}: normal build only warns`);
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
});

// --- fix 5: only referenced media, no comments ------------------------------

test('only media files the page references are copied', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'media/site/portrait-1.jpg'), 'p');
    writeFileSync(join(root, 'media/site/unused.vtt'), 'WEBVTT');
    build({ root, outDir: join(root, 'dist') });
    const media = walk(join(root, 'dist/media')).sort();
    assert.deepEqual(media, ['site/hero-poster.jpg', 'site/hero.vtt']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the real project ships exactly the media its page uses', () => {
  const out = mkdtempSync(join(tmpdir(), 'pieter-media-'));
  try {
    build({ root: ROOT, outDir: out });
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    const used = [...new Set([...html.matchAll(/media\/site\/[^"'\s)]+/g)].map((m) => m[0]))].sort();
    const shipped = walk(out).filter((f) => f.startsWith('media/')).sort();
    assert.deepEqual(shipped, used);
    assert.ok(!shipped.some((f) => /portrait-1\./.test(f)), 'portrait-1 (the same frame as the hero poster) is not shipped');
    assert.ok(!shipped.some((f) => /story-poster|story\.vtt/.test(f)), 'the old story poster and captions (not the page clip) are not shipped');
    const realStory = JSON.parse(readFileSync(join(ROOT, 'content/content.json'), 'utf8')).story;
    if (realStory.video !== '') for (const f of [realStory.poster, realStory.captions].filter(Boolean)) assert.ok(shipped.includes(f), `${f} is shipped while the story video is on`);
    if (baseContent.recognise.video === '') assert.ok(!shipped.some((f) => /recognise\.vtt/.test(f)), 'recognise captions stay out while its video is off');
    // With the hero clip on, its poster takes the portrait's place (the portrait is then only the share image, used once site.url is set).
    const heroPicture = baseContent.hero.video ? baseContent.hero.poster : baseContent.hero.portrait;
    // The story still (story.image) shows only while the story video is off.
    for (const f of [heroPicture, baseContent.recognise.image || baseContent.recognise.poster, ...(realStory.video ? [realStory.poster] : [realStory.image])]) assert.ok(shipped.includes(f), `${f} is shipped`);
    for (const f of ['statement.jpg', 'closing.jpg', 'facts-1.jpg', 'call-wide.jpg', 'videos.jpg']) assert.ok(!shipped.includes(`media/site/${f}`), `${f} (only a removed section used it) is not shipped`);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test('the built page has no HTML comments but keeps conditional content', () => {
  const root = makeRoot();
  try {
    writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent((c) => {
      c.analytics.token = 'tok123'; c.contact.bookingLink = 'https://cal.com/x/y'; c.contact.email = 'a@b.example';
    })));
    build({ root, outDir: join(root, 'dist') });
    const html = readFileSync(join(root, 'dist/index.html'), 'utf8');
    assert.ok(!html.includes('<!--'), 'no comment left');
    assert.match(html, /data-booking-load/);
    assert.match(html, /data-cf-beacon/);
    assert.match(html, /mailto:a@b\.example/);
    assert.match(html, /<h1\b/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// --- fix 8: favicon and share tags ------------------------------------------

test('the page links the favicon and carries share tags; no canonical or image while site.url is empty', () => {
  assert.equal(baseContent.site.url, '');
  const html = page();
  assert.match(html, /<link rel="icon" href="favicon\.svg" type="image\/svg\+xml">/);
  assert.match(html, /<meta property="og:title" content="[^"]+">/);
  assert.match(html, /<meta property="og:description" content="[^"]+">/);
  assert.match(html, /<meta property="og:type" content="website">/);
  assert.match(html, /<meta name="twitter:card" content="summary">/);
  assert.match(html, /<meta name="twitter:title" content="[^"]+">/);
  assert.match(html, /<meta name="twitter:description" content="[^"]+">/);
  assert.ok(!/rel="canonical"/.test(html));
  assert.ok(!/og:image|twitter:image|og:url/.test(html));
});

test('with site.url set the page gets canonical, og:url and absolute image tags', () => {
  const html = page(withContent((c) => { c.site.url = 'https://pieter.example/'; }));
  assert.match(html, /<link rel="canonical" href="https:\/\/pieter\.example\/">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/pieter\.example\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/pieter\.example\/media\/site\/portrait-3\.jpg">/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\/pieter\.example\/media\/site\/portrait-3\.jpg">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
});

test('site.url must be an https address ending in a slash', () => {
  for (const bad of ['http://pieter.example/', 'https://pieter.example', 'pieter.example/']) {
    assert.throws(() => page(withContent((c) => { c.site.url = bad; })), /site\.url/, bad);
  }
});

// --- fix 9: template edge cases ---------------------------------------------

test('the booking strip shows the price only when the whole offer is filled in', () => {
  const booking = (html) => sectionOf(html, 'booking');
  for (const missing of ['price', 'currency', 'sessions', 'period']) {
    const html = page(withContent((c) => { fullOffer(c); c.offer[missing] = ''; }));
    assert.ok(!/booking__price/.test(booking(html)), `${missing} empty: no price in the booking strip`);
  }
  const shown = page(withContent(fullOffer));
  assert.match(booking(shown), new RegExp(`<p class="booking__price"><span class="booking__price-lead">${baseContent.booking.priceLead}</span> EUR 1\\.234</p>`));
});

// --- fix 4: scripts/check-publish.sh ----------------------------------------

const CHECK = join(ROOT, 'scripts/check-publish.sh');
const check = (dir) => spawnSync('sh', [CHECK, dir], { encoding: 'utf8' });
const goodDist = () => {
  const root = makeRoot();
  writeFileSync(join(root, 'content/content.json'), JSON.stringify(withContent(httpsVideos)));
  build({ root, outDir: join(root, 'dist') });
  return { root, dist: join(root, 'dist') };
};

test('check-publish: a normal build with https videos passes and lists the files', () => {
  const { root, dist } = goodDist();
  try {
    const r = check(dist);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /index\.html/);
    assert.match(r.stdout, /favicon\.svg/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('check-publish: files outside the allowlist, dotfiles, env files, source maps and videos fail', () => {
  const bad = {
    'notes.txt': 'x', '.hidden': 'x', '.dev.vars': 'K=1', '.env': 'K=1', '.env.local': 'K=1',
    'site.js.map': '{}', 'video/hero.mp4': 'v', 'media/site/clip.mp4': 'v', 'fonts/stray.exe': 'x',
    'media/site/notes.md': 'x', 'media/site/sub/a.jpg': 'x', 'fonts/.DS_Store': 'x', 'research/a.md': 'x',
  };
  for (const [name, body] of Object.entries(bad)) {
    const { root, dist } = goodDist();
    try {
      mkdirSync(dirname(join(dist, name)), { recursive: true });
      writeFileSync(join(dist, name), body);
      const r = check(dist);
      assert.notEqual(r.status, 0, `${name} should fail`);
      assert.ok((r.stdout + r.stderr).includes(name), `${name} is named in the output`);
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
});

test('check-publish: a video address that is not https: in index.html fails; a missing dist fails', () => {
  const root = makeRoot();
  try {
    build({ root, outDir: join(root, 'dist') }); // local /video/*.mp4 addresses
    const r = check(join(root, 'dist'));
    assert.notEqual(r.status, 0);
    assert.match(r.stdout + r.stderr, /\/video\/hero\.mp4/);
    assert.notEqual(check(join(root, 'nope')).status, 0);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('check-publish: the script calls no Cloudflare command and keeps no command in a variable', () => {
  const src = readFileSync(CHECK, 'utf8');
  assert.ok(!/\b(cf|wrangler|npx)\b/.test(src.replace(/^\s*#.*$/gm, '')), 'no cf, wrangler or npx');
  assert.ok(!/^\s*\$[A-Za-z_{]/m.test(src), 'no line starts with a $VARIABLE command');
});

// --- U9: nothing from the reference site in the output ---------------------

test('U9: dist/ holds no reference orange, font name, site name or reference copy', () => {
  const out = mkdtempSync(join(tmpdir(), 'pieter-ref-'));
  try {
    build({ root: ROOT, outDir: out });
    const text = ['index.html', 'styles.css', 'site.js'].map((f) => readFileSync(join(out, f), 'utf8')).join('\n');
    for (const re of [/ff9700/i, /suisse/i, /tonyrobbins/i, /robbins/i]) assert.doesNotMatch(text, re);
    // Lines of the reference home page that must never be reused (blueprint section 6).
    for (const phrase of ['secret to living is giving', 'extraordinary life', 'Master every area', 'Expert guidance for your path', 'Events that liberate', 'Become unshakeable', 'hunger to increase']) {
      assert.ok(!text.toLowerCase().includes(phrase.toLowerCase()), `reference copy "${phrase}" in dist/`);
    }
    assert.ok(!walk(out).some((f) => /suisse|robbins/i.test(f)), 'no file named after the reference');
  } finally { rmSync(out, { recursive: true, force: true }); }
});

// --- local server -----------------------------------------------------------

function get(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    http.get({ port, path, headers }, (res) => {
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

test('serve: serves dist, supports range requests, serves /video/ and blocks traversal', async () => {
  const root = mkdtempSync(join(tmpdir(), 'pieter-serve-'));
  mkdirSync(join(root, 'dist'), { recursive: true });
  mkdirSync(join(root, 'video'), { recursive: true });
  writeFileSync(join(root, 'dist/index.html'), '<h1>hi</h1>');
  writeFileSync(join(root, 'secret.txt'), 'secret');
  writeFileSync(join(root, 'video/a.mp4'), '0123456789');
  const server = createServer({ distDir: join(root, 'dist'), videoDir: join(root, 'video') });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    const home = await get(port, '/');
    assert.equal(home.status, 200);
    assert.match(home.headers['content-type'], /text\/html/);

    const full = await get(port, '/video/a.mp4');
    assert.equal(full.status, 200);
    assert.equal(full.headers['accept-ranges'], 'bytes');
    assert.equal(full.headers['content-type'], 'video/mp4');

    const part = await get(port, '/video/a.mp4', { Range: 'bytes=2-5' });
    assert.equal(part.status, 206);
    assert.equal(part.headers['content-range'], 'bytes 2-5/10');
    assert.equal(part.body.toString(), '2345');

    const tail = await get(port, '/video/a.mp4', { Range: 'bytes=7-' });
    assert.equal(tail.status, 206);
    assert.equal(tail.body.toString(), '789');

    const bad = await get(port, '/video/a.mp4', { Range: 'bytes=50-60' });
    assert.equal(bad.status, 416);

    assert.equal((await get(port, '/missing.html')).status, 404);
    assert.equal((await get(port, '/..%2Fsecret.txt')).status, 404);
    assert.equal((await get(port, '/video/..%2F..%2Fsecret.txt')).status, 404);
  } finally {
    await new Promise((r) => server.close(r));
    rmSync(root, { recursive: true, force: true });
  }
});
