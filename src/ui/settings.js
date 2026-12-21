// Settings tab: Appearance, Shift, Card, Notifications, Features, Data. Changes apply at once
// (root.js onChange / onClick) and stay in this browser only.
import { state, VERSION } from '../app/state.js';
import { store, DEFAULTS } from '../app/store.js';
import { $, esc, ic, morph, THEMES, ACCENTS } from './dom.js';
import { notify, toast } from '../app/reminder.js';
import { historyAction, saveFile } from './panel-history.js';

const SELECTS = {
  density: ['Spacing', [['comfortable', 'Comfortable'], ['compact', 'Compact']]],
  textSize: ['Text size', [[90, 'Small (90%)'], [100, 'Normal'], [110, 'Large (110%)']]],
  hero: ['Countdown style', [['bar', 'Number and bar'], ['ring', 'Progress ring']]],
  checkinBy: ['Latest check-in', [['auto', 'Auto (portal Shift Time)'], ['14:00', '2:00 PM'], ['15:00', '3:00 PM'], ['16:00', '4:00 PM'], ['17:00', '5:00 PM']]],
  shiftH: ['Shift length', [[4, '4 hours'], [5, '5 hours'], [6, '6 hours'], [7, '7 hours'], [7.5, '7.5 hours'], [8, '8 hours'], [8.5, '8.5 hours'], [9, '9 hours'], [10, '10 hours']]],
  tz: ['Timezone', [['Asia/Karachi', 'Pakistan (PKT)'], ['Asia/Dubai', 'Dubai (GST)'], ['America/New_York', 'US Eastern'], ['America/Chicago', 'US Central'], ['UTC', 'UTC']]],
  clock: ['Time format', [['12', '12-hour'], ['24', '24-hour']]],
  seconds: ['Countdown', [[true, 'With seconds'], [false, 'Minutes only']]],
  cardSize: ['Card size', [['compact', 'Compact'], ['full', 'Full details']]],
  dock: ['Position', [['bl', 'Bottom left'], ['br', 'Bottom right'], ['tl', 'Top left'], ['tr', 'Top right']]],
  view: ['On page load', [['card', 'Show the card'], ['dock', 'Minimized dock']]],
  dockSize: ['Minimized dock', [['standard', 'With details'], ['compact', 'Countdown only']]],
  remind: ['Reminder', [[0, 'Off'], [5, '5 min before end'], [10, '10 min before end'], [15, '15 min before end'], [30, '30 min before end']]]
};

const FEATURES = [
  ['fAnim', 'Animations', 'Smooth progress, tab changes and highlights. Always off when Windows asks for reduced motion.'],
  ['fTips', 'Explanations on hover', 'What each number means, when you point at it.'],
  ['fPeek', 'Peek mode', 'The card turns see-through while the pointer is elsewhere, so the portal shows.'],
  ['fBreak', 'Break timer', 'After a check-out, how long the break has lasted.'],
  ['fWeek', 'This week on Today', 'Hours this week against the weekly target.'],
  ['fGroup', 'Group days by week', 'History shows a total and difference for every week.'],
  ['fHeat', 'Calendar', 'History shows the loaded period as a month calendar.'],
  ['fKeys', 'Keyboard shortcuts', '1, 2 and 3 switch tabs and M minimizes while the card has focus.'],
  ['fDockRing', 'Progress ring in the dock', 'The minimized dock shows progress as a ring.']
];

