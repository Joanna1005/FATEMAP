import { esc, imgSrc } from './util.js';

// Default line drawings, one per category, used when no custom 2D illustration is uploaded.
// All drawn in a 160×160 box with stroke only, so they take the card's line colour.
const DRAW = {
  // pilgrimage spot: a city skyline under a location pin
  pilgrim: `<path d="M14 132h132"/><path d="M22 132V96h18v36M44 132V78h22v54M70 132V104h14v28M88 132V70h24v62M116 132V92h22v40"/>
    <path d="M50 86h10M50 96h10M50 106h10M94 80h12M94 92h12M94 104h12M122 102h10M122 112h10"/>
    <path d="M80 18c-12 0-20 9-20 20 0 15 20 34 20 34s20-19 20-34c0-11-8-20-20-20z"/><circle cx="80" cy="38" r="7"/>`,
  // relic repository: classical museum front
  museum: `<path d="M18 56L80 24l62 32z"/><path d="M22 62h116M24 132h112M18 140h124"/>
    <path d="M32 66v62M48 66v62M64 66v62M96 66v62M112 66v62M128 66v62"/><path d="M72 128v-30a8 8 0 0 1 16 0v30"/><circle cx="80" cy="44" r="5"/>`,
  // historic building: tiered temple roof
  building: `<path d="M80 18v12"/><path d="M36 54q44-26 88 0M30 56h100"/><path d="M48 58v18h64V58"/>
    <path d="M28 92q52-28 104 0M22 94h116"/><path d="M40 96v38h80V96"/><path d="M70 134v-22h20v22"/><path d="M14 138h132"/>`,
  // ancient ruins: broken colonnade
  ruins: `<path d="M14 136h132"/><path d="M30 136V58h16v78M30 58h16"/><path d="M62 136V82l8-6 8 4v56"/>
    <path d="M96 136V48h16v88M92 48h24M90 42h28"/><path d="M128 136v-30l10 4v26"/><path d="M50 136l6-12 10 4 4 8"/><path d="M24 58h28M24 52h28"/>`,
  // ancient tomb: burial mound with stele
  tomb: `<path d="M10 132h140"/><path d="M14 132q66-80 132 0"/><path d="M68 132V86a12 12 0 0 1 24 0v46"/>
    <path d="M74 96h12M74 106h12M74 116h12"/><path d="M34 132l4-10M126 132l-4-10"/>`,
  // cave temple & stone carving: cliff with niches and a seated figure
  grotto: `<path d="M10 136h140"/><path d="M14 136V60l18-22 24 10 20-24 26 16 24-8 14 20v84"/>
    <path d="M58 136V100a22 22 0 0 1 44 0v36"/><circle cx="80" cy="102" r="6"/><path d="M70 130q10-20 20 0M68 130h24"/>
    <path d="M26 92a8 8 0 0 1 16 0v18H26zM118 92a8 8 0 0 1 16 0v18h-16z"/>`,
  // modern building: clock tower
  modern: `<path d="M14 136h132"/><path d="M66 136V40h28v96"/><path d="M62 40l18-22 18 22z"/><circle cx="80" cy="58" r="9"/>
    <path d="M80 52v6l4 3"/><path d="M28 136V88h38M94 88h38v48"/><path d="M36 98h10v12H36zM54 98h10v12H54zM98 98h10v12H98zM116 98h10v12h-10z"/><path d="M74 136v-20h12v20"/>`,
  // other: obelisk on a plaza
  other: `<path d="M10 136h140"/><path d="M50 136l10-14h40l10 14"/><path d="M70 122l4-90 6-10 6 10 4 90"/><path d="M74 44h12"/>
    <path d="M24 136v-8M136 136v-8M18 128h12M130 128h12"/>`,
};

export const artKey = (p) => (p.type === 'site' ? p.subtype || 'other' : p.type);

/** Illustration frame: an uploaded image if there is one, else the category's drawing. */
export function artFrame(o, key, { big = false } = {}) {
  const img = o.img?.art;
  const inner = img
    ? `<img src="${esc(imgSrc(img))}" alt="">`
    : `<svg viewBox="0 0 160 160" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${DRAW[key] || DRAW.other}</g></svg>`;
  return `<div class="art${big ? ' big' : ''}"><span class="cb tl"></span><span class="cb br"></span>${inner}</div>`;
}

/** "N 51.519° · W 0.127°" */
export function coord(lat, lng) {
  const f = (v, p, n) => `${v >= 0 ? p : n} ${Math.abs(v).toFixed(3)}°`;
  return `${f(lat, 'N', 'S')} · ${f(lng, 'E', 'W')}`;
}
