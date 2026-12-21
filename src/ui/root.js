// The only element the tool adds: <egpst-root>, zero-size, at the end of <body>.
// Inside its Shadow DOM: the always-on card and the dock shown when the card is minimized.
import CSS from './styles.css';
import { state } from '../app/state.js';
import { store, DEFAULTS } from '../app/store.js';
import { $, $$, ICONS } from './dom.js';

export function buildRoot() {
  const host = document.createElement('egpst-root');
  const root = host.attachShadow({ mode: 'open' });
  state.host = host; state.root = root;
  root.innerHTML = '<style>' + CSS + '</style><div class="w" data-t="light">' +
    '<div class="dock pos-bl st-unknown" hidden>' +
      '<button class="dk" type="button" aria-expanded="false" aria-controls="egpst-card" title="Show the attendance card (Alt+Shift+A)">' +
        '<span class="dk-dot" aria-hidden="true"></span><span class="dk-main"><span class="dk-big" data-k="dkbig"></span><span class="dk-sub" data-k="dksub"></span></span>' + ICONS.up +
        '<span class="dk-bar" aria-hidden="true"><i data-k="dkbar"></i></span>' +
      '</button>' +
    '</div>' +
    '<aside class="drawer st-unknown" id="egpst-card" role="region" aria-labelledby="egpst-h">' +
      '<div class="dr-head" title="Drag to move"><span class="grip" aria-hidden="true"></span><span class="status"><i></i><span data-k="status"></span></span>' +
        '<div class="grow"><h2 id="egpst-h" data-k="title">Attendance</h2><span class="sub" data-k="hsub"></span></div>' +
        '<button class="ib" type="button" data-a="min" aria-label="Minimize to dock" title="Minimize">' + ICONS.min + '</button></div>' +
      '<div class="tabs" role="tablist" aria-label="Attendance views">' +
        '<button role="tab" type="button" id="egpst-t-today" aria-controls="egpst-p-today" data-tab="today" aria-selected="true">Today</button>' +
        '<button role="tab" type="button" id="egpst-t-history" aria-controls="egpst-p-history" data-tab="history" aria-selected="false" tabindex="-1">History</button>' +
        '<button role="tab" type="button" id="egpst-t-settings" aria-controls="egpst-p-settings" data-tab="settings" aria-selected="false" tabindex="-1">Settings</button>' +
      '</div>' +
      '<div class="dr-body">' +
        '<div role="tabpanel" id="egpst-p-today" aria-labelledby="egpst-t-today" data-pane="today"></div>' +
        '<div role="tabpanel" id="egpst-p-history" aria-labelledby="egpst-t-history" data-pane="history" hidden></div>' +
        '<div role="tabpanel" id="egpst-p-settings" aria-labelledby="egpst-t-settings" data-pane="settings" hidden></div>' +
      '</div>' +
      '<div class="dr-foot"><span data-k="foot"></span><span><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd></span></div>' +
    '</aside>' +
    '<div class="sr" aria-live="polite" data-k="live"></div>' +
  '</div>';
  $('.dk').addEventListener('click', function () { setOpen(true, null, true); });
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('keydown', onKey);
  enableDrag();
  document.body.appendChild(host);
}

// The card is on screen by default; minimizing is the person's choice and is remembered.
export function setOpen(on, tab, byUser) {
  state.isOpen = on;
  if (tab) state.curTab = tab;
  state.prefs.view = on ? 'card' : 'dock';
  store.set('prefs', state.prefs);
  $('.drawer').hidden = !on;
  $('.dk').setAttribute('aria-expanded', String(on));
  state.keys = {};
  showTab(state.curTab);
  state.actions.tick();
  if (byUser) {
    if (on) { const t = $('[data-tab="' + state.curTab + '"]'); if (t) t.focus(); }
    else $('.dk').focus();
  }
}

export function showTab(tab) {
  state.curTab = tab;
  $$('[role=tab]').forEach(function (b) { const on = b.getAttribute('data-tab') === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  $$('[data-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== tab; });
  const body = $('.dr-body'); if (body) body.scrollTop = 0;
}

function enableDrag() {
  const h = $('.dr-head');
  h.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('button')) return;
    const c = $('.drawer'), r = c.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    state.dragging = true;
    try { h.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ }
    function move(ev) {
      const x = Math.min(Math.max(4, r.left + ev.clientX - sx), window.innerWidth - r.width - 4);
      const y = Math.min(Math.max(4, r.top + ev.clientY - sy), window.innerHeight - 60);
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.right = 'auto'; c.style.bottom = 'auto';
    }
    function up() {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      state.dragging = false;
      const rr = c.getBoundingClientRect();
      if (Math.abs(rr.left - r.left) > 2 || Math.abs(rr.top - r.top) > 2) state.actions.setPref('cardXY', { x: Math.round(rr.left), y: Math.round(rr.top) });
    }
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}

// Corner from settings, or the dragged position (kept inside the window when it is resized).
export function placeCard(S) {
  const c = $('.drawer'), p = state.prefs;
  if (state.dragging) return;
  c.className = 'drawer st-' + S.st + (p.cardXY ? '' : ' pos-' + p.dock) + ' sz-' + p.cardSize + ' tab-' + state.curTab;
  if (p.cardXY) {
    const w = c.offsetWidth || 384;
    c.style.left = Math.min(Math.max(4, p.cardXY.x), window.innerWidth - w - 4) + 'px';
    c.style.top = Math.min(Math.max(4, p.cardXY.y), window.innerHeight - 60) + 'px';
    c.style.right = 'auto'; c.style.bottom = 'auto';
  } else { c.style.left = c.style.top = c.style.right = c.style.bottom = ''; }
}

function onClick(e) {
  const tb = e.target.closest('[role=tab]');
  if (tb) { showTab(tb.getAttribute('data-tab')); state.keys = {}; state.actions.tick(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.getAttribute('data-a');
  if (a === 'min') setOpen(false, null, true);
  else if (a === 'resetpos') state.actions.setPref('cardXY', null);
  else if (a === 'goatt') location.hash = '#/time-absence/attendence-record';
  else if (a === 'gotl') location.hash = '#/home/Timeline';
  else if (a === 'reset') state.actions.resetPrefs();
}

function onKey(e) {
  const tb = e.target.closest && e.target.closest('[role=tab]');
  if (tb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const list = [].slice.call($$('[role=tab]')), i = list.indexOf(tb);
    const n = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
    showTab(n.getAttribute('data-tab')); n.focus(); state.keys = {}; state.actions.tick(); e.preventDefault();
  }
}

function onChange(e) {
  const k = e.target.getAttribute('data-p'); if (!k) return;
  let v = e.target.value; const d = DEFAULTS[k];
  v = typeof d === 'number' ? +v : typeof d === 'boolean' ? v === 'true' : v;
  if (k === 'remind' && v > 0 && 'Notification' in window && Notification.permission === 'default') {
    try { Notification.requestPermission(); } catch (x) { /* blocked */ }
  }
  if (k === 'dock') state.prefs.cardXY = null;
  if (k === 'view') { setOpen(v === 'card'); return; }
  state.actions.setPref(k, v);
}
