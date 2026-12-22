// Forme sa sajta (prijava za učlanjenje i pitanje) šalju mail klubu preko SMTP-a.
// POST /api/posalji  { kind: 'join' | 'ask', ... }
// GET  /api/posalji?provjera=1  provjeri postavke (prijava na SMTP) bez slanja maila; samo za
//                                prijavljenog admina (inače bi svako mogao vidjeti adresu primaoca
//                                i tjerati funkciju da se stalno prijavljuje na Gmail).
// GET  /api/posalji?izazov=1    izazov za zaštitu od botova (vidi ispod).
// Vercel Environment Variables: SMTP_USER (Gmail adresa kluba), SMTP_PASS (lozinka za aplikaciju);
// neobavezno MAIL_TO (kome ide mail; zadano je SMTP_USER), SMTP_HOST, SMTP_PORT.
import { handler, method, send, readJson, checkOrigin, clientIp, HttpError } from '../lib/server/http.mjs';
import { smtpConfig, smtpSend, buildMail } from '../lib/server/mail.mjs';
import { isLoggedIn } from '../lib/server/auth.mjs';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const EMAIL_RE = /^[^\s@<>"(),;:\\[\]]{1,64}@[^\s@<>"(),;:\\[\]]+\.[^\s@<>"(),;:\\[\]]{2,}$/;
const clean = (v, max) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const one = (v, max) => clean(v, max).replace(/\s+/g, ' ');

// Zaštita od spama: najviše 5 slanja u 10 minuta po IP adresi (po instanci funkcije).
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 5;
}

/* ---------- Zaštita od botova (bez vanjskih servisa) ----------
   1. Server izda potpisan izazov (vrijeme + slučajni dio + HMAC potpis).
   2. Browser nađe broj n tako da SHA-256("izazov:n") počinje s DIFF nula-bitova
      (oko pola sekunde u pozadini dok osoba popunjava formu; botu svako slanje košta).
   3. Server provjeri potpis, da je od izdavanja prošlo bar MIN_MS (čovjek ne popuni formu
      za 3 sekunde), da izazov nije stariji od MAX_MS i da nije već iskorišten.
   Uz to: polje-mamac, filter za linkove i ograničenje broja slanja po IP adresi. */
const DIFF = 14;
const MIN_MS = 3000;
const MAX_MS = 2 * 3600 * 1000;
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let localSecret = null;
function formSecret() {
  const e = process.env;
  if (e.FORM_SECRET || e.SESSION_SECRET) return e.FORM_SECRET || e.SESSION_SECRET;
  const base = `${e.ADMIN_PASSWORD || ''}|${e.SMTP_PASS || ''}|${e.GITHUB_TOKEN || ''}`;
  if (base !== '||') return createHash('sha256').update(`ssk-form|${base}`).digest('hex');
  return (localSecret ||= randomBytes(32).toString('hex')); // samo lokalno, bez ijedne tajne
}
const signPart = (payload) => b64url(createHmac('sha256', formSecret()).update(`form|${payload}`).digest()).slice(0, 22);
function issueChallenge() {
  const payload = `${Date.now().toString(36)}.${b64url(randomBytes(9))}`;
  return `${payload}.${signPart(payload)}`;
}
const zeroBits = (buf) => { let n = 0; for (const byte of buf) { if (byte === 0) { n += 8; continue; } n += Math.clz32(byte) - 24; break; } return n; };
const used = new Map();
function checkChallenge(c, n) {
  const parts = typeof c === 'string' && c.length < 80 ? c.split('.') : [];
  if (parts.length !== 3 || !/^\d{1,12}$/.test(String(n))) return 'neispravna';
  const [ts, rnd, sig] = parts;
  const want = Buffer.from(signPart(`${ts}.${rnd}`));
  const got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return 'neispravna';
  const age = Date.now() - parseInt(ts, 36);
  if (!(age >= MIN_MS)) return 'prebrzo';
  if (age > MAX_MS) return 'istekla';
  if (zeroBits(createHash('sha256').update(`${c}:${n}`).digest()) < DIFF) return 'neispravna';
  if (used.has(c)) return 'iskorištena';
  const now = Date.now();
  if (used.size > 5000) for (const [k, t] of used) if (now - t > MAX_MS) used.delete(k);
  used.set(c, now);
  return '';
}
// Linkovi su najčešći znak spama: u imenu, telefonu ili datumu ih nema, a u poruci najviše jedan.
const LINK_RE = /(https?:\/\/|www\.|\[url|<a\s|\b[a-z0-9-]{2,}\.(?:com|net|org|info|xyz|top|ru|cn|io|biz|site|online|shop|click|link)\b)/gi;
const links = (s) => (String(s).match(LINK_RE) || []).length;

const challengeHits = new Map();
function challengeLimited(ip) {
  const now = Date.now();
  const list = (challengeHits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  challengeHits.set(ip, list);
  if (challengeHits.size > 5000) challengeHits.clear();
  return list.length > 40;
}

function birthOk(s) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) return false;
  const [d, mo, y] = [+m[1], +m[2] - 1, +m[3]];
  const bd = new Date(Date.UTC(y, mo, d));
  const now = new Date();
  if (bd.getUTCFullYear() !== y || bd.getUTCMonth() !== mo || bd.getUTCDate() !== d || bd > now || y < 1900) return false;
  let age = now.getUTCFullYear() - y;
  if (now.getUTCMonth() < mo || (now.getUTCMonth() === mo && now.getUTCDate() < d)) age -= 1;
  return age >= 11;
}

