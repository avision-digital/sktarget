// Forme sa sajta (prijava za učlanjenje i pitanje) šalju mail klubu preko SMTP-a.
// POST /api/posalji  { kind: 'join' | 'ask', ... }
// GET  /api/posalji?provjera=1  provjeri postavke (prijava na SMTP) bez slanja maila.
// Vercel Environment Variables: SMTP_USER (Gmail adresa kluba), SMTP_PASS (lozinka za aplikaciju);
// neobavezno MAIL_TO (kome ide mail; zadano je SMTP_USER), SMTP_HOST, SMTP_PORT.
import { handler, method, send, readJson, checkOrigin, clientIp, HttpError } from '../lib/server/http.mjs';
import { smtpConfig, smtpSend, buildMail } from '../lib/server/mail.mjs';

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
    if (!q.has('provjera')) throw new HttpError(405, 'Metoda nije dozvoljena.');
    return send(res, 200, await diagnose());
  }
  checkOrigin(req);
  const b = await readJson(req, 32 * 1024);
  // Polje-mamac: ljudi ga ne vide, botovi ga popune. Tiho "uspije".
  if (clean(b.website, 200)) return send(res, 200, { ok: true });
  const kind = b.kind === 'ask' ? 'ask' : b.kind === 'join' ? 'join' : '';
  if (!kind) throw new HttpError(400, 'Neispravan zahtjev.');

  let mail;
  if (kind === 'join') {
    const f = { name: one(b.name, 80), email: one(b.email, 120), phone: one(b.phone, 25), birth: one(b.birth, 10), message: clean(b.message, 1500) };
    if (!f.name || !f.email || !f.phone || !f.birth) throw new HttpError(400, 'Popunite sva obavezna polja.', { body: { field: 'required' } });
    if (!EMAIL_RE.test(f.email)) throw new HttpError(400, 'Neispravan email.', { body: { field: 'email' } });
    if (!/^\+?\d{6,20}$/.test(f.phone.replace(/[\s\-/().]/g, ''))) throw new HttpError(400, 'Neispravan broj telefona.', { body: { field: 'phone' } });
    if (!birthOk(f.birth)) throw new HttpError(400, 'Neispravan datum rođenja.', { body: { field: 'birth' } });
    mail = {
      subject: `Nova prijava za učlanjenje: ${f.name}`,
      title: 'Nova prijava za učlanjenje (sajt)',
      rows: [['Ime i prezime', f.name], ['Email', f.email], ['Telefon', f.phone], ['Datum rođenja', f.birth.replace(/\//g, '.')], ['Napomena', f.message], ['Poslano', when()]],
      replyTo: { name: f.name, email: f.email },
      note: 'Odgovorite direktno na ovaj email: odgovor ide osobi koja se prijavila.',
    };
  } else {
    const question = clean(b.question, 600);
    if (!question) throw new HttpError(400, 'Upišite pitanje.', { body: { field: 'required' } });
    mail = {
      subject: 'Novo pitanje sa sajta',
      title: 'Novo pitanje sa sajta (Česta pitanja)',
      rows: [['Pitanje', question], ['Poslano', when()]],
      note: 'Pitanje je poslano anonimno, bez kontakta pošiljaoca.',
    };
  }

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
