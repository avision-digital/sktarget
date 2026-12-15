// Lokalni server za razvoj i testiranje: služi dist/ sa istim zaglavljima kao Vercel i pokreće api/.
// Bez GITHUB_TOKEN admin radi nad lokalnim fajlovima (ADMIN_LOCAL=1).
// Pokretanje: ADMIN_PASSWORD=nekalozinka123 node scripts/dev.mjs
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 3000);
process.env.ADMIN_LOCAL ||= '1';
if (!process.env.ADMIN_PASSWORD) console.warn('Upozorenje: ADMIN_PASSWORD nije postavljen, admin neće raditi.');

execFileSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs')], { stdio: 'inherit' });
const vercel = JSON.parse(await readFile(path.join(ROOT, 'vercel.json'), 'utf8'));
const rules = (vercel.headers || []).map((h) => ({ re: new RegExp(`^${h.source}$`), headers: h.headers }));
const redirects = (vercel.redirects || []).map((r) => ({ re: new RegExp(`^${r.source}$`), to: r.destination }));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

async function fileFor(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  if (clean.startsWith('..')) return null;
  const candidates = urlPath.endsWith('/') ? [path.join(clean, 'index.html')] : [clean, `${clean}.html`, path.join(clean, 'index.html')];
  for (const c of candidates) {
    const full = path.join(DIST, c);
    if (!full.startsWith(DIST)) continue;
    const s = await stat(full).catch(() => null);
    if (s && s.isFile()) return full;
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  for (const r of rules) if (r.re.test(p)) for (const h of r.headers) res.setHeader(h.key, h.value);
  try {
    for (const r of redirects) if (r.re.test(p)) { res.writeHead(308, { Location: r.to }); return res.end(); }
    if (p.startsWith('/api/')) {
      const name = p.slice(5);
      if (!/^[a-z-]+$/.test(name)) { res.writeHead(404); return res.end(); }
      const file = path.join(ROOT, 'api', `${name}.js`);
      if (!(await stat(file).catch(() => null))) { res.writeHead(404); return res.end('{}'); }
      const mod = await import(pathToFileURL(file).href);
      return await mod.default(req, res);
    }
    if (p.endsWith('.html') || (p.length > 1 && p.endsWith('/'))) {
      const to = p.replace(/(index)?\.html$/, '').replace(/\/$/, '') || '/';
      res.writeHead(308, { Location: to + url.search });
      return res.end();
    }
    const file = await fileFor(p);
    if (!file) {
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      return res.end(await readFile(path.join(DIST, '404.html')));
    }
    const body = await readFile(file);
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    // Video podržava Range zahtjeve (Safari ih traži).
    const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range && type === 'video/mp4') {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return res.end(body.subarray(start, end + 1));
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
    res.end(body);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end('Greška');
  }
});

server.listen(PORT, () => console.log(`Sajt: http://localhost:${PORT}  ·  Admin: http://localhost:${PORT}/admin`));
