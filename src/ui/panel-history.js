// History tab: this week, the loaded period's summary, a daily-hours chart and the day table.
import { state, ctx } from '../app/state.js';
import { $, esc, kv } from './dom.js';
import { dur, sdur, tod, clockOf, dayLabel, parseKey, dow, WD } from '../core/time.js';
import { histModel } from '../core/history.js';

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

export function renderHistory(S, fr) {
  const p = $('[data-pane=history]'), pr = state.prefs, c = ctx(), hist = state.hist;
  // Today's live hours refresh every 5 minutes, not every minute.
  const key = (hist ? hist.at : 0) + '|' + pr.shiftH + pr.clock + pr.tz + pr.checkinBy + '|' + Math.floor(S.worked / 300) + S.st;
  if (state.keys.history === key) return;
  state.keys.history = key;
  const m = histModel(hist, S, fr, c);
  if (!m) {
    p.innerHTML = '<div class="empty" style="margin-top:16px">History is built from the rows on the Attendance Record page. Open it once to load them.<br><button type="button" data-a="goatt">Open Attendance Record</button></div>';
    return;
  }
  const shift = pr.shiftH * 3600;
  const week = '<div class="week">' + m.week.map(function (x) {
    const d = x.d, h = d && d.hours, ht = h ? Math.min(100, h / (shift * 1.25) * 100) : 0;
    const cls = d && d.today && d.open ? 'live' : h && h < shift ? 'short' : '';
    const note = d && d.notes && d.notes.length ? shortNote(d.notes[0]) : (!d && dow(x.ymd) === 0 ? 'Off' : '');
    return '<div class="wd' + (x.today ? ' today' : '') + '" title="' + esc(dayLabel(x.ymd) + (h ? ': ' + dur(h) : '') + (note ? ', ' + note : '')) + '">' +
      '<small>' + WD[dow(x.ymd)] + ' ' + x.ymd[2] + '</small><b>' + (h ? dur(h) : '—') + '</b>' +
      '<div class="mb"><em style="bottom:' + (100 / 1.25) + '%"></em>' + (ht ? '<i class="' + cls + '" style="height:' + ht + '%"></i>' : '') + '</div>' +
      (note ? '<div class="nt">' + esc(note) + '</div>' : '') + '</div>';
  }).join('') + '</div>';
  const rows = m.days.slice().reverse().map(function (d) {
    const ymd = parseKey(d.date), diff = d.hours != null && !d.open ? d.hours - shift : null, note = d.notes && d.notes.length ? d.notes.join(', ') : '';
    const inCell = d.firstIn != null ? (d.firstIn > c.limit ? '<span class="warn" title="After the check-in limit">' + tod(d.firstIn) + '</span>' : tod(d.firstIn)) : '<span class="muted">—</span>';
    const outCell = d.open && !d.today ? '<span class="warn">Missing</span>' : d.today && d.open ? '<span class="live-c">Now</span>' : d.lastOut != null ? tod(d.lastOut) : '<span class="muted">—</span>';
    return '<tr class="' + (d.today ? 'today' : '') + '"><td>' + esc(WD[dow(ymd)] + ' ' + ymd[2]) + '</td><td>' + inCell + '</td><td>' + outCell + '</td>' +
      '<td class="r">' + (d.hours != null ? dur(d.hours) + (d.fromPunches && d.sessions ? '<span class="muted" title="Calculated from punches"> *</span>' : '') : '<span class="muted">—</span>') + '</td>' +
      '<td class="r">' + (diff == null ? '<span class="muted">—</span>' : '<span class="' + (diff >= 0 ? 'ok' : 'warn') + '">' + sdur(diff) + '</span>') + '</td>' +
      '<td class="nc">' + (d.wfh > 0 ? '<span class="tag wfh">WFH</span> ' : '') + (note ? '<span class="tag note" title="' + esc(note) + '">' + esc(shortNote(note)) + '</span>' : '') + '</td></tr>';
  }).join('');
  const oldBox = p.querySelector('[data-k=daysbox]'), left = oldBox ? oldBox.scrollLeft : 0;
  p.innerHTML = '<p class="src">From the Attendance Record rows (as loaded on that page), read ' + clockOf(hist.at) + '. Hours use the portal’s Actual hour(s); * means calculated from punches.' + (hist.total ? ' Portal total: ' + esc(hist.total) + '.' : '') + '</p>' +
    '<h3>This week <small>' + dur(m.weekTotal) + ' of ' + dur(m.weekTarget) + '</small></h3>' + week +
    '<h3>Loaded period <small>' + esc(dayLabel(parseKey(m.days[0].date))) + ' to ' + esc(dayLabel(parseKey(m.days[m.days.length - 1].date))) + '</small></h3>' +
    kv([['Days worked', String(m.done)], ['Total hours', dur(m.total)], ['Average per day', dur(m.avg)], ['Longest day', dur(m.longest)],
        ['Average check-in', tod(m.avgIn)], ['Average check-out', tod(m.avgOut)],
        ['Days meeting shift', m.met + '<small>of ' + m.done + '</small>', 'ok'], ['Short days', String(m.done - m.met), m.done - m.met ? 'warn' : ''],
        ['Days with portal notes', String(m.noteDays)], ['WFH days', String(m.wfhDays)],
        ['Missing check-outs', String(m.missing), m.missing ? 'warn' : ''], ['Late check-ins', String(m.late) + '<small>after ' + tod(c.limit) + '</small>', m.late ? 'warn' : '']]) +
    '<h3>Daily hours <small>dashed line = ' + pr.shiftH + 'h shift</small></h3><div class="chart">' + chartSVG(m.cal, shift) + '</div>' +
    '<h3>Days <small>' + m.days.length + ' dates</small></h3><div class="box" data-k="daysbox"><table class="tbl"><thead><tr><th>Date</th><th>In</th><th>Out</th><th class="r">Hours</th><th class="r">vs shift</th><th>Note</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  if (left) p.querySelector('[data-k=daysbox]').scrollLeft = left;
}
