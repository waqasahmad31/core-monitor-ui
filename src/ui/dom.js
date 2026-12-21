// Small helpers for the Shadow DOM. Portal text is always escaped before it is shown.
import { state } from '../app/state.js';

export function $(s) { return state.root.querySelector(s); }
export function $$(s) { return state.root.querySelectorAll(s); }
export function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}
export function put(el, v) { if (el && el.textContent !== v) el.textContent = v; }

export const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
export function themeName() {
  return state.prefs.theme === 'auto' ? (darkMQ && darkMQ.matches ? 'dark' : 'light') : state.prefs.theme;
}

export const STATUS = { live: 'On shift', over: 'Overtime', away: 'Checked out', done: 'Shift complete', none: 'Not checked in', unknown: 'No data yet' };


// Key/value grid: items [[label, valueHtml, className?]]. Labels are ours; values are escaped by callers.
export function kv(items) {
  return '<dl class="kv">' + items.map(function (i) {
    return '<div><dt>' + esc(i[0]) + '</dt><dd class="' + (i[2] || '') + '">' + i[1] + '</dd></div>';
  }).join('') + '</dl>';
}

// Themes: [id, label, dark?, swatch colours for the picker]
export const THEMES = [
  ['auto', 'Auto', null, ['#FFFFFF', '#151C27', '#1D5FD1']],
  ['light', 'Light', false, ['#FFFFFF', '#F4F6FA', '#1D5FD1']],
  ['dark', 'Dark', true, ['#151C27', '#232E3F', '#77A6FF']],
  ['portal', 'Portal', false, ['#FFFFFF', '#EEF4FC', '#2F6FD6']],
  ['ocean', 'Ocean', false, ['#F5FBFC', '#D8ECEF', '#0A7183']],
  ['forest', 'Forest', false, ['#F7FAF6', '#E3EEE1', '#2E7D4F']],
  ['rose', 'Rose', false, ['#FFF8F9', '#F8E4E9', '#C2416B']],
  ['midnight', 'Midnight', true, ['#0E1526', '#1A2440', '#38C6E8']],
  ['nord', 'Nord', true, ['#2E3440', '#3B4252', '#88C0D0']],
  ['graphite', 'Graphite', true, ['#1D1E21', '#2E3035', '#E2A33B']],
  ['glass', 'Glass', null, ['#E9EEF6', '#FFFFFF', '#1D5FD1']],
  ['contrast', 'High contrast', true, ['#000000', '#000000', '#FFE500']]
];
export const ACCENTS = [['theme', 'Theme colour', ''], ['blue', 'Blue', '#2B6FE0'], ['teal', 'Teal', '#0F8B8D'], ['green', 'Green', '#1E8E4E'],
  ['violet', 'Violet', '#6D4AD6'], ['rose', 'Rose', '#C2416B'], ['amber', 'Amber', '#B7791F']];
export function isDark() {
  const t = THEMES.filter(function (x) { return x[0] === state.prefs.theme; })[0];
  return t && t[2] != null ? t[2] : !!(darkMQ && darkMQ.matches);
}
export const reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
export function motionOn() { return !!state.prefs.fAnim && !(reduceMQ && reduceMQ.matches); }

// Inline icons (24x24, stroke uses the current text colour). No files, no network.
const IC = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  hourglass: '<path d="M7 3h10M7 21h10M8 3c0 6 8 6 8 9s-8 3-8 9M16 3c0 6-8 6-8 9s8 3 8 9"/>',
  login: '<path d="M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>',
  logout: '<path d="M14 17l5-5-5-5M19 12H8M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/>',
  coffee: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  shrink: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  minus: '<path d="M5 12h14"/>',
  calendar: '<path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 2v4M16 2v4"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-.8-.6-1.2-.6-2 0-.8.7-1.5 1.5-1.5H17a4 4 0 0 0 4-4c0-5-4-9-9-9z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
  briefcase: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 6V4h6v2M3 13h18"/>',
  layout: '<path d="M4 4h16v16H4zM4 9h16M10 9v11"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21a2 2 0 0 0 4 0"/>',
  toggle: '<path d="M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7z"/><circle cx="16" cy="12" r="2.5"/>',
  database: '<path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  up: '<path d="M7 14l5-5 5 5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
};
export function ic(name, cls) {
  return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[name] + '</svg>';
}

// Updates el to match html, changing only what differs. Nodes that stay keep their transitions,
// hover state, focus and scroll, so the 1-second tick does not rebuild the card.
export function morph(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  syncKids(el, t.content);
}
function syncKids(a, b) {
  const an = a.childNodes, bn = b.childNodes;
  if (an.length !== bn.length) { a.replaceChildren.apply(a, [].slice.call(bn)); return; }
  for (let i = bn.length - 1; i >= 0; i--) {
    const x = an[i], y = bn[i];
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(y, x); continue; }
    if (x.nodeType === 3 || x.nodeType === 8) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    if (x.nodeType !== 1) continue;
    const ya = y.attributes, xa = x.attributes;
    for (let j = xa.length - 1; j >= 0; j--) if (!y.hasAttribute(xa[j].name)) x.removeAttribute(xa[j].name);
    for (let j = 0; j < ya.length; j++) if (x.getAttribute(ya[j].name) !== ya[j].value) x.setAttribute(ya[j].name, ya[j].value);
    if (x.tagName === 'SELECT') { syncKids(x, y); if (x.value !== y.value) x.value = y.value; continue; }
    if (x.tagName === 'INPUT') { if (x.checked !== y.checked) x.checked = y.checked; continue; }
    syncKids(x, y);
  }
}

// A short highlight on a value that just changed (Web Animations; skipped when motion is off).
export function flash(el) {
  if (!el || !el.animate || !motionOn()) return;
  try {
    const c = getComputedStyle(el).getPropertyValue('--pri').trim() || '#2B6FE0';
    el.animate([{ boxShadow: '0 0 0 2px ' + c, transform: 'scale(1.02)' }, { boxShadow: '0 0 0 0 transparent', transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' });
  } catch (e) { /* older browser */ }
}
