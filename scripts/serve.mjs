// Tiny static server for local checks. Serves dist/, plus media/video/ under /video/ (local testing only).
// Usage: node scripts/serve.mjs [port]   (or PORT=4000 npm run serve). Default port 4173.
import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { dirname, join, resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.vtt': 'text/vtt; charset=utf-8', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8',
};

/** Map a URL path to a file inside `base`, or null if it escapes `base` or is malformed. */
function resolveInside(base, urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return null; }
  if (decoded.includes('\0')) return null;
  const file = resolve(base, '.' + (decoded.startsWith('/') ? decoded : '/' + decoded));
  return file === base || file.startsWith(base + sep) ? file : null;
}

export function createServer({ distDir = join(ROOT, 'dist'), videoDir = join(ROOT, 'media/video') } = {}) {
  const dist = resolve(distDir);
  const video = resolve(videoDir);
  return http.createServer((req, res) => {
    const send = (status, text) => { res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }); res.end(text); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method not allowed');
    const urlPath = (req.url || '/').split('?')[0];

    let file;
    if (urlPath.startsWith('/video/')) file = resolveInside(video, urlPath.slice('/video'.length));
    else file = resolveInside(dist, urlPath);
    if (!file) return send(404, 'Not found');

    let st;
    try {
      st = statSync(file);
      if (st.isDirectory()) { file = join(file, 'index.html'); st = statSync(file); }
    } catch { return send(404, 'Not found'); }
    if (!st.isFile()) return send(404, 'Not found');

    const headers = {
      'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
      'accept-ranges': 'bytes',
      'cache-control': 'no-store',
    };
    let start = 0;
    let end = st.size - 1;
    let status = 200;
    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!m || (m[1] === '' && m[2] === '')) {
        res.writeHead(416, { 'content-range': `bytes */${st.size}` });
        return res.end();
      }
      if (m[1] === '') { // suffix: last N bytes
        start = Math.max(0, st.size - Number(m[2]));
      } else {
        start = Number(m[1]);
        if (m[2] !== '') end = Math.min(end, Number(m[2]));
      }
      if (start > end || start >= st.size) {
        res.writeHead(416, { 'content-range': `bytes */${st.size}` });
        return res.end();
      }
      status = 206;
      headers['content-range'] = `bytes ${start}-${end}/${st.size}`;
    }
    headers['content-length'] = end - start + 1;
    res.writeHead(status, headers);
    if (req.method === 'HEAD' || st.size === 0) return res.end();
    createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.argv[2] || process.env.PORT || 4173);
  createServer().listen(port, () => {
    console.log(`Serving dist/ at http://localhost:${port}/  (media/video/ at /video/, local testing only)`);
  });
}
