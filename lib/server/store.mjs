// Gdje se čuva sadržaj: GitHub repozitorij (produkcija) ili lokalni fajlovi (samo za razvoj).
// Svako čuvanje u adminu je jedan commit; Vercel ga vidi i sam objavi novu verziju sajta.
import { createHash } from 'node:crypto';
import { HttpError, isLocalDev } from './http.mjs';
import { collectFiles } from '../schema.mjs';

const CONTENT_PATH = 'content/site.json';
const UPLOAD_DIR = 'public/';

// Isti hash koji Git (i GitHub) daje fajlu, da admin zna koju verziju je uređivao.
export const gitBlobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

export const serialize = (content) => JSON.stringify(content, null, 2) + '\n';

function plan(content, existingUploads, uploads) {
  const referenced = collectFiles(content).filter((p) => p.startsWith('uploads/'));
  const pending = new Map((uploads || []).map((u) => [u.path, u.sha]));
  const add = [];
  const missing = [];
  for (const p of referenced) {
    if (existingUploads.has(p)) continue;
    if (pending.has(p)) add.push({ path: p, sha: pending.get(p) });
    else missing.push(p);
  }
  if (missing.length) throw new HttpError(400, `Nedostaje fajl: ${missing[0]}. Učitajte ga ponovo.`);
  const keep = new Set(referenced);
  const remove = [...existingUploads].filter((p) => !keep.has(p));
  return { add, remove };
}

