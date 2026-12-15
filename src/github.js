// Minimal GitHub Contents API client used by the editor view.
// Every write is an ordinary commit, so the repository history doubles as an edit log.
const API = 'https://api.github.com';

function b64encode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64decode(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export class GitHubError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function client({ repo, branch, token }) {
  async function call(method, path, body) {
    const res = await fetch(`${API}/repos/${repo}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    if (!res.ok) {
      let msg = res.statusText;
      try { msg = (await res.json()).message || msg; } catch {}
      throw new GitHubError(res.status, `${res.status} ${msg}`);
    }
    return res.status === 204 ? null : res.json();
  }
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');

  return {
    async canPush() {
      const r = await call('GET', '');
      return !!(r.permissions && (r.permissions.push || r.permissions.admin));
    },
    async readJson(path) {
      const r = await call('GET', `/contents/${enc(path)}?ref=${encodeURIComponent(branch)}`);
      return { data: JSON.parse(new TextDecoder().decode(b64decode(r.content))), sha: r.sha };
    },
    async writeJson(path, data, sha, message) {
      const bytes = new TextEncoder().encode(JSON.stringify(data, null, 1) + '\n');
      const r = await call('PUT', `/contents/${enc(path)}`, { message, content: b64encode(bytes), sha, branch });
      return r.content.sha;
    },
    async writeBinary(path, bytes, message) {
      let sha;
      try { sha = (await call('GET', `/contents/${enc(path)}?ref=${encodeURIComponent(branch)}`)).sha; } catch (e) { if (e.status !== 404) throw e; }
      await call('PUT', `/contents/${enc(path)}`, { message, content: b64encode(bytes), sha, branch });
    },
  };
}
