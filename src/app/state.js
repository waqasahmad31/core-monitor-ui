// Shared runtime state. One object, so every module reads the same values.
import { limitSec } from '../core/portal.js';

export const VERSION = '__VERSION__'; // replaced by scripts/build.mjs from package.json

export const state = {
  prefs: null,          // settings (store.js DEFAULTS + saved)
  day: null,            // today: { work, sessions, notes, reset, at }
  hist: null,           // period: { work, days, total, at }
  portal: null,         // Timeline profile card: { work, act, actv, out, lastIn, shift, at }
  watchedTable: null, tableObs: null, portalText: '',
  lastStatus: '', curTab: 'today', isOpen: true, dragging: false,
  keys: {},             // render cache: skip DOM writes when nothing changed
  host: null, root: null,
  actions: {}           // setPref, resetPrefs, tick, open (set by main.js)
};

// Settings the pure core needs.
export function ctx() {
  return { shiftH: state.prefs.shiftH, limit: limitSec(state.prefs.checkinBy, state.portal) };
}
