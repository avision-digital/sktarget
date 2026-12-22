// Pravi gotov sajt u dist/ iz content/site.json i public/.
// Pokretanje: node scripts/build.mjs   (Vercel ga pokreće sam pri svakom deployu)
import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage, renderArticle, renderNotFound, newsEntries, articlePath, BOOT_SCRIPT, sarajevoToUtc } from '../lib/render.mjs';
import { LANGS, UI } from '../lib/i18n.mjs';
import { renderPrivacy } from '../lib/privacy.mjs';
import { validateContent, collectFiles, describePath, ValidationError } from '../lib/schema.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');
const exists = (p) => readFile(p).then(() => true, () => false);
const sha256 = (s, enc = 'hex') => createHash('sha256').update(s).digest(enc);

function siteUrlFromEnv() {
  // Na Vercelu je glavna adresa uvijek domena kluba (i za preview, da Google vidi samo nju).
  const raw = process.env.SITE_URL || (process.env.VERCEL ? 'https://sktarget.ba' : '');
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
  for (const f of ['render.mjs', 'i18n.mjs', 'schema.mjs', 'privacy.mjs']) await cp(path.join(ROOT, 'lib', f), path.join(DIST, 'admin/lib', f));

  for (const [lang, L] of Object.entries(LANGS)) {
    const file = L.path === '/' ? 'index.html' : `${L.path.slice(1)}.html`;
    await writeFile(path.join(DIST, file), renderPage(content, lang, opts));
  }
  // Svaka vijest ima svoj članak na svakom jeziku (npr. /vijesti/zimski-kamp, /english/news/zimski-kamp).
  const news = newsEntries(content);
  for (const lang of Object.keys(LANGS)) {
    for (const entry of news) {
      const file = path.join(DIST, `${articlePath(lang, entry.slug).slice(1)}.html`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, renderArticle(content, lang, entry, opts));
    }
  }
  // Politika privatnosti na svakom jeziku (/privatnost, /english/privacy, /german/datenschutz).
  for (const [lang, L] of Object.entries(LANGS)) {
    const file = path.join(DIST, `${L.privacy.slice(1)}.html`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, renderPrivacy(content, lang, opts));
  }
  await writeFile(path.join(DIST, '404.html'), renderNotFound(opts));

  const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/'];
  if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`);
  await writeFile(path.join(DIST, 'robots.txt'), robots.join('\n') + '\n');

  // security.txt: kome se javlja sigurnosni problem na sajtu (RFC 9116). Vrijedi godinu dana od builda.
  const expires = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const sec = [`Contact: mailto:${content.settings.email}`, `Expires: ${expires}`, 'Preferred-Languages: bs, en, de'];
  if (siteUrl) sec.push(`Canonical: ${siteUrl}/.well-known/security.txt`);
  await mkdir(path.join(DIST, '.well-known'), { recursive: true });
  await writeFile(path.join(DIST, '.well-known/security.txt'), sec.join('\n') + '\n');

  if (siteUrl) {
    const today = new Date().toISOString().slice(0, 10);
    // Grupa stranica (početna ili jedan članak) na tri jezika, sa hreflang vezama.
    const group = (pathFor, lastmod) => {
      const alts = Object.entries(LANGS).map(([k, l]) => `    <xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${siteUrl}${pathFor(k)}"/>`).join('\n');
      return Object.keys(LANGS).map((k) => `  <url>\n    <loc>${siteUrl}${pathFor(k)}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alts}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}${pathFor('bs')}"/>\n  </url>`).join('\n');
    };
    const urls = [group((k) => LANGS[k].path, today), ...news.map((e) => group((k) => articlePath(k, e.slug), e.n.date || today)), group((k) => LANGS[k].privacy, content.privacy.updated || today)].join('\n');
    await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
  }

  await writeFile(path.join(DIST, 'site.webmanifest'), JSON.stringify({
    name: 'SK Target Travnik',
    short_name: 'SK Target',
    description: UI.bs.description,
    lang: 'bs',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0a0a',
    theme_color: '#0a0a0a',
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