function githubStore() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO || 'avision-digital/sktarget';
  const branch = process.env.GITHUB_BRANCH || 'main';
  if (!token) throw new HttpError(503, 'Admin nije podešen: u Vercelu postavite GITHUB_TOKEN.');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w./-]+$/.test(branch)) throw new HttpError(503, 'GITHUB_REPO ili GITHUB_BRANCH nisu ispravni.');

  async function gh(method, url, body) {
    const r = await fetch(`https://api.github.com/repos/${repo}${url}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'ssk-target-admin',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => '');
      const e = new Error(`GitHub ${method} ${url}: ${r.status} ${detail.slice(0, 300)}`);
      e.status = r.status;
      throw e;
    }
    return r.status === 204 ? null : r.json();
  }
  const ghSafe = async (...args) => {
    try { return await gh(...args); } catch (e) {
      console.error(e.message);
      // Repo je javan, pa čitanje radi i kad token ne smije pisati: poruka kaže tačan razlog.
      const gh = (() => { try { return JSON.parse(e.message.slice(e.message.indexOf('{'))).message || ''; } catch { return ''; } })();
      if (e.status === 401) throw new HttpError(502, 'GitHub ne prihvata token (pogrešno kopiran, obrisan ili istekao). Napravite novi i zamijenite GITHUB_TOKEN u Vercelu, pa Redeploy.');
      if (e.status === 403 || e.status === 404) throw new HttpError(502, `GitHub token ne smije pisati u ${repo}${gh ? ` (GitHub: "${gh.slice(0, 120)}")` : ''}. Token mora imati Resource owner avision-digital, repo sktarget i Contents: Read and write; ako organizacija traži odobrenje, odobrite ga. Zatim Redeploy u Vercelu.`);
      throw e;
    }
  };

  async function readContentAt(ref) {
    const f = await ghSafe('GET', `/contents/${CONTENT_PATH}?ref=${encodeURIComponent(ref)}`);
    const buf = Buffer.from(f.content || '', 'base64');
    return { content: JSON.parse(buf.toString('utf8')), sha: f.sha };
  }

  return {
    kind: 'github',
    async getContent() { return readContentAt(branch); },
    async putFile(buf) {
      const b = await ghSafe('POST', '/git/blobs', { content: buf.toString('base64'), encoding: 'base64' });
      return b.sha;
    },
    async save({ content, baseSha, uploads, message }) {
      const ref = await ghSafe('GET', `/git/ref/heads/${branch}`);
      const head = ref.object.sha;
      const commit = await ghSafe('GET', `/git/commits/${head}`);
      const current = await readContentAt(head);
      if (current.sha !== baseSha) throw new HttpError(409, 'Sadržaj je u međuvremenu promijenjen (npr. u drugom prozoru). Osvježite stranicu pa ponovite izmjene.');
      const tree = await ghSafe('GET', `/git/trees/${commit.tree.sha}?recursive=1`);
      const existing = new Set(tree.tree.filter((e) => e.type === 'blob' && e.path.startsWith(UPLOAD_DIR + 'uploads/')).map((e) => e.path.slice(UPLOAD_DIR.length)));
      const { add, remove } = plan(content, existing, uploads);
      const json = serialize(content);
      const entries = [
        { path: CONTENT_PATH, mode: '100644', type: 'blob', content: json },
        ...add.map((u) => ({ path: UPLOAD_DIR + u.path, mode: '100644', type: 'blob', sha: u.sha })),
        ...remove.filter((p) => !p.endsWith('.gitkeep')).map((p) => ({ path: UPLOAD_DIR + p, mode: '100644', type: 'blob', sha: null })),
      ];
      const newTree = await ghSafe('POST', '/git/trees', { base_tree: commit.tree.sha, tree: entries });
      const newCommit = await ghSafe('POST', '/git/commits', { message, tree: newTree.sha, parents: [head] });
      try {
        await gh('PATCH', `/git/refs/heads/${branch}`, { sha: newCommit.sha, force: false });
      } catch (e) {
        if (e.status === 422) throw new HttpError(409, 'Neko je u međuvremenu sačuvao izmjene. Osvježite stranicu pa ponovite.');
        throw e;
      }
      return { sha: gitBlobSha(Buffer.from(json)), commit: newCommit.sha, added: add.length, removed: remove.length };
    },
  };
}

// Lokalni način rada (node scripts/dev.mjs bez GITHUB_TOKEN): piše direktno u fajlove i ponovo pravi dist/.
async function localStore() {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const blobs = (globalThis.__sskBlobs ||= new Map());
  const contentFile = path.join(root, CONTENT_PATH);
  const uploadsRoot = path.join(root, UPLOAD_DIR, 'uploads');
  const listUploads = async () => {
    const out = new Set();
    const files = await fs.readdir(uploadsRoot, { recursive: true }).catch(() => []);
    for (const f of files) {
      const full = path.join(uploadsRoot, f);
      if ((await fs.stat(full)).isFile()) out.add('uploads/' + f.split(path.sep).join('/'));
    }
    return out;
  };
  return {
    kind: 'local',
    async getContent() {
      const buf = await fs.readFile(contentFile);
      return { content: JSON.parse(buf.toString('utf8')), sha: gitBlobSha(buf) };
    },
    async putFile(buf) {
      const sha = gitBlobSha(buf);
      blobs.set(sha, buf);
      return sha;
    },
    async save({ content, baseSha, uploads }) {
      const current = await fs.readFile(contentFile);
      if (gitBlobSha(current) !== baseSha) throw new HttpError(409, 'Sadržaj je u međuvremenu promijenjen. Osvježite stranicu.');
      const { add, remove } = plan(content, await listUploads(), uploads);
      for (const u of add) {
        const buf = blobs.get(u.sha);
        if (!buf) throw new HttpError(400, `Nedostaje fajl: ${u.path}`);
        const dest = path.join(root, UPLOAD_DIR, u.path);
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.writeFile(dest, buf);
      }
      for (const p of remove) if (!p.endsWith('.gitkeep')) await fs.rm(path.join(root, UPLOAD_DIR, p), { force: true });
      const json = serialize(content);
      await fs.writeFile(contentFile, json);
      const { execFile } = await import('node:child_process');
      await new Promise((resolve, reject) => execFile(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: root }, (err, out, errOut) => (err ? reject(new Error(errOut || err.message)) : resolve(out))));
      return { sha: gitBlobSha(Buffer.from(json)), commit: 'local', added: add.length, removed: remove.length };
    },
  };
}

export async function getStore() {
  if (isLocalDev() && !process.env.GITHUB_TOKEN) return localStore();
  return githubStore();
}
