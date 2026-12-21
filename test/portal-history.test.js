import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPortalText, limitSec } from '../src/core/portal.js';
import { histModel } from '../src/core/history.js';
import { readRows, workDays } from '../src/core/parse.js';
import { sessionsOf, statsOf } from '../src/core/calc.js';
import { configureTime } from '../src/core/time.js';
import { liveRows } from './fixtures/live-table.js';

configureTime({ tz: 'Asia/Karachi', clock: '12' });
const H = 3600;

test('profile card text as printed on the live Timeline', () => {
  const t = 'Life Insurance Group: Health Insurance Group: Last Check In: 11:09 AM Shift Time: 04:00 PM  Last Check Out: - Actual Time: 3:51:49Active Time: 3:02:49';
  assert.deepEqual(readPortalText(t), { act: 3 * H + 51 * 60 + 49, actv: 3 * H + 2 * 60 + 49, out: '-', lastIn: '11:09 AM', shift: '04:00 PM' });
  assert.equal(readPortalText('no times here'), null);
  assert.equal(readPortalText('Actual Time: 8:05:00 Last Check Out: 7:12 PM').out, '7:12 PM');
});

test('check-in limit: fixed setting, portal Shift Time, default 4:00 PM', () => {
  assert.equal(limitSec('15:00', { shift: '04:00 PM' }), 15 * H);
  assert.equal(limitSec('auto', { shift: '03:30 PM' }), 15.5 * H);
  assert.equal(limitSec('auto', null), 16 * H);
});

function histFrom(rows) {
  return { at: 0, total: '', days: workDays(readRows(rows)).map(x => {
    const r = sessionsOf(x.punches), st = statsOf(r.list, null);
    return { date: x.date, dayName: x.dayName, firstIn: st.firstIn, lastOut: st.lastOut, worked: st.worked, actual: x.actual, wfh: st.wfh, breakN: st.breakN, breaks: st.breaks, sessions: r.list.length, open: st.open, notes: x.notes };
  }) };
}

test('history: period summary uses the portal Actual hours and skips today in progress', () => {
  const fr = { work: '12/21/2026', ymd: [2026, 12, 21], t: 14 * H };
  const S = { source: 'table', st: 'live', worked: 3 * H, live: true, lastOut: null, firstIn: 11 * H + 10 * 60, sessions: [{}] };
  const m = histModel(histFrom(liveRows), S, fr, { shiftH: 8, limit: 16 * H });
  assert.equal(m.done, 3);
  assert.equal(m.total, (8 * H + 10 * 60) + (8 * H + 20 * 60) + 8 * H);
  assert.equal(m.met, 3);
  assert.equal(m.noteDays, 1);
  assert.equal(m.late, 0);
  assert.equal(m.cal.length, 6, '16th to 21st, including the empty Sunday');
  assert.equal(m.week[0].key, '12/21/2026', 'week starts on Monday');
  assert.equal(m.week[0].d.hours, 3 * H, 'today shows the live worked time');
});

test('history: late check-ins counted against the limit', () => {
  const fr = { work: '12/22/2026', ymd: [2026, 12, 22], t: 10 * H };
  const m = histModel(histFrom(liveRows), null, fr, { shiftH: 8, limit: 11 * H });
  assert.equal(m.late, 2, '11:05 and 11:10 are after 11:00; the 21st (missing check-out) is not a completed day');
  assert.equal(m.missing, 1);
  assert.equal(m.done, 3);
});

test('history helpers: status, filters, week groups, calendar blanks, CSV', async () => {
  const { dayStatus, filterDays, weekGroups, heatCells, toCSV } = await import('../src/core/history.js');
  const sh = 8 * H;
  const days = [
    { date: '12/15/2026', dayName: 'Tuesday', hours: 8 * H + 60, sessions: 1, firstIn: 10 * H, lastOut: 18 * H + 60, notes: [], wfh: 0 },
    { date: '12/16/2026', dayName: 'Wednesday', hours: 7 * H, sessions: 1, firstIn: 12 * H, lastOut: 19 * H, notes: [], wfh: 2 * H },
    { date: '12/19/2026', dayName: 'Saturday', hours: null, sessions: 0, notes: ['Alternate Saturday - Approved'], wfh: 0 },
    { date: '12/21/2026', dayName: 'Monday', hours: 3 * H, sessions: 1, firstIn: 11 * H, open: true, today: true, notes: [], wfh: 0 }
  ];
  assert.deepEqual(days.map(d => dayStatus(d, sh)), ['met', 'short', 'note', 'live']);
  assert.equal(filterDays(days, 'short', sh, 16 * H).length, 1);
  assert.equal(filterDays(days, 'notes', sh, 16 * H).length, 1);
  assert.equal(filterDays(days, 'wfh', sh, 16 * H).length, 1);
  assert.equal(filterDays(days, 'late', sh, 11 * H).length, 1, 'only the 12:00 check-in is after 11:00');
  const g = weekGroups(days, sh);
  assert.deepEqual(g.map(x => x.mon), [[2026, 12, 21], [2026, 12, 14]], 'newest week first, keyed by Monday');
  assert.equal(g[1].total, 15 * H + 60);
  assert.equal(g[1].diff, 60 - H, '+1 min and -1 h');
  assert.equal(g[0].done, 0, 'today in progress is not a completed day');
  assert.equal(heatCells([{ date: '12/16/2026' }]).filter(x => x === null).length, 2, 'Wednesday starts after two blanks');
  const csv = toCSV([days[0], days[2]], sh, { tod: s => String(s / H), dur: s => String(Math.round(s / 60)), sdur: s => (s >= 0 ? '+' : '') + Math.round(s / 60) });
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].startsWith('Date,Day,Check-in'));
  assert.ok(lines[1].includes(',+1,'), 'vs shift for a completed day');
  assert.ok(lines[2].endsWith('Alternate Saturday - Approved'));
  assert.equal(toCSV([{ date: '1', notes: ['a, "b"'] }], sh, { tod: String, dur: String, sdur: String }).split('\r\n')[1].split(',').slice(-2).join(','), '"a, ""b"""');
});
