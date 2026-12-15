// Prima jednu sliku ili PDF (base64), provjerava stvarni tip fajla i sprema ga u repozitorij kao blob.
// Fajl ulazi u sajt tek kad se sadržaj sačuva (api/save).
import { randomBytes } from 'node:crypto';
import { handler, method, checkOrigin, readJson, send, HttpError } from '../lib/server/http.mjs';
import { requireAuth } from '../lib/server/auth.mjs';
import { getStore } from '../lib/server/store.mjs';

const TYPES = {
  webp: { max: 2.5e6, test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
  jpg: { max: 2.5e6, test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: { max: 2.5e6, test: (b) => b.length > 8 && b.toString('hex', 0, 8) === '89504e470d0a1a0a' },
  pdf: { max: 3.2e6, test: (b) => b.length > 5 && b.toString('ascii', 0, 5) === '%PDF-' },
};

const slug = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'fajl';

export default handler(async (req, res) => {
  method(req, 'POST');
  checkOrigin(req);
  requireAuth(req);
  const body = await readJson(req, 4.5e6);
  const kind = String(body.kind || '');
  const type = TYPES[kind];
  if (!type) throw new HttpError(400, 'Dozvoljene su slike (WebP, JPG, PNG) i PDF.');
  if (typeof body.data !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(body.data)) throw new HttpError(400, 'Neispravan fajl.');
  const buf = Buffer.from(body.data, 'base64');
  if (!buf.length) throw new HttpError(400, 'Fajl je prazan.');
  if (buf.length > type.max) throw new HttpError(413, `Fajl je prevelik (najviše ${Math.round(type.max / 1e6 * 10) / 10} MB).`);
  if (!type.test(buf)) throw new HttpError(400, 'Sadržaj fajla ne odgovara njegovom tipu.');
  const path = `uploads/${new Date().getUTCFullYear()}/${slug(body.name)}-${randomBytes(4).toString('hex')}.${kind}`;
  const store = await getStore();
  const sha = await store.putFile(buf);
  send(res, 200, { path, sha, size: buf.length });
});
