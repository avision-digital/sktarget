// Pravi HTML sajta iz content/site.json: početna na tri jezika, stranica za svaku vijest i 404.
// Sav tekst iz sadržaja prolazi kroz esc(), pa admin ne može ubaciti HTML ni skriptu.
import { LANGS, UI, formatDate } from './i18n.mjs';
import { newsSlugs } from './schema.mjs';

// Loader se ne prikazuje kad se dođe promjenom jezika (site.js tada upiše oznaku u sessionStorage).
export const BOOT_SCRIPT = "(function(h){h.classList.add('js');var n;try{n=sessionStorage.getItem('sk-nl');sessionStorage.removeItem('sk-nl')}catch(e){}try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){h.classList.add('js-anim');if(!n)h.classList.add('show-loader')}}catch(e){}})(document.documentElement);";

// Lokalno vrijeme u BiH ("2027-10-13T00:00") u UTC milisekunde.
export function sarajevoToUtc(local) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local || '');
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (ts) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Sarajevo', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ts));
    const g = (type) => Number(parts.find((p) => p.type === type).value);
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - ts;
  };
  let ts = wall - offsetAt(wall);
  ts = wall - offsetAt(ts);
  return ts;
}

// Verzija GSAP-a u public/js/vendor: mijenja URL kad se biblioteka nadogradi (fajlovi su keširani godinu dana).
const GSAP_V = '3.15.1';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tr = (v, lang) => (v && typeof v === 'object' ? (v[lang] || v.bs || '') : (v || ''));
const asset = (p) => (p ? (/^https?:\/\//.test(p) ? p : '/' + String(p).replace(/^\/+/, '')) : '');
const tel = (n) => 'tel:' + String(n).replace(/[^\d+]/g, '');
const ext = 'target="_blank" rel="noopener noreferrer"';

// Tekst sa praznim redovima postaje paragrafi; redovi koji počinju sa "- " postaju lista.
export function richText(text) {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/);
  let out = '';
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    let para = [], list = [];
    const flushP = () => { if (para.length) out += `<p>${para.map(esc).join('<br>')}</p>`; para = []; };
    const flushL = () => { if (list.length) out += `<ul>${list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`; list = []; };
    for (const l of lines) {
      if (/^[-•]\s+/.test(l)) { flushP(); list.push(l.replace(/^[-•]\s+/, '')); }
      else { flushL(); para.push(l); }
    }
    flushP(); flushL();
  }
  return out;
}

