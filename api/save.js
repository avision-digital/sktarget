// Čuva cijeli sadržaj sajta (jedan commit u GitHubu). Vercel nakon toga sam objavi novu verziju.
import { handler, method, checkOrigin, readJson, send, HttpError } from '../lib/server/http.mjs';
import { requireAuth } from '../lib/server/auth.mjs';
import { getStore } from '../lib/server/store.mjs';
import { validateContent, describePath, ValidationError, UPLOAD_PATH } from '../lib/schema.mjs';

export default handler(async (req, res) => {
  method(req, 'POST');
  checkOrigin(req);
  requireAuth(req);
  const body = await readJson(req, 1.5e6);
  if (typeof body.baseSha !== 'string' || !/^[0-9a-f]{40}$/.test(body.baseSha)) throw new HttpError(400, 'Nedostaje verzija sadržaja. Osvježite stranicu.');
  const uploads = Array.isArray(body.uploads) ? body.uploads : [];
  if (uploads.length > 400) throw new HttpError(400, 'Previše novih fajlova odjednom.');
  for (const u of uploads) {
    if (!u || typeof u.path !== 'string' || !UPLOAD_PATH.test(u.path) || typeof u.sha !== 'string' || !/^[0-9a-f]{40}$/.test(u.sha)) throw new HttpError(400, 'Neispravan spisak novih fajlova.');
  }
  let content;
  try {
    content = validateContent(body.content);
  } catch (e) {
    if (e instanceof ValidationError) throw new HttpError(400, `${describePath(e.path)}: ${e.message.split(': ').slice(1).join(': ')}`, { body: { path: e.path } });
    throw e;
  }
  const store = await getStore();
  const result = await store.save({ content, baseSha: body.baseSha, uploads, message: 'Admin: izmjena sadržaja sajta' });
  send(res, 200, { ok: true, ...result });
});
