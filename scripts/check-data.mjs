// Validates public/data/*.json before every build: ids, references, coordinates, translations.
import { readFileSync, existsSync } from 'node:fs';
const load = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const d = Object.fromEntries(['places', 'relics', 'characters', 'works', 'quiz'].map((n) => [n, load(n)]));
const errors = [], warns = [];
const ids = {};
for (const [c, list] of Object.entries(d)) {
  ids[c] = new Set();
  for (const o of list) {
    if (!/^[a-z0-9_-]+$/.test(o.id || '')) errors.push(`${c}: bad id "${o.id}"`);
    if (ids[c].has(o.id)) errors.push(`${c}: duplicate id "${o.id}"`);
    ids[c].add(o.id);
    const text = o.name || o.q;
    if (!text || !Object.values(text).some(Boolean)) errors.push(`${c}/${o.id}: missing name`);
    else for (const l of ['zh', 'tw', 'ja', 'en']) if (!text[l]) warns.push(`${c}/${o.id}: no ${l} name`);
  }
}
const ref = (c, o, key, target) => { for (const id of [].concat(o[key] ?? [])) if (id && !ids[target].has(id)) errors.push(`${c}/${o.id}: unknown ${target} "${id}" in ${key}`); };
for (const p of d.places) {
  if (!['pilgrim', 'museum', 'site'].includes(p.type)) errors.push(`places/${p.id}: bad type`);
  if (!(Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180)) errors.push(`places/${p.id}: bad coordinates`);
  ref('places', p, 'works', 'works'); ref('places', p, 'chars', 'characters');
  for (const k of ['anime', 'real']) if (p.img?.[k] && !existsSync(new URL(`../public/${p.img[k]}`, import.meta.url))) errors.push(`places/${p.id}: image not found ${p.img[k]}`);
}
const SUBTYPES = ['building', 'ruins', 'tomb', 'grotto', 'modern', 'other'];
const url = (u) => /^https?:\/\/\S+$/i.test(u);
for (const [c, list] of [['places', d.places], ['relics', d.relics]]) for (const o of list) {
  if (o.model3d && !url(o.model3d)) errors.push(`${c}/${o.id}: bad 3D model link`);
  for (const l of o.links || []) if (!url(l.url)) errors.push(`${c}/${o.id}: bad link "${l.url}"`);
  if (o.img?.art && !existsSync(new URL(`../public/${o.img.art}`, import.meta.url))) errors.push(`${c}/${o.id}: image not found ${o.img.art}`);
}
for (const p of d.places) if (p.type === 'site' && p.subtype && !SUBTYPES.includes(p.subtype)) errors.push(`places/${p.id}: bad subtype "${p.subtype}"`);
for (const r of d.relics) { ref('relics', r, 'place', 'places'); ref('relics', r, 'chars', 'characters'); ref('relics', r, 'works', 'works'); }
for (const c of d.characters) ref('characters', c, 'works', 'works');
for (const q of d.quiz) if (q.opts?.length !== 4) errors.push(`quiz/${q.id}: needs 4 options`);
if (warns.length) console.warn(`${warns.length} warning(s):\n  ` + warns.join('\n  '));
if (errors.length) { console.error(`${errors.length} error(s):\n  ` + errors.join('\n  ')); process.exit(1); }
console.log(`data ok: ${Object.entries(d).map(([k, v]) => `${v.length} ${k}`).join(', ')}`);
