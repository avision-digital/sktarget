// Prijava u admin: lozinka iz ADMIN_PASSWORD, sesija u potpisanom HttpOnly kolačiću.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError, getCookie, cookie, clientIp } from './http.mjs';

export const COOKIE = 'ssk_admin';
const SESSION_HOURS = 12;
const MIN_PASSWORD = 10;

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const sha = (s) => createHash('sha256').update(String(s)).digest();

function config() {
  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < MIN_PASSWORD) throw new HttpError(503, `Admin nije podešen: u Vercelu postavite ADMIN_PASSWORD (najmanje ${MIN_PASSWORD} znakova).`);
  // Ključ za potpis: SESSION_SECRET ako postoji, inače izveden iz lozinke (promjena lozinke odjavljuje sve).
  const secret = process.env.SESSION_SECRET || b64url(sha(`ssk-session|${password}|${process.env.GITHUB_TOKEN || ''}`));
  return { password, secret };
}

const sign = (data, secret) => b64url(createHmac('sha256', secret).update(data).digest());

export function createSessionCookie() {
  const { secret } = config();
  const payload = b64url(JSON.stringify({ v: 1, exp: Date.now() + SESSION_HOURS * 3600e3 }));
  return cookie(COOKIE, `${payload}.${sign(payload, secret)}`, SESSION_HOURS * 3600);
}

export const clearSessionCookie = () => cookie(COOKIE, '', 0);

export function isLoggedIn(req) {
  const { secret } = config();
  const raw = getCookie(req, COOKIE);
  const [payload, sig] = raw.split('.');
  if (!payload || !sig) return false;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.v === 1 && typeof data.exp === 'number' && data.exp > Date.now();
  } catch { return false; }
}

export function requireAuth(req) {
  if (!isLoggedIn(req)) throw new HttpError(401, 'Prijavite se ponovo.');
}

// Ograničenje pokušaja prijave po IP adresi (u memoriji funkcije).
const attempts = new Map();
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60e3;

export async function checkPassword(req, given) {
  const { password } = config();
  const ip = clientIp(req) || 'unknown';
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && rec.until > now) throw new HttpError(429, 'Previše pokušaja. Pokušajte ponovo za 10 minuta.');
  const ok = timingSafeEqual(sha(given), sha(password));
  if (ok) { attempts.delete(ip); return true; }
  const fails = (rec && rec.until <= now && rec.fails >= MAX_FAILS ? 0 : rec ? rec.fails : 0) + 1;
  attempts.set(ip, { fails, until: fails >= MAX_FAILS ? now + LOCK_MS : 0 });
  if (attempts.size > 5000) attempts.clear();
  await new Promise((r) => setTimeout(r, 700));
  return false;
}
