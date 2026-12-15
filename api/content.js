import { handler, method, send } from '../lib/server/http.mjs';
import { requireAuth } from '../lib/server/auth.mjs';
import { getStore } from '../lib/server/store.mjs';

export default handler(async (req, res) => {
  method(req, 'GET');
  requireAuth(req);
  const store = await getStore();
  const { content, sha } = await store.getContent();
  send(res, 200, { content, sha, mode: store.kind });
});