const when = () => new Date().toLocaleString('bs-BA', { timeZone: 'Europe/Sarajevo', dateStyle: 'short', timeStyle: 'short' });

let check = null;
async function diagnose() {
  if (check && Date.now() - check.at < 60_000) return check.out;
  const cfg = smtpConfig();
  const out = { smtp: '', primalac: process.env.MAIL_TO || process.env.SMTP_USER || '' };
  if (!cfg.user || !cfg.pass) out.smtp = 'nije podešeno (nedostaje SMTP_USER ili SMTP_PASS)';
  else {
    try { await smtpSend(cfg); out.smtp = 'prijava uspjela'; } catch (e) { out.smtp = `greška: ${e.message}`; }
  }
  check = { at: Date.now(), out };
  return out;
}

export default handler(async (req, res) => {
  method(req, 'GET', 'POST');
  if (req.method === 'GET') {
    const q = new URL(req.url, 'http://x').searchParams;
    if (q.has('izazov')) {
      if (challengeLimited(clientIp(req) || 'x')) throw new HttpError(429, 'Previše zahtjeva. Pokušajte ponovo za nekoliko minuta.');
      return send(res, 200, { c: issueChallenge(), d: DIFF, min: MIN_MS });
    }
    if (!q.has('provjera')) throw new HttpError(405, 'Metoda nije dozvoljena.');
    if (!isLoggedIn(req)) throw new HttpError(401, 'Provjera je samo za admina: prijavite se na /admin pa ponovo otvorite ovu adresu.');
    return send(res, 200, await diagnose());
  }
  checkOrigin(req);
  const b = await readJson(req, 32 * 1024);
  // Polje-mamac: ljudi ga ne vide, botovi ga popune. Tiho "uspije".
  if (clean(b.website, 200)) return send(res, 200, { ok: true });
  const kind = b.kind === 'ask' ? 'ask' : b.kind === 'join' ? 'join' : '';
  if (!kind) throw new HttpError(400, 'Neispravan zahtjev.');

  let mail;
  let spam = false;
  if (kind === 'join') {
    const f = { name: one(b.name, 80), email: one(b.email, 120), phone: one(b.phone, 25), birth: one(b.birth, 10), message: clean(b.message, 1500) };
    if (!f.name || !f.email || !f.phone || !f.birth) throw new HttpError(400, 'Popunite sva obavezna polja.', { body: { field: 'required' } });
    if (!EMAIL_RE.test(f.email)) throw new HttpError(400, 'Neispravan email.', { body: { field: 'email' } });
    if (!/^\+?\d{6,20}$/.test(f.phone.replace(/[\s\-/().]/g, ''))) throw new HttpError(400, 'Neispravan broj telefona.', { body: { field: 'phone' } });
    if (!birthOk(f.birth)) throw new HttpError(400, 'Neispravan datum rođenja.', { body: { field: 'birth' } });
    spam = links(`${f.name} ${f.phone}`) > 0 || links(f.message) > 1;
    mail = {
      subject: `Nova prijava za učlanjenje: ${f.name}`,
      title: 'Nova prijava za učlanjenje (sajt)',
      rows: [['Ime i prezime', f.name], ['Email', f.email], ['Telefon', f.phone], ['Datum rođenja', f.birth.replace(/\//g, '.')], ['Napomena', f.message], ['Poslano', when()]],
      replyTo: { name: f.name, email: f.email },
      note: 'Odgovorite direktno na ovaj email: odgovor ide osobi koja se prijavila.',
    };
  } else {
    const f = { question: clean(b.question, 600), name: one(b.name, 80), email: one(b.email, 120), phone: one(b.phone, 25) };
    if (!f.question) throw new HttpError(400, 'Upišite pitanje.', { body: { field: 'required' } });
    // Bez kontakta klub ne može odgovoriti: ime i bar jedno od email / telefon.
    if (!f.name || (!f.email && !f.phone)) throw new HttpError(400, 'Upišite ime i email ili broj telefona.', { body: { field: 'required' } });
    if (f.email && !EMAIL_RE.test(f.email)) throw new HttpError(400, 'Neispravan email.', { body: { field: 'email' } });
    if (f.phone && !/^\+?\d{6,20}$/.test(f.phone.replace(/[\s\-/().]/g, ''))) throw new HttpError(400, 'Neispravan broj telefona.', { body: { field: 'phone' } });
    spam = links(`${f.name} ${f.phone}`) > 0 || links(f.question) > 1;
    mail = {
      subject: `Novo pitanje sa sajta: ${f.name}`,
      title: 'Novo pitanje sa sajta (Česta pitanja)',
      rows: [['Pitanje', f.question], ['Ime i prezime', f.name], ['Email', f.email], ['Telefon', f.phone], ['Poslano', when()]],
      replyTo: f.email ? { name: f.name, email: f.email } : undefined,
      note: f.email ? 'Odgovorite direktno na ovaj email: odgovor ide osobi koja je postavila pitanje.' : 'Osoba je ostavila samo broj telefona: odgovorite pozivom ili porukom.',
    };
  }

  // Provjera izazova tek poslije provjere polja, da greška u polju ne potroši izazov.
  const bad = checkChallenge(b.c, b.n);
  if (bad) throw new HttpError(400, `Provjera nije uspjela (${bad}).`, { body: { field: 'check', reason: bad } });
  // Spam s linkovima: tiho "uspije", da bot ne nauči šta je odbijeno.
  if (spam) return send(res, 200, { ok: true });
  if (limited(clientIp(req) || 'x')) throw new HttpError(429, 'Previše slanja. Pokušajte ponovo za nekoliko minuta.');
  const cfg = smtpConfig();
  const to = process.env.MAIL_TO || cfg.user;
  if (!cfg.user || !cfg.pass || !to) throw new HttpError(503, 'Slanje nije podešeno (SMTP_USER i SMTP_PASS u Vercelu).');
  try {
    await smtpSend({ ...cfg, from: cfg.user, to, raw: buildMail({ ...mail, from: cfg.user, to, fromName: 'SK Target – sajt' }) });
  } catch (e) {
    console.error('Slanje maila nije uspjelo:', e.message);
    throw new HttpError(502, 'Slanje nije uspjelo. Pokušajte ponovo malo kasnije.');
  }
  send(res, 200, { ok: true });
});
