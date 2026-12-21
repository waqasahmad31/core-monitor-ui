import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRows, workDays } from '../src/core/parse.js';
import { liveRows, specialRows } from './fixtures/live-table.js';

test('live table: dates, notes, Actual hour(s) on the In row, Total row', () => {
  const raw = readRows(liveRows);
  assert.deepEqual(raw.order, ['12/16/2026', '12/17/2026', '12/18/2026', '12/19/2026', '12/21/2026']);
  assert.equal(raw.byDate['12/17/2026'].actual, 8 * 3600 + 20 * 60 + 41);
  assert.equal(raw.byDate['12/17/2026'].punches.length, 2);
  assert.deepEqual(raw.byDate['12/19/2026'].notes, ['Alternate Saturday - Approved [ Alternate Saturday ]']);
  assert.equal(raw.byDate['12/19/2026'].punches.length, 0);
  assert.equal(raw.byDate['12/21/2026'].actual, null);
  assert.equal(raw.total, '112:5 (112)');
});

test('special rows: short leave note, WFH class, junk skipped', () => {
  const raw = readRows(specialRows);
  assert.deepEqual(raw.byDate['12/10/2026'].notes, ['Short Leave - Approved [ Short Hours ]']);
  const tue = raw.byDate['12/15/2026'].punches;
  assert.deepEqual(tue.map(p => p.wfh), [false, false, true, true]);
  assert.equal(raw.byDate['12/18/2026'].punches.length, 1); // "bad" time row skipped
});

test('work days: a check-out after midnight belongs to the night before', () => {
  const days = workDays(readRows(specialRows));
  const night = days.find(d => d.date === '12/16/2026');
  assert.deepEqual(night.punches.map(p => [p.t, p.kind]), [[20 * 3600, 'in'], [86400 + 2 * 3600 + 600, 'out']]);
  const next = days.find(d => d.date === '12/17/2026');
  assert.equal(next, undefined, 'the 17th only had the 02:10 Out, which moved to the 16th');
});

test('work days are sorted by date', () => {
  const days = workDays(readRows(liveRows));
  assert.deepEqual(days.map(d => d.date), ['12/16/2026', '12/17/2026', '12/18/2026', '12/19/2026', '12/21/2026']);
});
