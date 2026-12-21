// The only element the tool adds: <egpst-root>, zero-size, at the end of <body>.
// Inside its Shadow DOM: the always-on card and the dock shown when the card is minimized.
import CSS from './styles.css';
import { state } from '../app/state.js';
import { store, DEFAULTS } from '../app/store.js';
import { $, $$, ic, isDark } from './dom.js';

const TABS = [['today', 'Today', 'clock'], ['history', 'History', 'calendar'], ['settings', 'Settings', 'sliders']];

export function buildRoot() {
  const host = document.createElement('egpst-root');
  const root = host.attachShadow({ mode: 'open' });
  state.host = host; state.root = root;
  root.innerHTML = '<style>' + CSS + '</style><div class="w" data-t="light">' +
    '<div class="dock pos-bl st-unknown" hidden>' +
      '<button class="dk" type="button" aria-expanded="false" aria-controls="egpst-card" title="Show the attendance card (Alt+Shift+A)">' +
        '<span class="dk-ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="dk-rt" cx="18" cy="18" r="15"/><circle class="dk-rv" data-k="dkring" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="0 100"/></svg><i class="dk-dot"></i></span>' +
        '<span class="dk-main"><span class="dk-big" data-k="dkbig"></span><span class="dk-sub" data-k="dksub"></span></span>' + ic('up', 'dk-chev') +
        '<span class="dk-bar" aria-hidden="true"><i data-k="dkbar"></i></span>' +
      '</button>' +
    '</div>' +
    '<aside class="drawer st-unknown" id="egpst-card" role="region" aria-labelledby="egpst-h"><div class="dr-in">' +
      '<div class="dr-head" title="Drag to move"><span class="grip" aria-hidden="true"></span><span class="status"><i></i><span data-k="status"></span></span>' +
        '<div class="grow"><h2 id="egpst-h" data-k="title">Attendance</h2><span class="sub" data-k="hsub"></span></div>' +
        '<button class="ib" type="button" data-a="theme" data-k="qtheme"></button>' +
        '<button class="ib" type="button" data-a="size" data-k="qsize"></button>' +
        '<button class="ib" type="button" data-a="min" aria-label="Minimize to dock" title="Minimize (M)">' + ic('minus') + '</button></div>' +
      '<div class="tabs" role="tablist" aria-label="Attendance views"><span class="tab-ind" aria-hidden="true"></span>' +
        TABS.map(function (t, i) {
          return '<button role="tab" type="button" id="egpst-t-' + t[0] + '" aria-controls="egpst-p-' + t[0] + '" data-tab="' + t[0] + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + ' title="' + t[1] + ' (' + (i + 1) + ')">' + ic(t[2]) + '<span>' + t[1] + '</span></button>';
        }).join('') +
      '</div>' +
      '<div class="dr-body">' +
        TABS.map(function (t, i) {
          return '<div role="tabpanel" id="egpst-p-' + t[0] + '" aria-labelledby="egpst-t-' + t[0] + '" data-pane="' + t[0] + '"' + (i ? ' hidden' : '') + '></div>';
        }).join('') +
      '</div>' +
      '<div class="dr-foot"><span class="src-dot" aria-hidden="true"></span><span class="grow" data-k="foot"></span><span class="kb"><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd></span></div>' +
    '</div></aside>' +
    '<div class="sr" aria-live="polite" data-k="live"></div>' +
  '</div>';
  $('.dk').addEventListener('click', function () { setOpen(true, null, true); });
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('keydown', onKey);
  enableDrag();
  document.body.appendChild(host);
}

