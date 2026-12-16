import './style.css';
import { makeT, HTML_LANG, UI } from './i18n.js';
import { artFrame, artKey, coord } from './art.js';
import { esc, store, today, rng, shuffle, imgSrc } from './util.js';
import { COLLECTIONS } from './config.js';
import { createMap } from './map.js';
import { createAdmin } from './admin.js';

const supported = ['zh', 'tw', 'ja', 'en'];
function initialLang() {
  const saved = store.get('lang', null);
  if (supported.includes(saved)) return saved;
  const n = (navigator.language || 'zh').toLowerCase();
  if (/^zh-(tw|hk|mo|hant)/.test(n)) return 'tw';
  if (n.startsWith('zh')) return 'zh';
  if (n.startsWith('ja')) return 'ja';
  return 'en';
}
let lang = initialLang();
const { tr, tx } = makeT(() => lang);
const $ = (id) => document.getElementById(id);
const panel = $('panel');

const data = { places: [], relics: [], characters: [], works: [], quiz: [] };
const byId = (c, id) => data[c].find((x) => x.id === id);
const place = (id) => byId('places', id), char = (id) => byId('characters', id), work = (id) => byId('works', id), relic = (id) => byId('relics', id);

let favs = new Set(store.get('favs', []));
const SUBTYPES = ['building', 'ruins', 'tomb', 'grotto', 'modern', 'other'];
const st = { q: '', layers: { pilgrim: true, museum: true, site: true }, work: 'all', subs: new Set(SUBTYPES) };
const subOf = (p) => (SUBTYPES.includes(p.subtype) ? p.subtype : 'other');
const relicsAt = (id) => data.relics.filter((r) => r.place === id);

/* ---------- routing: #/ #/p/<id> #/c/<id> #/w/<id> #/r/<id> #/search #/quiz #/favs #/admin ---------- */
const KIND = { p: 'place', c: 'char', w: 'work', r: 'relic' };
const CODE = { place: 'p', char: 'c', work: 'w', relic: 'r' };
function route(hash = location.hash) {
  const [, a = '', b = ''] = (hash || '#/').split('/');
  if (KIND[a]) return { tab: 'detail', k: KIND[a], id: decodeURIComponent(b) };
  if (['search', 'quiz', 'favs', 'admin'].includes(a)) return { tab: a };
  return { tab: 'detail' };
}
const go = (h) => { if (location.hash !== h) location.hash = h; else render(); };
// in-app trail, so the back button can say where it goes and never leaves the site
const trail = [location.hash || '#/'];
function track() {
  const h = location.hash || '#/';
  if (trail.length > 1 && trail[trail.length - 2] === h) trail.pop();
  else if (trail[trail.length - 1] !== h) trail.push(h);
}
const linkTo = (k, id) => `#/${CODE[k]}/${encodeURIComponent(id)}`;
const isAdmin = () => route().tab === 'admin';

/* ---------- map ---------- */
const map = createMap($('map'), {
  getLang: () => lang, tr,
  onSelect: (id) => (isAdmin() ? admin.onMarker(id) : go(linkTo('place', id))),
  onOpen: (id) => go(linkTo('place', id)),
  usePopup: () => !isAdmin(),
  popup: (p) => popupHtml(p),
  onPick: (lat, lng) => admin.onPick(lat, lng),
});
function visible() {
  const preview = isAdmin() && admin.previewPlace();
  let list = data.places.filter((p) => st.layers[p.type] && (p.type !== 'site' || st.subs.has(subOf(p))) && (st.work === 'all' || p.works.includes(st.work)));
  if (preview && Number.isFinite(preview.lat)) list = [...list.filter((p) => p.id !== preview.id), preview];
  return list;
}
function selectedPlaceId() {
  if (isAdmin()) return admin.selectedPlace();
  const r = route();
  if (r.k === 'place') return r.id;
  if (r.k === 'relic') return relic(r.id)?.place || null;
  return null;
}
const drawMap = () => map.draw(visible(), selectedPlaceId());

