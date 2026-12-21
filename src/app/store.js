// localStorage under the "egpst." prefix. Holds settings and today's/the period's times only:
// no name, employee ID, salary or token is ever stored.
export const NS = 'egpst.';

export const DEFAULTS = {
  theme: 'auto',        // see THEMES in ui/dom.js
  accent: 'theme',      // theme | blue | teal | green | violet | rose | amber
  density: 'comfortable', // comfortable | compact
  textSize: 100,        // 90 | 100 | 110 (percent)
  hero: 'bar',          // bar | ring
  checkinBy: 'auto',    // auto (portal "Shift Time") | 'HH:MM'
  shiftH: 8,            // shift length in hours
  clock: '12',          // 12 | 24
  seconds: true,        // countdown with seconds
  remind: 10,           // minutes before the shift ends; 0 = off
  sound: false,         // short chime with the reminder
  tz: 'Asia/Karachi',
  view: 'card',         // card (on screen) | dock (minimized)
  cardSize: 'compact',  // compact | full
  dock: 'bl',           // bl | br | tl | tr
  dockSize: 'standard', // standard (with details) | compact (countdown only)
  cardXY: null,         // { x, y } after the card is dragged
  // Feature switches (Settings > Features)
  fAnim: true,          // animations and highlights (always off when the system asks for reduced motion)
  fTips: true,          // explanations on hover
  fPeek: false,         // card turns see-through while the pointer is elsewhere
  fBreak: true,         // live break timer after a check-out
  fWeek: true,          // this week's progress on Today
  fGroup: true,         // History: days grouped by week with totals
  fHeat: true,          // History: month calendar
  fKeys: true,          // 1 / 2 / 3 and M while the card has focus
  fDockRing: true       // progress ring in the minimized dock
};

export const store = {
  get: function (k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: keep working in memory */ } },
  del: function (k) { try { localStorage.removeItem(NS + k); } catch (e) { /* blocked */ } }
};

export function loadPrefs() {
  const saved = store.get('prefs', {});
  return Object.assign({}, DEFAULTS, saved && typeof saved === 'object' ? saved : {});
}
