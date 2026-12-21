// History tab: this week, the loaded period's summary, a daily-hours chart, a month calendar,
// and the day table with filters, week groups, sticky header, day details and CSV export.
import { state, ctx } from '../app/state.js';
import { $, esc, kv, ic, morph } from './dom.js';
import { dur, sdur, tod, clockOf, dayLabel, parseKey, dow, WD, MO } from '../core/time.js';
import { histModel, dayStatus, filterDays, weekGroups, heatCells, toCSV } from '../core/history.js';

function chartSVG(cal, shift) {
  const W = 400, H = 150, L = 26, B = 18, T = 8, n = Math.max(1, cal.length);
  const max = Math.max(shift * 1.25, cal.reduce(function (a, d) { return Math.max(a, d.hours || 0); }, 0));
  const y = function (h) { return T + (H - T - B) * (1 - h / max); }, bw = (W - L) / n;
  let s = '';
  [0, 4, 8, 12].forEach(function (hh) {
    if (hh * 3600 > max) return;
    s += '<line class="grid" x1="' + L + '" x2="' + W + '" y1="' + y(hh * 3600) + '" y2="' + y(hh * 3600) + '"/><text x="' + (L - 5) + '" y="' + (y(hh * 3600) + 3) + '" text-anchor="end">' + hh + 'h</text>';
  });
  cal.forEach(function (d, i) {
    const x = L + i * bw + bw * 0.18, w = Math.max(2, bw * 0.64), lab = d.ymd || parseKey(d.date);
    if (d.hours) {
      const cls = d.today && d.open ? 'b-live' : d.hours >= shift ? 'b-met' : 'b-short';
      s += '<rect class="' + cls + '" x="' + x + '" y="' + y(d.hours) + '" width="' + w + '" height="' + (y(0) - y(d.hours)) + '" rx="2"><title>' + esc(dayLabel(lab) + ': ' + dur(d.hours) + (d.today && d.open ? ' (in progress)' : '')) + '</title></rect>';
    } else if (d.notes && d.notes.length) {
      s += '<rect class="b-note" x="' + x + '" y="' + (y(0) - 3) + '" width="' + w + '" height="3"><title>' + esc(dayLabel(lab) + ': ' + d.notes.join(', ')) + '</title></rect>';
    }
    if (n <= 16 || i % 2 === 0 || i === n - 1) s += '<text x="' + (x + w / 2) + '" y="' + (H - 4) + '" text-anchor="middle">' + lab[2] + '</text>';
  });
  s += '<line class="tgt" x1="' + L + '" x2="' + W + '" y1="' + y(shift) + '" y2="' + y(shift) + '"/>';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Daily hours with the ' + state.prefs.shiftH + ' hour shift line">' + s + '</svg>';
}

