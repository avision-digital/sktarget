import { handler, method, send } from '../lib/server/http.mjs';
import { isLoggedIn } from '../lib/server/auth.mjs';

export default handler(async (req, res) => {
  method(req, 'GET');
  send(res, isLoggedIn(req) ? 200 : 401, { ok: isLoggedIn(req) });
});
