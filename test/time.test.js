import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configureTime, frame, dur, sdur, tod, hms, parse12, dkey, parseKey, addDay, dow, dayLabel } from '../src/core/time.js';

const pkt = (y, m, d, h, mi, s = 0) => Date.UTC(y, m - 1, d, h - 5, mi, s); // Asia/Karachi = UTC+5, no DST

test('dates: MM/DD/YYYY round trip, add day, weekday', () => {
  assert.deepEqual(parseKey('12/21/2026'), [2026, 12, 21]);
  assert.equal(dkey([2026, 1, 5]), '01/05/2026');
  assert.deepEqual(addDay([2026, 12, 31], 1), [2027, 1, 1]);
  assert.equal(dow([2026, 12, 21]), 1); // Monday
  assert.equal(dayLabel([2026, 12, 21]), 'Mon 21 Dec');
  assert.equal(parseKey('Total'), null);
});

test('frame uses Asia/Karachi whatever the machine timezone is', () => {
  configureTime({ tz: 'Asia/Karachi', clock: '12' });
  const f = frame(pkt(2026, 12, 21, 14, 20, 31));
  assert.equal(f.work, '12/21/2026');
  assert.equal(f.t, 14 * 3600 + 20 * 60 + 31);
});

test('frame: before 05:00 belongs to the previous work day', () => {
  configureTime({ tz: 'Asia/Karachi' });
  const f = frame(pkt(2026, 12, 21, 1, 30));
  assert.equal(f.work, '12/20/2026');
  assert.equal(f.t, 86400 + 5400);
});

test('frame follows the timezone setting (the live bug: browser on US Eastern)', () => {
  configureTime({ tz: 'America/New_York' });
  const f = frame(pkt(2026, 12, 21, 19, 20, 0)); // 7:20 PM PKT = 9:20 AM EST
  assert.equal(f.t, 9 * 3600 + 20 * 60);
  configureTime({ tz: 'Asia/Karachi' });
});

test('durations and signed differences', () => {
  assert.equal(dur(4 * 3600 + 48 * 60 + 45, true), '4:48:45');
  assert.equal(dur(4 * 3600 + 48 * 60 + 45), '4:48');
  assert.equal(dur(-5), '0:00');
  assert.equal(dur(null), '—');
  assert.equal(sdur(13 * 60), '+0:13');
  assert.equal(sdur(-5 * 60), '−0:05');
  assert.equal(sdur(-34), '−0:01');
  assert.equal(sdur(20), '0:00');
});

test('time of day in 12 and 24 hour formats, frame past midnight wraps', () => {
  configureTime({ clock: '12' });
  assert.equal(tod(19 * 3600 + 9 * 60 + 17), '7:09 PM');
  assert.equal(tod(0), '12:00 AM');
  assert.equal(tod(86400 + 4 * 3600), '4:00 AM');
  configureTime({ clock: '24' });
  assert.equal(tod(19 * 3600 + 9 * 60), '19:09');
  configureTime({ clock: '12' });
});

test('parsing portal times', () => {
  assert.equal(hms('14:00:00'), 50400);
  assert.equal(hms('08:20:41'), 8 * 3600 + 20 * 60 + 41);
  assert.equal(hms('9:05'), 9 * 3600 + 300);
  assert.equal(hms('In'), null);
  assert.equal(parse12('04:00 PM'), 16 * 3600);
  assert.equal(parse12('11:09 AM'), 11 * 3600 + 9 * 60);
  assert.equal(parse12('12:30 AM'), 30 * 60);
  assert.equal(parse12('-'), null);
});
