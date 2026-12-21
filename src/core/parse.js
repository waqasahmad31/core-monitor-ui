// Reads the portal's Attendance Record table (read-only). Live structure (21 Dec 2026):
//   Sr # | Date (MM/DD/YYYY) | Day | Time (HH:MM:SS) | Check In/Out | Actual hour(s) | Salary hour(s) | Extra hour(s)
// - "Actual hour(s)" is printed on the In row.
// - Approved rows (Alternate Saturday, Short Leave) span the time columns: fewer than 5 cells.
// - A last "Total" row has "Total" in the date column.
// - WFH rows carry the class "set-purple" (from the earlier script; not yet seen live).
import { hms, addDay, dkey, parseKey, ROLLOVER_H } from './time.js';

const DATE_RE = /^\d{2}\/\d{2}\/\d{4}$/;
function cleanText(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

// DOM adapter: the only function here that touches the page.
export function rowsFromTable(table) {
  return [].map.call(table.querySelectorAll('tbody tr'), function (r) {
    return { cells: [].map.call(r.cells || [], function (c) { return cleanText(c.textContent); }), wfh: !!(r.classList && r.classList.contains('set-purple')) };
  });
}

// rows: [{ cells: [text...], wfh }] -> { byDate: { 'MM/DD/YYYY': { dayName, punches, notes, actual } }, order, total }
export function readRows(rows) {
  const out = { byDate: {}, order: [], total: '' };
  rows.forEach(function (r) {
    const c = r.cells || [];
    if (c.length < 2) return;
    const d = cleanText(c[1]);
    if (!DATE_RE.test(d)) { if (/^total$/i.test(d)) out.total = cleanText(c[2]); return; }
    let e = out.byDate[d];
    if (!e) { e = out.byDate[d] = { dayName: cleanText(c[2]), punches: [], notes: [], actual: null }; out.order.push(d); }
    if (c.length < 5) { const note = c.slice(3).map(cleanText).join(' ').trim(); if (note) e.notes.push(note.slice(0, 120)); return; }
    const s = hms(c[3]), io = cleanText(c[4]).toLowerCase();
    if (s == null || (io !== 'in' && io !== 'out')) return;
    const a = c.length > 5 ? hms(c[5]) : null;
    if (a != null && io === 'in') e.actual = (e.actual || 0) + a;
    e.punches.push({ s: s, kind: io, wfh: !!r.wfh });
  });
  return out;
}

// Groups punches into work days: punches before 05:00 belong to the previous day (cross-midnight shifts),
// with t = seconds in that day's frame (86400 + s after midnight).
export function workDays(raw) {
  const map = {};
  function get(k, src) {
    return map[k] || (map[k] = { date: k, ymd: parseKey(k), dayName: src ? src.dayName : '', punches: [], notes: [], actual: null });
  }
  raw.order.forEach(function (k) {
    const e = raw.byDate[k], w = get(k, e);
    w.dayName = e.dayName;
    w.notes = w.notes.concat(e.notes);
    if (e.actual != null) w.actual = (w.actual || 0) + e.actual;
    e.punches.forEach(function (p) {
      if (p.s < ROLLOVER_H * 3600) get(dkey(addDay(parseKey(k), -1)), null).punches.push({ t: 86400 + p.s, kind: p.kind, wfh: p.wfh });
      else w.punches.push({ t: p.s, kind: p.kind, wfh: p.wfh });
    });
  });
  return Object.keys(map).map(function (k) {
    const w = map[k];
    w.punches.sort(function (a, b) { return a.t - b.t; });
    return w;
  }).filter(function (w) { return w.punches.length || w.notes.length || w.actual != null; }) // a day left empty after moving its after-midnight Out
    .sort(function (a, b) { return (a.ymd[0] - b.ymd[0]) || (a.ymd[1] - b.ymd[1]) || (a.ymd[2] - b.ymd[2]); });
}
