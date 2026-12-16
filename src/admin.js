import { client, GitHubError } from './github.js';
import { GITHUB_REPO, GITHUB_BRANCH, COLLECTIONS } from './config.js';
import { LANGS } from './i18n.js';
import { esc, store, clone, localImg, imgSrc } from './util.js';

const CLASSES = ['Saber', 'Archer', 'Lancer', 'Rider', 'Caster', 'Assassin', 'Berserker', 'Ruler', 'Avenger', 'Alter Ego', 'Moon Cancer', 'Foreigner', 'Pretender', 'Shielder', 'Beast', 'master'];

// Form schema per collection. The editor form, validation and new-item defaults all come from here.
export const SCHEMA = {
  places: [
    { key: 'id', type: 'id' },
    { key: 'type', type: 'select', label: 'type', options: ['pilgrim', 'museum', 'site'], optLabel: true },
    { key: 'subtype', type: 'select', label: 'subtype', options: ['building', 'ruins', 'tomb', 'grotto', 'modern', 'other'], optPrefix: 'sub_', onlySite: true },
    { key: 'name', type: 'i18n', label: 'name', req: true },
    { key: 'desc', type: 'i18nArea', label: 'desc' },
    { key: 'lat', type: 'latlng' },
    { key: 'works', type: 'refs', label: 'works', ref: 'works' },
    { key: 'chars', type: 'refs', label: 'chars', ref: 'characters' },
    { key: 'fan', type: 'bool', label: 'fanCk' },
    { key: 'approx', type: 'bool', label: 'approxCk' },
    { key: 'img.anime', type: 'image', label: 'animeImg', credit: 'credit.anime', creditLabel: 'creditA' },
    { key: 'img.real', type: 'image', label: 'realImg', credit: 'credit.real', creditLabel: 'creditR' },
    { key: 'img.art', type: 'image', label: 'art', credit: 'credit.art', creditLabel: 'creditArt', note: 'artNote' },
    { key: 'model3d', type: 'url', label: 'model3dField' },
    { key: 'links', type: 'links', label: 'linksField', note: 'linksNote' },
  ],
  relics: [
    { key: 'id', type: 'id' },
    { key: 'kind', type: 'select', label: 'kind', options: ['real', 'lore'], optLabel: true },
    { key: 'name', type: 'i18n', label: 'name', req: true },
    { key: 'desc', type: 'i18nArea', label: 'desc' },
    { key: 'place', type: 'ref', label: 'place', ref: 'places' },
    { key: 'chars', type: 'refs', label: 'chars', ref: 'characters' },
    { key: 'works', type: 'refs', label: 'works', ref: 'works' },
    { key: 'img.art', type: 'image', label: 'art', credit: 'credit.art', creditLabel: 'creditArt', note: 'artNote' },
    { key: 'model3d', type: 'url', label: 'model3dField' },
    { key: 'links', type: 'links', label: 'linksField', note: 'linksNote' },
  ],
  characters: [
    { key: 'id', type: 'id' },
    { key: 'cls', type: 'select', label: 'cls', options: CLASSES },
    { key: 'name', type: 'i18n', label: 'name', req: true },
    { key: 'desc', type: 'i18nArea', label: 'desc' },
    { key: 'works', type: 'refs', label: 'works', ref: 'works' },
  ],
  works: [
    { key: 'id', type: 'id' },
    { key: 'name', type: 'i18n', label: 'name', req: true },
  ],
  quiz: [
    { key: 'id', type: 'id' },
    { key: 'q', type: 'i18nArea', label: 'question', req: true },
    { key: 'opts', type: 'opts4' },
  ],
};
const COLL_LABEL = { places: 'cPlaces', relics: 'cRelics', characters: 'cCharacters', works: 'cWorks', quiz: 'cQuiz' };
const I18N0 = () => ({ zh: '', tw: '', ja: '', en: '' });