function sel(k) {
  const s = SELECTS[k];
  return '<div><label for="egpst-s-' + k + '">' + s[0] + '</label><select id="egpst-s-' + k + '" data-p="' + k + '">' +
    s[1].map(function (o) { return '<option value="' + o[0] + '"' + (String(state.prefs[k]) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
    '</select></div>';
}
function sw(k, title, desc) {
  return '<label class="swr"><span class="t"><b>' + title + '</b><span>' + desc + '</span></span>' +
    '<span class="swi"><input type="checkbox" data-p="' + k + '"' + (state.prefs[k] ? ' checked' : '') + ' aria-label="' + esc(title) + '"><i></i></span></label>';
}
function sec(icon, title, body) { return '<section class="sec"><h4>' + ic(icon) + title + '</h4><div class="sec-b">' + body + '</div></section>'; }
function perm() { try { return 'Notification' in window ? Notification.permission : 'unsupported'; } catch (e) { return 'unsupported'; } }

export function renderSettings() {
  const p = state.prefs, np = perm();
  const key = JSON.stringify(p) + np;
  if (state.keys.settings === key) return;
  state.keys.settings = key;
  const themes = '<span class="fl">Theme</span><div class="tgrid" role="group" aria-label="Theme">' + THEMES.map(function (t) {
    return '<button class="tc" type="button" data-a="settheme" data-v="' + t[0] + '" aria-pressed="' + (p.theme === t[0]) + '" title="' + t[1] + ' theme">' +
      '<span class="sw3">' + t[3].map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' + t[1] + '</button>';
  }).join('') + '</div>';
  const accents = '<span class="fl">Accent colour</span><div class="accs" role="group" aria-label="Accent colour">' + ACCENTS.map(function (a) {
    const on = p.accent === a[0];
    return '<button class="acc' + (a[0] === 'theme' ? ' th' : '') + '" type="button" data-a="setacc" data-v="' + a[0] + '" aria-pressed="' + on + '" title="' + a[1] + '" aria-label="' + a[1] + '"' +
      (a[2] ? ' style="background:' + a[2] + '"' : '') + '>' + (on ? ic('check') : '') + '</button>';
  }).join('') + '</div>';
  const permLine = np === 'granted' ? '<span class="perm ok">' + ic('check') + 'Notifications allowed</span>'
    : np === 'denied' ? '<span class="perm warn">' + ic('info') + 'Notifications blocked in the browser; reminders show on the page</span>'
    : np === 'unsupported' ? '<span class="perm warn">' + ic('info') + 'Notifications not available; reminders show on the page</span>'
    : '<button class="btn" type="button" data-a="perm">' + ic('bell') + 'Allow notifications</button>';

  morph($('[data-pane=settings]'),
    sec('palette', 'Appearance', themes + accents + '<div class="set">' + sel('density') + sel('textSize') + sel('hero') + '</div>') +
    sec('briefcase', 'Shift', '<div class="set">' + sel('checkinBy') + sel('shiftH') + sel('tz') + sel('clock') + sel('seconds') + '</div>') +
    sec('layout', 'Card', '<div class="set">' + sel('cardSize') + sel('dock') + sel('view') + sel('dockSize') + '</div>' +
      '<div class="row"><button class="btn" type="button" data-a="resetpos">' + ic('target') + 'Reset position</button></div>' +
      '<p class="note">Drag the card by its header to move it. Alt+Shift+A shows or hides it.</p>') +
    sec('bell', 'Notifications', '<div class="set">' + sel('remind') + '</div>' +
      '<div class="sws" style="margin-top:6px">' + sw('sound', 'Sound', 'A short chime with the reminder.') + '</div>' +
      '<div class="row">' + permLine + '<button class="btn" type="button" data-a="test">' + ic('bell') + 'Send test reminder</button></div>') +
    sec('toggle', 'Features', '<div class="sws">' + FEATURES.map(function (f) { return sw(f[0], f[1], f[2]); }).join('') + '</div>') +
    sec('database', 'Data', '<div class="row" style="margin-top:0">' +
      '<button class="btn" type="button" data-a="export">' + ic('download') + 'Export settings</button>' +
      '<span class="btn file">' + ic('upload') + 'Import settings<input type="file" accept=".json,application/json" data-a="import" aria-label="Import settings from a file"></span>' +
      '<button class="btn" type="button" data-a="clear">' + ic('trash') + 'Clear cached data</button>' +
      '<button class="btn danger" type="button" data-a="reset">' + ic('trash') + 'Reset all settings</button></div>' +
      '<p class="note">Cached data is today\u2019s punches, the history and the Timeline values. Opening Attendance Record or Timeline loads them again.</p>') +
    '<div class="about">eGP Shift Tracker ' + esc(VERSION) + '. Runs locally: it reads the Attendance Record table and the Timeline profile card, and never changes the portal, sends data anywhere or uses your login. Times are estimates; the portal\u2019s Actual hour(s) are the official record.</div>');
}

// Clicks and file input from Settings and History (root.js passes anything it does not handle).
export function settingsAction(a, v, el) {
  if (historyAction(a, v, el)) return;
  if (a === 'test') notify('Test reminder: this is how the end-of-shift reminder will look' + (state.prefs.sound ? ' and sound' : '') + '.');
  else if (a === 'perm') {
    try { const r = Notification.requestPermission(); if (r && r.then) r.then(function () { state.keys.settings = null; state.actions.tick(); }); } catch (e) { /* blocked */ }
  }
  else if (a === 'export') {
    const out = Object.assign({}, state.prefs); delete out.cardXY;
    saveFile('egp-shift-tracker-settings.json', JSON.stringify({ app: 'egp-shift-tracker', version: VERSION, prefs: out }, null, 2), 'application/json');
  }
  else if (a === 'import') importFile(el);
  else if (a === 'clear') { state.actions.clearData(); toast('Cached data cleared. Open Attendance Record or Timeline to load it again.'); }
}

// Only known settings with the right type are taken from the file.
function importFile(input) {
  const f = input.files && input.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = function () {
    try {
      const j = JSON.parse(String(r.result)), src = j && j.prefs ? j.prefs : j, next = Object.assign({}, state.prefs);
      let n = 0;
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'cardXY' || !(k in src)) return;
        if (typeof src[k] === typeof DEFAULTS[k] || (DEFAULTS[k] === null)) { next[k] = src[k]; n++; }
      });
      if (!n) throw new Error('no settings');
      state.prefs = next; store.set('prefs', next); state.keys = {}; state.actions.setPref('view', next.view);
      toast('Imported ' + n + ' settings.');
    } catch (e) { toast('That file is not an eGP Shift Tracker settings file.'); }
    input.value = '';
  };
  r.readAsText(f);
}
