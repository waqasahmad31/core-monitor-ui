// Settings tab. Changes apply at once (root.js onChange) and stay in this browser only.
import { state, VERSION } from '../app/state.js';
import { $, esc } from './dom.js';

const SETTINGS = [
  ['theme', 'Theme', [['auto', 'Auto (system)'], ['light', 'Light'], ['dark', 'Dark'], ['ocean', 'Ocean'], ['graphite', 'Graphite'], ['contrast', 'High contrast']]],
  ['checkinBy', 'Latest check-in', [['auto', 'Auto (portal Shift Time)'], ['14:00', '2:00 PM'], ['15:00', '3:00 PM'], ['16:00', '4:00 PM'], ['17:00', '5:00 PM']]],
  ['shiftH', 'Shift length', [[4, '4 hours'], [5, '5 hours'], [6, '6 hours'], [7, '7 hours'], [7.5, '7.5 hours'], [8, '8 hours'], [8.5, '8.5 hours'], [9, '9 hours'], [10, '10 hours']]],
  ['clock', 'Time format', [['12', '12-hour'], ['24', '24-hour']]],
  ['seconds', 'Countdown', [[true, 'With seconds'], [false, 'Minutes only']]],
  ['remind', 'Reminder', [[0, 'Off'], [5, '5 min before end'], [10, '10 min before end'], [15, '15 min before end'], [30, '30 min before end']]],
  ['tz', 'Timezone', [['Asia/Karachi', 'Pakistan (PKT)'], ['Asia/Dubai', 'Dubai (GST)'], ['America/New_York', 'US Eastern'], ['America/Chicago', 'US Central'], ['UTC', 'UTC']]],
  ['cardSize', 'Card size', [['compact', 'Compact'], ['full', 'Full details']]],
  ['dock', 'Position', [['bl', 'Bottom left'], ['br', 'Bottom right'], ['tl', 'Top left'], ['tr', 'Top right']]],
  ['view', 'On page load', [['card', 'Show the card'], ['dock', 'Minimized dock']]],
  ['dockSize', 'Minimized dock', [['standard', 'With details'], ['compact', 'Countdown only']]]
];

export function renderSettings() {
  const key = JSON.stringify(state.prefs);
  if (state.keys.settings === key) return;
  state.keys.settings = key;
  $('[data-pane=settings]').innerHTML = '<div class="set">' + SETTINGS.map(function (s) {
    return '<div><label for="egpst-s-' + s[0] + '">' + s[1] + '</label><select id="egpst-s-' + s[0] + '" data-p="' + s[0] + '">' +
      s[2].map(function (o) { return '<option value="' + o[0] + '"' + (String(state.prefs[s[0]]) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
      '</select></div>';
  }).join('') + '</div>' +
  '<div class="set-foot"><span>Changes apply immediately and are saved in this browser only. Drag the card by its header to move it.</span>' +
  '<span style="display:flex;gap:8px"><button type="button" data-a="resetpos">Reset position</button><button type="button" data-a="reset">Reset all</button></span></div>' +
  '<div class="about">eGP Shift Tracker ' + esc(VERSION) + '. Runs locally: it reads the Attendance Record table and the Timeline profile card, and never changes the portal, sends data anywhere or uses your login. Times are estimates; the portal’s Actual hour(s) are the official record.</div>';
}