const svg = (inner, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${inner}</svg>`;
const line = (d) => svg(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);

export const ICON = {
  chevron: line('M6 9l6 6 6-6'),
  left: line('M15 5l-7 7 7 7'),
  right: line('M9 5l7 7-7 7'),
  arrow: line('M5 12h14M13 6l6 6-6 6'),
  arrowUp: line('M7 17L17 7M8 7h9v9'),
  lock: line('M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6zM12 15v2'),
  up: line('M12 19V6M6 11l6-6 6 6'),
  close: line('M6 6l12 12M18 6L6 18'),
  calendar: line('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'),
  download: line('M12 3v11M7.5 10l4.5 4.5 4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'),
  external: line('M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'),
  plus: line('M12 5v14M5 12h14'),
  zoom: line('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M11 8v6M8 11h6'),
  mail: line('M4 6h16v12H4zM4 7l8 6 8-6'),
  phone: line('M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'),
  pin: line('M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
  clock: line('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'),
  file: line('M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M9 14h6M9 17h4'),
  trophy: line('M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3'),
  laurel: line('M12 20c-4-1-7-4.5-7-9.5M12 20c4-1 7-4.5 7-9.5M5 10.5C4 8 4.5 5.5 6 4M19 10.5c1-2.5.5-5-1-6.5M7.5 14.5 5 13.5M16.5 14.5l2.5-1M6.5 11 4 9.5M17.5 11l2.5-1.5M12 20v2'),
  medal: line('M8 3l2.5 6M16 3l-2.5 6M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 12.5l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2-1.5-1.4 2-.3z'),
  target: line('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1zM12 1v4M12 19v4M1 12h4M19 12h4'),
  instagram: svg('<path fill="currentColor" fill-rule="evenodd" d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0-2a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-11a1 1 0 1 0 0 2 1 1 0 0 0 0-2ZM1.65 4.28C1 5.56 1 7.24 1 10.6v2.8c0 3.36 0 5.04.65 6.32a6 6 0 0 0 2.63 2.63C5.56 23 7.24 23 10.6 23h2.8c3.36 0 5.04 0 6.32-.65a6 6 0 0 0 2.63-2.63C23 18.44 23 16.76 23 13.4v-2.8c0-3.36 0-5.04-.65-6.32a6 6 0 0 0-2.63-2.63C18.44 1 16.76 1 13.4 1h-2.8C7.24 1 5.56 1 4.28 1.65a6 6 0 0 0-2.63 2.63ZM13.4 3h-2.8c-1.71 0-2.88 0-3.78.08-.88.07-1.32.2-1.64.36a4 4 0 0 0-1.74 1.74c-.16.32-.29.76-.36 1.64C3 7.72 3 8.89 3 10.6v2.8c0 1.71 0 2.88.08 3.78.07.88.2 1.32.36 1.64a4 4 0 0 0 1.74 1.74c.32.16.76.29 1.64.36.9.07 2.07.08 3.78.08h2.8c1.71 0 2.88 0 3.78-.08.88-.07 1.32-.2 1.64-.36a4 4 0 0 0 1.74-1.74c.16-.32.29-.76.36-1.64.07-.9.08-2.07.08-3.78v-2.8c0-1.71 0-2.88-.08-3.78-.07-.88-.2-1.32-.36-1.64a4 4 0 0 0-1.74-1.74c-.32-.16-.76-.29-1.64-.36C16.28 3 15.11 3 13.4 3Z"/>'),
  facebook: svg('<path fill="currentColor" d="M13.6 22v-8.6h2.9l.45-3.4H13.6V7.85c0-.98.27-1.65 1.68-1.65h1.8V3.17A24 24 0 0 0 14.46 3C11.88 3 10.1 4.58 10.1 7.47V10H7.2v3.4h2.9V22h3.5Z"/>'),
  tiktok: svg('<path fill="currentColor" d="M16.66 1.03c1.64-.03 3.26-.01 4.88-.03.06 2.03.88 3.86 2.19 5.21a8.16 8.16 0 0 0 5.3 2.24v5.03a13.1 13.1 0 0 1-7.27-2.41c-.01 3.65.01 7.3-.03 10.93a9.53 9.53 0 0 1-1.69 4.92 9.35 9.35 0 0 1-7.38 4.01 9.17 9.17 0 0 1-5.14-1.3 9.43 9.43 0 0 1-4.56-7.13c-.03-.63-.04-1.25-.01-1.86a9.41 9.41 0 0 1 10.96-8.34c.03 1.85-.05 3.7-.05 5.55a4.3 4.3 0 0 0-5.47 2.65c-.13.43-.21.92-.21 1.43 0 .2.01.41.04.61a4.27 4.27 0 0 0 4.38 3.59 4.2 4.2 0 0 0 3.46-2.01c.27-.37.45-.82.51-1.31.13-2.24.08-4.46.09-6.7.01-5.04-.01-10.06.03-15.08Z"/>', '0 0 32 32'),
  quote: svg('<path fill="currentColor" d="M448 296c0 66.3-53.7 120-120 120h-8c-17.7 0-32-14.3-32-32s14.3-32 32-32h8c30.9 0 56-25.1 56-56v-8h-64c-35.3 0-64-28.7-64-64v-64c0-35.3 28.7-64 64-64h64c35.3 0 64 28.7 64 64v136zm-256 0c0 66.3-53.7 120-120 120h-8c-17.7 0-32-14.3-32-32s14.3-32 32-32h8c30.9 0 56-25.1 56-56v-8H64c-35.3 0-64-28.7-64-64v-64c0-35.3 28.7-64 64-64h64c35.3 0 64 28.7 64 64v136z"/>', '0 0 448 512'),
};

// Nišan (dekoracija u zaglavlju i na znački "Osnovan").
const RETICLE = `<svg class="reticle" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
  <circle cx="100" cy="100" r="96" class="reticle__ring reticle__ring--dash"/>
  <circle cx="100" cy="100" r="72" class="reticle__ring"/>
  <circle cx="100" cy="100" r="44" class="reticle__ring"/>
  <circle cx="100" cy="100" r="16" class="reticle__ring reticle__ring--gold"/>
  <path d="M100 0v70M100 130v70M0 100h70M130 100h70" class="reticle__cross"/>
  <circle cx="100" cy="100" r="3" class="reticle__dot"/>
</svg>`;


export const NAME = 'SK Target Travnik';
const FOUNDED = 2015;

const socialsHtml = (s) => [
  s.instagram ? `<a href="${esc(s.instagram)}" aria-label="Instagram" ${ext}>${ICON.instagram}</a>` : '',
  s.facebook ? `<a href="${esc(s.facebook)}" aria-label="Facebook" ${ext}>${ICON.facebook}</a>` : '',
  s.tiktok ? `<a href="${esc(s.tiktok)}" aria-label="TikTok" ${ext}>${ICON.tiktok}</a>` : '',
].filter(Boolean).join('');

// Izbor jezika; hrefs vodi na istu stranicu na drugom jeziku (početna ili isti članak).
function langSwitcher(lang, ui, hrefs) {
  const cur = LANGS[lang];
  const opts = Object.entries(LANGS).filter(([k]) => k !== lang).map(([k, l]) =>
    `<li><a class="lang__opt" href="${hrefs[k]}" hreflang="${l.htmlLang}" lang="${l.htmlLang}"><img src="/assets/img/ui/${l.flag}.webp" alt="" width="36" height="18"><span>${l.label}</span><span class="lang__name">${esc(l.name)}</span></a></li>`).join('');
  return `<div class="lang" data-lang>
        <button class="lang__btn" type="button" aria-expanded="false" aria-controls="lang-list" aria-label="${cur.label} – ${esc(ui.language)}: ${esc(cur.name)}">
          <img src="/assets/img/ui/${cur.flag}.webp" alt="" width="36" height="18"><span>${cur.label}</span>${ICON.chevron}
        </button>
        <ul class="lang__list" id="lang-list">${opts}</ul>
      </div>`;
}

// Naslov kupa: prva riječ (Travnik) u svom redu, žuta i široka koliko ostatak naslova (site.js podesi font).
export function cupTitleHtml(text) {
  const str = String(text || '').trim();
  const i = str.indexOf(' ');
  if (i < 0) return `<span class="cup__first">${esc(str)}</span>`;
  return `<span class="cup__first">${esc(str.slice(0, i))}</span> <span class="cup__rest">${esc(str.slice(i + 1))}</span>`;
}

function sectionHead(id, num, title, subtitle, extra = '') {
  return `<header class="section-head${extra}" data-num="${num}">
      <h2 class="section-title" id="${id}-title" data-split>${esc(title)}</h2>
      ${subtitle ? `<p class="section-subtitle" data-reveal>${esc(subtitle)}</p>` : ''}
    </header>`;
}

// Galerija se slaže u redove iste visine koji se uvijek popune do kraja (nema praznih mjesta).
// Neke slike su duple širine, raspored se ponavlja na svakih 12 slika.
const WIDE = new Set([0, 5, 7, 9]);
const isWide = (i) => WIDE.has(i % 12);

function galleryItems(list, ui, { visible = Infinity, label = ui.galleryAlt } = {}) {
  return list.map((g, i) => {
    const wide = isWide(i);
    const sizes = wide ? '(min-width: 1100px) 50vw, (min-width: 700px) 66vw, 92vw' : '(min-width: 1100px) 25vw, (min-width: 700px) 34vw, 50vw';
    const srcset = g.thumb && g.thumb !== g.src ? ` srcset="${asset(g.thumb)} 640w, ${asset(g.src)} 1600w" sizes="${sizes}"` : '';
    return `<li class="gallery__item${wide ? ' gallery__item--wide' : ''}${i >= visible ? ' is-extra' : ''}">
            <a class="gallery__link" href="${asset(g.src)}" data-index="${i}" aria-label="${esc(ui.photo)} ${i + 1}">
              <img src="${asset(g.thumb || g.src)}"${srcset} alt="${esc(label)} ${i + 1}" width="640" height="480" loading="lazy" decoding="async">
              <span class="gallery__zoom" aria-hidden="true">${ICON.zoom}</span>
            </a>
          </li>`;
  }).join('\n          ');
}

// Vijesti sortirane po datumu (najnovija prva), svaka sa adresom svog članka.
export function newsEntries(c) {
  const list = c.news || [];
  const slugs = newsSlugs(list);
  return list.map((n, i) => ({ n, slug: slugs[i] }))
    .sort((a, b) => String(b.n.date).localeCompare(String(a.n.date)));
}

export const articlePath = (lang, slug) => `${LANGS[lang].newsBase}/${slug}`;

// Link na sekciju početne: na početnoj "#id", na članku "/english#id".
const sectionLink = (L, home) => (id) => (home ? `#${id}` : `${L.path === '/' ? '/' : L.path}#${id}`);

function newsCard(e, lang, ui, extraAttr = ' data-reveal="card"') {
  const t = (v) => tr(v, lang);
  const { n, slug } = e;
  return `<article class="news-card"${extraAttr}>
          <div class="news-card__media">
            <img src="${asset(n.image)}" alt="" width="900" height="560" loading="lazy" decoding="async">
            <time class="news-card__date" datetime="${esc(n.date)}">${esc(formatDate(n.date, lang))}</time>
          </div>
          <div class="news-card__body">
            <p class="news-card__tag">${esc(t(n.title))}</p>
            <h3 class="news-card__text"><a class="news-card__link" href="${articlePath(lang, slug)}">${esc(t(n.text))}</a></h3>
            <span class="news-card__btn" aria-hidden="true">${esc(ui.article.read)} <span class="news-card__arrow">${ICON.arrow}</span></span>
          </div>
        </article>`;
}

export function headHtml({ lang, ui, title, description, path, alternates, opts, ogType = 'website', ogImage = '', jsonLd, preload = '' }) {
  const L = LANGS[lang];
  const siteUrl = (opts.siteUrl || '').replace(/\/$/, '');
  const abs = (p) => siteUrl + p;
  const v = opts.version || '1';
  const alt = siteUrl ? Object.entries(alternates).map(([k, p]) => `<link rel="alternate" hreflang="${LANGS[k].htmlLang}" href="${abs(p)}">`).join('\n  ') + `\n  <link rel="alternate" hreflang="x-default" href="${abs(alternates.bs)}">` : '';
  // Share slika (1200x630) na jeziku stranice; članak koristi svoju naslovnu.
  const image = ogImage || (lang === 'bs' ? '/assets/img/og.jpg' : `/assets/img/og-${lang}.jpg`);
  return `<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#0a0a0a">
  <script>${BOOT_SCRIPT}</script>
  ${siteUrl ? `<link rel="canonical" href="${abs(path)}">` : ''}
  ${alt}
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preload" href="/assets/fonts/barlow-condensed-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  ${preload}
  <link rel="stylesheet" href="/css/site.css?v=${v}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="${NAME}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:locale" content="${ui.ogLocale}">
  ${siteUrl ? `<meta property="og:url" content="${abs(path)}">\n  <meta property="og:image" content="${/^https?:/.test(image) ? esc(image) : abs(image)}">` : ''}
  ${ogImage ? '' : `<meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n  <meta property="og:image:alt" content="${NAME}">`}
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
  <script src="/js/vendor/gsap.min.js?v=${GSAP_V}" defer></script>
  <script src="/js/vendor/ScrollTrigger.min.js?v=${GSAP_V}" defer></script>
  <script src="/js/vendor/SplitText.min.js?v=${GSAP_V}" defer></script>
  <script src="/js/site.js?v=${v}" defer></script>
</head>`;
}

export function navHtml({ lang, ui, s, home, langHrefs }) {
  const L = LANGS[lang];
  const link = sectionLink(L, home);
  const items = [['about', ui.nav.about], ['vijesti', ui.nav.news], ['uclani-se', ui.nav.join], ['galerija', ui.nav.gallery], ['faq', ui.nav.faq]];
  return `<header class="nav${home ? '' : ' is-solid'}" data-nav${home ? '' : ' data-solid'}>
    <div class="nav__bar">
      <a class="nav__logo" href="${L.path}" aria-label="${NAME}">
        <img src="/assets/img/ui/logo-gold.webp" alt="${NAME}" width="600" height="216">
      </a>
      <nav class="nav__menu" id="menu" aria-label="${esc(ui.menu)}">
        <p class="nav__menu-title">${esc(ui.menuTitle)}</p>
        <ul class="nav__links">
          ${items.map(([id, label], i) => `<li><a class="nav__link" href="${link(id)}"><span class="nav__num">0${i + 1}</span>${esc(label)}</a></li>`).join('\n          ')}
        </ul>
        <div class="nav__menu-foot">
          <a class="btn btn--primary" href="${link('kontakt')}">${esc(ui.nav.contact)} <span class="btn__icon">${ICON.arrow}</span></a>
          <a class="nav__menu-mail" href="mailto:${esc(s.email)}">${esc(s.email)}</a>
          <div class="socials">${socialsHtml(s)}</div>
        </div>
      </nav>
      <div class="nav__right">
        ${langSwitcher(lang, ui, langHrefs)}
        <a class="btn btn--primary nav__cta" href="${link('kontakt')}">${esc(ui.nav.contact)}</a>
        <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="${esc(ui.menu)}" data-label-open="${esc(ui.menu)}" data-label-close="${esc(ui.closeMenu)}"><span></span><span></span></button>
      </div>
    </div>
  </header>`;
}

export function footerHtml({ c, lang, ui, home, year }) {
  const L = LANGS[lang];
  const s = c.settings || {};
  const t = (v) => tr(v, lang);
  const link = sectionLink(L, home);
  return `<footer class="footer">
    <div class="footer__glow" aria-hidden="true"></div>
    <div class="wrap footer__top">
      <div class="footer__brand" data-reveal>
        <img class="footer__logo" src="/assets/img/ui/logo-white.webp" alt="${NAME}" width="600" height="216" loading="lazy">
        ${t(c.footer.about) ? `<p class="footer__about">${esc(t(c.footer.about))}</p>` : ''}
        <p class="footer__slogan">${esc(t(c.hero.title))}</p>
        <div class="socials">${socialsHtml(s)}</div>
      </div>
      <div class="footer__card footer__contact" data-reveal>
        <p class="footer__title">${esc(ui.contact)}</p>
        <ul class="footer__list">
          <li><span class="footer__ico">${ICON.pin}</span><a href="${esc(s.mapClubLink || link('kontakt'))}" ${ext}>${esc(s.addressStreet)}, ${esc(s.addressCity)}</a></li>
          <li><span class="footer__ico">${ICON.mail}</span><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>
          ${s.footerPhone ? `<li><span class="footer__ico">${ICON.phone}</span><a href="${tel(s.footerPhone)}">${esc(s.footerPhone)}</a></li>` : ''}
        </ul>
      </div>
      <div class="footer__card footer__bilten" data-reveal>
        <span class="footer__bilten-icon">${ICON.file}</span>
        <p class="footer__title">${esc(t(c.footer.biltenTitle))}</p>
        ${s.bilten ? `<a class="btn btn--primary btn--sm" href="${asset(s.bilten)}" download>${esc(ui.bilten)} <span class="btn__icon">${ICON.download}</span></a>` : `<span class="btn btn--ghost btn--sm is-disabled" aria-disabled="true">${esc(ui.biltenSoon)}</span>`}
      </div>
    </div>
    <div class="wrap footer__city" data-reveal>
      <img class="footer__travnik" src="/assets/img/ui/travnik.webp" alt="${esc(ui.travnikAlt)}" width="420" height="420" loading="lazy">
    </div>
    <div class="wrap">
      <p class="footer__memorial" data-reveal><span class="footer__memorial-line" aria-hidden="true"></span><span class="footer__memorial-text">${esc(t(c.footer.memorial))}</span><span class="footer__memorial-line" aria-hidden="true"></span></p>
    </div>
    <p class="footer__word" aria-hidden="true">SK TARGET</p>
    <div class="wrap footer__bottom">
      <p class="footer__copy">© ${year} ${NAME}. ${esc(ui.rights)} <a class="footer__privacy" href="${L.privacy}">${esc(ui.privacy)}</a></p>
      <a class="footer__admin" href="/admin" rel="nofollow">${ICON.lock}<span>${esc(ui.admin)}</span></a>
      <a class="footer__credit" href="https://avision.digital" ${ext}>
        <span class="footer__credit-text"><span class="footer__credit-label">${esc(ui.madeBy)} –</span> <strong>Avision Digital</strong></span>
        <img src="/assets/img/ui/avision.webp" alt="" width="114" height="96" loading="lazy">
      </a>
    </div>
  </footer>`;
}

// Drugi korak forme za pitanje: kontakt (ime i email ili telefon), da klub može odgovoriti.
const askDialogHtml = (ui, L) => `<div class="askdlg" hidden role="dialog" aria-modal="true" aria-labelledby="askdlg-title" aria-describedby="askdlg-text">
    <div class="askdlg__panel">
      <button class="icon-btn askdlg__close" type="button" data-askdlg-close aria-label="${esc(ui.askDlg.close)}">${ICON.close}</button>
      <h2 class="askdlg__title" id="askdlg-title">${esc(ui.askDlg.title)}</h2>
      <p class="askdlg__text" id="askdlg-text">${esc(ui.askDlg.text)}</p>
      <figure class="askdlg__q"><figcaption>${esc(ui.askDlg.question)}</figcaption><blockquote data-askdlg-q></blockquote></figure>
      <form class="askdlg__form" id="ask-contact" novalidate>
        <label class="field"><input name="name" type="text" placeholder=" " autocomplete="name" maxlength="80" required><span class="field__label">${esc(ui.form.name)}</span></label>
        <div class="form__row">
          <label class="field"><input name="email" type="email" placeholder=" " autocomplete="email" maxlength="120"><span class="field__label">${esc(ui.form.email)}</span></label>
          <label class="field"><input name="phone" type="tel" placeholder=" " autocomplete="tel" inputmode="tel" maxlength="25"><span class="field__label">${esc(ui.form.phone)}</span></label>
        </div>
        <p class="form__note">${esc(ui.askDlg.hint)} <a href="${L.privacy}">${esc(ui.privacyMore)}</a></p>
        <div class="form__actions">
          <button class="btn btn--primary btn--lg" type="submit">${esc(ui.askDlg.send)}</button>
          <p class="form__msg" role="status" aria-live="polite"></p>
        </div>
      </form>
    </div>
  </div>`;

const lightboxHtml = (ui) => `<div class="lightbox" hidden role="dialog" aria-modal="true" aria-label="${esc(ui.galleryTitle)}">
    <div class="lightbox__bar">
      <span class="lightbox__count" data-lb-count></span>
      <div class="lightbox__tools">
        <a class="lightbox__btn" data-lb-download href="#" download aria-label="${esc(ui.download)}">${ICON.download}</a>
        <button class="lightbox__btn" type="button" data-lb-close aria-label="${esc(ui.close)}">${ICON.close}</button>
      </div>
    </div>
    <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="${esc(ui.prev)}">${ICON.left}</button>
    <figure class="lightbox__stage"><img class="lightbox__img" alt="" data-lb-img></figure>
    <button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="${esc(ui.next)}">${ICON.right}</button>
  </div>`;

export const toTopHtml = (ui, href) => `<a class="to-top" href="${href}" aria-label="${esc(ui.backToTop)}">
    <svg class="to-top__ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/></svg>
    ${ICON.up}
  </a>`;

export function pageDataHtml(c, lang, opts) {
  const ui = UI[lang];
  const s = c.settings || {};
  const data = {
    lang,
    cup: opts.cupTs || null,
    msg: { ...ui.msg, showMore: ui.showMore, showLess: ui.showLess, sending: ui.form.sending, send: ui.form.send, askSend: ui.askSend },
  };
  return `<script type="application/json" id="page-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

function clubLd(c, lang, abs) {
  const s = c.settings || {};
  return {
    '@context': 'https://schema.org', '@type': 'SportsClub', name: NAME, alternateName: 'SK Target',
    sport: 'Shooting', foundingDate: '2015-12-16',
    email: s.email || undefined, telephone: (c.phones && c.phones[0] && c.phones[0].number) || undefined,
    address: { '@type': 'PostalAddress', streetAddress: s.addressStreet, addressLocality: 'Travnik', postalCode: '72270', addressCountry: 'BA' },
    url: abs ? abs(LANGS[lang].path) : undefined, logo: abs ? abs('/icon-512.png') : undefined,
    image: abs ? abs('/assets/img/og.jpg') : undefined,
    sameAs: [s.instagram, s.facebook, s.tiktok].filter(Boolean),
    openingHours: 'Mo-Fr 16:00-20:00',
  };
}

const homeHrefs = () => Object.fromEntries(Object.entries(LANGS).map(([k, l]) => [k, l.path]));

export function renderPage(c, lang, opts = {}) {
  const ui = UI[lang];
  const L = LANGS[lang];
  const s = c.settings || {};
  const year = opts.year || new Date().getFullYear();
  const siteUrl = (opts.siteUrl || '').replace(/\/$/, '');
  const abs = siteUrl ? (p) => siteUrl + p : null;
  const t = (v) => tr(v, lang);
  const news = newsEntries(c);
  const gallery = c.gallery || [];
  const VISIBLE = 12;

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
${headHtml({ lang, ui, title: ui.title, description: ui.description, path: L.path, alternates: homeHrefs(), opts, jsonLd: clubLd(c, lang, abs), preload: '<link rel="preload" href="/assets/video/hero-poster.webp" as="image" fetchpriority="high">' })}
<body>
  <a class="skip" href="#main">${esc(ui.skip)}</a>

  <div class="loader" aria-hidden="true">
    <div class="loader__stage">
      <svg class="loader__target" viewBox="0 0 200 200" focusable="false">
        <circle class="loader__ring loader__ring--1" cx="100" cy="100" r="94" pathLength="1"/>
        <circle class="loader__ring loader__ring--2" cx="100" cy="100" r="70" pathLength="1"/>
        <circle class="loader__ring loader__ring--3" cx="100" cy="100" r="46" pathLength="1"/>
        <circle class="loader__ring loader__ring--4" cx="100" cy="100" r="22" pathLength="1"/>
        <path class="loader__cross" d="M100 2v60M100 138v60M2 100h60M138 100h60" pathLength="1"/>
        <circle class="loader__ripple" cx="100" cy="100" r="22"/>
        <circle class="loader__hit" cx="100" cy="100" r="7"/>
      </svg>
      <img class="loader__logo" src="/assets/img/ui/logo-gold.webp" alt="" width="600" height="216">
    </div>
  </div>

  ${navHtml({ lang, ui, s, home: true, langHrefs: homeHrefs() })}

  ${toTopHtml(ui, '#pocetna')}

  <main id="main">
    <section class="hero" id="pocetna" aria-label="SK Target">
      <video class="hero__video" muted loop playsinline preload="none" poster="/assets/video/hero-poster.webp" aria-hidden="true"
        data-src-hd="/assets/video/hero-720.mp4" data-src-sd="/assets/video/hero-480.mp4"></video>
      <div class="hero__shade" aria-hidden="true"></div>
      <div class="hero__lines" aria-hidden="true"></div>
      <div class="hero__reticle" aria-hidden="true">${RETICLE}</div>
      <div class="hero__inner">
        <h1 class="hero__title" data-hero>${esc(t(c.hero.title))}</h1>
        <div class="hero__actions" data-hero>
          <a class="btn btn--primary btn--lg" href="#about">${esc(ui.learnMore)} <span class="btn__icon">${ICON.arrow}</span></a>
          <a class="btn btn--ghost btn--lg" href="#uclani-se">${esc(ui.nav.join)}</a>
        </div>
      </div>
    </section>

    <section class="cup" id="kup" aria-labelledby="kup-title" data-live="${esc(t(c.cup.live))}">
      <div class="cup__inner wrap">
        <div class="cup__head">
          <p class="eyebrow eyebrow--plain" data-reveal><span class="eyebrow__dot" aria-hidden="true"></span>${esc(ui.cupEyebrow)}</p>
          <h2 class="cup__title" id="kup-title" data-reveal>${cupTitleHtml(t(c.cup.title))}</h2>
        </div>
        <ul class="cup__list" data-reveal="scale">
          ${['d', 'h', 'm', 's'].map((u, i) => `<li class="cup__unit"><span class="cup__num" data-unit="${u}">00</span><span class="cup__label">${esc(ui.cupUnits[i])}</span></li>`).join('\n          ')}
        </ul>
        <p class="cup__live" hidden aria-hidden="true"><span>🥳</span><span>🎯</span><span>🏆</span></p>
      </div>
    </section>

    <section class="about section" id="about" aria-labelledby="about-title">
      <div class="about__grid wrap">
        <div class="about__media" data-reveal="left">
          <figure class="about__img about__img--1"><img src="${asset(c.about.image1)}" alt="${esc(ui.aboutAlt1)}" width="600" height="740" loading="lazy" decoding="async"></figure>
          <figure class="about__img about__img--2"><img src="${asset(c.about.image2)}" alt="${esc(ui.aboutAlt2)}" width="600" height="740" loading="lazy" decoding="async"></figure>
          <div class="about__badge" aria-hidden="true">${RETICLE}<strong>${FOUNDED}</strong><span>${esc(ui.founded)}</span></div>
        </div>
        <div class="about__text" data-num="01">
          <h2 class="about__title" id="about-title" data-reveal>${esc(ui.aboutTitle[0])} <span>${esc(ui.aboutTitle[1])}</span></h2>
          <div class="about__desc" data-reveal>${richText(t(c.about.text))}</div>
          <a class="btn btn--primary btn--lg" href="#uclani-se" data-reveal>${esc(ui.aboutButton)} <span class="btn__icon">${ICON.arrow}</span></a>
        </div>
      </div>
      <ul class="stats wrap">
        ${(c.stats || []).map((st) => `<li class="stat" data-reveal="card">
          <span class="stat__icon">${ICON[st.icon] || ICON.target}</span>
          <strong class="stat__num" data-count="${esc(st.value)}">${esc(st.value)}</strong>
          <span class="stat__label">${esc(t(st.label))}</span>
        </li>`).join('\n        ')}
      </ul>
    </section>

    <section class="news section" id="vijesti" aria-labelledby="vijesti-title">
      <div class="wrap news__head">
        ${sectionHead('vijesti', '02', ui.newsTitle, ui.newsSubtitle)}
        <div class="news__controls">
          <button class="icon-btn" type="button" data-news-prev aria-label="${esc(ui.prev)}">${ICON.left}</button>
          <button class="icon-btn" type="button" data-news-next aria-label="${esc(ui.next)}">${ICON.right}</button>
        </div>
      </div>
      <div class="news__track" data-news tabindex="0" role="region" aria-label="${esc(ui.newsTitle)}">
        ${news.map((e) => newsCard(e, lang, ui)).join('\n        ')}
      </div>
      <div class="wrap"><div class="news__progress" aria-hidden="true"><span></span></div></div>
    </section>

    <section class="join section" id="uclani-se" aria-labelledby="uclani-se-title">
      <div class="wrap">
        ${sectionHead('uclani-se', '03', ui.joinTitle, ui.joinSubtitle)}
        <div class="join__grid">
          <div class="join__info" data-reveal="left">
            <div class="join__info-bg" aria-hidden="true">${RETICLE}</div>
            <h3 class="join__title">${esc(t(c.join.title))}</h3>
            <p class="join__text">${esc(t(c.join.text))}</p>
            <div class="join__workshop">
              <span class="join__workshop-icon">${ICON.target}</span>
              <div>
                <h4>${esc(t(c.join.workshopTitle))}</h4>
                <p>${esc(t(c.join.workshopText))}</p>
              </div>
            </div>
          </div>
          <form class="form" id="join-form" novalidate data-reveal="right">
            <div class="form__row">
              <label class="field"><input name="name" type="text" placeholder=" " autocomplete="name" maxlength="80" required><span class="field__label">${esc(ui.form.name)}</span></label>
              <label class="field"><input name="email" type="email" placeholder=" " autocomplete="email" maxlength="120" required><span class="field__label">${esc(ui.form.email)}</span></label>
            </div>
            <div class="form__row">
              <label class="field"><input name="phone" type="tel" placeholder=" " autocomplete="tel" inputmode="tel" maxlength="25" required><span class="field__label">${esc(ui.form.phone)}</span></label>
              <div class="field field--date" data-cal='${esc(JSON.stringify(ui.form.cal))}'>
                <label><input name="birth" type="text" placeholder="${esc(ui.form.birthFmt)}" inputmode="numeric" maxlength="10" autocomplete="bday" required><span class="field__label">${esc(ui.form.birth)}<span class="field__fmt"> (${esc(ui.form.birthFmt)})</span></span></label>
                <button class="field__cal" type="button" aria-label="${esc(ui.form.cal.open)}" aria-haspopup="dialog" aria-expanded="false">${ICON.calendar}</button>
              </div>
            </div>
            <label class="field field--grow"><textarea name="message" placeholder=" " maxlength="1500" rows="5"></textarea><span class="field__label">${esc(ui.form.message)}</span></label>
            <label class="hp" aria-hidden="true">Website<input name="website" type="text" tabindex="-1" autocomplete="off"></label>
            <p class="form__note">${esc(ui.joinNote)} <a href="${L.privacy}">${esc(ui.privacyMore)}</a></p>
            <div class="form__actions">
              <button class="btn btn--primary btn--lg" type="submit">${esc(ui.form.send)}</button>
              <p class="form__msg" role="status" aria-live="polite"></p>
            </div>
          </form>
        </div>
      </div>
    </section>

    <section class="stories section" aria-labelledby="stories-title">
      <div class="wrap">
        <header class="section-head section-head--center" data-num="04">
          <h2 class="section-title" id="stories-title" data-split>${esc(ui.storiesTitle)}</h2>
        </header>
        <div class="stories__grid">
          ${(c.stories || []).map((st) => `<figure class="story" data-reveal="story">
            <div class="story__photo"><img src="${asset(st.image)}" alt="${esc(st.name)}" width="600" height="760" loading="lazy" decoding="async"></div>
            <figcaption class="story__body">
              <span class="story__mark" aria-hidden="true">${ICON.quote}</span>
              <blockquote class="story__text"><p>${esc(t(st.text))}</p></blockquote>
              <h3 class="story__name">${esc(st.name)}</h3>
            </figcaption>
          </figure>`).join('\n          ')}
        </div>
      </div>
      <figure class="quote wrap">
        <span class="quote__mark" aria-hidden="true" data-reveal="scale">${ICON.quote}</span>
        <blockquote class="quote__text" data-words><p>${esc(t(c.quote.text))}</p></blockquote>
        <figcaption class="quote__author" data-reveal><span class="quote__line" aria-hidden="true"></span>${esc(t(c.quote.author))}</figcaption>
      </figure>
    </section>

    <section class="gallery section" id="galerija" aria-labelledby="galerija-title">
      <div class="wrap">
        ${sectionHead('galerija', '05', ui.galleryTitle, ui.gallerySubtitle)}
        <ul class="gallery__grid" data-gallery>
          ${galleryItems(gallery, ui, { visible: VISIBLE })}
        </ul>
        ${gallery.length > VISIBLE ? `<div class="center"><button class="btn btn--ghost btn--lg" type="button" data-gallery-more aria-expanded="false">${esc(ui.showMore)}</button></div>` : ''}
      </div>
    </section>

    <section class="faq section" id="faq" aria-labelledby="faq-title">
      <div class="wrap faq__grid">
        <div class="faq__aside">
          ${sectionHead('faq', '06', ui.faqTitle, ui.faqSubtitle)}
          <div class="ask-card" data-reveal>
            <h3 class="ask__title">${esc(ui.askTitle)}</h3>
            <form class="ask" id="ask-form" novalidate>
              <label class="ask__field"><span class="sr-only">${esc(ui.askPlaceholder)}</span><input name="question" type="text" placeholder="${esc(ui.askPlaceholder)}" maxlength="600" autocomplete="off" required></label>
              <label class="hp" aria-hidden="true">Website<input name="website" type="text" tabindex="-1" autocomplete="off"></label>
              <button class="btn btn--primary" type="submit">${esc(ui.askSend)}</button>
              <p class="form__msg" role="status" aria-live="polite"></p>
            </form>
          </div>
        </div>
        <div class="faq__list">
          ${(c.faq || []).map((f, i) => `<div class="faq-item" data-reveal>
            <h3 class="faq-item__h"><button class="faq-item__q" type="button" id="faq-q-${i}" aria-expanded="false" aria-controls="faq-a-${i}"><span class="faq-item__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="faq-item__text">${esc(t(f.q))}</span><span class="faq-item__icon" aria-hidden="true"></span></button></h3>
            <div class="faq-item__a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}"><div class="faq-item__inner">${richText(t(f.a))}</div></div>
          </div>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="sponsors" aria-labelledby="sponsors-title">
      <h2 class="sponsors__title" id="sponsors-title" data-reveal>${esc(ui.sponsorsTitle)}</h2>
      <div class="marquee" data-reveal>
        ${[0, 1].map((copy) => `<ul class="marquee__row"${copy ? ' aria-hidden="true"' : ''}>
          ${(c.sponsors || []).map((sp) => `<li>${sp.url ? `<a href="${esc(sp.url)}" ${ext}${copy ? ' tabindex="-1"' : ''}>` : '<span>'}<img src="${asset(sp.logo)}" alt="${copy ? '' : esc(sp.name)}" width="240" height="120" loading="lazy" decoding="async">${sp.url ? '</a>' : '</span>'}</li>`).join('')}
        </ul>`).join('\n        ')}
      </div>
    </section>

    <section class="contact section" id="kontakt" aria-labelledby="kontakt-title">
      <div class="wrap">
        ${sectionHead('kontakt', '07', ui.contactTitle, ui.contactSubtitle)}
        <div class="contact__grid">
          <a class="ccard ccard--email" href="mailto:${esc(s.email)}" data-reveal="card">
            <span class="ccard__icon">${ICON.mail}</span>
            <span class="ccard__main">
              <span class="ccard__label">${esc(ui.emailTitle)} · ${esc(ui.emailNote)}</span>
              <span class="ccard__value ccard__value--email">${esc(s.email).replace('@', '<wbr>@')}</span>
            </span>
            <span class="ccard__go" aria-hidden="true">${ICON.arrowUp}</span>
          </a>
          <div class="ccard ccard--phones" data-reveal="card">
            <div class="ccard__head"><span class="ccard__icon">${ICON.phone}</span><h3 class="ccard__label">${esc(ui.phonesTitle)}</h3></div>
            <ul class="phones">
              ${(c.phones || []).map((p) => `<li><a class="phones__row" href="${tel(p.number)}"><span class="phones__num">${esc(p.number)}</span><span class="phones__role">${esc(t(p.role))}</span></a></li>`).join('\n              ')}
            </ul>
          </div>
          <div class="ccard ccard--map" data-reveal="card">
            ${s.mapEmbed ? `<iframe title="${esc(ui.mapTitle)}" data-src="${esc(s.mapEmbed)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>` : ''}
          </div>
          <div class="ccard ccard--place" data-reveal="card">
            <div class="place__item">
              <span class="ccard__icon">${ICON.pin}</span>
              <span class="place__text"><span class="ccard__label">${esc(ui.location)}</span><span class="place__value">${esc(s.addressStreet)}, ${esc(s.addressCity)}</span></span>
            </div>
            <div class="place__item">
              <span class="ccard__icon">${ICON.clock}</span>
              <span class="place__text"><span class="ccard__label">${esc(ui.hoursTitle.replace(/:$/, ''))} · ${esc(t(c.hours.label))}</span><span class="place__value">${esc(t(c.hours.time))}</span></span>
            </div>
            ${s.mapClubLink ? `<a class="btn btn--ghost btn--sm place__btn" href="${esc(s.mapClubLink)}" ${ext}>${esc(ui.openMap)} <span class="btn__icon">${ICON.arrowUp}</span></a>` : ''}
          </div>
        </div>
      </div>
    </section>
  </main>

  ${footerHtml({ c, lang, ui, home: true, year })}

  ${lightboxHtml(ui)}

  ${askDialogHtml(ui, L)}

  ${pageDataHtml(c, lang, opts)}
</body>
</html>
`;
}

// Stranica jednog članka (vijesti). entry dolazi iz newsEntries(c).
export function renderArticle(c, lang, entry, opts = {}) {
  const ui = UI[lang];
  const A = ui.article;
  const L = LANGS[lang];
  const s = c.settings || {};
  const year = opts.year || new Date().getFullYear();
  const siteUrl = (opts.siteUrl || '').replace(/\/$/, '');
  const abs = siteUrl ? (p) => siteUrl + p : null;
  const t = (v) => tr(v, lang);
  const { n, slug } = entry;
  const path = articlePath(lang, slug);
  const hrefs = Object.fromEntries(Object.keys(LANGS).map((k) => [k, articlePath(k, slug)]));
  const headline = t(n.text);
  const body = t(n.body);
  // Naslovna slika pa ostale fotografije, sve u jednoj kliznoj traci sa strelicama.
  const photos = [n.image, ...(n.images || [])].filter(Boolean);
  const others = newsEntries(c).filter((e) => e.slug !== slug);
  const backHref = `${L.path === '/' ? '/' : L.path}#vijesti`;
  const description = (body || headline).replace(/\s+/g, ' ').trim().slice(0, 160);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'NewsArticle',
    headline: headline.slice(0, 110), datePublished: n.date, inLanguage: L.htmlLang,
    image: abs && n.image ? [abs(asset(n.image))] : undefined,
    mainEntityOfPage: abs ? abs(path) : undefined,
    author: { '@type': 'Organization', name: NAME },
    publisher: { '@type': 'Organization', name: NAME, logo: abs ? { '@type': 'ImageObject', url: abs('/icon-512.png') } : undefined },
  };

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
${headHtml({ lang, ui, title: `${headline} | ${NAME}`, description, path, alternates: hrefs, opts, ogType: 'article', ogImage: n.image ? asset(n.image) : '', jsonLd })}
<body class="page-article">
  <a class="skip" href="#main">${esc(ui.skip)}</a>

  ${navHtml({ lang, ui, s, home: false, langHrefs: hrefs })}

  ${toTopHtml(ui, '#main')}

  <main id="main">
    <article class="article">
      <header class="article__head wrap">
        <a class="article__back" href="${backHref}">${ICON.left}<span>${esc(A.back)}</span></a>
        <p class="article__meta" data-reveal><span class="article__tag">${esc(t(n.title))}</span><time datetime="${esc(n.date)}">${esc(formatDate(n.date, lang))}</time></p>
        <h1 class="article__title" data-split>${esc(headline)}</h1>
      </header>
      ${photos.length ? `<section class="article__media wrap" aria-label="${esc(A.photos)}" data-reveal="scale">
        <div class="slider${photos.length > 1 ? ' has-many' : ''}" data-slider>
          <div class="slider__track" data-slider-track${photos.length > 1 ? ` tabindex="0" role="region" aria-label="${esc(A.photos)}"` : ''}>
            ${photos.map((src, i) => `<div class="slider__slide"><a class="gallery__link" href="${asset(src)}" data-index="${i}" aria-label="${esc(ui.photo)} ${i + 1}"><img class="slider__bg" src="${asset(src)}" alt="" width="1600" height="1000"${i ? ' loading="lazy"' : ''} decoding="async"><img class="slider__img" src="${asset(src)}" alt="${esc(headline.slice(0, 60))} ${i + 1}" width="1600" height="1000"${i ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"><span class="gallery__zoom" aria-hidden="true">${ICON.zoom}</span></a></div>`).join('\n            ')}
          </div>
          ${photos.length > 1 ? `<button class="icon-btn slider__btn slider__btn--prev" type="button" data-slider-prev aria-label="${esc(ui.prev)}">${ICON.left}</button>
          <button class="icon-btn slider__btn slider__btn--next" type="button" data-slider-next aria-label="${esc(ui.next)}">${ICON.right}</button>
          <p class="slider__count" aria-live="polite"><span data-slider-count>1</span> / ${photos.length}</p>` : ''}
        </div>
        ${photos.length > 1 ? `<ul class="slider__thumbs" aria-hidden="true">
          ${photos.map((src, i) => `<li><button class="slider__thumb${i ? '' : ' is-active'}" type="button" tabindex="-1" data-slider-to="${i}"><img src="${asset(src)}" alt="" width="160" height="110" loading="lazy" decoding="async"></button></li>`).join('\n          ')}
        </ul>` : ''}
      </section>` : ''}
      <div class="article__content wrap">
        ${body ? `<div class="article__body" data-reveal>${richText(body)}</div>` : ''}
        <div class="article__actions" data-reveal>
          <a class="btn btn--ghost" href="${backHref}">${esc(A.back)} <span class="btn__icon">${ICON.arrow}</span></a>
        </div>
      </div>
    </article>

    ${others.length ? `<section class="news more-news section" aria-labelledby="more-title">
      <div class="wrap news__head">
        <header class="section-head"><h2 class="section-title" id="more-title" data-split>${esc(A.more)}</h2></header>
        <div class="news__controls">
          <button class="icon-btn" type="button" data-news-prev aria-label="${esc(ui.prev)}">${ICON.left}</button>
          <button class="icon-btn" type="button" data-news-next aria-label="${esc(ui.next)}">${ICON.right}</button>
        </div>
      </div>
      <div class="news__track" data-news tabindex="0" role="region" aria-label="${esc(A.more)}">
        ${others.map((e) => newsCard(e, lang, ui)).join('\n        ')}
      </div>
      <div class="wrap"><div class="news__progress" aria-hidden="true"><span></span></div></div>
    </section>` : ''}
  </main>

  ${footerHtml({ c, lang, ui, home: false, year })}

  ${lightboxHtml(ui)}

  ${pageDataHtml(c, lang, opts)}
</body>
</html>
`;
}

// Stranica 404 (jedna za sve jezike).
export function renderNotFound(opts = {}) {
  const v = opts.version || '1';
  return `<!DOCTYPE html>
<html lang="bs">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>404 | ${NAME}</title>
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#0a0a0a">
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="stylesheet" href="/css/site.css?v=${v}">
</head>
<body>
  <main class="notfound">
    <div>
      <img class="notfound__logo" src="/assets/img/ui/logo-white.webp" alt="${NAME}" width="600" height="216">
      <p class="notfound__code">404</p>
      <p class="notfound__text">${esc(UI.bs.notFound)}<br><span lang="en">${esc(UI.en.notFound)}</span><br><span lang="de">${esc(UI.de.notFound)}</span></p>
      <div class="notfound__links">
        ${Object.entries(LANGS).map(([k, l]) => `<a class="btn btn--outline" href="${l.path}" hreflang="${l.htmlLang}">${esc(UI[k].home)} · ${l.label}</a>`).join('\n        ')}
      </div>
    </div>
  </main>
</body>
</html>
`;
}
