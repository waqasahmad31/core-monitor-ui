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

export const ICONS = {
  min: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 11h14v2H5z"/></svg>',
  up: '<svg class="dk-chev" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 14l5-5 5 5z"/></svg>'
};

// Key/value grid: items [[label, valueHtml, className?]]. Labels are ours; values are escaped by callers.
export function kv(items) {
  return '<dl class="kv">' + items.map(function (i) {
    return '<div><dt>' + esc(i[0]) + '</dt><dd class="' + (i[2] || '') + '">' + i[1] + '</dd></div>';
  }).join('') + '</dl>';
}
