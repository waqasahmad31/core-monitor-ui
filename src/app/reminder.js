// One reminder per work day, a set number of minutes before the shift ends.
// Uses a browser notification if allowed, otherwise a short message on the page; an optional chime.
import { state } from './state.js';
import { store } from './store.js';
import { tod } from '../core/time.js';

export function remind(S, fr) {
  const p = state.prefs;
  if (!p.remind || S.st !== 'live' || S.rem > p.remind * 60 || S.rem <= 0) return;
  if (store.get('reminded', '') === fr.work) return;
  store.set('reminded', fr.work);
  const mins = Math.max(1, Math.ceil(S.rem / 60));
  notify('Your shift completes in ' + mins + (mins === 1 ? ' minute' : ' minutes') + '. Leave at ' + tod(S.leave) + '.');
}

export function notify(msg) {
  if (state.prefs.sound) chime();
  try {
    if ('Notification' in window && Notification.permission === 'granted') { new Notification('eGP Shift Tracker', { body: msg }); return; }
  } catch (e) { /* notifications unavailable here */ }
  toast(msg);
}

export function toast(msg) {
  if (!state.root) return;
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  state.root.querySelector('.w').appendChild(t);
  setTimeout(function () { t.remove(); }, 6000);
}

// Two soft tones made by the browser (Web Audio); no sound file.
export function chime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = state.audio || (state.audio = new AC()), t0 = ac.currentTime + 0.02;
    [[880, 0], [1320, 0.18]].forEach(function (n) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t0 + n[1]);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + n[1] + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 0.35);
      o.connect(g); g.connect(ac.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + 0.4);
    });
  } catch (e) { /* audio blocked */ }
}
