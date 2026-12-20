// Stranica politike privatnosti (/privatnost, /english/privacy, /german/datenschutz).
// Tekst se uređuje u adminu (content/site.json → privacy); ovdje su samo natpisi i izgled.
// Format teksta odjeljka: prazan red = novi pasus, "- " = stavka liste, "## " = podnaslov;
// email adrese i linkovi (https://…) postaju klikabilni.
import { LANGS, UI, formatDate } from './i18n.mjs';
import { esc, headHtml, navHtml, footerHtml, toTopHtml, pageDataHtml, ICON, NAME } from './render.mjs';

const LABELS = {
  bs: { title: 'Politika privatnosti', updated: 'Posljednja izmjena', table: 'Kolačići i slične tehnologije', head: ['Naziv', 'Pružalac', 'Svrha', 'Vrsta', 'Trajanje'] },
  en: { title: 'Privacy Policy', updated: 'Last updated', table: 'Cookies and similar technologies', head: ['Name', 'Provider', 'Purpose', 'Type', 'Duration'] },
  de: { title: 'Datenschutzerklärung', updated: 'Zuletzt aktualisiert', table: 'Cookies und ähnliche Technologien', head: ['Name', 'Anbieter', 'Zweck', 'Art', 'Dauer'] },
};

const LINK_RE = /(https?:\/\/[^\s<>"')]*[^\s<>"').,;:!?])|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;

// Tekst (već escapovan) s klikabilnim linkovima i email adresama.
function linkify(text) {
  return esc(text).replace(LINK_RE, (m, url, mail) => {
    if (mail) return `<a href="mailto:${mail}">${mail}</a>`;
    const label = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
}

export function policyText(text) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/);
  let out = '';
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    let para = [], list = [];
    const flushP = () => { if (para.length) out += `<p>${para.map(linkify).join('<br>')}</p>`; para = []; };
    const flushL = () => { if (list.length) out += `<ul>${list.map((l) => `<li>${linkify(l)}</li>`).join('')}</ul>`; list = []; };
    for (const l of lines) {
      if (/^##\s+/.test(l)) { flushP(); flushL(); out += `<h3>${linkify(l.replace(/^##\s+/, ''))}</h3>`; }
      else if (/^[-•]\s+/.test(l)) { flushP(); list.push(l.replace(/^[-•]\s+/, '')); }
      else { flushL(); para.push(l); }
    }
    flushP(); flushL();
  }
  return out;
}

function cookieTable(rows, lang) {
  const H = LABELS[lang].head;
  const tr = (v) => (v && v[lang]) || (v && v.bs) || '';
  return `<div class="policy__table" tabindex="0" role="region" aria-label="${esc(LABELS[lang].table)}"><table>
            <thead><tr>${H.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${rows.map((r) => `<tr><th scope="row">${linkify(tr(r.name))}</th>${[r.provider, r.purpose, r.kind, r.duration].map((v, i) => `<td data-label="${esc(H[i + 1])}">${linkify(tr(v))}</td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>`;
}

export function renderPrivacy(c, lang, opts = {}) {
  const ui = UI[lang];
  const P = LABELS[lang];
  const L = LANGS[lang];
  const s = c.settings || {};
  const pc = c.privacy || {};
  const tr = (v) => (v && v[lang]) || (v && v.bs) || '';
  const year = opts.year || new Date().getFullYear();
  const hrefs = Object.fromEntries(Object.entries(LANGS).map(([k, l]) => [k, l.privacy]));
  const home = L.path === '/' ? '/' : L.path;
  const intro = tr(pc.intro);
  const updated = pc.updated || '';
  const jsonLd = { '@context': 'https://schema.org', '@type': 'WebPage', name: P.title, inLanguage: L.htmlLang, dateModified: updated || undefined };

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
${headHtml({ lang, ui, title: `${P.title} | ${NAME}`, description: intro.slice(0, 160), path: L.privacy, alternates: hrefs, opts, jsonLd })}
<body class="page-article page-policy">
  <a class="skip" href="#main">${esc(ui.skip)}</a>

  ${navHtml({ lang, ui, s, home: false, langHrefs: hrefs })}

  ${toTopHtml(ui, '#main')}

  <main id="main">
    <article class="article policy">
      <header class="article__head wrap">
        <a class="article__back" href="${home}">${ICON.left}<span>${esc(ui.home)}</span></a>
        ${updated ? `<p class="article__meta" data-reveal><span class="article__tag">${esc(P.updated)}</span><time datetime="${esc(updated)}">${esc(formatDate(updated, lang))}</time></p>` : ''}
        <h1 class="article__title" data-split>${esc(P.title)}</h1>
      </header>
      <div class="article__content wrap">
        <div class="article__body policy__body">
          ${intro ? `<p class="policy__intro">${linkify(intro)}</p>` : ''}
          ${(pc.sections || []).map((sec, i) => `<section aria-labelledby="pp-${i + 1}">
            <h2 id="pp-${i + 1}">${esc(tr(sec.title))}</h2>
            ${policyText(tr(sec.text))}
            ${sec.cookies === 'da' && (pc.cookies || []).length ? cookieTable(pc.cookies, lang) : ''}
          </section>`).join('\n          ')}
        </div>
      </div>
    </article>
  </main>

  ${footerHtml({ c, lang, ui, home: false, year })}

  ${pageDataHtml(c, lang, opts)}
</body>
</html>
`;
}
