// Boot, read-only page watching, the 1-second tick and the small public API (window.EGPST).
import { state, ctx, VERSION } from './app/state.js';
import { store, loadPrefs, DEFAULTS, NS } from './app/store.js';
import { remind } from './app/reminder.js';
import { configureTime, frame, dayLabel, clockOf } from './core/time.js';
import { rowsFromTable, readRows, workDays } from './core/parse.js';
import { sessionsOf, statsOf, sessionSummary, portalSummary, unknownSummary } from './core/calc.js';
import { readPortalText } from './core/portal.js';
import { buildRoot, setOpen, placeCard, renderQuick } from './ui/root.js';
import { $, put, themeName, darkMQ, STATUS, isDark, motionOn, reduceMQ } from './ui/dom.js';
import { renderDock } from './ui/dock.js';
import { renderToday } from './ui/today.js';
import { renderHistory } from './ui/panel-history.js';
import { renderSettings, settingsAction } from './ui/settings.js';

const PORTAL_HOST = 'globalportal.mtbc.com';
const ATT_ROUTE = '#/time-absence/attendence-record';
// Development preview only (dev/preview.html): a mock page and a simulated clock. Ignored on the portal.
const PREVIEW = !!window.__EGPST_PREVIEW__ && location.host !== PORTAL_HOST;
function nowMs() { return PREVIEW && typeof window.__EGPST_CLOCK__ === 'function' ? window.__EGPST_CLOCK__() : Date.now(); }

