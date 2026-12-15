import { handler, method, checkOrigin, readJson, send, HttpError } from '../lib/server/http.mjs';
import { checkPassword, createSessionCookie } from '../lib/server/auth.mjs';

export default handler(async (req, res) => {
  method(req, 'POST');
  checkOrigin(req);
  const { password } = await readJson(req, 4096);
  if (typeof password !== 'string' || !password || password.length > 200) throw new HttpError(400, 'Upišite lozinku.');
  if (!(await checkPassword(req, password))) throw new HttpError(401, 'Pogrešna lozinka.');
  send(res, 200, { ok: true }, { 'Set-Cookie': createSessionCookie() });
});
