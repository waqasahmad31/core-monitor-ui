// History model: this week, the loaded period's summary and a calendar for the chart.
// hist: { days: [{ date, dayName, firstIn, lastOut, worked, actual, wfh, breakN, breaks, sessions, open, notes }], total, at }
// S: today's summary (its live numbers replace today's row). ctx: { shiftH, limit }
import { parseKey, dkey, addDay, dow } from './time.js';

export function histModel(hist, S, fr, ctx) {
  if (!hist || !hist.days || !hist.days.length) return null;
  const shift = ctx.shiftH * 3600;
  const days = hist.days.map(function (d) {
    const x = Object.assign({}, d), today = d.date === fr.work;
    if (today && S && S.source !== 'portal' && S.st !== 'unknown') {
      x.worked = S.worked; x.open = S.live; x.lastOut = S.lastOut; x.firstIn = S.firstIn; x.sessions = S.sessions.length;
    }
    x.today = today;
    x.hours = x.actual != null && !today ? x.actual : (x.sessions ? x.worked : null);
    x.fromPunches = x.actual == null || today;
    return x;
  });
  const sum = function (a, f) { return a.reduce(function (n, d) { return n + f(d); }, 0); };
  // Completed days only: today in progress and days with a missing check-out are left out of totals and averages.
  const done = days.filter(function (d) { return d.sessions > 0 && !d.open; });
  const ins = done.filter(function (d) { return d.firstIn != null; }), outs = done.filter(function (d) { return d.lastOut != null; });
  const m = {
    days: days,
    done: done.length,
    total: sum(done, function (d) { return d.hours || 0; }),
    avgIn: ins.length ? sum(ins, function (d) { return d.firstIn; }) / ins.length : null,
    avgOut: outs.length ? sum(outs, function (d) { return d.lastOut; }) / outs.length : null,
    met: done.filter(function (d) { return (d.hours || 0) >= shift; }).length,
    noteDays: days.filter(function (d) { return d.notes && d.notes.length; }).length,
    wfhDays: days.filter(function (d) { return d.wfh > 0; }).length,
    missing: days.filter(function (d) { return d.open && !d.today; }).length,
    longest: done.reduce(function (n, d) { return Math.max(n, d.hours || 0); }, 0),
    late: ins.filter(function (d) { return d.firstIn > ctx.limit; }).length
  };
  m.avg = m.done ? m.total / m.done : null;

  // Every date from the first to the last loaded one, so weekends and leave show as gaps in the chart.
  const byKey = {};
  days.forEach(function (d) { byKey[d.date] = d; });
  const first = parseKey(days[0].date), last = dkey(parseKey(days[days.length - 1].date));
  m.cal = [];
  for (let c = first, g = 0; g < 62; g++) {
    const k = dkey(c);
    m.cal.push(byKey[k] || { date: k, ymd: c, empty: true });
    if (k === last) break;
    c = addDay(c, 1);
  }

  // This week, Monday to Sunday.
  const mon = addDay(fr.ymd, -((dow(fr.ymd) + 6) % 7));
  m.week = [];
  for (let i = 0; i < 7; i++) {
    const ymd = addDay(mon, i), wk = dkey(ymd);
    m.week.push({ key: wk, ymd: ymd, d: byKey[wk] || null, today: wk === fr.work });
  }
  m.weekTotal = sum(m.week.filter(function (x) { return x.d && x.d.hours; }), function (x) { return x.d.hours; });
  m.weekTarget = m.week.filter(function (x) {
    return dow(x.ymd) !== 0 && !(x.d && x.d.notes && x.d.notes.length && !x.d.sessions);
  }).length * shift;
  return m;
}

// One status per day for the calendar and filters: live | miss | met | short | note | null (no record).
export function dayStatus(d, shift) {
  if (!d || d.empty) return null;
  if (d.today && d.open) return 'live';
  if (d.open) return 'miss';
  if (d.hours != null && d.sessions) return d.hours >= shift ? 'met' : 'short';
  if (d.notes && d.notes.length) return 'note';
  return null;
}

// History filters: all | short | notes | wfh | late
export function filterDays(days, f, shift, limit) {
  return days.filter(function (d) {
    if (f === 'short') return dayStatus(d, shift) === 'short';
    if (f === 'notes') return !!(d.notes && d.notes.length);
    if (f === 'wfh') return d.wfh > 0;
    if (f === 'late') return d.firstIn != null && d.firstIn > limit;
    return true;
  });
}

// Days grouped by week (Monday first), newest week first. total and diff count completed days only.
export function weekGroups(days, shift) {
  const map = {}, order = [];
  days.forEach(function (d) {
    const ymd = parseKey(d.date), mon = dkey(addDay(ymd, -((dow(ymd) + 6) % 7)));
    if (!map[mon]) { map[mon] = { mon: parseKey(mon), days: [], total: 0, diff: 0, done: 0 }; order.push(mon); }
    const g = map[mon];
    g.days.push(d);
    if (d.hours != null && d.sessions && !d.open) { g.total += d.hours; g.diff += d.hours - shift; g.done++; }
  });
  return order.sort(function (a, b) { return keyNum(b) - keyNum(a); }).map(function (k) {
    map[k].days.sort(function (a, b) { return keyNum(b.date) - keyNum(a.date); });
    return map[k];
  });
}
function keyNum(k) { const a = parseKey(k); return a[0] * 10000 + a[1] * 100 + a[2]; }

// The calendar grid: blanks before the first date so columns are Monday to Sunday.
export function heatCells(cal) {
  if (!cal || !cal.length) return [];
  const first = cal[0].ymd || parseKey(cal[0].date), lead = (dow(first) + 6) % 7, out = [];
  for (let i = 0; i < lead; i++) out.push(null);
  return out.concat(cal);
}

// CSV of the loaded period (oldest first). fmt: { tod, dur } so the file uses the same clock format as the card.
export function toCSV(days, shift, fmt) {
  const q = function (v) { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const head = ['Date', 'Day', 'Check-in', 'Check-out', 'Hours', 'vs shift', 'Sessions', 'Breaks', 'Break time', 'WFH time', 'Note'];
  const rows = days.map(function (d) {
    const done = d.hours != null && !d.open;
    return [d.date, d.dayName || '', d.firstIn != null ? fmt.tod(d.firstIn) : '', d.open && !d.today ? 'Missing' : d.lastOut != null ? fmt.tod(d.lastOut) : '',
      d.hours != null ? fmt.dur(d.hours) : '', done && d.sessions ? fmt.sdur(d.hours - shift) : '', d.sessions || 0, d.breakN || 0,
      d.breaks ? fmt.dur(d.breaks) : '', d.wfh ? fmt.dur(d.wfh) : '', (d.notes || []).join('; ')].map(q).join(',');
  });
  return [head.join(',')].concat(rows).join('\r\n') + '\r\n';
}