/* ---------- overlay filters ---------- */
function renderOv() {
  const layers = ['pilgrim', 'museum', 'site'].map((k) => `<button class="chip" data-layer="${k}" aria-pressed="${st.layers[k]}"><span class="sw ${k}"></span>${esc(tr(k))}</button>`).join('');
  const works = [{ id: 'all' }, ...data.works].map((w) => `<button class="chip w" data-work="${esc(w.id)}" aria-pressed="${st.work === w.id}">${esc(w.name ? tx(w.name) : tr('all'))}</button>`).join('');
  const subs = st.layers.site ? `<div class="subs">${SUBTYPES.map((k) => `<button class="chip s" data-sub="${k}" aria-pressed="${st.subs.has(k)}">${esc(tr('sub_' + k))}</button>`).join('')}</div>` : '';
  $('ov').innerHTML = layers + works + subs;
}
$('ov').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.layer) st.layers[b.dataset.layer] = !st.layers[b.dataset.layer];
  if (b.dataset.work) st.work = b.dataset.work;
  if (b.dataset.sub) st.subs.has(b.dataset.sub) ? st.subs.delete(b.dataset.sub) : st.subs.add(b.dataset.sub);
  renderOv(); drawMap();
});

/* ---------- view helpers ---------- */
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
const favBtn = (key) => `<button class="fav" data-fav="${esc(key)}" aria-pressed="${favs.has(key)}" aria-label="${esc(tr('tFavs'))}">${STAR}</button>`;
const shareBtn = () => `<button class="fav" data-share aria-label="${esc(tr('share'))}" title="${esc(tr('share'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg></button>`;
const tagW = (ids) => `<div class="tags">${ids.map(work).filter(Boolean).map((w) => `<a class="tag w" href="${linkTo('work', w.id)}">${esc(tx(w.name))}</a>`).join('')}</div>`;
const tagC = (ids) => `<div class="tags">${ids.map(char).filter(Boolean).map((c) => `<a class="tag" href="${linkTo('char', c.id)}">${esc(tx(c.name))}</a>`).join('')}</div>`;
const clsLabel = (c) => (c.cls === 'master' ? tr('master') : c.cls);
const typeLine = (p) => {
  if (p.type === 'site') return `${tr('site')} · ${tr('sub_' + subOf(p))}`;
  if (p.type === 'museum') return `${tr('museum')} · ${relicsAt(p.id).length} ${tr('relicCount')}`;
  return tr(p.type);
};
const rowP = (p) => `<a class="row" href="${linkTo('place', p.id)}"><span class="sw ${esc(p.type)}"></span><span><b>${esc(tx(p.name))}</b><span>${esc(typeLine(p))}</span></span></a>`;
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const model3d = (o) => (safeUrl(o.model3d) ? `<a class="btn m3d" href="${esc(o.model3d)}" target="_blank" rel="noopener noreferrer">${esc(tr('model3d'))} ↗</a>` : '');
const linksBlock = (o) => {
  const ls = (o.links || []).filter((l) => safeUrl(l.url));
  return ls.length ? `<h3>${esc(tr('links'))}</h3><div class="rows">${ls.map((l) => `<a class="row ext" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span><b>${esc(l.title || host(l.url))}</b><span>${esc(host(l.url))} · ${esc(tr('external'))} ↗</span></span></a>`).join('')}</div>` : '';
};
const badges = (p) => `<span class="badge ${esc(p.type)}">${esc(tr(p.type))}</span>${p.type === 'site' ? `<span class="badge sub">${esc(tr('sub_' + subOf(p)))}</span>` : ''}${p.type === 'museum' ? `<span class="badge cnt">${relicsAt(p.id).length} ${esc(tr('relicCount'))}</span>` : ''}`;

