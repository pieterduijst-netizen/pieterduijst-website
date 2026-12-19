// Design-system tests for src/styles.css and src/fonts/ (unit U2).
// Node built-ins only. The stylesheet is read with a small parser below; it understands plain
// rules, @media/@supports blocks and @font-face, which is all the stylesheet is allowed to use.
//
// Colour conventions the tests rely on (documented at the top of styles.css):
// - Every "surface" (band, header, calendar area) is a rule that declares --bg. There are two
//   colours only, white and the blue of the hero band, and all surfaces declare the same set of
//   surface variables, so nothing silently inherits a pair meant for another colour.
// - Text colours on a surface are the variables whose names start with --fg.
// - A rule that sets a background colour also sets `color`, so the pair can be checked.
//   Only decorative pseudo-elements (::before, ::after) may set a background without a colour.
// - A rule that sets `color` without a background uses var(--fg...), inherit or currentColor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CSS_PATH = join(ROOT, 'src/styles.css');
const FONTS_DIR = join(ROOT, 'src/fonts');

// ------------------------------------------------------------------ parser

function parseDecls(body) {
  const decls = {};
  let depth = 0;
  let cur = '';
  const flush = () => {
    const s = cur.trim();
    cur = '';
    if (!s) return;
    const i = s.indexOf(':');
    if (i === -1) return;
    const prop = s.slice(0, i).trim().toLowerCase();
    const value = s.slice(i + 1).trim();
    decls[prop] = value;
  };
  for (const ch of body) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) flush();
    else cur += ch;
  }
  flush();
  return decls;
}

function parseCss(raw) {
  const src = raw.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  const fontFaces = [];
  const walk = (str, media) => {
    let pos = 0;
    while (pos < str.length) {
      const open = str.indexOf('{', pos);
      if (open === -1) break;
      let prelude = str.slice(pos, open);
      prelude = prelude.slice(prelude.lastIndexOf(';') + 1).trim();
      let depth = 1;
      let j = open + 1;
      while (j < str.length && depth) {
        if (str[j] === '{') depth++;
        else if (str[j] === '}') depth--;
        j++;
      }
      const body = str.slice(open + 1, j - 1);
      if (/^@(media|supports)\b/i.test(prelude)) walk(body, [...media, prelude]);
      else if (/^@font-face\b/i.test(prelude)) fontFaces.push(parseDecls(body));
      else rules.push({ selector: prelude.replace(/\s+/g, ' '), decls: parseDecls(body), media });
      pos = j;
    }
  };
  walk(src, []);
  return { raw, src, rules, fontFaces };
}

let cached;
const css = () => (cached ??= parseCss(readFileSync(CSS_PATH, 'utf8')));

// ------------------------------------------------------------------ colour

const VAR = /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/;

function resolve(value, vars, seen = 0) {
  let v = String(value).replace(/\s*!important\s*$/i, '').trim();
  for (let guard = 0; VAR.test(v); guard++) {
    if (guard > 50) throw new Error(`var() loop in "${value}"`);
    v = v.replace(VAR, (_, name, fallback) => {
      if (name in vars) return vars[name];
      if (fallback !== undefined) return fallback;
      throw new Error(`Undefined custom property ${name} in "${value}"`);
    });
  }
  return v.trim();
}

function parseColour(value) {
  const v = value.trim().toLowerCase();
  if (v === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (v === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (v === 'black') return { r: 0, g: 0, b: 0, a: 1 };
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = v.match(/^rgba?\(([^)]*)\)$/);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const ch = (p) => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p));
    const a = parts[3] === undefined ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    return { r: ch(parts[0]), g: ch(parts[1]), b: ch(parts[2]), a };
  }
  return null;
}

const over = (top, base) => ({
  r: top.r * top.a + base.r * (1 - top.a),
  g: top.g * top.a + base.g * (1 - top.a),
  b: top.b * top.a + base.b * (1 - top.a),
  a: 1,
});

