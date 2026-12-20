// Dependency-free static build: content/content.json + src/template.html -> dist/
//
// Template syntax (see also the report that came with unit U1):
//   {{key.path}}                      escaped text value; build fails if the key has no value
//   {{.}}                             the current item inside {{#each}} (for lists of strings)
//   {{field}}                         a field of the current item inside {{#each}} (falls back to the root)
//   {{@n}}                            1-based position inside {{#each}}
//   {{@nn}}                           the same, at least two digits: 01 ... 09, 10, 11 (step numbers)
//   {{#if @last}} / {{#unless @last}}  true for the last item inside {{#each}} (for a featured item)
//   {{list.path.@i}}                  inside {{#each}}: the item of another list at the same position
//                                     (0-based), e.g. the big word that belongs to a story paragraph;
//                                     {{list.path.@i.field}} for a field of that item
//   {{#each list.path from=N}}        start at item N (0-based); from=other.list starts after as many
//                                     items as that other list has. @n and @last count from there.
//   {{#each list.path}}...{{/each}}   repeat once per item; an empty list renders nothing
//   {{#if key}}...{{/if}}             render only when the value is not empty
//   {{#unless key}}...{{/unless}}     render only when the value is empty
//   {{#section id when=a.b,c.d band=black}}...{{/section}}
//                                     a page band. Dropped when any `when` key is empty (empty
//                                     string or empty list; a key that does not exist is an error). `band=` fixes the colour
//                                     (black, white, accent, tone or media); without it the band alternates
//                                     black/white by position among the sections that remain.
//                                     Inside, {{band}} renders the class name, e.g. band--white.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, lstatSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve, relative, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------- escaping

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

// -------------------------------------------------------------- validation

const LINK_KEY = /(link|url|src|poster|captions?|video|image|portrait|tiktok|href)s?$/i;
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/** True for '', https: URLs, mailto: URLs and relative paths. */
export function isSafeLink(value) {
  const v = String(value).trim();
  if (v === '') return true;
  if (/[\u0000-\u001f\\]/.test(v)) return false;
  if (/^https:\/\//i.test(v)) {
    try { return new URL(v).hostname !== ''; } catch { return false; }
  }
  if (/^mailto:[^\s]+$/i.test(v)) return true;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return false; // any other scheme
  if (v.startsWith('//')) return false; // protocol-relative
  if (v.split('/').includes('..')) return false;
  return true;
}

/** Throws one Error listing every bad link/media/email value, by key path. */
export function validateContent(content) {
  const problems = [];
  const walk = (node, path, key) => {
    if (typeof node === 'string') {
      if (key !== null && LINK_KEY.test(key) && !isSafeLink(node)) {
        problems.push(`${path}: "${node}" must be https:, mailto: or a relative path`);
      }
      if (key === 'email' && node.trim() !== '' && !EMAIL.test(node.trim())) {
        problems.push(`${path}: "${node}" is not a valid email address`);
      }
    } else if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${path}[${i}]`, key));
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        if (k.startsWith('_')) continue;
        walk(v, path ? `${path}.${k}` : k, k);
      }
    }
  };
  walk(content, '', null);
  const siteUrl = content && content.site && content.site.url;
  if (typeof siteUrl === 'string' && siteUrl.trim() !== '' && !/^https:\/\/[^\s/]+\/\S*$/i.test(siteUrl.trim())) {
    problems.push(`site.url: "${siteUrl}" must be an https address ending in a slash, for example https://example.com/`);
  }
  if (problems.length) throw new Error(`Invalid content:\n  ${problems.join('\n  ')}`);
}

// ------------------------------------------------------------------ parser