function shortNote(n) { return n.replace(/\s*-\s*Approved.*$/i, '').replace(/\s*\[.*$/, ''); }

const FILTERS = [['all', 'All'], ['short', 'Short'], ['notes', 'Notes'], ['wfh', 'WFH'], ['late', 'Late']];

function heatHTML(m, shift) {
  const cells = heatCells(m.cal);
  return '<div class="heat"><div class="heat-g">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (x) { return '<b>' + x + '</b>'; }).join('') +
    cells.map(function (d) {
      if (!d) return '<span class="hc blank"></span>';
      const ymd = d.ymd || parseKey(d.date), st = dayStatus(d, shift), tip = dayLabel(ymd) + (d.hours ? ': ' + dur(d.hours) : '') + (d.notes && d.notes.length ? ', ' + shortNote(d.notes[0]) : '') + (st === 'miss' ? ', missing check-out' : '');
      return '<span class="hc' + (st ? ' ' + st : '') + (d.today ? ' today' : '') + '" title="' + esc(tip) + '">' + ymd[2] + '</span>';
    }).join('') + '</div>' +
    '<div class="heat-l"><span><i style="background:color-mix(in srgb,var(--pri) 78%,var(--bg))"></i>Shift met</span><span><i style="background:color-mix(in srgb,var(--warn) 70%,var(--bg))"></i>Short</span>' +
    '<span><i style="background:color-mix(in srgb,var(--ok) 22%,var(--bg))"></i>Leave or note</span><span><i style="background:color-mix(in srgb,var(--bad) 22%,var(--bg))"></i>Missing check-out</span></div></div>';
}

function rowHTML(d, shift, limit, open) {
  const ymd = parseKey(d.date), diff = d.hours != null && !d.open && d.sessions ? d.hours - shift : null, note = d.notes && d.notes.length ? d.notes.join(', ') : '';
  const inCell = d.firstIn != null ? (d.firstIn > limit ? '<span class="warn" title="After the check-in limit">' + tod(d.firstIn) + '</span>' : tod(d.firstIn)) : '<span class="muted">\u2014</span>';
  const outCell = d.open && !d.today ? '<span class="warn">Missing</span>' : d.today && d.open ? '<span class="live-c">Now</span>' : d.lastOut != null ? tod(d.lastOut) : '<span class="muted">\u2014</span>';
  let h = '<tr class="dr' + (d.today ? ' today' : '') + (open ? ' open' : '') + '" data-a="hday" data-v="' + esc(d.date) + '" aria-expanded="' + open + '" title="Show the details of this day">' +
    '<td>' + ic('chevron') + esc(WD[dow(ymd)] + ' ' + ymd[2]) + '</td><td>' + inCell + '</td><td>' + outCell + '</td>' +
    '<td class="r">' + (d.hours != null ? dur(d.hours) + (d.fromPunches && d.sessions ? '<span class="muted" title="Calculated from punches"> *</span>' : '') : '<span class="muted">\u2014</span>') + '</td>' +
    '<td class="r">' + (diff == null ? '<span class="muted">\u2014</span>' : '<span class="' + (diff >= 0 ? 'ok' : 'warn') + '">' + sdur(diff) + '</span>') + '</td>' +
    '<td class="nc">' + (d.wfh > 0 ? '<span class="tag wfh">WFH</span> ' : '') + (note ? '<span class="tag note" title="' + esc(note) + '">' + esc(shortNote(note)) + '</span>' : '') + '</td></tr>';
  if (open) {
    h += '<tr class="det"><td colspan="6"><div class="det-g">' +
      '<div><span>Check-in</span><b>' + (d.firstIn != null ? tod(d.firstIn) : '\u2014') + '</b></div>' +
      '<div><span>Check-out</span><b>' + (d.open && !d.today ? 'Missing' : d.lastOut != null ? tod(d.lastOut) : d.today && d.open ? 'On shift' : '\u2014') + '</b></div>' +
      '<div><span>Hours</span><b>' + (d.hours != null ? dur(d.hours) : '\u2014') + '</b></div>' +
      '<div><span>Sessions</span><b>' + (d.sessions || 0) + '</b></div>' +
      '<div><span>Breaks</span><b>' + (d.breakN || 0) + (d.breaks ? ', ' + dur(d.breaks) : '') + '</b></div>' +
      '<div><span>WFH time</span><b>' + (d.wfh ? dur(d.wfh) : '\u2014') + '</b></div></div>' +
      '<div class="det-n">' + (d.hours != null ? (d.fromPunches ? 'Hours calculated from the punches.' : 'Hours from the portal\u2019s Actual hour(s).') : '') +
      (note ? ' Portal note: ' + esc(note) + '.' : '') + (d.firstIn != null && d.firstIn > limit ? ' Checked in after the ' + tod(limit) + ' limit.' : '') + '</div></td></tr>';
  }
  return h;
}

export function renderHistory(S, fr) {
  const p = $('[data-pane=history]'), pr = state.prefs, c = ctx(), hist = state.hist, f = state.histFilter || 'all';
  const key = [hist ? hist.at : 0, pr.shiftH, pr.clock, pr.tz, pr.checkinBy, Math.floor(S.worked / 300), S.st, f, state.histOpen, pr.fGroup, pr.fHeat].join('|');
  if (state.keys.history === key) return;
  state.keys.history = key;
  const m = histModel(hist, S, fr, c);
  if (!m) {
    morph(p, '<div class="skel" aria-hidden="true"><i class="s3"></i><i class="s3"></i><i class="s2"></i></div>' +
      '<p class="hint">' + ic('info') + '<span>History is built from the rows on the Attendance Record page. Open it once (More Info on the Timeline profile card).</span></p>');
    return;
  }
  state.histModel = m;
  const shift = pr.shiftH * 3600;
  const week = '<div class="week">' + m.week.map(function (x) {
    const d = x.d, h = d && d.hours, ht = h ? Math.min(100, h / (shift * 1.25) * 100) : 0;
    const cls = d && d.today && d.open ? 'live' : h && h < shift ? 'short' : '';
    const note = d && d.notes && d.notes.length ? shortNote(d.notes[0]) : (!d && dow(x.ymd) === 0 ? 'Off' : '');
    return '<div class="wd' + (x.today ? ' today' : '') + '" title="' + esc(dayLabel(x.ymd) + (h ? ': ' + dur(h) : '') + (note ? ', ' + note : '')) + '">' +
      '<small>' + WD[dow(x.ymd)] + ' ' + x.ymd[2] + '</small><b>' + (h ? dur(h) : '\u2014') + '</b>' +
      '<div class="mb"><em style="bottom:' + (100 / 1.25) + '%"></em>' + (ht ? '<i class="' + cls + '" style="height:' + ht + '%"></i>' : '') + '</div>' +
      (note ? '<div class="nt">' + esc(note) + '</div>' : '') + '</div>';
  }).join('') + '</div>';

  const shown = filterDays(m.days, f, shift, c.limit);
  const counts = {};
  FILTERS.forEach(function (x) { counts[x[0]] = filterDays(m.days, x[0], shift, c.limit).length; });
  let rows = '';
  if (!shown.length) rows = '<tr><td colspan="6" class="muted" style="padding:14px 8px">No days match this filter.</td></tr>';
  else if (pr.fGroup) {
    weekGroups(shown, shift).forEach(function (g) {
      const label = 'Week of ' + g.mon[2] + ' ' + MO[g.mon[1] - 1];
      rows += '<tr class="wkrow"><td colspan="6">' + esc(label) + ' &nbsp; ' + (g.done
        ? '<b>' + dur(g.total) + '</b> &nbsp; <span class="' + (g.diff >= 0 ? 'ok' : 'warn') + '">' + sdur(g.diff) + '</span> over ' + g.done + (g.done === 1 ? ' day' : ' days')
        : '<span class="muted">in progress</span>') + '</td></tr>';
      g.days.forEach(function (d) { rows += rowHTML(d, shift, c.limit, state.histOpen === d.date); });
    });
  } else {
    shown.slice().reverse().forEach(function (d) { rows += rowHTML(d, shift, c.limit, state.histOpen === d.date); });
  }

  morph(p, '<div class="hist-top"><p class="src">From Attendance Record, read ' + clockOf(hist.at) + (hist.total ? '. Portal total ' + esc(hist.total) : '') + '.</p>' +
      '<button class="btn" type="button" data-a="csv" title="Download the loaded period as a CSV file">' + ic('download') + 'CSV</button></div>' +
    '<h3>' + ic('target') + 'This week <small>' + dur(m.weekTotal) + ' of ' + dur(m.weekTarget) + '</small></h3>' + week +
    '<h3>' + ic('chart') + 'Loaded period <small>' + esc(dayLabel(parseKey(m.days[0].date))) + ' to ' + esc(dayLabel(parseKey(m.days[m.days.length - 1].date))) + '</small></h3>' +
    kv([['Days worked', String(m.done)], ['Total hours', dur(m.total)], ['Average per day', dur(m.avg)], ['Longest day', dur(m.longest)],
        ['Average check-in', tod(m.avgIn)], ['Average check-out', tod(m.avgOut)],
        ['Days meeting shift', m.met + '<small>of ' + m.done + '</small>', 'ok'], ['Short days', String(m.done - m.met), m.done - m.met ? 'warn' : ''],
        ['Days with portal notes', String(m.noteDays)], ['WFH days', String(m.wfhDays)],
        ['Missing check-outs', String(m.missing), m.missing ? 'warn' : ''], ['Late check-ins', String(m.late) + '<small>after ' + tod(c.limit) + '</small>', m.late ? 'warn' : '']]) +
    '<h3>' + ic('chart') + 'Daily hours <small>dashed line = ' + pr.shiftH + 'h shift</small></h3><div class="chart">' + chartSVG(m.cal, shift) + '</div>' +
    (pr.fHeat ? '<h3>' + ic('calendar') + 'Calendar</h3>' + heatHTML(m, shift) : '') +
    '<h3>' + ic('clock') + 'Days <small>' + shown.length + ' of ' + m.days.length + ' dates</small></h3>' +
    '<div class="fchips" role="group" aria-label="Filter days">' + FILTERS.map(function (x) {
      return '<button type="button" data-a="hfilter" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '<small>' + counts[x[0]] + '</small></button>';
    }).join('') + '</div>' +
    '<div class="box days" style="margin-top:8px"><table class="tbl"><thead><tr><th>Date</th><th>In</th><th>Out</th><th class="r">Hours</th><th class="r">vs shift</th><th>Note</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
}

// Clicks inside History. Returns true when handled.
export function historyAction(a, v) {
  if (a === 'hfilter') { state.histFilter = v; state.histOpen = null; }
  else if (a === 'hday') state.histOpen = state.histOpen === v ? null : v;
  else if (a === 'csv') { downloadCSV(); return true; }
  else return false;
  state.actions.tick();
  return true;
}

function downloadCSV() {
  const m = state.histModel; if (!m) return;
  const csv = toCSV(m.days, state.prefs.shiftH * 3600, { tod: tod, dur: dur, sdur: sdur });
  const last = parseKey(m.days[m.days.length - 1].date);
  saveFile('egp-attendance-' + last[0] + '-' + String(last[1]).padStart(2, '0') + '-' + String(last[2]).padStart(2, '0') + '.csv', csv, 'text/csv');
}

// Saves text as a file through the browser's download, entirely local.
export function saveFile(name, text, type) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: type + ';charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.hidden = true;
  state.root.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
