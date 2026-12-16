import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TIANDITU_KEY } from './config.js';
import { esc, store } from './util.js';

// 天地图 uses CGCS2000, which matches WGS84 to within centimetres, so the same
// coordinates work on both base maps without any offset correction.
function tdt(layer, lang) {
  const url = (l) => `https://t{s}.tianditu.gov.cn/${l}_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${TIANDITU_KEY}`;
  const sub = ['0', '1', '2', '3', '4', '5', '6', '7'];
  const att = '&copy; <a href="https://www.tianditu.gov.cn/" target="_blank" rel="noopener">天地图</a>';
  return L.layerGroup([
    L.tileLayer(url(layer), { subdomains: sub, maxZoom: 18, attribution: att }),
    L.tileLayer(url(lang === 'zh' || lang === 'tw' ? 'cva' : 'eva'), { subdomains: sub, maxZoom: 18 }),
  ]);
}
const osm = () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
});

function inChina() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  return /^Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Kashgar)$/.test(tz) || /^zh-CN/i.test(navigator.language || '');
}

const SHAPE = {
  pilgrim: (r) => `<circle cx="16" cy="16" r="${r}"/>`,
  museum: (r) => `<rect x="${16 - r}" y="${16 - r}" width="${2 * r}" height="${2 * r}" rx="2"/>`,
  site: (r) => `<path d="M16 ${16 - r * 1.3}L${16 + r * 1.3} 16L16 ${16 + r * 1.3}L${16 - r * 1.3} 16Z"/>`,
};
function icon(type, on) {
  const r = on ? 9 : 6.5;
  return L.divIcon({
    className: `pin ${type}${on ? ' on' : ''}`,
    html: `<svg width="32" height="32" viewBox="0 0 32 32">${on ? '<circle class="ring" cx="16" cy="16" r="14"/>' : ''}${SHAPE[type](r)}</svg>`,
    iconSize: [32, 32], iconAnchor: [16, 16], tooltipAnchor: [12, 0],
  });
}

export function createMap(el, { onSelect, onOpen, popup, usePopup, onPick, getLang, tr }) {
  const map = L.map(el, { worldCopyJump: true, zoomControl: true, minZoom: 2 }).setView([35, 60], 2);
  let base = null, baseKey = null;
  const choices = () => (TIANDITU_KEY ? ['tdt', 'osm'] : ['osm']);
  function setBase(key) {
    if (!choices().includes(key)) key = choices()[0];
    if (base) map.removeLayer(base);
    base = key === 'tdt' ? tdt('vec', getLang()) : osm();
    base.addTo(map); baseKey = key; store.set('base', key);
  }
  setBase(store.get('base', TIANDITU_KEY && inChina() ? 'tdt' : 'osm'));

  const group = L.layerGroup().addTo(map);
  const markers = new Map();
  let picking = false, selected = null, items = [], popupId = null, redrawing = false;

  // a standalone popup (not bound to the marker), so the second click of a double click doesn't toggle it shut
  function openPopup(p, m, pan) {
    popupId = p.id;
    // keep the card clear of the filter chips that sit over the top of the map
    const top = (document.getElementById('ov')?.offsetHeight || 0) + 16;
    L.popup({ className: 'akpop', maxWidth: 460, minWidth: 240, autoPan: pan, autoPanPaddingTopLeft: [16, top], autoPanPaddingBottomRight: [16, 16], offset: [0, -6] })
      .setLatLng(m.getLatLng()).setContent(popup(p)).openOn(map);
  }
  function draw(list, sel) {
    items = list; selected = sel;
    redrawing = true; map.closePopup(); group.clearLayers(); markers.clear(); redrawing = false;
    const lang = getLang();
    for (const p of list) {
      const on = p.id === sel;
      const m = L.marker([p.lat, p.lng], { icon: icon(p.type, on), zIndexOffset: on ? 1000 : 0, keyboard: true, title: p.name[lang] || p.name.zh });
      m.bindTooltip(esc(p.name[lang] || p.name.zh), { direction: 'right', permanent: on, className: 'tip' });
      // visitor view: one click shows the card, a double click (or the card's button) opens the details
      m.on('click', () => { if (picking) return; if (usePopup()) openPopup(p, m, true); else onSelect(p.id); });
      m.on('dblclick', () => { if (!picking && usePopup()) onOpen(p.id); });
      m.on('keypress', (e) => { if (e.originalEvent.key === 'Enter' && usePopup()) onOpen(p.id); });
      m.addTo(group); markers.set(p.id, m);
    }
    // keep an open card open across re-renders (language change, filters, opening details)
    if (popupId && usePopup() && markers.has(popupId)) openPopup(list.find((p) => p.id === popupId), markers.get(popupId), false);
    else popupId = null;
  }
  map.on('popupclose', () => { if (!redrawing) popupId = null; });
  map.on('click', (e) => {
    if (!picking) return;
    picking = false; el.parentElement.classList.remove('picking');
    onPick(+e.latlng.lat.toFixed(5), +L.Util.wrapNum(e.latlng.lng, [-180, 180], true).toFixed(5));
  });

  // base-map switcher (only shown when 天地图 key is configured)
  const Ctl = L.Control.extend({
    onAdd() {
      const d = L.DomUtil.create('div', 'leaflet-bar basesw');
      L.DomEvent.disableClickPropagation(d);
      d.addEventListener('change', (e) => setBase(e.target.value));
      this.el = d; this.render(); return d;
    },
    render() {
      if (!this.el) return;
      this.el.hidden = choices().length < 2;
      this.el.innerHTML = `<select aria-label="${esc(tr('mapStd'))}">${choices().map((k) => `<option value="${k}" ${k === baseKey ? 'selected' : ''}>${esc(tr(k === 'tdt' ? 'mapCn' : 'mapOsm'))}</option>`).join('')}</select>`;
    },
  });
  const sw = new Ctl({ position: 'bottomleft' }); sw.addTo(map);

  return {
    draw,
    fly(lat, lng, z = 13) { map.flyTo([lat, lng], Math.max(z, map.getZoom()), { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1 }); },
    startPick() { picking = true; el.parentElement.classList.add('picking'); },
    relabel() { if (baseKey === 'tdt') setBase('tdt'); sw.render(); draw(items, selected); },
    invalidate() { map.invalidateSize(); },
    center() { const c = map.getCenter(); return [+c.lat.toFixed(5), +c.lng.toFixed(5)]; },
  };
}
