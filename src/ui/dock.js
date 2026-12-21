// The dock: shown only when the card is minimized. A progress ring (optional) and the countdown.
import { state } from '../app/state.js';
import { $, put, STATUS } from './dom.js';
import { dur, tod } from '../core/time.js';

export function renderDock(S) {
  const dk = $('.dock'), p = state.prefs;
  const cls = 'dock pos-' + p.dock + ' st-' + S.st + (p.dockSize === 'compact' ? ' compact' : '') + (p.fDockRing ? ' hasring' : '') +
    (S.st === 'live' && S.rem <= 600 ? ' soon' : '');
  if (dk.className !== cls) dk.className = cls;
  dk.hidden = state.isOpen;
  if (state.isOpen) return;
  let big, sub;
  if (S.st === 'live') { big = dur(S.rem, p.seconds); sub = 'Leave at ' + tod(S.leave); }
  else if (S.st === 'over') { big = '+' + dur(-S.rem, p.seconds); sub = 'Overtime, shift ended ' + tod(S.t + S.rem); }
  else if (S.st === 'away') { big = dur(S.rem, p.seconds); sub = p.fBreak && S.lastOut != null ? 'On break for ' + dur(S.t - S.lastOut) : 'Remaining, checked out'; }
  else if (S.st === 'done') { big = dur(S.worked); sub = 'Shift complete'; }
  else if (S.st === 'none') { big = S.t < S.limit ? dur(S.limit - S.t, p.seconds) : 'Not checked in'; sub = S.t < S.limit ? 'Check in by ' + tod(S.limit) : 'Past the ' + tod(S.limit) + ' check-in limit'; }
  else { big = 'Attendance'; sub = 'Open Attendance Record once today'; }
  put($('[data-k=dkbig]'), big); put($('[data-k=dksub]'), sub);
  const pc = Math.round(Math.min(1, S.worked / S.shift) * 100);
  $('[data-k=dkbar]').style.width = pc + '%';
  const r = $('[data-k=dkring]'), da = pc + ' 100';
  if (r.getAttribute('stroke-dasharray') !== da) r.setAttribute('stroke-dasharray', da);
  $('.dk').setAttribute('aria-label', STATUS[S.st] + ': ' + big + ', ' + sub + '. Show the attendance card');
}