/* map card shown on a single click: illustration beside name, tags and photo */
function popupHtml(p) {
  const photo = p.img?.real || p.img?.anime;
  const tags = [...p.works.map(work).filter(Boolean).map((w) => `<a class="tag w" href="${linkTo('work', w.id)}">${esc(tx(w.name))}</a>`),
    ...p.chars.slice(0, 4).map(char).filter(Boolean).map((c) => `<a class="tag" href="${linkTo('char', c.id)}">${esc(tx(c.name))}</a>`)].join('');
  return `<div class="ak">${artFrame(p, artKey(p))}
  <div class="akb"><p class="code">${esc(p.id.toUpperCase())} / ${esc(coord(p.lat, p.lng))}</p>
  <h4>${esc(tx(p.name))}</h4><div class="bdg">${badges(p)}</div>
  ${photo ? `<div class="ph"><img src="${esc(imgSrc(photo))}" alt=""></div>` : ''}
  <div class="tags">${tags}</div>
  <a class="btn go" href="${linkTo('place', p.id)}">${esc(tr('detailBtn'))} ›</a><p class="note">${esc(tr('dblHint'))}</p></div></div>`;
}
const rowR = (r) => `<a class="row" href="${linkTo('relic', r.id)}"><span class="badge ${esc(r.kind)}">${esc(tr(r.kind))}</span><span><b>${esc(tx(r.name))}</b>${place(r.place) ? `<span>${esc(tx(place(r.place).name))}</span>` : ''}</span></a>`;
const rowC = (c) => `<a class="row" href="${linkTo('char', c.id)}"><span class="badge cls">${esc(clsLabel(c))}</span><span><b>${esc(tx(c.name))}</b></span></a>`;
const rowW = (w) => `<a class="row" href="${linkTo('work', w.id)}"><span><b>${esc(tx(w.name))}</b></span></a>`;
const rows = (a) => `<div class="rows">${a.join('')}</div>`;
const fig = (src, cap, credit) => `<figure><div class="fr">${src ? `<img src="${esc(imgSrc(src))}" alt="${esc(cap)}" loading="lazy">` : esc(tr('pending'))}</div><figcaption>${esc(cap)}${credit ? ` · ${esc(tr('credit'))}: ${esc(credit)}` : ''}</figcaption></figure>`;
const head = (badge, title, key) => `<div class="hd"><div>${badge}<h2>${esc(title)}</h2></div><div class="acts">${shareBtn()}${key ? favBtn(key) : ''}</div></div>`;