function luminance({ r, g, b }) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE = { r: 255, g: 255, b: 255, a: 1 };
const BLACK = { r: 0, g: 0, b: 0, a: 1 };
const fmt = (c) => `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)}${c.a < 1 ? ` / ${c.a}` : ''})`;
const isWhiteish = (c) => c.r > 240 && c.g > 240 && c.b > 240;

// ------------------------------------------------------------- model helpers

const customProps = (decls) => Object.fromEntries(Object.entries(decls).filter(([k]) => k.startsWith('--')));

function rootVars() {
  const vars = {};
  for (const r of css().rules) {
    if (r.media.length) continue;
    if (r.selector.split(',').some((s) => s.trim() === ':root')) {
      for (const [k, v] of Object.entries(customProps(r.decls))) {
        // Surface variables on :root are part of a surface rule, not global tokens.
        if (!('--bg' in r.decls)) vars[k] = v;
      }
    }
  }
  return vars;
}

function surfaces() {
  return css().rules.filter((r) => '--bg' in r.decls);
}

function surfaceVarNames() {
  return Object.keys(customProps(surfaces()[0]?.decls ?? {}));
}

function surfaceContexts() {
  const root = rootVars();
  return surfaces().map((s) => ({ name: s.selector, vars: { ...root, ...customProps(s.decls) } }));
}

function backgroundValue(decls) {
  const v = decls['background-color'] ?? decls['background'];
  if (v === undefined) return undefined;
  return v;
}

