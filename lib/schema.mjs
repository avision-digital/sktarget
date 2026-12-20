// Opis sadržaja sajta: iz njega admin pravi forme, a server i build provjeravaju podatke.
// Radi i u browseru i u Node.js (bez zavisnosti).

export const CONTENT_LANGS = [
  { code: 'bs', label: 'BOS' },
  { code: 'en', label: 'ENG' },
  { code: 'de', label: 'DEU' },
];

export const IMAGE_PATH = /^(assets|uploads)\/[a-z0-9][a-z0-9/_.-]*\.(webp|jpe?g|png|svg)$/i;
export const PDF_PATH = /^uploads\/[a-z0-9][a-z0-9/_.-]*\.pdf$/i;
export const UPLOAD_PATH = /^uploads\/\d{4}\/[a-z0-9][a-z0-9_-]{0,80}\.(webp|jpe?g|png|pdf)$/;

const t = (label, max, extra = {}) => ({ type: 'text', label, max, ...extra });
const i18n = (label, max, extra = {}) => ({ type: 'i18n', label, max, ...extra });
const area = (label, max, extra = {}) => ({ type: 'i18n', label, max, multiline: true, ...extra });

export const SCHEMA = {
  type: 'object',
  fields: {
    settings: {
      type: 'object', label: 'Postavke', icon: 'settings',
      fields: {
        cupDate: { type: 'datetime', label: 'Datum i vrijeme Travnik Kupa', help: 'Odbrojavanje na početnoj stranici (vrijeme u BiH). Na dan kupa sajt prikazuje slavlje (kup traje jedan dan), a onda sam odbrojava do istog datuma iduće godine.' },
        bilten: { type: 'pdf', label: 'Bilten (PDF, najviše 3 MB)', optional: true, help: 'Dugme "Preuzmi" u footeru. Dok nema PDF-a, dugme piše "Uskoro".' },
        email: { type: 'email', label: 'Email kluba' },
        footerPhone: { type: 'tel', label: 'Telefon u footeru', optional: true },
        addressCity: t('Grad (footer)', 80),
        addressStreet: t('Ulica (footer)', 80),
        mapCityLink: { type: 'url', label: 'Link na grad u Google mapama', optional: true },
        mapClubLink: { type: 'url', label: 'Link na klub u Google mapama', optional: true },
        mapEmbed: { type: 'url', label: 'Google mapa za ugradnju (src iz "Embed a map")', optional: true, prefix: 'https://www.google.com/maps/embed?', help: 'U Google mapama: Podijeli → Ugradi mapu → kopirajte samo adresu iz src="…".' },
        instagram: { type: 'url', label: 'Instagram', optional: true },
        facebook: { type: 'url', label: 'Facebook', optional: true },
        tiktok: { type: 'url', label: 'TikTok', optional: true },
      },
    },
    hero: {
      type: 'object', label: 'Početna', icon: 'home',
      fields: {
        title: i18n('Naslov (slogan)', 160, { help: 'Veliki naslov na početku stranice. Isti slogan stoji i u footeru.' }),
      },
    },
    cup: {
      type: 'object', label: 'Travnik Kup', icon: 'timer',
      fields: {
        title: i18n('Naslov iznad odbrojavanja', 80),
        live: i18n('Naslov dok traje kup', 80),
      },
    },
    about: {
      type: 'object', label: 'O klubu', icon: 'info',
      fields: {
        text: area('Tekst', 4000, { help: 'Prazan red pravi novi pasus.' }),
        image1: { type: 'image', label: 'Slika 1 (zlatni okvir)', maxSide: 1000 },
        image2: { type: 'image', label: 'Slika 2 (bijeli okvir)', maxSide: 1000 },
      },
    },
    stats: {
      type: 'list', label: 'Uspjesi (brojevi)', icon: 'trophy', min: 1, max: 8, itemLabel: (it) => it.value,
      item: {
        icon: { type: 'select', label: 'Ikona', options: [['trophy', 'Pehar'], ['laurel', 'Lovorov vijenac'], ['medal', 'Medalja'], ['target', 'Meta']] },
        value: t('Broj', 12, { pattern: '^[0-9]+([.,][0-9]+)?\\+?$', patternHelp: 'Samo broj, npr. 134 ili 598.5' }),
        label: i18n('Opis', 40),
      },
    },
    news: {
      type: 'list', label: 'Vijesti', icon: 'news', max: 15, autoDrop: 'date', newFirst: true, itemLabel: (it, lang) => (it.text && it.text[lang]) || '',
      help: 'Na sajtu se vijesti same slažu po datumu, najnovija prva. Svaka vijest ima svoju stranicu (članak) sa punim tekstom i fotografijama. Može ih biti najviše 15: kad dodate 16., najstarija se sama ukloni (dok ne sačuvate, „Otkaži” je vraća).',
      item: {
        image: { type: 'image', label: 'Naslovna slika', maxSide: 1600 },
        date: { type: 'date', label: 'Datum' },
        title: i18n('Oznaka (npr. NOVI USPJEH)', 60),
        text: area('Naslov vijesti (vidi se na kartici i kao naslov članka)', 400),
        body: area('Tekst članka', 20000, { optional: true, help: 'Prazan red pravi novi pasus, a red koji počinje sa "- " postaje stavka liste.' }),
        images: { type: 'images', label: 'Dodatne fotografije (uz naslovnu)', max: 24, maxSide: 1600, optional: true, help: 'Možete odabrati više slika odjednom. U članku stoje zajedno s naslovnom slikom u traci koja se lista strelicama, a klikom se otvaraju preko cijelog ekrana.' },
        slug: { type: 'id', label: 'Adresa članka', optional: true, max: 64, help: 'Dio linka članka, npr. svecana-akademija. Ako ostane prazno, napravi se sam iz naslova pri čuvanju. Poslije objave ga ne mijenjajte, jer se stari link više neće otvarati.' },
      },
    },
    join: {
      type: 'object', label: 'Učlani se', icon: 'user',
      fields: {
        title: i18n('Naslov', 120),
        text: area('Tekst', 800),
        workshopTitle: i18n('Naslov radionice', 160),
        workshopText: area('Tekst o radionici', 800),
      },
    },
    stories: {
      type: 'list', label: 'Priče strijelaca', icon: 'quote', max: 6, itemLabel: (it) => it.name,
      item: {
        name: t('Ime i prezime', 80),
        image: { type: 'image', label: 'Fotografija (najbolje PNG bez pozadine)', maxSide: 900, keepAlpha: true },
        text: area('Priča', 1500),
      },
    },
    quote: {
      type: 'object', label: 'Citat', icon: 'quote',
      fields: {
        text: area('Citat', 400),
        author: i18n('Autor', 80),
      },
    },
    gallery: {
      type: 'list', label: 'Galerija', icon: 'image', max: 300, gallery: true,
      help: 'Prvih 12 slika vidi se odmah, ostale nakon klika na "Prikaži više".',
      item: {
        src: { type: 'image', label: 'Slika', maxSide: 1600 },
        thumb: { type: 'image', label: 'Mala slika', maxSide: 640 },
      },
    },
    faq: {
      type: 'list', label: 'Česta pitanja', icon: 'help', max: 30, itemLabel: (it, lang) => (it.q && it.q[lang]) || '',
      item: {
        q: i18n('Pitanje', 200),
        a: area('Odgovor', 3000, { help: 'Prazan red pravi novi pasus, a red koji počinje sa "- " postaje stavka liste.' }),
      },
    },
    sponsors: {
      type: 'list', label: 'Sponzori', icon: 'handshake', max: 40, itemLabel: (it) => it.name,
      item: {
        name: t('Naziv', 80),
        logo: { type: 'image', label: 'Logo (najbolje PNG bez pozadine)', maxSide: 600, keepAlpha: true },
        url: { type: 'url', label: 'Web stranica', optional: true },
      },
    },
    phones: {
      type: 'list', label: 'Telefoni', icon: 'phone', min: 1, max: 6, itemLabel: (it) => it.number,
      item: {
        number: { type: 'tel', label: 'Broj' },
        role: i18n('Uloga (npr. predsjednica)', 60),
      },
    },
    hours: {
      type: 'object', label: 'Radno vrijeme', icon: 'clock',
      fields: {
        label: i18n('Dani', 60),
        time: i18n('Vrijeme', 60),
      },
    },
    footer: {
      type: 'object', label: 'Footer', icon: 'layout',
      fields: {
        about: area('Kratko o klubu (ispod loga u footeru)', 300, { optional: true }),
        biltenTitle: i18n('Naslov iznad dugmeta za bilten', 80),
        memorial: i18n('Tekst sjećanja', 200),
      },
    },
    privacy: {
      type: 'object', label: 'Politika privatnosti', icon: 'shield',
      help: 'Stranica /privatnost (EN /english/privacy, DE /german/datenschutz), link je u footeru i ispod forme Učlani se. Kad promijenite tekst, promijenite i datum posljednje izmjene.',
      fields: {
        updated: { type: 'date', label: 'Datum posljednje izmjene' },
        intro: area('Uvod (ispod naslova)', 600),
        sections: {
          type: 'list', label: 'Odjeljci', min: 1, max: 20, itemLabel: (it, lang) => (it.title && it.title[lang]) || '',
          item: {
            title: i18n('Naslov odjeljka', 120),
            text: area('Tekst', 6000, { help: 'Prazan red pravi novi pasus, red koji počinje sa "- " postaje stavka liste, a red koji počinje sa "## " postaje podnaslov. Email adrese i linkovi (https://…) sami postaju klikabilni.' }),
            cookies: { type: 'select', label: 'Tabela kolačića ispod teksta', options: [['ne', 'Ne'], ['da', 'Da, prikaži tabelu kolačića']] },
          },
        },
        cookies: {
          type: 'list', label: 'Tabela kolačića', max: 15, itemLabel: (it, lang) => (it.name && it.name[lang]) || '',
          help: 'Prikazuje se ispod odjeljka kod kojeg je uključena "Tabela kolačića ispod teksta". Svaki kolačić, sessionStorage ili vanjski servis koji sajt koristi treba biti ovdje.',
          item: {
            name: i18n('Naziv', 80),
            provider: i18n('Pružalac', 60),
            purpose: i18n('Svrha', 300),
            kind: i18n('Vrsta (npr. neophodno, treća strana)', 60),
            duration: i18n('Trajanje', 200),
          },
        },
      },
    },
  },
};