function onAttendance() { return location.hash.split('?')[0] === ATT_ROUTE; }
function onTimeline() { return /^#\/home(\/Timeline)?$/i.test(location.hash.split('?')[0]); }

// Attendance Record table -> today's sessions + the period, both cached for other pages.
// Clears cached render keys of the data views; Settings and the card position are kept, so an open
// dropdown or a dragged card is not disturbed by new data.
function dataChanged() { state.keys = { settings: state.keys.settings, place: state.keys.place }; }

function ingestTable(table) {
  const rows = rowsFromTable(table), fr = frame(nowMs());
  const sig = fr.work + '|' + JSON.stringify(rows);
  if (sig === state.tableSig) return;
  state.tableSig = sig;
  const raw = readRows(rows), wd = workDays(raw);
  const w = wd.filter(function (x) { return x.date === fr.work; })[0];
  const s = w ? sessionsOf(w.punches) : { list: [], reset: false };
  state.day = { work: fr.work, sessions: s.list, notes: w ? w.notes : [], reset: s.reset, at: nowMs() };
  store.set('today', state.day);
  state.hist = {
    work: fr.work, total: raw.total, at: nowMs(),
    days: wd.map(function (x) {
      const r = sessionsOf(x.punches), st = statsOf(r.list, null);
      return { date: x.date, dayName: x.dayName, firstIn: st.firstIn, lastOut: st.lastOut, worked: st.worked, actual: x.actual, wfh: st.wfh,
        breakN: st.breakN, breaks: st.breaks, sessions: r.list.length, open: st.open, notes: x.notes };
    })
  };
  store.set('history', state.hist);
  dataChanged();
}

// Read-only watching: the attendance table (debounced MutationObserver) and the Timeline profile card text.
function observe() {
  if (!state.host || !state.host.isConnected) {
    if (!document.body) return;
    if (!state.host) buildRoot(); else document.body.appendChild(state.host);
  }
  const table = onAttendance() ? document.querySelector('.main-attendance-table') : null;
  if (table && state.watchedTable !== table) {
    if (state.tableObs) state.tableObs.disconnect();
    let pending = 0;
    state.tableObs = new MutationObserver(function () {
      clearTimeout(pending);
      pending = setTimeout(function () { ingestTable(table); tick(); }, 150);
    });
    state.tableObs.observe(table, { childList: true, subtree: true, characterData: true });
    state.watchedTable = table;
    ingestTable(table);
  } else if (!table && state.watchedTable) {
    if (state.tableObs) state.tableObs.disconnect();
    state.tableObs = null; state.watchedTable = null;
  }
  if (onTimeline()) {
    const w = document.querySelector('app-personal-info-widget');
    if (w) {
      const t = w.textContent;
      if (t !== state.portalText) {
        state.portalText = t;
        const r = readPortalText(t);
        if (r) {
          const prev = state.portal, now = nowMs();
          state.portal = Object.assign(r, { work: frame(now).work, at: now });
          // Save on a real change (check-in/out, shift, new day) or every 30 s, not on each tick of the portal clock.
          const same = prev && prev.work === r.work && prev.lastIn === r.lastIn && prev.out === r.out && prev.shift === r.shift;
          if (!same || now - (state.portalSaved || 0) > 30000) { store.set('portal', state.portal); state.portalSaved = now; }
          if (!same) dataChanged();
        }
      }
    }
  } else state.portalText = '';
}

// Best source for "now": the live table, then the Timeline card, then today's cache.
function pick(fr) {
  const c = ctx();
  if (state.watchedTable && state.day) {
    if (state.day.work !== fr.work) ingestTable(state.watchedTable);
    return sessionSummary(state.day, fr.t, 'table', c);
  }
  if (onTimeline() && state.portal && state.portal.work === fr.work) return portalSummary(state.portal, fr.t, nowMs(), c);
  const cached = store.get('today', null);
  if (cached && cached.work === fr.work && Array.isArray(cached.sessions)) { state.day = cached; return sessionSummary(cached, fr.t, 'cache', c); }
  if (state.portal && state.portal.work === fr.work) return portalSummary(state.portal, fr.t, nowMs(), c);
  return unknownSummary(fr.t, c);
}

function tick() {
  observe();
  if (!state.root) return;
  const fr = frame(nowMs()), S = pick(fr), p = state.prefs;
  remind(S, fr);
  if (document.hidden) return;
  applyLook();
  renderDock(S);
  if (state.lastStatus !== S.st) {
    // Seen live: the shift just completed (not on a page load that starts after it).
    if (state.lastStatus === 'live' && (S.st === 'over' || S.st === 'done')) state.doneFlash = Date.now();
    put($('[data-k=live]'), 'Attendance status: ' + STATUS[S.st]); state.lastStatus = S.st;
  }
  $('.drawer').hidden = !state.isOpen;
  if (!state.isOpen) return;
  placeCard(S);
  renderQuick();
  put($('[data-k=status]'), STATUS[S.st]);
  put($('[data-k=title]'), dayLabel(fr.ymd));
  put($('[data-k=hsub]'), p.shiftH + 'h shift, ' + p.tz);
  put($('[data-k=foot]'), S.source === 'table' ? 'Live from Attendance Record'
    : S.source === 'portal' ? 'From the Timeline card, ' + clockOf(S.at)
    : S.source === 'cache' ? 'From Attendance Record, ' + clockOf(S.at) : 'No data yet today');
  const body = $('.dr-body'), top = body.scrollTop;
  if (state.curTab === 'today') renderToday(S, fr);
  else if (state.curTab === 'history') renderHistory(S, fr);
  else renderSettings();
  if (body.scrollTop !== top) body.scrollTop = top;
}

// Theme, accent, density, text size and motion as attributes on the wrapper; CSS does the rest.
function applyLook() {
  const p = state.prefs, w = $('.w');
  const look = [themeName(), isDark() ? 1 : 0, p.accent, p.density, p.textSize, motionOn() ? 1 : 0].join('|');
  if (state.keys.look === look) return;
  state.keys.look = look;
  w.setAttribute('data-t', themeName());
  if (isDark()) w.setAttribute('data-dark', ''); else w.removeAttribute('data-dark');
  w.setAttribute('data-acc', p.accent); w.setAttribute('data-density', p.density);
  w.style.setProperty('--z', String((+p.textSize || 100) / 100));
  w.classList.toggle('noanim', !motionOn());
}

function emitPrefs() { try { window.dispatchEvent(new CustomEvent('egpst:prefs', { detail: Object.assign({}, state.prefs) })); } catch (e) { /* old browser */ } }
function applyPrefs() { configureTime({ tz: state.prefs.tz, clock: state.prefs.clock }); state.keys = {}; }
function setPref(k, v) { state.prefs[k] = v; store.set('prefs', state.prefs); applyPrefs(); emitPrefs(); tick(); }
function resetPrefs() { state.prefs = Object.assign({}, DEFAULTS); store.set('prefs', state.prefs); applyPrefs(); emitPrefs(); tick(); }

// Started by the one-line rule: EGPST.start();  Safe to call twice (two rules, or a module and a paste).
function start() {
  if (window.__EGPST_RUNNING__) return VERSION;
  if (location.host !== PORTAL_HOST && !PREVIEW) return 'not on ' + PORTAL_HOST;
  window.__EGPST_RUNNING__ = true;
  state.prefs = loadPrefs();
  state.isOpen = state.prefs.view !== 'dock';
  state.hist = store.get('history', null);
  state.portal = store.get('portal', null);
  applyPrefs();
  state.actions = { setPref: setPref, resetPrefs: resetPrefs, tick: tick, extra: settingsAction, nowMs: nowMs,
    open: function (tab) { if (state.root) setOpen(true, tab || 'today', true); },
    clearData: function () {
      ['today', 'history', 'portal', 'reminded'].forEach(function (k) { store.del(k); });
      state.day = state.hist = state.portal = null; state.tableSig = null; state.portalText = ''; state.keys = {}; tick();
    } };

  document.addEventListener('keydown', function (e) {
    if (!(e.altKey && e.shiftKey && (e.code === 'KeyA' || e.key === 'A' || e.key === 'a'))) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (state.root) { setOpen(!state.isOpen, null, true); e.preventDefault(); }
  });
  window.addEventListener('storage', function (e) { if (e.key === NS + 'prefs') { state.prefs = loadPrefs(); applyPrefs(); tick(); } });
  window.addEventListener('hashchange', function () { setTimeout(tick, 50); });
  window.addEventListener('resize', function () { state.keys.place = null; tick(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', tick);
  if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { state.keys.look = null; tick(); });

  window.EGPST = { version: VERSION, start: start, setPref: setPref, resetPrefs: resetPrefs, open: state.actions.open };
  function boot() { tick(); setInterval(tick, 1000); emitPrefs(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  return VERSION;
}

// Loading this file only defines EGPST; the rule decides when it runs.
if (!window.__EGPST_RUNNING__) window.EGPST = { version: VERSION, start: start };