function vPlace(p) {
  const rel = data.relics.filter((r) => r.place === p.id);
  const imgs = p.type === 'pilgrim'
    ? `<div class="imgs">${fig(p.img?.anime, tr('animeImg'), p.credit?.anime)}${fig(p.img?.real, tr('realImg'), p.credit?.real)}</div>`
    : `<div class="imgs one">${fig(p.img?.real, tr('realImg'), p.credit?.real)}</div>`;
  return `${head(badges(p), tx(p.name), 'place:' + p.id)}
  <div class="akd">${artFrame(p, artKey(p), { big: true })}<div><p class="code">${esc(p.id.toUpperCase())}<br>${esc(coord(p.lat, p.lng))}</p>${model3d(p)}${p.credit?.art ? `<p class="note">${esc(tr('creditArt'))}: ${esc(p.credit.art)}</p>` : ''}</div></div>
  ${p.fan ? `<p class="note">${esc(tr('fan'))}</p>` : ''}${p.approx ? `<p class="note">${esc(tr('approx'))}</p>` : ''}
  ${tx(p.desc) ? `<p>${esc(tx(p.desc))}</p>` : ''}${imgs}
  ${rel.length ? `<h3>${esc(tr('relicsHere'))} · ${rel.length}</h3>${rows(rel.map(rowR))}` : ''}
  ${p.works.length ? `<h3>${esc(tr('works'))}</h3>${tagW(p.works)}` : ''}
  ${p.chars.length ? `<h3>${esc(tr('chars'))}</h3>${tagC(p.chars)}` : ''}
  ${linksBlock(p)}`;
}
function vChar(c) {
  const ps = data.places.filter((p) => p.chars.includes(c.id)), rs = data.relics.filter((r) => r.chars.includes(c.id));
  return `${head(`<span class="badge cls">${esc(clsLabel(c))}</span>`, tx(c.name), 'char:' + c.id)}
  ${tx(c.desc) ? `<p>${esc(tx(c.desc))}</p>` : ''}
  <h3>${esc(tr('works'))}</h3>${tagW(c.works)}
  ${rs.length ? `<h3>${esc(tr('relics'))}</h3>${rows(rs.map(rowR))}` : ''}
  ${ps.length ? `<h3>${esc(tr('places'))}</h3>${rows(ps.map(rowP))}` : ''}`;
}
function vWork(w) {
  const ps = data.places.filter((p) => p.works.includes(w.id)), cs = data.characters.filter((c) => c.works.includes(w.id)), rs = data.relics.filter((r) => r.works.includes(w.id));
  return `${head('', tx(w.name), null)}
  ${ps.length ? `<h3>${esc(tr('places'))}</h3>${rows(ps.map(rowP))}` : ''}
  ${rs.length ? `<h3>${esc(tr('relics'))}</h3>${rows(rs.map(rowR))}` : ''}
  ${cs.length ? `<h3>${esc(tr('chars'))}</h3>${tagC(cs.map((c) => c.id))}` : ''}`;
}
function vRelic(r) {
  const p = place(r.place);
  return `${head(`<span class="badge ${esc(r.kind)}">${esc(tr(r.kind))}</span>`, tx(r.name), 'relic:' + r.id)}
  ${r.img?.art || safeUrl(r.model3d) ? `<div class="akd">${r.img?.art ? artFrame(r, 'museum', { big: true }) : ''}<div>${model3d(r)}${r.credit?.art ? `<p class="note">${esc(tr('creditArt'))}: ${esc(r.credit.art)}</p>` : ''}</div></div>` : ''}
  ${tx(r.desc) ? `<p>${esc(tx(r.desc))}</p>` : ''}
  <h3>${esc(tr('where'))}</h3>${p ? rows([rowP(p)]) : `<p class="note">${esc(tr('noPlace'))}</p>`}
  ${r.chars.length ? `<h3>${esc(tr('chars'))}</h3>${tagC(r.chars)}` : ''}
  ${r.works.length ? `<h3>${esc(tr('works'))}</h3>${tagW(r.works)}` : ''}
  ${linksBlock(r)}`;
}
function vHome() {
  const n = (t) => data.places.filter((p) => p.type === t).length;
  return `<p>${esc(tr('hint'))}</p>
  <div class="stats">${['pilgrim', 'museum', 'site'].map((t) => `<div><b>${n(t)}</b><span><span class="sw ${t}"></span>${esc(tr(t))}</span></div>`).join('')}<div><b>${data.relics.length}</b><span>${esc(tr('relics'))}</span></div></div>
  <h3>${esc(tr('gWorks'))}</h3>${rows(data.works.map(rowW))}`;
}
function backBar() {
  const prev = trail.length > 1 ? trail[trail.length - 2] : null;
  const pr = prev && route(prev);
  const po = pr?.k && { place, char, work, relic }[pr.k](pr.id);
  const label = po ? tr('backTo') + tx(po.name) : tr('back');
  return `<button class="back" data-back aria-label="${esc(label)}"><span aria-hidden="true">←</span> ${esc(label)}</button>`;
}
function vDetail(r) {
  if (!r.k) return vHome();
  const o = { place, char, work, relic }[r.k](r.id);
  if (!o) return vHome();
  return backBar() + { place: vPlace, char: vChar, work: vWork, relic: vRelic }[r.k](o);
}