export class ValidationError extends Error {
  constructor(path, message) { super(`${path}: ${message}`); this.path = path; }
}

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const cleanStr = (v, multiline) => {
  let s = String(v ?? '').replace(/\r\n?/g, '\n').replace(CTRL, '');
  if (!multiline) s = s.replace(/\n+/g, ' ');
  return s.trim();
};

function checkUrl(s, path, f) {
  let u;
  try { u = new URL(s); } catch (e) { throw new ValidationError(path, 'neispravan link'); }
  if (!['https:', 'http:'].includes(u.protocol)) throw new ValidationError(path, 'link mora počinjati sa https://');
  if (f.prefix && !s.startsWith(f.prefix)) throw new ValidationError(path, `link mora počinjati sa ${f.prefix}`);
  return u.href === s || u.href === s + '/' ? s : u.href;
}

function validateField(f, v, path) {
  const req = !f.optional;
  switch (f.type) {
    case 'i18n': {
      const out = {};
      const src = v && typeof v === 'object' ? v : {};
      for (const { code } of CONTENT_LANGS) {
        const s = cleanStr(src[code], f.multiline);
        if (s.length > f.max) throw new ValidationError(`${path}.${code}`, `najviše ${f.max} znakova`);
        out[code] = s;
      }
      if (req && !out.bs) throw new ValidationError(`${path}.bs`, 'obavezno polje (bosanski)');
      // Tekst se upisuje na sva tri jezika: ako je bilo koji upisan, moraju biti svi.
      if (CONTENT_LANGS.some(({ code }) => out[code])) {
        const miss = CONTENT_LANGS.find(({ code }) => !out[code]);
        if (miss) throw new ValidationError(`${path}.${miss.code}`, `nedostaje tekst na jeziku ${miss.label}`);
      }
      return out;
    }
    case 'text': case 'id': case 'email': case 'tel': case 'url': case 'date': case 'datetime': case 'image': case 'pdf': case 'select': {
      const s = cleanStr(v, false);
      if (!s) {
        if (req) throw new ValidationError(path, 'obavezno polje');
        return '';
      }
      const max = f.max || (f.type === 'url' ? 2000 : 300);
      if (s.length > max) throw new ValidationError(path, `najviše ${max} znakova`);
      if (f.type === 'text' && f.pattern && !new RegExp(f.pattern).test(s)) throw new ValidationError(path, f.patternHelp || 'neispravan format');
      if (f.type === 'id' && !/^[A-Za-z0-9_-]{1,64}$/.test(s)) throw new ValidationError(path, 'samo slova bez kvačica, brojevi, _ i -');
      if (f.type === 'email' && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(s)) throw new ValidationError(path, 'neispravan email');
      if (f.type === 'tel' && !/^\+?[0-9 ()/-]{6,25}$/.test(s)) throw new ValidationError(path, 'neispravan broj telefona');
      if (f.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new ValidationError(path, 'datum mora biti u obliku GGGG-MM-DD');
      if (f.type === 'datetime' && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) throw new ValidationError(path, 'neispravan datum i vrijeme');
      if (f.type === 'image' && (!IMAGE_PATH.test(s) || s.includes('..'))) throw new ValidationError(path, 'neispravna slika');
      if (f.type === 'pdf' && (!PDF_PATH.test(s) || s.includes('..'))) throw new ValidationError(path, 'neispravan PDF');
      if (f.type === 'select' && !f.options.some(([k]) => k === s)) throw new ValidationError(path, 'nepoznata vrijednost');
      if (f.type === 'url') return checkUrl(s, path, f);
      return s;
    }
    case 'images': {
      // Lista putanja do slika (npr. fotografije u članku).
      const arr = Array.isArray(v) ? v : [];
      if (f.max && arr.length > f.max) throw new ValidationError(path, `najviše ${f.max} slika`);
      const out = arr.map((x, i) => validateField({ type: 'image', label: f.label }, x, `${path}[${i + 1}]`));
      if (req && !out.length) throw new ValidationError(path, 'dodajte bar jednu sliku');
      return out;
    }
    case 'object': {
      const src = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      const out = {};
      for (const [k, sub] of Object.entries(f.fields)) out[k] = validateField(sub, src[k], path ? `${path}.${k}` : k);
      return out;
    }
    case 'list': {
      if (!Array.isArray(v)) throw new ValidationError(path, 'mora biti lista');
      if (f.max && v.length > f.max) throw new ValidationError(path, `najviše ${f.max} stavki`);
      if (f.min && v.length < f.min) throw new ValidationError(path, `najmanje ${f.min} stavki`);
      return v.map((it, i) => validateField({ type: 'object', fields: f.item }, it, `${path}[${i + 1}]`));
    }
    default:
      throw new ValidationError(path, 'nepoznat tip polja');
  }
}

// Vraća očišćen sadržaj (bez nepoznatih polja) ili baca ValidationError.
export function validateContent(content) {
  if (!content || typeof content !== 'object') throw new ValidationError('sadržaj', 'nije objekat');
  return validateField(SCHEMA, content, '');
}

// Sve putanje do fajlova (slike, PDF) koje sadržaj koristi.
export function collectFiles(content) {
  const out = new Set();
  const walk = (f, v) => {
    if (!v) return;
    if (f.type === 'image' || f.type === 'pdf') { if (typeof v === 'string' && v) out.add(v); }
    else if (f.type === 'images' && Array.isArray(v)) v.forEach((x) => { if (typeof x === 'string' && x) out.add(x); });
    else if (f.type === 'object') for (const [k, sub] of Object.entries(f.fields)) walk(sub, v[k]);
    else if (f.type === 'list' && Array.isArray(v)) v.forEach((it) => walk({ type: 'object', fields: f.item }, it));
  };
  walk(SCHEMA, content);
  return [...out];
}

// Adresa članka iz teksta: mala slova bez kvačica, riječi spojene crticom.
export function slugify(text, max = 64) {
  const map = { č: 'c', ć: 'c', đ: 'dj', š: 's', ž: 'z', ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };
  const s = String(text || '').toLowerCase()
    .replace(/[čćđšžäöüß]/g, (ch) => map[ch])
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length <= max) return s;
  // Skrati na cijelu riječ.
  const cut = s.slice(0, max + 1);
  const at = cut.lastIndexOf('-');
  return (at > max / 2 ? cut.slice(0, at) : s.slice(0, max)).replace(/-+$/g, '');
}

// Jedinstvene adrese za sve vijesti (upisana adresa ili datum + naslov).
export function newsSlugs(news) {
  const used = new Set();
  return (news || []).map((n) => {
    const base = slugify(n.slug) || slugify((n.text && n.text.bs) || '', 60) || slugify(n.date) || 'vijest';
    let s = base;
    for (let i = 2; used.has(s); i += 1) s = `${base}-${i}`;
    used.add(s);
    return s;
  });
}

// Pretvara ključ greške ("news[2].text.en") u čitljiv opis za admin.
export function describePath(path) {
  const parts = String(path).split('.');
  const labels = [];
  let f = SCHEMA;
  for (const part of parts) {
    const m = /^(\w+)(?:\[(\d+)\])?$/.exec(part);
    if (!m) break;
    const [, key, idx] = m;
    const fields = f.type === 'list' ? f.item : f.fields;
    if (CONTENT_LANGS.some((l) => l.code === key) && f.type === 'i18n') { labels.push(key.toUpperCase()); break; }
    const sub = fields && fields[key];
    if (!sub) break;
    labels.push(sub.label || key);
    if (idx) labels.push(`#${idx}`);
    f = sub;
  }
  return labels.join(' › ');
}