// "Title | https://…" per line; a bare URL is fine too (the title then falls back to the host name)
function parseLinks(text) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const i = line.lastIndexOf('|');
    return i < 0 ? { title: '', url: line } : { title: line.slice(0, i).trim(), url: line.slice(i + 1).trim() };
  });
}
const getPath = (o, k) => k.split('.').reduce((a, p) => (a == null ? a : a[p]), o);
function setPath(o, k, v) { const ps = k.split('.'); let a = o; for (const p of ps.slice(0, -1)) a = a[p] ??= {}; a[ps.at(-1)] = v; }

function blank(coll, center) {
  const o = {};
  for (const f of SCHEMA[coll]) {
    if (f.type === 'id') o.id = '';
    else if (f.type === 'i18n' || f.type === 'i18nArea') o[f.key] = I18N0();
    else if (f.type === 'select') o[f.key] = f.onlySite ? undefined : f.options[0];
    else if (f.type === 'refs') o[f.key] = [];
    else if (f.type === 'ref') o[f.key] = null;
    else if (f.type === 'bool') o[f.key] = false;
    else if (f.type === 'latlng') { o.lat = center[0]; o.lng = center[1]; }
    else if (f.type === 'image') { setPath(o, f.key, ''); setPath(o, f.credit, ''); }
    else if (f.type === 'opts4') o.opts = [I18N0(), I18N0(), I18N0(), I18N0()];
    else if (f.type === 'url') o[f.key] = '';
    else if (f.type === 'links') o[f.key] = [];
  }
  return o;
}

async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const s = Math.min(1, 1200 / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    return new Uint8Array(await blob.arrayBuffer());
  } finally { URL.revokeObjectURL(url); }
}

/**
 * Editor view. `app` gives: data (live collections), tr, tx, panel, map, rerender(), select().
 */