/* ---------- search ---------- */
const norm = (s) => s.toLowerCase().normalize('NFKC').replace(/[·・\s]/g, '');
const hay = (o) => norm([o.name, o.desc, o.type && UI[o.type], o.type === 'site' && UI['sub_' + subOf(o)]].filter(Boolean).flatMap((x) => Object.values(x)).join('|') + '|' + (o.cls || '') + '|' + o.id);
function results() {
  const q = norm(st.q.trim());
  if (!q) return `<p class="note">${esc(tr('searchHint'))}</p>`;
  const m = (a) => a.filter((o) => hay(o).includes(q));
  const ps = m(data.places), cs = m(data.characters), ws = m(data.works), rs = m(data.relics);
  const cIds = new Set(cs.map((c) => c.id)), wIds = new Set(ws.map((w) => w.id)), rPlaces = new Set(rs.map((r) => r.place));
  const ps2 = [...new Set([...ps, ...data.places.filter((p) => rPlaces.has(p.id) || p.chars.some((c) => cIds.has(c)) || p.works.some((w) => wIds.has(w)))])];
  const rs2 = [...new Set([...rs, ...data.relics.filter((r) => r.chars.some((c) => cIds.has(c)) || r.works.some((w) => wIds.has(w)) || ps.some((p) => p.id === r.place))])];
  const g = (h, a, f) => (a.length ? `<h3>${esc(tr(h))} · ${a.length}</h3>${rows(a.map(f))}` : '');
  return g('gWorks', ws, rowW) + g('gChars', cs, rowC) + g('gRelics', rs2, rowR) + g('gPlaces', ps2, rowP) || `<p class="note">${esc(tr('none'))}</p>`;
}
const vSearch = () => `<input id="q" type="search" value="${esc(st.q)}" placeholder="${esc(tr('searchPh'))}" aria-label="${esc(tr('tSearch'))}" autocomplete="off"><div id="sr" aria-live="polite">${results()}</div>`;

/* ---------- daily quiz ---------- */
function todays() {
  const d = today(), r = rng('fate' + d);
  return shuffle(data.quiz.map((q) => q.id), r).slice(0, Math.min(3, data.quiz.length)).map((id) => ({ id, order: shuffle([0, 1, 2, 3], r) }));
}
function vQuiz() {
  const d = today(), qs = todays(), ans = store.get('quiz:' + d, {});
  let right = 0, n = 0;
  const html = qs.map((x, qi) => {
    const q = data.quiz.find((y) => y.id === x.id), a = ans[x.id];
    if (a != null) { n++; if (a === 0) right++; }
    return `<div class="qz"><p>${qi + 1}. ${esc(tx(q.q))}</p>${x.order.map((o) => {
      const cls = a == null ? '' : o === 0 ? ' ok' : o === a ? ' no' : '';
      return `<button class="opt${cls}" data-qid="${esc(x.id)}" data-o="${o}" ${a != null ? 'disabled' : ''}>${esc(tx(q.opts[o]))}</button>`;
    }).join('')}</div>`;
  }).join('');
  const done = qs.length && n === qs.length;
  return `<div class="hd"><div><h2>${esc(tr('quizH'))}</h2><p class="note">${d}</p></div>${done ? `<div class="sc"><div class="score">${right}/${qs.length}</div><p class="note">${esc(tr('score'))}</p></div>` : ''}</div>
  ${html}${done ? `<p class="note">${esc(tr('done'))}</p>` : ''}`;
}

/* ---------- favorites ---------- */
function vFavs() {
  if (!favs.size) return `<p>${esc(tr('favEmpty'))}</p>`;
  const get = (t, f) => [...favs].filter((k) => k.startsWith(t + ':')).map((k) => f(k.slice(t.length + 1))).filter(Boolean);
  const cs = get('char', char), ps = get('place', place), rs = get('relic', relic);
  return `<p class="note">${esc(tr('favNote'))}</p>
  ${cs.length ? `<h3>${esc(tr('gChars'))}</h3>${rows(cs.map(rowC))}` : ''}
  ${ps.length ? `<h3>${esc(tr('gPlaces'))}</h3>${rows(ps.map(rowP))}` : ''}
  ${rs.length ? `<h3>${esc(tr('gRelics'))}</h3>${rows(rs.map(rowR))}` : ''}`;
}

