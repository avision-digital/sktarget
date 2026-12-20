// Pomoćne funkcije za API (Vercel Node.js funkcije i lokalni dev server).

export function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

export class HttpError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}

// Čita JSON tijelo zahtjeva, uz ograničenje veličine.
export async function readJson(req, limit = 1024 * 1024) {
  const type = String(req.headers['content-type'] || '');
  if (!type.startsWith('application/json')) throw new HttpError(415, 'Očekuje se JSON.');
  let body = req.body;
  if (body === undefined) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) throw new HttpError(413, 'Zahtjev je prevelik.');
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.isBuffer(body)) body = body.toString('utf8');
  if (typeof body === 'string') {
    if (body.length > limit) throw new HttpError(413, 'Zahtjev je prevelik.');
    try { body = JSON.parse(body || '{}'); } catch { throw new HttpError(400, 'Neispravan JSON.'); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Neispravan zahtjev.');
  // Vercel tijelo nekad već pročita kao objekat: i tada vrijedi isto ograničenje veličine.
  if (typeof req.body === 'object' && req.body && JSON.stringify(body).length > limit) throw new HttpError(413, 'Zahtjev je prevelik.');
  return body;
}

export function getCookie(req, name) {
  const header = String(req.headers.cookie || '');
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

export const isLocalDev = () => process.env.ADMIN_LOCAL === '1' && !process.env.VERCEL;

export function cookie(name, value, maxAge) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/api',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Strict',
    ...(isLocalDev() ? [] : ['Secure']),
  ].join('; ');
}

export function clientIp(req) {
  return String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}

// Zahtjevi koji mijenjaju podatke moraju doći sa iste adrese (zaštita od CSRF-a, uz SameSite kolačić).
export function checkOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!origin || !host) throw new HttpError(403, 'Zabranjen zahtjev.');
  let o;
  try { o = new URL(origin); } catch { throw new HttpError(403, 'Zabranjen zahtjev.'); }
  if (o.host !== host) throw new HttpError(403, 'Zabranjen zahtjev.');
}

export function method(req, ...allowed) {
  if (!allowed.includes(req.method)) throw new HttpError(405, 'Metoda nije dozvoljena.', { headers: { Allow: allowed.join(', ') } });
}

// Omotač za handler: hvata greške i vraća ih kao JSON.
export function handler(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message, ...(e.extra.body || {}) }, e.extra.headers || {});
      console.error(e);
      return send(res, 500, { error: 'Greška na serveru. Pokušajte ponovo.' });
    }
  };
}