// Header quick buttons: light/dark and Compact/Full, so the common switches need no trip to Settings.
export function renderQuick() {
  const p = state.prefs, dark = isDark(), full = p.cardSize !== 'compact';
  const k = (dark ? 'd' : 'l') + (full ? 'f' : 'c');
  if (state.keys.quick === k) return;
  state.keys.quick = k;
  const t = $('[data-k=qtheme]'), s = $('[data-k=qsize]');
  t.innerHTML = ic(dark ? 'sun' : 'moon'); t.title = dark ? 'Switch to a light theme' : 'Switch to a dark theme'; t.setAttribute('aria-label', t.title);
  s.innerHTML = ic(full ? 'shrink' : 'expand'); s.title = full ? 'Compact size' : 'Full details'; s.setAttribute('aria-label', s.title);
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
  $$('[role=tab]').forEach(function (b, i) {
    const on = b.getAttribute('data-tab') === tab;
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    if (on) $('.tab-ind').style.transform = 'translateX(' + (i * 100) + '%)';
  });
  $$('[data-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== tab; });
  const body = $('.dr-body'); if (body) body.scrollTop = 0;
}
function goTab(tab, focus) {
  showTab(tab); state.keys = {}; state.actions.tick();
  if (focus) { const t = $('[data-tab="' + tab + '"]'); if (t) t.focus(); }
}

function enableDrag() {
  const h = $('.dr-head');
  h.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('button')) return;
    const c = $('.drawer'), r = c.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    state.dragging = true; c.classList.add('drag');
    try { h.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ }
    function move(ev) {
      const x = Math.min(Math.max(4, r.left + ev.clientX - sx), window.innerWidth - r.width - 4);
      const y = Math.min(Math.max(4, r.top + ev.clientY - sy), window.innerHeight - 60);
      c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.right = 'auto'; c.style.bottom = 'auto';
    }
    function up() {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      state.dragging = false; c.classList.remove('drag');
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
  const cls = 'drawer st-' + S.st + (p.cardXY ? '' : ' pos-' + p.dock) + ' sz-' + p.cardSize + ' tab-' + state.curTab +
    (S.st === 'live' && S.rem <= 600 ? ' soon' : '') + (p.fPeek ? ' peek' : '');
  if (c.className !== cls) c.className = cls;
  if (p.cardXY) {
    const w = c.offsetWidth || 384;
    c.style.left = Math.min(Math.max(4, p.cardXY.x), window.innerWidth - w - 4) + 'px';
    c.style.top = Math.min(Math.max(4, p.cardXY.y), window.innerHeight - 60) + 'px';
    c.style.right = 'auto'; c.style.bottom = 'auto';
  } else { c.style.left = c.style.top = c.style.right = c.style.bottom = ''; }
}

function onClick(e) {
  const tb = e.target.closest('[role=tab]');
  if (tb) { goTab(tb.getAttribute('data-tab')); return; }
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.getAttribute('data-a'), v = b.getAttribute('data-v'), act = state.actions;
  if (a === 'min') setOpen(false, null, true);
  else if (a === 'theme') act.setPref('theme', isDark() ? 'light' : 'dark');
  else if (a === 'size') act.setPref('cardSize', state.prefs.cardSize === 'compact' ? 'full' : 'compact');
  else if (a === 'settheme') act.setPref('theme', v);
  else if (a === 'setacc') act.setPref('accent', v);
  else if (a === 'resetpos') act.setPref('cardXY', null);
  else if (a === 'goatt') location.hash = '#/time-absence/attendence-record';
  else if (a === 'gotl') location.hash = '#/home/Timeline';
  else if (a === 'reset') act.resetPrefs();
  else if (act.extra) act.extra(a, v, b);
}

function onKey(e) {
  const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
  const tb = t.closest && t.closest('[role=tab]');
  if (tb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const list = [].slice.call($$('[role=tab]')), i = list.indexOf(tb);
    const n = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
    goTab(n.getAttribute('data-tab'), true); e.preventDefault(); return;
  }
  if (!state.prefs.fKeys || typing || e.altKey || e.ctrlKey || e.metaKey) return;
  const n = { 1: 'today', 2: 'history', 3: 'settings' }[e.key];
  if (n) { goTab(n, true); e.preventDefault(); }
  else if (e.key === 'm' || e.key === 'M') { setOpen(false, null, true); e.preventDefault(); }
}

function onChange(e) {
  const el = e.target;
  if (el.getAttribute('data-a') === 'import' && state.actions.extra) { state.actions.extra('import', null, el); return; }
  const k = el.getAttribute('data-p'); if (!k) return;
  const d = DEFAULTS[k];
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type !== 'checkbox') v = typeof d === 'number' ? +v : typeof d === 'boolean' ? v === 'true' : v;
  if (k === 'remind' && v > 0 && 'Notification' in window && Notification.permission === 'default') {
    try { Notification.requestPermission(); } catch (x) { /* blocked */ }
  }
  if (k === 'dock') state.prefs.cardXY = null;
  if (k === 'view') { state.prefs.view = v; store.set('prefs', state.prefs); state.keys = {}; state.actions.tick(); return; }
  state.actions.setPref(k, v);
}
