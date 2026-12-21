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
  const S = { source: 'table', st: 'live', worked: 3 * H, live: true, lastOut: null, firstIn: 11 * H + 9 * 60, sessions: [{}] };
  const m = histModel(histFrom(liveRows), S, fr, { shiftH: 8, limit: 16 * H });
  assert.equal(m.done, 3);
  assert.equal(m.total, (8 * H + 11 * 60 + 57) + (8 * H + 20 * 60 + 41) + (8 * H + 31));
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
  assert.equal(m.late, 2, '11:02 and 11:09:45 are after 11:00; the 21st (missing check-out) is not a completed day');
  assert.equal(m.missing, 1);
  assert.equal(m.done, 3);
});
