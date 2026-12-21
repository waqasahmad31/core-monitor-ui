// The dock: shown only when the card is minimized.
import { state } from '../app/state.js';
import { $, put, STATUS } from './dom.js';
import { dur, tod } from '../core/time.js';

export function renderDock(S) {
  const dk = $('.dock'), p = state.prefs;
  dk.className = 'dock pos-' + p.dock + ' st-' + S.st + (p.dockSize === 'compact' ? ' compact' : '');
  dk.hidden = state.isOpen;
  if (state.isOpen) return;
  let big, sub;
  if (S.st === 'live') { big = dur(S.rem, p.seconds); sub = 'Leave at ' + tod(S.leave); }
  else if (S.st === 'over') { big = '+' + dur(-S.rem, p.seconds); sub = 'Overtime, shift ended ' + tod(S.t + S.rem); }
  else if (S.st === 'away') { big = dur(S.rem, p.seconds); sub = 'Remaining, checked out'; }
  else if (S.st === 'done') { big = dur(S.worked); sub = 'Shift complete'; }
  else if (S.st === 'none') { big = S.t < S.limit ? dur(S.limit - S.t, p.seconds) : 'Not checked in'; sub = S.t < S.limit ? 'Check in by ' + tod(S.limit) : 'Past the ' + tod(S.limit) + ' check-in limit'; }
  else { big = 'Attendance'; sub = 'Open Attendance Record once today'; }
  put($('[data-k=dkbig]'), big); put($('[data-k=dksub]'), sub);
  $('[data-k=dkbar]').style.width = Math.round(Math.min(1, S.worked / S.shift) * 100) + '%';
  $('.dk').setAttribute('aria-label', STATUS[S.st] + ': ' + big + ', ' + sub + '. Show the attendance card');
}