/* ---------- render ---------- */
function renderTabs(tab) {
  const tabs = [['detail', 'tDetail', '#/'], ['search', 'tSearch', '#/search'], ['quiz', 'tQuiz', '#/quiz'], ['favs', 'tFavs', '#/favs']];
  if (tab === 'admin') tabs.push(['admin', 'tEdit', '#/admin']);
  $('tabs').innerHTML = tabs.map(([k, l, h]) => `<a role="tab" href="${h}" aria-selected="${tab === k}" class="${k === 'admin' ? 'ed' : ''}">${esc(tr(l))}</a>`).join('');
}
let lastKey = '';
function render() {
  const r = route();
  renderTabs(r.tab);
  if (r.tab === 'admin') admin.render();
  else panel.innerHTML = r.tab === 'search' ? vSearch() : r.tab === 'quiz' ? vQuiz() : r.tab === 'favs' ? vFavs() : vDetail(r);
  drawMap();
  const key = location.hash;
  if (key !== lastKey) {
    lastKey = key; panel.scrollTop = 0;
    const pid = selectedPlaceId(), p = place(pid);
    if (p && !isAdmin()) map.fly(p.lat, p.lng);
    const title = r.k && { place, char, work, relic }[r.k](r.id);
    document.title = title ? `${tx(title.name)} · ${tr('title')}` : tr('title');
  }
}
function renderStatic() {
  document.documentElement.lang = HTML_LANG[lang];
  document.querySelectorAll('[data-i]').forEach((el) => (el.textContent = tr(el.dataset.i)));
  $('lang').value = lang;
  renderOv(); map.relabel(); lastKey = ''; render();
}

/* ---------- events ---------- */
panel.addEventListener('click', async (e) => {
  if (isAdmin()) return;
  const fv = e.target.closest('[data-fav]');
  if (fv) { const k = fv.dataset.fav; favs.has(k) ? favs.delete(k) : favs.add(k); store.set('favs', [...favs]); fv.setAttribute('aria-pressed', favs.has(k)); return; }
  if (e.target.closest('[data-back]')) { if (trail.length > 1) history.back(); else go('#/'); return; }
  if (e.target.closest('[data-share]')) {
    try { await navigator.clipboard.writeText(location.href); e.target.closest('[data-share]').title = tr('copied'); } catch {}
    return;
  }
  const op = e.target.closest('.opt');
  if (op) { const d = today(), ans = store.get('quiz:' + d, {}); ans[op.dataset.qid] = +op.dataset.o; store.set('quiz:' + d, ans); render(); }
});
panel.addEventListener('input', (e) => {
  if (e.target.id === 'q') { st.q = e.target.value; $('sr').innerHTML = results(); }
});
$('lang').addEventListener('change', (e) => { lang = e.target.value; store.set('lang', lang); renderStatic(); });
window.addEventListener('hashchange', () => { track(); if (isAdmin()) admin.resume(); render(); if (route().tab === 'search') $('q')?.focus(); });
window.addEventListener('resize', () => map.invalidate());
// an image that isn't on the server yet (site still rebuilding) gets a note instead of a broken icon
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName !== 'IMG' || !img.closest('.fr, .art, .ph')) return;
  const note = document.createElement('span');
  note.className = 'imgwait'; note.textContent = tr('imgPending');
  img.replaceWith(note);
}, true);

/* ---------- boot ---------- */
const app = { data, tr, tx, panel, map, isAdmin, rerender: render, reload: load };
const admin = createAdmin(app);

async function load() {
  try {
    const all = await Promise.all(COLLECTIONS.map((c) => fetch(`data/${c}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })));
    COLLECTIONS.forEach((c, i) => (data[c] = all[i]));
  } catch {
    panel.innerHTML = `<p class="note">${esc(tr('loadFail'))}</p>`;
    return;
  }
  // the editor entry is only shown to people who have signed in on this device before
  $('adminLink').hidden = !store.get('auth', null);
  renderStatic();
  if (isAdmin()) admin.resume();
}
load();
