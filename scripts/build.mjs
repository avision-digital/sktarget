// Pravi gotov sajt u dist/ iz content/site.json i public/.
// Pokretanje: node scripts/build.mjs   (Vercel ga pokreće sam pri svakom deployu)
import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage, renderNotFound, BOOT_SCRIPT, sarajevoToUtc } from '../lib/render.mjs';
import { LANGS, UI } from '../lib/i18n.mjs';
import { validateContent, collectFiles, describePath, ValidationError } from '../lib/schema.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');
const exists = (p) => readFile(p).then(() => true, () => false);
const sha256 = (s, enc = 'hex') => createHash('sha256').update(s).digest(enc);

function siteUrlFromEnv() {
  const raw = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
  if (!raw) return '';
  try { const u = new URL(raw); return u.origin; } catch { return ''; }
}

async function checkCsp() {
  // Inline skripta u <head> je dozvoljena samo preko hasha u CSP-u (vercel.json).
  const hash = `'sha256-${sha256(BOOT_SCRIPT, 'base64')}'`;
  const vercel = await readFile(path.join(ROOT, 'vercel.json'), 'utf8').catch(() => '');
  if (vercel && !vercel.includes(hash)) {
    throw new Error(`CSP u vercel.json nema hash za inline skriptu. Ubacite ${hash} u script-src.`);
  }
  return hash;
}

async function main() {
  const started = Date.now();
  const raw = JSON.parse(await readFile(path.join(ROOT, 'content/site.json'), 'utf8'));
  let content;
  try {
    content = validateContent(raw);
  } catch (e) {
    if (e instanceof ValidationError) throw new Error(`Greška u content/site.json kod "${describePath(e.path)}" (${e.message})`);
    throw e;
  }
  const missing = [];
  for (const f of collectFiles(content)) if (!(await exists(path.join(PUBLIC, f)))) missing.push(f);
  if (missing.length) throw new Error(`Nedostaju fajlovi: ${missing.join(', ')}`);

  const cspHash = await checkCsp();
  const siteUrl = siteUrlFromEnv();
  const css = await readFile(path.join(PUBLIC, 'css/site.css'));
  const js = await readFile(path.join(PUBLIC, 'js/site.js'));
  const version = sha256(Buffer.concat([css, js])).slice(0, 10);
  const opts = { siteUrl, version, year: new Date().getFullYear(), cupTs: sarajevoToUtc(content.settings.cupDate) };

  await rm(DIST, { recursive: true, force: true });
  await cp(PUBLIC, DIST, { recursive: true });
  // Admin dobija iste module kao build, da pregled i provjera budu isti kao na sajtu.
  await mkdir(path.join(DIST, 'admin/lib'), { recursive: true });
  await cp(path.join(ROOT, 'admin'), path.join(DIST, 'admin'), { recursive: true });
  for (const f of ['render.mjs', 'i18n.mjs', 'schema.mjs']) await cp(path.join(ROOT, 'lib', f), path.join(DIST, 'admin/lib', f));

  for (const [lang, L] of Object.entries(LANGS)) {
    const file = L.path === '/' ? 'index.html' : `${L.path.slice(1)}.html`;
    await writeFile(path.join(DIST, file), renderPage(content, lang, opts));
  }
  await writeFile(path.join(DIST, '404.html'), renderNotFound(opts));

  const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/'];
  if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
  await writeFile(path.join(DIST, 'robots.txt'), robots.join('\n') + '\n');

  if (siteUrl) {
    const today = new Date().toISOString().slice(0, 10);
    const alts = Object.values(LANGS).map((l) => `    <xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${siteUrl}${l.path}"/>`).join('\n');
    const urls = Object.values(LANGS).map((l) => `  <url>\n    <loc>${siteUrl}${l.path}</loc>\n    <lastmod>${today}</lastmod>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}/"/>\n  </url>`).join('\n');
    await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
  }

  await writeFile(path.join(DIST, 'site.webmanifest'), JSON.stringify({
    name: 'SSK Target Travnik',
    short_name: 'SSK Target',
    description: UI.bs.description,
    lang: 'bs',
    start_url: '/',
    display: 'standalone',
    background_color: '#141414',
    theme_color: '#141414',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2));

  const count = async (dir) => (await readdir(dir, { recursive: true })).length;
  console.log(`Sajt napravljen u dist/ (${await count(DIST)} fajlova, ${Date.now() - started} ms)`);
  console.log(`  adresa: ${siteUrl || '(nije postavljena: canonical, hreflang i sitemap se preskaču)'}`);
  console.log(`  CSP hash: ${cspHash}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`\nBuild nije uspio: ${e.message}`); process.exit(1); });
}
