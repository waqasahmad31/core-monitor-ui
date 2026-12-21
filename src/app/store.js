// localStorage under the "egpst." prefix. Holds settings and today's/the period's times only:
// no name, employee ID, salary or token is ever stored.
export const NS = 'egpst.';

export const DEFAULTS = {
  theme: 'auto',        // auto | light | dark | ocean | graphite | contrast
  checkinBy: 'auto',    // auto (portal "Shift Time") | 'HH:MM'
  shiftH: 8,            // shift length in hours
  clock: '12',          // 12 | 24
  seconds: true,        // countdown with seconds
  remind: 10,           // minutes before the shift ends; 0 = off
  tz: 'Asia/Karachi',
  view: 'card',         // card (on screen) | dock (minimized)
  cardSize: 'compact',  // compact | full
  dock: 'bl',           // bl | br | tl | tr
  dockSize: 'standard', // standard (with details) | compact (countdown only)
  cardXY: null          // { x, y } after the card is dragged
};

export const store = {
  get: function (k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: keep working in memory */ } }
};

export function loadPrefs() {
  const saved = store.get('prefs', {});
  return Object.assign({}, DEFAULTS, saved && typeof saved === 'object' ? saved : {});
}