const usesAny = (value, names) => names.some((n) => new RegExp(`var\\(\\s*${n}\\s*[,)]`).test(value));
const isDecorativeSelector = (sel) => sel.split(',').every((s) => /::?(before|after|marker|-webkit-details-marker)\b/.test(s));
const isNonColourBackground = (v) => /^(none|transparent|inherit|initial|unset)$/i.test(v.trim()) || /gradient\(|url\(/i.test(v);

/** Every (rule, context) text/background pair, resolved to colours. */
function textPairs() {
  const names = surfaceVarNames();
  const root = rootVars();
  const contexts = surfaceContexts();
  const pairs = [];
  for (const rule of css().rules) {
    const bgValue = backgroundValue(rule.decls);
    const fgValue = rule.decls.color;
    if (bgValue === undefined || fgValue === undefined) continue;
    if (isNonColourBackground(bgValue)) continue;
    const local = customProps(rule.decls);
    const surfaceDependent = usesAny(bgValue, names) || usesAny(fgValue, names);
    const ctxs = surfaceDependent ? contexts : [{ name: '(no surface)', vars: root }];
    for (const ctx of ctxs) {
      const vars = { ...ctx.vars, ...local };
      const bg = parseColour(resolve(bgValue, vars));
      const fg = parseColour(resolve(fgValue, vars));
      assert.ok(bg, `${rule.selector}: background "${bgValue}" is not a plain colour`);
      assert.ok(fg, `${rule.selector}: color "${fgValue}" is not a plain colour`);
      const bases = bg.a < 1 ? (surfaceDependent ? [parseColour(resolve('var(--bg)', vars))] : [WHITE, BLACK]) : [bg];
      for (const base of bases) {
        const solidBg = bg.a < 1 ? over(bg, base) : bg;
        const solidFg = fg.a < 1 ? over(fg, solidBg) : fg;
        pairs.push({ where: `${rule.selector} [${rule.media.join(' ') || 'all'}] on ${ctx.name}`, bg: solidBg, fg: solidFg, rawFg: fg });
      }
    }
  }
  return pairs;
}

const toPx = (value, vars) => {
  const v = resolve(value, vars);
  const m = v.match(/^(-?[\d.]+)(px|rem)$/);
  if (!m) return NaN;
  return m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
};

// =================================================================== tests

test('stylesheet exists and defines the design tokens', () => {
  assert.ok(existsSync(CSS_PATH), 'src/styles.css is missing');
  const root = rootVars();
  for (const name of [
    '--color-black', '--color-white', '--color-tone',
    '--font-body', '--font-display', '--font-mono',
    '--fs-display', '--fs-h2', '--fs-body', '--fs-small', '--fs-label',
    '--space-section', '--gutter', '--radius-media', '--radius-pill', '--container', '--header-h',
  ]) {
    assert.ok(name in root, `token ${name} is not defined on :root`);
  }
  // The light blue sampled from the fleece in his portrait (the hero band), the only colour besides white.
  assert.deepEqual(parseColour(resolve('var(--color-tone)', root)), parseColour('#a4c6ee'));
  assert.ok(!('--color-accent' in root), 'the accent colour is gone');
});

test('the reference site\'s orange (#ff9700) and its paid font name appear nowhere in the stylesheet', () => {
  const { raw } = css();
  assert.doesNotMatch(raw, /ff9700/i);
  assert.doesNotMatch(raw, /suisse/i);
  assert.doesNotMatch(raw, /tony\s*robbins/i);
});

test('there are two surfaces only, white and the blue of the hero band, and no black, photo, accent or card surface', () => {
  const list = surfaces();
  const selectors = list.flatMap((s) => s.selector.split(',').map((x) => x.trim()));
  for (const needed of ['.band--white', '.band--tone', '.site-header', '.booking__calendar', ':root']) {
    assert.ok(selectors.includes(needed), `no surface rule for ${needed}`);
  }
  assert.deepEqual(selectors.sort(), ['.band--tone', '.band--white', '.booking__calendar', '.site-header', ':root'], 'exactly these surface selectors');
  const colourOf = (s) => fmt(parseColour(resolve('var(--bg)', { ...rootVars(), ...customProps(s.decls) })));
  const white = colourOf(list.find((s) => s.selector.includes('.band--white')));
  const tone = colourOf(list.find((s) => s.selector.includes('.band--tone')));
  assert.equal(white, 'rgb(255,255,255)');
  assert.equal(tone, 'rgb(164,198,238)');
  for (const s of list) assert.ok([white, tone].includes(colourOf(s)), `surface "${s.selector}" is neither white nor the blue`);
  for (const sel of ['.band--black', '.band--accent', '.band--media', '.tile--accent', '.card--light', '.card--dark']) {
    assert.ok(!css().rules.some((r) => r.selector.split(',').map((x) => x.trim()).includes(sel)), `${sel} is dead and was removed`);
  }
  // The header, the white bands and the page itself share the white surface.
  const whiteRule = list.find((s) => s.selector.includes('.band--white'));
  for (const sel of [':root', '.site-header', '.booking__calendar']) assert.ok(whiteRule.selector.split(',').map((x) => x.trim()).includes(sel), `${sel} is on the white surface`);
});

test('every surface declares the same surface variables, with opaque backgrounds', () => {
  const list = surfaces();
  const names = surfaceVarNames().sort();
  assert.ok(names.includes('--fg') && names.includes('--focus'), 'surfaces must declare --fg and --focus');
  for (const s of list) {
    assert.deepEqual(Object.keys(customProps(s.decls)).sort(), names, `surface "${s.selector}" declares a different set of surface variables`);
  }
  for (const ctx of surfaceContexts()) {
    const bg = parseColour(resolve('var(--bg)', ctx.vars));
    assert.ok(bg && bg.a === 1, `surface ${ctx.name}: --bg must be an opaque colour`);
  }
});

test('every text colour on every surface meets WCAG AA (4.5:1), computed from the tokens', () => {
  const failures = [];
  for (const ctx of surfaceContexts()) {
    const bg = parseColour(resolve('var(--bg)', ctx.vars));
    for (const name of Object.keys(ctx.vars).filter((k) => k.startsWith('--fg'))) {
      const raw = parseColour(resolve(`var(${name})`, ctx.vars));
      assert.ok(raw, `${ctx.name}: ${name} is not a plain colour`);
      const ratio = contrast(raw.a < 1 ? over(raw, bg) : raw, bg);
      if (ratio < 4.5) failures.push(`${ctx.name}: ${name} ${fmt(raw)} on ${fmt(bg)} = ${ratio.toFixed(2)}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('every rule that sets both text and background colours meets WCAG AA (4.5:1)', () => {
  const pairs = textPairs();
  assert.ok(pairs.length >= 8, `expected the buttons and surfaces to give at least 8 checked pairs, got ${pairs.length}`);
  const failures = pairs
    .map((p) => ({ ...p, ratio: contrast(p.fg, p.bg) }))
    .filter((p) => p.ratio < 4.5)
    .map((p) => `${p.where}: ${fmt(p.fg)} on ${fmt(p.bg)} = ${p.ratio.toFixed(2)}`);
  assert.deepEqual(failures, []);
});

test('text colours come from surface variables, and backgrounds always come with a text colour', () => {
  const problems = [];
  for (const rule of css().rules) {
    const bg = backgroundValue(rule.decls);
    const fg = rule.decls.color;
    if (fg !== undefined && bg === undefined) {
      const ok = /^(inherit|currentcolor)$/i.test(fg) || /^var\(\s*--fg[\w-]*\s*\)$/.test(fg);
      if (!ok) problems.push(`${rule.selector}: color "${fg}" without a background must be var(--fg...), inherit or currentColor`);
    }
    if (bg !== undefined && fg === undefined && !isNonColourBackground(bg) && !isDecorativeSelector(rule.selector)) {
      problems.push(`${rule.selector}: sets background "${bg}" without a text colour`);
    }
  }
  assert.deepEqual(problems, []);
});

test('no background is black or the old accent outside buttons, the video picture and its play pill', () => {
  // Black text and buttons are allowed on both colours; a black or accent BACKGROUND is only for a
  // button, the dark layer on a video picture and the play pill (KTD3, KTD4).
  const allowed = /^(\.button(\b|:|--)|\.media-panel)/;
  const problems = [];
  for (const rule of css().rules) {
    const bg = backgroundValue(rule.decls);
    if (bg === undefined || isNonColourBackground(bg) || '--bg' in rule.decls) continue;
    let value;
    try { value = parseColour(resolve(bg, rootVars())); } catch { continue; }
    if (!value || value.a < 1) continue;
    const dark = value.r < 90 && value.g < 90 && value.b < 90;
    const accentLike = Math.abs(value.r - 179) < 3 && Math.abs(value.g - 132) < 3 && Math.abs(value.b - 110) < 3;
    if (accentLike) problems.push(`${rule.selector}: accent background`);
    if (dark && !rule.selector.split(',').every((sel) => allowed.test(sel.trim()))) problems.push(`${rule.selector}: black background outside a button, video or pill`);
  }
  assert.deepEqual(problems, []);
  assert.doesNotMatch(css().raw, /--color-accent|b3846e/i, 'no accent colour anywhere');
});

test('secondary text is at least 60 percent opaque (footer small text included)', () => {
  const problems = [];
  for (const ctx of surfaceContexts()) {
    for (const name of Object.keys(ctx.vars).filter((k) => k.startsWith('--fg'))) {
      const c = parseColour(resolve(`var(${name})`, ctx.vars));
      if (c.a < 0.6) problems.push(`${ctx.name}: ${name} alpha ${c.a}`);
    }
  }
  for (const rule of css().rules) {
    const o = rule.decls.opacity;
    if (o !== undefined && parseFloat(o) !== 0 && parseFloat(o) < 0.6) problems.push(`${rule.selector}: opacity ${o}`);
  }
  assert.deepEqual(problems, []);
});

test('the stylesheet loads no external resources and no font service', () => {
  const { raw, src } = css();
  assert.doesNotMatch(raw, /@import/i, 'no @import');
  assert.doesNotMatch(raw, /https?:|\/\/[a-z0-9-]+\./i, 'no absolute or protocol-relative URL anywhere in the stylesheet');
  assert.doesNotMatch(raw, /googleapis|gstatic|typekit|fonts\.com|bunny\.net|fontawesome|adobe/i, 'no font service');
  const urls = [...src.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
  for (const u of urls) {
    assert.match(u, /^fonts\/[\w.-]+\.(woff2|woff)$/, `url(${u}) must point into fonts/`);
    assert.ok(existsSync(join(FONTS_DIR, u.slice('fonts/'.length))), `url(${u}) has no file in src/fonts/`);
  }
});

test('fonts are self-hosted woff2 with swap, fallbacks and a licence file each', () => {
  const { fontFaces, rules } = css();
  const families = new Set(fontFaces.map((f) => f['font-family']?.replace(/['"]/g, '')));
  for (const fam of ['Inter', 'Inter Tight', 'IBM Plex Mono']) assert.ok(families.has(fam), `@font-face for ${fam} missing`);
  for (const f of fontFaces) {
    assert.equal(f['font-display'], 'swap', `${f['font-family']}: font-display must be swap`);
    assert.match(f.src ?? '', /^url\(['"]?fonts\/[\w.-]+\.woff2['"]?\)\s*format\(['"]woff2['"]\)$/, `${f['font-family']}: src must be one local woff2`);
  }
  const root = rootVars();
  for (const token of ['--font-body', '--font-display', '--font-mono']) {
    const stack = resolve(`var(${token})`, root);
    assert.match(stack, /,\s*(sans-serif|monospace)\s*$/, `${token} must end in a generic fallback`);
    assert.ok(stack.split(',').length >= 3, `${token} must list system fallbacks before the generic family`);
  }
  for (const rule of rules) {
    const ff = rule.decls['font-family'];
    if (ff !== undefined) assert.match(ff, /^(var\(--font-[\w-]+\)|inherit)$/, `${rule.selector}: font-family must use a font token`);
  }
  const files = readdirSync(FONTS_DIR);
  const fontFiles = files.filter((f) => ['.woff2', '.woff', '.ttf', '.otf'].includes(extname(f)));
  assert.ok(fontFiles.length >= 3);
  let total = 0;
  for (const f of fontFiles) {
    assert.equal(extname(f), '.woff2', `${f}: only woff2 files are shipped`);
    assert.ok(fontFaces.some((ff) => ff.src.includes(`fonts/${f}`)), `${f} is not used by any @font-face`);
    const family = f.split('-')[0];
    assert.ok(files.some((l) => /^(OFL|LICEN[SC]E)/i.test(l) && l.replace(/\.txt$/, '').endsWith(`-${family}`)), `${f}: no licence file named *-${family}.txt`);
    total += statSync(join(FONTS_DIR, f)).size;
  }
  assert.ok(total < 250_000, `font files total ${total} bytes; keep under 250 kB`);
  for (const l of files.filter((x) => /^(OFL|LICEN[SC]E)/i.test(x))) {
    assert.match(readFileSync(join(FONTS_DIR, l), 'utf8'), /SIL Open Font License/, `${l} is not the OFL text`);
  }
});

test('buttons, links and summaries have a visible focus style', () => {
  const focusRules = css().rules.filter((r) => r.selector.includes(':focus-visible'));
  const selectors = focusRules.flatMap((r) => r.selector.split(',').map((s) => s.trim()));
  for (const target of ['a', 'button', 'summary', '.button']) {
    const covered = focusRules.some((r) =>
      r.selector.split(',').map((s) => s.trim()).includes(`${target}:focus-visible`) &&
      /\d/.test(r.decls.outline ?? r.decls['outline-width'] ?? '')
    );
    assert.ok(covered, `no :focus-visible outline for ${target} (have: ${selectors.join(' | ')})`);
  }
  for (const r of focusRules) {
    const outline = r.decls.outline;
    if (outline === undefined) continue;
    const width = outline.match(/([\d.]+)(px|rem)/);
    assert.ok(width, `${r.selector}: outline needs a width`);
    const px = width[2] === 'rem' ? parseFloat(width[1]) * 16 : parseFloat(width[1]);
    assert.ok(px >= 2, `${r.selector}: outline must be at least 2px`);
    assert.doesNotMatch(outline, /\bnone\b|\bhidden\b/, `${r.selector}: outline style must be visible`);
  }
  // The focus colour is checked against every surface (3:1 for non-text).
  for (const ctx of surfaceContexts()) {
    const bg = parseColour(resolve('var(--bg)', ctx.vars));
    const focus = parseColour(resolve('var(--focus)', ctx.vars));
    assert.ok(contrast(focus, bg) >= 3, `${ctx.name}: focus colour ${fmt(focus)} on ${fmt(bg)} is below 3:1`);
  }
  for (const rule of css().rules) {
    const o = rule.decls.outline ?? rule.decls['outline-style'];
    if (o !== undefined) assert.doesNotMatch(o, /^(none|0)$/, `${rule.selector}: outline removed`);
  }
});

test('reduced motion: no smooth scrolling or transitions', () => {
  const { rules } = css();
  for (const r of rules) {
    if (/smooth/.test(r.decls['scroll-behavior'] ?? '')) {
      assert.ok(r.media.some((m) => /prefers-reduced-motion:\s*no-preference/.test(m)), `${r.selector}: smooth scrolling outside a no-preference block`);
    }
  }
  const reduce = rules.filter((r) => r.media.some((m) => /prefers-reduced-motion:\s*reduce/.test(m)));
  const all = reduce.find((r) => r.selector.split(',').map((s) => s.trim()).includes('*'));
  assert.ok(all, 'a prefers-reduced-motion: reduce block must reset * ');
  assert.match(all.decls.transition ?? all.decls['transition-duration'] ?? '', /^(none|0s?|0\.01ms)\s*!important$/);
  assert.match(all.decls.animation ?? all.decls['animation-duration'] ?? '', /^(none|0s?|0\.01ms)\s*!important$/);
  assert.match(all.decls['scroll-behavior'] ?? '', /^auto\s*!important$/);
});

test('tap targets are at least 44px high', () => {
  const root = rootVars();
  for (const sel of ['.button', '.faq-item > summary', '.media-panel__play', '.footer-links a']) {
    const rule = css().rules.find((r) => r.media.length === 0 && r.selector.split(',').map((s) => s.trim()).includes(sel) && r.decls['min-height']);
    assert.ok(rule, `${sel} has no min-height`);
    const px = toPx(rule.decls['min-height'], root);
    assert.ok(px >= 44, `${sel}: min-height ${rule.decls['min-height']} is below 44px`);
  }
});

test('anchored sections clear the sticky header', () => {
  const root = rootVars();
  const header = css().rules.find((r) => r.selector === '.site-header' && r.decls.position);
  assert.ok(header, '.site-header rule with position missing');
  assert.equal(header.decls.position, 'sticky');
  assert.equal(header.decls.height ?? header.decls['min-height'], 'var(--header-h)');
  const anchor = css().rules.find((r) => r.selector.split(',').map((s) => s.trim()).includes('[id]') && r.decls['scroll-margin-top']);
  assert.ok(anchor, 'no [id] rule with scroll-margin-top');
  assert.equal(anchor.decls['scroll-margin-top'], 'var(--header-h)');
  assert.ok(toPx('var(--header-h)', root) >= 56);
});

// The hero (plan KTD5, KTD6, Revision 2): the hero is the first screen and nothing else, the portrait and
// the words. From 1024px they sit in two zones in one row as tall as the first screen under the header.
// Under 1024px the column is centred and the portrait is a band on top. There is no clip row.
const sel = (r) => r.selector.split(',').map((x) => x.trim());
const AT_1024 = (m) => /^@media \(min-width:\s*1024px\)$/.test(m);

test('hero under 1024px: a centred column with the portrait shown on top, and no clip rules', () => {
  const rules = css().rules;
  const hero = rules.find((r) => r.selector === '.hero' && r.media.length === 0);
  assert.equal(hero?.decls.display, 'flex');
  assert.equal(hero.decls['flex-direction'], 'column');
  assert.equal(hero.decls['align-items'], 'center');
  assert.equal(hero.decls['text-align'], 'center');
  assert.ok(!('height' in hero.decls) && !('max-height' in hero.decls), 'no height cap under 1024px');
  const portrait = rules.find((r) => r.selector === '.hero__portrait' && r.media.length === 0);
  assert.ok(portrait, 'a base portrait rule');
  assert.notEqual(portrait.decls.display, 'none', 'the portrait is shown under 1024px');
  assert.ok(!rules.some((r) => r.selector === '.hero__portrait' && r.decls.display === 'none'), 'the portrait is never hidden');
  assert.match(portrait.decls.height, /svh/, 'the portrait band is sized by the screen height, so the words fit on a phone first screen');
  assert.match(portrait.decls['mask-image'], /linear-gradient/, 'it fades into the blue');
  assert.ok(!rules.some((r) => sel(r).some((x) => /\.hero__(clip|still)/.test(x))), 'no hero clip or still rules');
});

test('hero from 1024px: one row, exactly the screen under the header, portrait and words in two zones', () => {
  const rules = css().rules;
  const hero = rules.find((r) => r.selector === '.hero' && r.media.some(AT_1024));
  assert.ok(hero, 'a .hero rule from 1024px');
  assert.equal(hero.decls.display, 'grid');
  assert.match(hero.decls['grid-template-columns'], /^minmax\(0, 1fr\) minmax\(0, [\d.]+fr\)$/, 'two zones: portrait, text');
  // One row, as tall as the screen under the header, and nothing under it.
  const rows = rules.filter((r) => r.selector === '.hero' && r.media.some(AT_1024)).map((r) => r.decls['grid-template-rows']);
  assert.ok(rows.every((h) => /^clamp\(34rem, calc\(100s?vh - var\(--header-h\)\), 62rem\)$/.test(h)), `the one row is the screen under the header: ${rows}`);
  assert.match(hero.decls['grid-template-rows'], /100svh - var\(--header-h\)/, 'small-viewport height, so phone toolbars do not push it down');
  assert.equal(hero.decls.padding, '0', 'no space under the row: the hero is exactly the first screen');
  assert.ok(!('height' in hero.decls) && !('overflow' in hero.decls));
  const noJs = rules.find((r) => r.selector === '.no-js .hero');
  assert.match(noJs?.decls['grid-template-rows'] ?? '', /^clamp\(34rem, calc\(100s?vh - var\(--header-h\) - var\(--links-row\)\), 62rem\)$/, 'without scripts the row is shorter by the link row');
  const portrait = rules.find((r) => r.selector === '.hero__portrait' && r.media.some(AT_1024));
  assert.equal(portrait?.decls['align-self'], 'stretch', 'the portrait fills the row');
  assert.match(portrait.decls['mask-image'], /linear-gradient/, 'it fades into the blue');
  const text = rules.find((r) => r.selector === '.hero__text' && r.media.some(AT_1024));
  assert.equal(text?.decls['grid-column'], '2');
  const title = rules.find((r) => r.selector === '.hero__title' && r.media.some(AT_1024) && /svh/.test(r.decls['font-size']));
  assert.ok(title, 'the headline scales with the height of the screen too, so 1280 x 720 fits');
  const base = rules.find((r) => r.selector === '.hero__text' && r.media.length === 0);
  assert.ok(!('position' in base.decls));
  assert.ok(!rules.some((r) => /\.hero__(bg|panel|card|row)\b/.test(r.selector)), 'no rules left for the old hero');
});

test('the phone play button has a two-colour focus ring that shows on light and dark', () => {
  const rule = css().rules.find((r) => r.selector === '.media-panel__play:focus-visible');
  assert.ok(rule, '.media-panel__play:focus-visible rule');
  const vars = rootVars();
  const ring = parseColour(resolve(rule.decls.outline.replace(/^.*solid\s+/, ''), vars));
  const shadow = parseColour(resolve(rule.decls['box-shadow'].replace(/^.*px\s+/, ''), vars));
  assert.ok(ring && shadow, 'outline and shadow are plain colours');
  const shadowPx = parseFloat(rule.decls['box-shadow'].match(/([\d.]+)px\s+[^\d]*$/)[1]);
  const outerEdge = parseFloat(rule.decls['outline-offset']) + parseFloat(rule.decls.outline);
  assert.ok(shadowPx > outerEdge, 'the shadow reaches past the outline, so both colours show');
  assert.ok(contrast(ring, shadow) >= 3, 'ring and edge contrast with each other');
  // On any background one of the two colours stands out at 3:1 or more.
  for (const bg of [WHITE, BLACK, parseColour('#dadbdf'), parseColour('#7f7f7f')]) {
    assert.ok(Math.max(contrast(ring, bg), contrast(shadow, bg)) >= 3, `ring on ${fmt(bg)}`);
  }
});

test('form fields set their own background and text colour, declare no surface, and meet contrast and focus rules on the blue band', () => {
  const rules = css().rules;
  const field = rules.find((r) => r.selector.split(',').map((x) => x.trim()).includes('.form__field input'));
  assert.ok(field, 'a rule for the form fields');
  assert.ok(!('--bg' in field.decls), 'form fields do not declare --bg (that would make them a surface)');
  assert.ok(backgroundValue(field.decls) && field.decls.color, 'fields set background and color directly');
  const root = rootVars();
  const bg = parseColour(resolve(backgroundValue(field.decls), root));
  const fg = parseColour(resolve(field.decls.color, root));
  assert.deepEqual(fmt(bg), 'rgb(255,255,255)', 'white fields');
  assert.ok(contrast(fg, bg) >= 4.5, 'field text on the field background');
  // The white field sits on the blue band: its border and the focus ring still read against it (3:1).
  const tone = parseColour(resolve('var(--color-tone)', root));
  assert.ok(contrast(parseColour('#000000'), tone) >= 4.5, 'black error and label text on the blue band');
  const border = parseColour(field.decls.border.match(/rgba?\([^)]*\)/)[0]);
  assert.ok(contrast(over(border, tone), tone) >= 3 || contrast(over(border, bg), bg) >= 3, 'the field edge is visible against the band');
  // Focus: a visible outline of at least 2px on inputs and textareas.
  for (const target of ['input:focus-visible', 'textarea:focus-visible']) {
    const r = rules.find((x) => x.selector.split(',').map((s) => s.trim()).includes(target) && /\d/.test(x.decls.outline ?? ''));
    assert.ok(r, `${target} has an outline`);
  }
  // Errors take no colour of their own, so no new colour came in; one column and no fixed width over the screen.
  const error = rules.find((r) => r.selector === '.form__error');
  assert.ok(error && !error.decls.color && !backgroundValue(error.decls), 'errors use the surface text colour');
  const form = rules.find((r) => r.selector === '.form');
  assert.match(form.decls.width, /100%/);
  assert.ok(!/grid-template-columns/.test(JSON.stringify(form.decls)), 'the form is one column');
  assert.ok(toPx(rules.find((r) => r.selector === '.form__field textarea').decls['min-height'], root) >= 44);
  assert.ok(toPx(field.decls['min-height'], root) >= 44, 'fields are at least 44px high');
  // The "exactly these surface selectors" rule still holds.
  assert.ok(!surfaces().some((s) => /form/.test(s.selector)), 'no form selector is a surface');
});
