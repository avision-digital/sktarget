import { handler, method, checkOrigin, send } from '../lib/server/http.mjs';
import { clearSessionCookie } from '../lib/server/auth.mjs';

export default handler(async (req, res) => {
  method(req, 'POST');
  checkOrigin(req);
  send(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
});
