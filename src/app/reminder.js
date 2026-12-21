// One reminder per work day, a set number of minutes before the shift ends.
// Uses a browser notification if allowed, otherwise a short message on the page.
import { state } from './state.js';
import { store } from './store.js';
import { tod } from '../core/time.js';

export function remind(S, fr) {
  const p = state.prefs;
  if (!p.remind || S.st !== 'live' || S.rem > p.remind * 60 || S.rem <= 0) return;
  if (store.get('reminded', '') === fr.work) return;
  store.set('reminded', fr.work);
  const mins = Math.max(1, Math.ceil(S.rem / 60));
  const msg = 'Your shift completes in ' + mins + (mins === 1 ? ' minute' : ' minutes') + '. Leave at ' + tod(S.leave) + '.';
  try {
    if ('Notification' in window && Notification.permission === 'granted') { new Notification('eGP Shift Tracker', { body: msg }); return; }
  } catch (e) { /* notifications unavailable here */ }
  if (!state.root) return;
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  state.root.querySelector('.w').appendChild(t);
  setTimeout(function () { t.remove(); }, 8000);
}