const BANDS = ['black', 'white', 'accent', 'tone', 'media'];
const TAG = /\{\{\s*([#\/]?)\s*([^{}]*?)\s*\}\}/g;
const BLOCKS = new Set(['section', 'each', 'if', 'unless']);

function parse(template) {
  const root = { kind: 'root', children: [] };
  const stack = [root];
  let last = 0;
  const top = () => stack[stack.length - 1];
  for (const m of template.matchAll(TAG)) {
    if (m.index > last) top().children.push({ kind: 'text', text: template.slice(last, m.index) });
    last = m.index + m[0].length;
    const [, sigil, body] = m;
    if (sigil === '#') {
      const [name, ...args] = body.split(/\s+/);
      if (!BLOCKS.has(name)) throw new Error(`Unknown block "{{#${body}}}"`);
      if (name === 'section' && stack.some((n) => n.kind === 'section')) {
        throw new Error(`Section blocks cannot be nested: "{{#${body}}}"`);
      }
      const node = { kind: name, args, children: [], source: body };
      top().children.push(node);
      stack.push(node);
    } else if (sigil === '/') {
      const open = top();
      if (open.kind === 'root') throw new Error(`Closing tag "{{/${body}}}" has no opening tag`);
      if (open.kind !== body) throw new Error(`Closing tag "{{/${body}}}" does not match open "{{#${open.source}}}"`);
      stack.pop();
    } else {
      if (body === '') throw new Error('Empty placeholder "{{}}"');
      top().children.push({ kind: 'var', path: body });
    }
  }
  if (last < template.length) top().children.push({ kind: 'text', text: template.slice(last) });
  if (stack.length > 1) throw new Error(`Block "{{#${top().source}}}" is never closed with "{{/${top().kind}}}"`);
  return root.children;
}

// ---------------------------------------------------------------- renderer

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isEmpty = (v) =>
  v === undefined || v === null || v === false || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

function lookup(path, frames) {
  if (path === '.') {
    for (let i = frames.length - 1; i >= 0; i--) if ('item' in frames[i]) return frames[i].item;
    throw new Error('Placeholder "{{.}}" used outside {{#each}}');
  }
  if (path === '@n') {
    for (let i = frames.length - 1; i >= 0; i--) if ('n' in frames[i]) return frames[i].n;
    throw new Error('Placeholder "{{@n}}" used outside {{#each}}');
  }
  if (path === '@nn') {
    for (let i = frames.length - 1; i >= 0; i--) if ('n' in frames[i]) return String(frames[i].n).padStart(2, '0');
    throw new Error('Placeholder "{{@nn}}" used outside {{#each}}');
  }
  if (path === '@last') {
    for (let i = frames.length - 1; i >= 0; i--) if ('last' in frames[i]) return frames[i].last;
    throw new Error('"@last" used outside {{#each}}');
  }
  if (/(^|\.)@i(\.|$)/.test(path)) {
    let index;
    for (let i = frames.length - 1; i >= 0; i--) if ('idx' in frames[i]) { index = frames[i].idx; break; }
    if (index === undefined) throw new Error(`"@i" in "${path}" used outside {{#each}}`);
    path = path.split('.').map((seg) => (seg === '@i' ? String(index) : seg)).join('.');
  }
  const [first, ...rest] = path.split('.');
  for (let i = frames.length - 1; i >= 0; i--) {
    const vars = frames[i].vars;
    if (isObject(vars) && Object.hasOwn(vars, first) && vars[first] !== undefined) {
      let value = vars[first];
      for (const seg of rest) {
        if (Array.isArray(value) && /^\d+$/.test(seg) && Number(seg) < value.length) { value = value[Number(seg)]; continue; }
        if (!isObject(value) || !Object.hasOwn(value, seg)) { value = undefined; break; }
        value = value[seg];
      }
      if (value !== undefined && value !== null) return value;
      break;
    }
  }
  throw new Error(`Missing content value for placeholder "${path}"`);
}

function renderNodes(nodes, frames, state) {
  let out = '';
  for (const node of nodes) {
    switch (node.kind) {
      case 'text':
        out += node.text;
        break;
      case 'var': {
        const v = lookup(node.path, frames);
        if (typeof v === 'object') throw new Error(`Placeholder "${node.path}" is a list or group, not text`);
        out += escapeHtml(v);
        break;
      }
      case 'if':
      case 'unless': {
        const [path] = node.args;
        if (!path) throw new Error(`{{#${node.kind}}} needs a key`);
        if (isEmpty(lookup(path, frames)) === (node.kind === 'unless')) out += renderNodes(node.children, frames, state);
        break;
      }
      case 'each': {
        const [path, ...opts] = node.args;
        if (!path) throw new Error('{{#each}} needs a key');
        const list = lookup(path, frames);
        if (!Array.isArray(list)) throw new Error(`"${path}" is not a list, so it cannot be used with {{#each}}`);
        let from = 0;
        for (const o of opts) {
          const m = o.match(/^from=(.+)$/);
          if (!m) throw new Error(`Bad each option "${o}" in "{{#${node.source}}}"`);
          if (/^\d+$/.test(m[1])) from = Number(m[1]);
          else {
            const other = lookup(m[1], frames);
            if (!Array.isArray(other)) throw new Error(`each option "${o}": "${m[1]}" is not a list`);
            from = other.length;
          }
        }
        list.slice(from).forEach((item, j, part) => {
          const i = from + j;
          const frame = { item, n: j + 1, idx: i, last: j === part.length - 1 };
          if (isObject(item)) frame.vars = item;
          out += renderNodes(node.children, [...frames, frame], state);
        });
        break;
      }
      case 'section': {
        const [id, ...rest] = node.args;
        if (!id) throw new Error('{{#section}} needs an id');
        const opts = {};
        for (const a of rest) {
          const eq = a.indexOf('=');
          if (eq < 1) throw new Error(`Bad section option "${a}" in "{{#${node.source}}}"`);
          opts[a.slice(0, eq)] = a.slice(eq + 1);
        }
        const when = opts.when ? opts.when.split(',').filter(Boolean) : [];
        if (when.some((p) => isEmpty(lookup(p, frames)))) break; // dropped: takes no band
        let band = opts.band;
        if (band === undefined) band = state.prev === 'black' ? 'white' : 'black';
        else if (!BANDS.includes(band)) throw new Error(`Unknown band "${band}" in "{{#${node.source}}}"`);
        state.prev = band;
        out += renderNodes(node.children, [...frames, { vars: { band: `band--${band}`, sectionId: id } }], state);
        break;
      }
    }
  }
  return out;
}

/** Fill a template with content. Pure: no file access, does not change `content`. */
export function render(template, content) {
  validateContent(content);
  const html = renderNodes(parse(template), [{ vars: content }], { prev: 'black' });
  const left = html.match(/\{\{|\}\}/);
  if (left) {
    const at = html.slice(Math.max(0, left.index - 30), left.index + 30).replace(/\s+/g, ' ');
    throw new Error(`Leftover placeholder marker in output near: "${at}"`);
  }
  return html;
}

// --------------------------------------------------------------- the build

const FONT_EXT = new Set(['.woff2', '.woff', '.ttf', '.otf']);
const FONT_LICENCE = /^(OFL|LICEN[SC]E|COPYING|AUTHORS)[^/]*$/i;
const MEDIA_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.vtt']);

/** Copy files from `src` to `dest` when `allow(name)` says so. Returns copied count. */
function copyAllowed(src, dest, allow, warnings, label, rel = '') {
  let count = 0;
  for (const name of readdirSync(src).sort()) {
    if (name.startsWith('.')) continue; // dotfiles never ship
    const from = join(src, name);
    const st = lstatSync(from);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) {
      count += copyAllowed(from, join(dest, name), allow, warnings, `${label}/${name}`, `${rel}${name}/`);
    } else if (allow(name, `${rel}${name}`)) {
      mkdirSync(dest, { recursive: true });
      copyFileSync(from, join(dest, name));
      count++;
    } else if (!MEDIA_EXT.has(extname(name).toLowerCase()) || label.startsWith('src/')) {
      warnings.push(`${label}/${name} is not on the allowlist and was not copied`);
    }
  }
  return count;
}

/**
 * Render and write the site. Only the page, styles, script, fonts and media/site are
 * copied, each by name. Nothing else (media/video, research, sentral ...) is ever read.
 * Only the media files the page refers to are copied. With `release: true` (npm run build:release)
 * a video address that is not https:, or a missing script, styles, favicon or fonts folder, fails the
 * build instead of warning.
 */
export function build({ root = ROOT, outDir = join(root, 'dist'), release = false } = {}) {
  const warnings = [];
  const templatePath = join(root, 'src/template.html');
  const contentPath = join(root, 'content/content.json');
  let content;
  try {
    content = JSON.parse(readFileSync(contentPath, 'utf8'));
  } catch (e) {
    throw new Error(`Cannot read content/content.json: ${e.message}`);
  }
  let html = render(readFileSync(templatePath, 'utf8'), content); // throws before dist is touched
  html = html.replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*\r?\n/gm, '').replace(/<!--[\s\S]*?-->/g, '');

  if (release) {
    const problems = [];
    const checkVideos = (node, path, key) => {
      if (typeof node === 'string') {
        if (key === 'video' && node.trim() !== '' && !/^https:\/\//i.test(node.trim())) {
          problems.push(`${path}: "${node}" must be an https: address in a release build`);
        }
      } else if (Array.isArray(node)) node.forEach((v, i) => checkVideos(v, `${path}[${i}]`, key));
      else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) if (!k.startsWith('_')) checkVideos(v, path ? `${path}.${k}` : k, k);
    };
    checkVideos(content, '', null);
    for (const f of ['src/site.js', 'src/styles.css', 'src/favicon.svg', 'src/fonts']) {
      if (!existsSync(join(root, f))) problems.push(`${f} is missing`);
    }
    if (problems.length) throw new Error(`Release build refused:\n  ${problems.join('\n  ')}`);
  }

  const rel = relative(resolve(outDir), resolve(root));
  if (rel === '' || !rel.startsWith('..')) throw new Error(`Refusing to empty ${outDir}: it contains the project folder`);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);

  for (const file of ['styles.css', 'site.js', 'favicon.svg']) {
    const from = join(root, 'src', file);
    if (existsSync(from)) copyFileSync(from, join(outDir, file));
    else warnings.push(`src/${file} is missing; the page is built without it`);
  }

  // A downloadable PDF linked from the story (story.bookLink = "/name.pdf") is copied from
  // media/downloads/ to the root of the build. Nothing else in media/downloads/ is ever copied.
  const bookLink = content?.story?.bookLink;
  if (typeof bookLink === 'string' && /^\/[a-z0-9][a-z0-9-]*\.pdf$/.test(bookLink)) {
    const name = bookLink.slice(1);
    const from = join(root, 'media/downloads', name);
    if (existsSync(from)) copyFileSync(from, join(outDir, name));
    else warnings.push(`media/downloads/${name} is missing; the book link points nowhere`);
  }

  const fontsDir = join(root, 'src/fonts');
  if (existsSync(fontsDir)) {
    copyAllowed(fontsDir, join(outDir, 'fonts'), (n) => FONT_EXT.has(extname(n).toLowerCase()) || (FONT_LICENCE.test(n) && ['', '.txt', '.md'].includes(extname(n).toLowerCase())), warnings, 'src/fonts');
  } else warnings.push('src/fonts/ is missing; the page is built without fonts');

  const mediaDir = join(root, 'media/site');
  if (existsSync(mediaDir)) {
    // Only files the rendered page names are copied (unused portraits and captions stay out of dist/).
    const used = new Set([...html.matchAll(/media\/site\/([^"'\s)<>]+)/g)].map((m) => m[1]));
    copyAllowed(mediaDir, join(outDir, 'media/site'), (n, rel) => MEDIA_EXT.has(extname(n).toLowerCase()) && used.has(rel), warnings, 'media/site');
  } else warnings.push('media/site/ is missing; the page is built without images and captions');

  // Relative media paths in the content should exist in the output.
  const checkPaths = (node, key) => {
    if (typeof node === 'string') {
      const v = node.trim();
      if (key && LINK_KEY.test(key) && v !== '' && !/^[a-z][a-z0-9+.-]*:/i.test(v) && !v.startsWith('/') && !existsSync(join(outDir, v))) {
        warnings.push(`content refers to "${v}" but it is not in dist/`);
      }
    } else if (Array.isArray(node)) node.forEach((v) => checkPaths(v, key));
    else if (node && typeof node === 'object') {
      // A block whose video is switched off (empty) does not use its poster and captions; one whose
      // video is on does not show its still (image, or the hero portrait) unless the page names it
      // elsewhere (the portrait is the share image once site.url is set).
      const videoOff = typeof node.video === 'string' && node.video.trim() === '';
      const videoOn = typeof node.video === 'string' && node.video.trim() !== '';
      for (const [k, v] of Object.entries(node)) {
        if (k.startsWith('_') || (videoOff && (k === 'poster' || k === 'captions'))) continue;
        if (videoOn && (k === 'image' || k === 'portrait') && typeof v === 'string' && !html.includes(v.trim())) continue;
        checkPaths(v, k);
      }
    }
  };
  checkPaths(content, null);

  return { outDir, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { outDir, warnings } = build({ release: process.argv.includes('--release') });
    for (const w of warnings) console.warn(`warning: ${w}`);
    console.log(`Built ${join(outDir, 'index.html')} (${warnings.length} warning${warnings.length === 1 ? '' : 's'})`);
  } catch (e) {
    console.error(`Build failed: ${e.message}`);
    process.exit(1);
  }
}
