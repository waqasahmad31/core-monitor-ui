import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionsOf, statsOf, sessionSummary, portalSummary, unknownSummary, limitNote } from '../src/core/calc.js';
import { configureTime } from '../src/core/time.js';

configureTime({ tz: 'Asia/Karachi', clock: '12' });
const H = 3600, M = 60;
const inn = (t, wfh) => ({ t, kind: 'in', wfh: !!wfh });
const out = (t, wfh) => ({ t, kind: 'out', wfh: !!wfh });
const ctx = { shiftH: 8, limit: 16 * H };

test('sessions: open, closed, Out without In, double In', () => {
  assert.deepEqual(sessionsOf([inn(9 * H)]).list, [{ a: 9 * H, b: null, wfh: false }]);
  assert.equal(sessionsOf([out(8 * H), inn(9 * H), inn(9.5 * H), out(13 * H)]).list.length, 1);
  assert.deepEqual(sessionsOf([inn(9 * H), inn(9.5 * H), out(13 * H)]).list[0], { a: 9 * H, b: 13 * H, wfh: false });
});

test('sessions: a gap over 6 hours starts fresh and flags it', () => {
  const r = sessionsOf([inn(1 * H + 3 * H), out(8 * H), inn(15 * H)]);
  assert.equal(r.reset, true);
  assert.deepEqual(r.list, [{ a: 15 * H, b: null, wfh: false }]);
});

test('stats: worked, breaks, longest, office vs WFH', () => {
  const ss = sessionsOf([inn(10 * H), out(13 * H), inn(14 * H, true), out(18 * H, true)]).list;
  const s = statsOf(ss, null);
  assert.equal(s.worked, 7 * H);
  assert.equal(s.wfh, 4 * H);
  assert.equal(s.breaks, 1 * H);
  assert.equal(s.breakN, 1);
  assert.equal(s.longest, 4 * H);
  assert.equal(s.firstIn, 10 * H);
  assert.equal(s.lastOut, 18 * H);
});

test('summary: on shift, the live portal moment (11:09 in, 14:20:31 now)', () => {
  const in1 = 11 * H + 9 * M + 17, now = 14 * H + 20 * M + 31;
  const S = sessionSummary({ sessions: sessionsOf([inn(in1)]).list, notes: [] }, now, 'table', ctx);
  assert.equal(S.st, 'live');
  assert.equal(S.worked, 3 * H + 11 * M + 14);
  assert.equal(S.rem, 4 * H + 48 * M + 46);
  assert.equal(S.leave, 19 * H + 9 * M + 17); // 7:09:17 PM, as the live widget's Attendance page showed
});

test('summary: overtime, checked out early, shift complete, not checked in', () => {
  const mk = (p, now) => sessionSummary({ sessions: sessionsOf(p).list, notes: [] }, now, 'table', ctx);
  assert.equal(mk([inn(9 * H)], 17 * H + 12 * M).st, 'over');
  const away = mk([inn(9 * H), out(13 * H)], 13.5 * H);
  assert.equal(away.st, 'away'); assert.equal(away.rem, 4 * H); assert.equal(away.leave, null);
  assert.equal(mk([inn(9 * H), out(17 * H + 5 * M)], 17.5 * H).st, 'done');
  assert.equal(mk([], 9 * H).st, 'none');
});

test('summary: short leave note is flagged, hours are not changed', () => {
  const S = sessionSummary({ sessions: sessionsOf([inn(13 * H)]).list, notes: ['Short Leave - Approved [ Short Hours ]'] }, 15 * H, 'table', ctx);
  assert.equal(S.shortLeave, true);
  assert.equal(S.rem, 6 * H);
});

test('portal summary ticks while "Last Check Out: -", stops after check-out', () => {
  const at = 1_000_000, p = { act: 3 * H, actv: 2 * H, out: '-', lastIn: '11:09 AM', at };
  const S = portalSummary(p, 14 * H, at + 60_000, ctx);
  assert.equal(S.st, 'live'); assert.equal(S.worked, 3 * H + 60);
  const S2 = portalSummary({ ...p, out: '7:12 PM', act: 8 * H + 3 * M }, 20 * H, at + 60_000, ctx);
  assert.equal(S2.st, 'done'); assert.equal(S2.worked, 8 * H + 3 * M); assert.equal(S2.outLabel, '7:12 PM');
  assert.equal(portalSummary({ ...p, act: 0 }, 9 * H, at, ctx).st, 'none');
});

test('unknown summary carries the shift and limit', () => {
  const U = unknownSummary(9 * H, ctx);
  assert.equal(U.st, 'unknown'); assert.equal(U.limit, 16 * H);
});

test('check-in limit note: early, late, still to go, missed', () => {
  assert.equal(limitNote({ firstIn: 11 * H + 10 * M, limit: 16 * H, t: 14 * H }), '4:50 early');
  assert.equal(limitNote({ firstIn: 16 * H + 10 * M, limit: 16 * H, t: 17 * H }), '0:10 late');
  assert.equal(limitNote({ firstIn: null, inLabel: '11:09 AM', limit: 16 * H, t: 14 * H }), '4:51 early');
  assert.equal(limitNote({ firstIn: null, limit: 16 * H, t: 9 * H + 40 * M }), '6:20 to go');
  assert.equal(limitNote({ firstIn: null, limit: 16 * H, t: 16 * H + 5 }), 'missed');
});