export function createAdmin(app) {
  const { tr, tx } = app;
  const st = {
    auth: store.get('auth', null), // {repo, branch, token}
    gh: null, draft: null, shas: {}, coll: 'places', item: null, isNew: false,
    pending: {}, previews: {}, msg: '', busy: false, delArm: false, filter: '',
  };
  const say = (m) => { st.msg = m; const el = document.getElementById('amsg'); if (el) el.textContent = m; };

  async function connect(auth) {
    const gh = client(auth);
    if (!(await gh.canPush())) throw new Error(tr('noPush'));
    const draft = {}, shas = {};
    await Promise.all(COLLECTIONS.map(async (c) => { const r = await gh.readJson(`public/data/${c}.json`); draft[c] = r.data; shas[c] = r.sha; }));
    Object.assign(st, { gh, draft, shas, auth });
    store.set('auth', auth);
    // show the repository's current data on the map straight away
    for (const c of COLLECTIONS) app.data[c] = clone(draft[c]);
  }

  // ---------- rendering ----------
  function vLogin(err = '') {
    const a = st.auth || { repo: GITHUB_REPO, branch: GITHUB_BRANCH, token: '' };
    return `<h2>${esc(tr('loginH'))}</h2><p class="note">${esc(tr('loginNote'))}</p>
    <form id="alogin" class="f">
     <label for="arepo">${esc(tr('repo'))}</label><input type="text" id="arepo" value="${esc(a.repo)}" required pattern="[\\w.\\-]+/[\\w.\\-]+" autocomplete="off">
     <label for="abranch">${esc(tr('branch'))}</label><input type="text" id="abranch" value="${esc(a.branch || 'main')}" required autocomplete="off">
     <label for="atoken">${esc(tr('token'))}</label><input type="password" id="atoken" value="" required autocomplete="off" placeholder="github_pat_…">
     <div class="bar"><button class="btn" ${st.busy ? 'disabled' : ''}>${esc(tr('signIn'))}</button></div>
     <p class="note err" id="amsg">${esc(err)}</p>
    </form>`;
  }
  function vList() {
    const list = st.draft[st.coll];
    const q = st.filter.trim().toLowerCase();
    const shown = list.filter((o) => !q || JSON.stringify(o).toLowerCase().includes(q));
    return `<div class="ctabs">${COLLECTIONS.map((c) => `<button class="chip w" data-coll="${c}" aria-pressed="${c === st.coll}">${esc(tr(COLL_LABEL[c]))} · ${st.draft[c].length}</button>`).join('')}</div>
    <div class="bar"><button class="btn" data-a="new">${esc(tr('add'))}</button><input type="search" id="afilter" value="${esc(st.filter)}" placeholder="${esc(tr('filter'))}" aria-label="${esc(tr('filter'))}"></div>
    <p class="note" id="amsg">${esc(st.msg)}</p>
    <div class="rows">${shown.map((o) => `<button class="row" data-a="open" data-id="${esc(o.id)}">${o.type ? `<span class="sw ${esc(o.type)}"></span>` : ''}<span><b>${esc(tx(o.name || o.q) || o.id)}</b><span>${esc(o.id)}</span></span></button>`).join('')}</div>
    <div class="bar"><button class="btn o" data-a="logout">${esc(tr('signOut'))}</button><span class="note">${esc(st.auth.repo)} · ${esc(st.auth.branch)}</span></div>`;
  }
  function field(f) {
    const o = st.item, id = `fld_${f.key.replace('.', '_')}`;
    const lab = (k, forId) => `<label ${forId ? `for="${forId}"` : ''}>${esc(tr(k))}${f.req ? ' *' : ''}</label>`;
    switch (f.type) {
      case 'id':
        return `<label for="fld_id">${esc(tr('id'))}</label><input type="text" id="fld_id" value="${esc(o.id)}" ${st.isNew ? '' : 'readonly'} pattern="[a-z0-9_\\-]+" autocomplete="off">`;
      case 'select': {
        const sel = `${lab(f.label, id)}<select id="${id}">${f.options.map((v) => `<option value="${esc(v)}" ${(o[f.key] ?? (f.onlySite ? 'other' : '')) === v ? 'selected' : ''}>${esc(f.optPrefix ? tr(f.optPrefix + v) : f.optLabel || v === 'master' ? tr(v) : v)}</option>`).join('')}</select>`;
        return f.onlySite ? `<div id="wrap_subtype" ${o.type === 'site' ? '' : 'hidden'}>${sel}<p class="note">${esc(tr('subtypeNote'))}</p></div>` : sel;
      }
      case 'url':
        return `${lab(f.label, id)}<input type="url" id="${id}" value="${esc(o[f.key] || '')}" placeholder="https://" autocomplete="off">`;
      case 'links':
        return `${lab(f.label, id)}<textarea id="${id}" placeholder="British Museum | https://www.britishmuseum.org/">${esc((o[f.key] || []).map((l) => `${l.title} | ${l.url}`).join('\n'))}</textarea>${f.note ? `<p class="note">${esc(tr(f.note))}</p>` : ''}`;
      case 'i18n': case 'i18nArea':
        return `<fieldset><legend>${esc(tr(f.label))}${f.req ? ' *' : ''}</legend><div class="g2">${LANGS.map(([l, s]) => `<div><label for="${id}_${l}">${s}</label>${f.type === 'i18n' ? `<input type="text" id="${id}_${l}" value="${esc(o[f.key]?.[l])}">` : `<textarea id="${id}_${l}">${esc(o[f.key]?.[l])}</textarea>`}</div>`).join('')}</div></fieldset>`;
      case 'latlng':
        return `<div class="g2"><div><label for="fld_lat">${esc(tr('lat'))}</label><input type="number" step="any" id="fld_lat" value="${o.lat}"></div><div><label for="fld_lng">${esc(tr('lng'))}</label><input type="number" step="any" id="fld_lng" value="${o.lng}"></div></div><div class="bar"><button type="button" class="btn o" data-a="pick">${esc(tr('pick'))}</button></div>`;
      case 'refs':
        return `<label>${esc(tr(f.label))}</label><div class="cks">${st.draft[f.ref].map((r) => `<label><input type="checkbox" name="${id}" value="${esc(r.id)}" ${o[f.key].includes(r.id) ? 'checked' : ''}>${esc(tx(r.name) || r.id)}</label>`).join('')}</div>`;
      case 'ref':
        return `${lab(f.label, id)}<select id="${id}"><option value="">${esc(tr('noneOpt'))}</option>${st.draft[f.ref].map((r) => `<option value="${esc(r.id)}" ${o[f.key] === r.id ? 'selected' : ''}>${esc(tx(r.name) || r.id)}</option>`).join('')}</select>`;
      case 'bool':
        return `<label class="ck"><input type="checkbox" id="${id}" ${o[f.key] ? 'checked' : ''}>${esc(tr(f.label))}</label>`;
      case 'image': {
        const v = getPath(o, f.key), src = st.previews[f.key] || imgSrc(v);
        return `<fieldset><legend>${esc(tr(f.label))}</legend><div class="imgs one"><figure><div class="fr">${src ? `<img src="${esc(src)}" alt="">` : esc(tr('pending'))}</div></figure></div>
        <label for="${id}">${esc(tr('upload'))}</label><input type="file" id="${id}" accept="image/*" data-img="${f.key}">
        ${v ? `<div class="bar"><button type="button" class="btn o" data-a="rmimg" data-k="${f.key}">${esc(tr('removeImg'))}</button></div>` : ''}
        <label for="${id}_c">${esc(tr(f.creditLabel))}</label><input type="text" id="${id}_c" value="${esc(getPath(o, f.credit))}">${f.note ? `<p class="note">${esc(tr(f.note))}</p>` : ''}</fieldset>`;
      }
      case 'opts4':
        return o.opts.map((op, i) => `<fieldset><legend>${esc(tr(i === 0 ? 'optRight' : 'optWrong'))}${i ? ` ${i}` : ''} *</legend><div class="g2">${LANGS.map(([l, s]) => `<div><label for="fld_o${i}_${l}">${s}</label><input type="text" id="fld_o${i}_${l}" value="${esc(op[l])}"></div>`).join('')}</div></fieldset>`).join('');
    }
    return '';
  }
  function vForm() {
    return `<div class="bar"><button class="btn o" data-a="back">${esc(tr('back'))}</button></div>
    <h2>${esc(tx(st.item.name || st.item.q) || tr('add'))}</h2>
    <form id="aform" class="f">${SCHEMA[st.coll].map(field).join('')}
    ${SCHEMA[st.coll].some((f) => f.type === 'image') ? `<p class="note">${esc(tr('imgNote'))}</p>` : ''}
    <div class="bar sticky"><button class="btn" ${st.busy ? 'disabled' : ''}>${esc(st.busy ? tr('saving') : tr('save'))}</button>${st.isNew ? '' : `<button type="button" class="btn d" data-a="del">${esc(st.delArm ? tr('delC') : tr('del'))}</button>`}</div>
    <p class="note" id="amsg" role="status">${esc(st.msg)}</p></form>`;
  }

  function readForm() {
    const o = st.item, g = (id) => document.getElementById(id);
    for (const f of SCHEMA[st.coll]) {
      const id = `fld_${f.key.replace('.', '_')}`;
      if (f.type === 'id') o.id = g('fld_id').value.trim();
      else if (f.type === 'select') { if (f.onlySite && o.type !== 'site') delete o[f.key]; else o[f.key] = g(id).value; }
      else if (f.type === 'url') o[f.key] = g(id).value.trim();
      else if (f.type === 'links') o[f.key] = parseLinks(g(id).value);
      else if (f.type === 'i18n' || f.type === 'i18nArea') { o[f.key] = {}; for (const [l] of LANGS) o[f.key][l] = g(`${id}_${l}`).value.trim(); }
      else if (f.type === 'latlng') { o.lat = parseFloat(g('fld_lat').value); o.lng = parseFloat(g('fld_lng').value); }
      else if (f.type === 'refs') o[f.key] = [...document.querySelectorAll(`input[name="${id}"]:checked`)].map((i) => i.value);
      else if (f.type === 'ref') o[f.key] = g(id).value || null;
      else if (f.type === 'bool') o[f.key] = g(id).checked;
      else if (f.type === 'image') setPath(o, f.credit, g(`${id}_c`).value.trim());
      else if (f.type === 'opts4') o.opts = [0, 1, 2, 3].map((i) => Object.fromEntries(LANGS.map(([l]) => [l, g(`fld_o${i}_${l}`).value.trim()])));
    }
  }
  function validate() {
    const o = st.item, errs = [];
    if (!/^[a-z0-9_-]+$/.test(o.id)) errs.push(tr('idFmt'));
    else if (st.isNew && st.draft[st.coll].some((x) => x.id === o.id)) errs.push(tr('idTaken'));
    for (const f of SCHEMA[st.coll]) {
      if (f.req && !Object.values(o[f.key] || {}).some(Boolean)) errs.push(tr(f.label));
      if (f.type === 'latlng' && !(Math.abs(o.lat) <= 90 && Math.abs(o.lng) <= 180)) errs.push(`${tr('lat')} / ${tr('lng')}`);
      if (f.type === 'opts4' && o.opts.some((op) => !Object.values(op).some(Boolean))) errs.push(tr('optWrong'));
      if (f.type === 'url' && o[f.key] && !/^https?:\/\/\S+$/i.test(o[f.key])) errs.push(`${tr(f.label)}: ${tr('badLink')}`);
      if (f.type === 'links' && o[f.key].some((l) => !/^https?:\/\/\S+$/i.test(l.url))) errs.push(`${tr('links')}: ${tr('badLink')}`);
    }
    return errs;
  }
  function usedBy(coll, id) {
    const hits = [];
    const add = (c, o) => hits.push(`${tr(COLL_LABEL[c])}: ${tx(o.name) || o.id}`);
    if (coll === 'places') st.draft.relics.filter((r) => r.place === id).forEach((r) => add('relics', r));
    if (coll === 'characters') ['places', 'relics'].forEach((c) => st.draft[c].filter((x) => x.chars.includes(id)).forEach((x) => add(c, x)));
    if (coll === 'works') ['places', 'relics', 'characters'].forEach((c) => st.draft[c].filter((x) => x.works.includes(id)).forEach((x) => add(c, x)));
    return hits;
  }

  async function commit(coll, next, message) {
    // upload new images first, so the JSON never points at a missing file
    for (const [key, p] of Object.entries(st.pending)) {
      await st.gh.writeBinary(`public/${p.path}`, p.bytes, `${message} (image)`);
      delete st.pending[key];
    }
    try {
      st.shas[coll] = await st.gh.writeJson(`public/data/${coll}.json`, next, st.shas[coll], message);
    } catch (e) {
      if (e instanceof GitHubError && (e.status === 409 || e.status === 422)) {
        const r = await st.gh.readJson(`public/data/${coll}.json`);
        st.draft[coll] = r.data; st.shas[coll] = r.sha;
        throw new Error(tr('conflict'));
      }
      throw e;
    }
    st.draft[coll] = next;
    app.data[coll] = clone(next);
  }

  async function save() {
    readForm();
    const errs = validate();
    if (errs.length) return say(tr('invalid') + errs.join('、'));
    st.busy = true; render();
    const o = clone(st.item), coll = st.coll;
    const next = st.isNew ? [...st.draft[coll], o] : st.draft[coll].map((x) => (x.id === o.id ? o : x));
    try {
      await commit(coll, next, `${st.isNew ? 'Add' : 'Update'} ${coll}/${o.id}`);
      st.isNew = false; st.previews = {}; st.msg = tr('savedLive');
    } catch (e) { st.msg = tr('saveFail') + e.message; }
    st.busy = false; app.rerender();
  }
  async function remove() {
    if (!st.delArm) { st.delArm = true; return render(); }
    const hits = usedBy(st.coll, st.item.id);
    if (hits.length) { st.delArm = false; render(); return say(tr('inUse') + hits.join('；')); }
    st.busy = true; render();
    const coll = st.coll, id = st.item.id;
    try {
      await commit(coll, st.draft[coll].filter((x) => x.id !== id), `Delete ${coll}/${id}`);
      st.item = null; st.msg = tr('savedLive');
    } catch (e) { st.msg = tr('saveFail') + e.message; }
    st.busy = false; st.delArm = false; app.rerender();
  }
  function open(id, coll = st.coll) {
    st.coll = coll; st.item = clone(st.draft[coll].find((x) => x.id === id)); st.isNew = false;
    st.pending = {}; st.previews = {}; st.delArm = false; st.msg = '';
    app.rerender();
    if (coll === 'places') app.map.fly(st.item.lat, st.item.lng);
    app.panel.scrollTop = 0;
  }

  function render() {
    app.panel.innerHTML = !st.gh ? vLogin(st.msg) : st.item ? vForm() : vList();
  }

  // ---------- events (bound once on the shared panel) ----------
  app.panel.addEventListener('submit', async (e) => {
    if (!app.isAdmin()) return;
    e.preventDefault();
    if (e.target.id === 'alogin') {
      const auth = { repo: document.getElementById('arepo').value.trim(), branch: document.getElementById('abranch').value.trim(), token: document.getElementById('atoken').value.trim() };
      st.busy = true; st.msg = ''; render();
      try { await connect(auth); st.msg = ''; } catch (err) { st.msg = tr('authFail') + err.message; }
      st.busy = false; app.rerender();
    } else if (e.target.id === 'aform') save();
  });
  app.panel.addEventListener('click', (e) => {
    if (!app.isAdmin()) return;
    const c = e.target.closest('[data-coll]');
    if (c) { st.coll = c.dataset.coll; st.filter = ''; st.msg = ''; return render(); }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'open') open(b.dataset.id);
    else if (a === 'new') { st.item = blank(st.coll, app.map.center()); st.isNew = true; st.pending = {}; st.previews = {}; st.msg = ''; render(); }
    else if (a === 'back') { st.item = null; st.msg = ''; app.rerender(); }
    else if (a === 'del') remove();
    else if (a === 'pick') { readForm(); app.map.startPick(); }
    else if (a === 'rmimg') { readForm(); setPath(st.item, b.dataset.k, ''); delete st.pending[b.dataset.k]; delete st.previews[b.dataset.k]; render(); }
    else if (a === 'logout') { store.del('auth'); Object.assign(st, { auth: null, gh: null, draft: null, item: null, msg: '' }); app.reload(); }
  });
  app.panel.addEventListener('input', (e) => {
    if (app.isAdmin() && e.target.id === 'afilter') {
      st.filter = e.target.value;
      const pos = e.target.selectionStart; render();
      const f = document.getElementById('afilter'); f.focus(); f.setSelectionRange(pos, pos);
    }
  });
  app.panel.addEventListener('change', async (e) => {
    if (app.isAdmin() && e.target.id === 'fld_type') { const w = document.getElementById('wrap_subtype'); if (w) w.hidden = e.target.value !== 'site'; }
    const key = e.target.dataset?.img;
    if (!app.isAdmin() || !key) return;
    const file = e.target.files[0]; if (!file) return;
    readForm();
    try {
      const bytes = await shrink(file);
      const slot = key.split('.').pop();
      const path = `images/${st.coll}-${st.item.id || 'new'}-${slot}-${Date.now().toString(36)}.jpg`;
      st.pending[key] = { path, bytes };
      st.previews[key] = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
      localImg.set(path, st.previews[key]);
      setPath(st.item, key, path);
      render();
    } catch { say('Image could not be read'); }
  });

  return {
    render,
    // map callbacks while in editor view
    onMarker(id) { if (st.gh) open(id, 'places'); },
    onPick(lat, lng) { if (st.item && 'lat' in st.item) { st.item.lat = lat; st.item.lng = lng; app.rerender(); } },
    selectedPlace: () => (st.coll === 'places' && st.item ? st.item.id : null),
    previewPlace: () => (st.coll === 'places' && st.item ? st.item : null),
    async resume() {
      if (st.gh || !st.auth?.token) return;
      try { await connect(st.auth); } catch (err) { st.msg = tr('authFail') + err.message; }
      app.rerender();
    },
  };
}
