// Today tab: countdown (bar or ring), status chips, shift progress, key number tiles, this week, and in
// Full size the remaining details, sessions, breaks and the portal's own values.
// Every part is updated with morph(), so the 1-second tick moves the needle instead of rebuilding nodes.
import { state, ctx } from '../app/state.js';
import { $, esc, put, kv, ic, morph, flash } from './dom.js';
import { dur, sdur, tod, clockOf, frame, parse12 } from '../core/time.js';
import { statsOf, limitNote, GAP_H } from '../core/calc.js';
import { histModel } from '../core/history.js';

function trackHTML(S) {
  if (S.firstIn == null) {
    if (S.source !== 'portal' || !(S.worked > 0)) return '';
    // Portal values only (no punches): one bar from the check-in to the leave time.
    const pc = Math.min(100, S.worked / S.shift * 100), ot = S.rem < 0;
    return '<div class="track"><div class="seg' + (ot ? ' ot' : '') + '" style="left:0;width:' + pc + '%"></div>' +
      (S.live && !ot ? '<div class="seg rest" style="left:' + pc + '%;width:' + (100 - pc) + '%"></div><div class="needle" style="left:' + pc + '%"></div>' : '') + '</div>' +
      '<div class="ticks" aria-hidden="true"><span class="l" style="left:0">' + (S.inLabel ? 'In ' + esc(S.inLabel) : '') + '</span>' +
      '<span class="r" style="left:100%">' + (S.live ? 'Leave ' + tod(S.leave) : esc(S.outLabel ? 'Out ' + S.outLabel : '')) + '</span></div>';
  }
  const end = S.st === 'over' ? S.t : S.st === 'live' ? S.leave : Math.max(S.lastOut || S.firstIn, S.firstIn + S.shift + S.breaks);
  const a = S.firstIn, span = Math.max(60, end - a);
  const pct = function (x) { return Math.max(0, Math.min(100, (x - a) / span * 100)); };
  const shiftEnd = S.st === 'over' ? S.t + S.rem : null;
  let h = '';
  S.sessions.forEach(function (s, i) {
    const e = s.b == null ? S.t : s.b, cls = s.wfh ? ' wfh' : '';
    if (i > 0 && S.sessions[i - 1].b != null) h += '<div class="seg brk" style="left:' + pct(S.sessions[i - 1].b) + '%;width:' + (pct(s.a) - pct(S.sessions[i - 1].b)) + '%"></div>';
    if (shiftEnd != null && e > shiftEnd && s.a < shiftEnd) {
      h += '<div class="seg' + cls + '" style="left:' + pct(s.a) + '%;width:' + (pct(shiftEnd) - pct(s.a)) + '%"></div>' +
        '<div class="seg ot" style="left:' + pct(shiftEnd) + '%;width:' + (pct(e) - pct(shiftEnd)) + '%"></div>';
    } else {
      h += '<div class="seg' + cls + (shiftEnd != null && s.a >= shiftEnd ? ' ot' : '') + '" style="left:' + pct(s.a) + '%;width:' + (pct(e) - pct(s.a)) + '%"></div>';
    }
  });
  if (S.st === 'live') h += '<div class="seg rest" style="left:' + pct(S.t) + '%;width:' + (100 - pct(S.t)) + '%"></div>';
  if (S.live) h += '<div class="needle" style="left:' + pct(S.t) + '%"></div>';
  const np = pct(S.t);
  let tk = '<span class="l" style="left:0">' + tod(a) + '</span>';
  if (S.live && np > 26 && np < 70) tk += '<span class="now" style="left:' + np + '%">Now ' + tod(S.t) + '</span>';
  tk += '<span class="r" style="left:100%">' + tod(end) + '</span>';
  const lg = '<span><i></i>Office</span>' + (S.wfh ? '<span><i class="wfh"></i>WFH</span>' : '') + '<span><i class="brk"></i>Break</span>' +
    (S.st === 'live' ? '<span><i class="rest"></i>Remaining</span>' : '') + (S.st === 'over' ? '<span><i class="ot"></i>Overtime</span>' : '');
  return '<div class="track" role="img" aria-label="Shift track: started ' + tod(a) + ', ' + dur(S.worked) + ' worked' + (S.leave ? ', leave at ' + tod(S.leave) : '') + '">' + h + '</div>' +
    '<div class="ticks" aria-hidden="true">' + tk + '</div>' + (state.prefs.cardSize !== 'compact' ? '<div class="legend" aria-hidden="true">' + lg + '</div>' : '');
}

// Key number tiles: { k, icon, label, value, cls, note, tip }
function tilesHTML(items, tips) {
  return '<dl class="tiles">' + items.map(function (i) {
    return '<div class="tile" data-t="' + i.k + '"' + (tips && i.tip ? ' title="' + esc(i.tip) + '"' : '') + '><dt>' + ic(i.icon) + '<span>' + esc(i.label) + '</span></dt>' +
      '<dd class="v ' + (i.cls || '') + '">' + i.value + '</dd><dd class="nt">' + (i.note || '&nbsp;') + '</dd></div>';
  }).join('') + '</dl>';
}

function chipsHTML(S, pr) {
  let h = '';
  if (state.doneFlash && Date.now() - state.doneFlash < 8000 && (S.st === 'over' || S.st === 'done')) {
    h += '<span class="chip ok pop">' + ic('check', 'drawn') + 'Shift complete</span>';
  }
  if (pr.fBreak && S.st === 'away' && S.lastOut != null) h += '<span class="chip">' + ic('coffee') + 'On break for ' + dur(S.t - S.lastOut, pr.seconds) + '</span>';
  if (S.st === 'live' && S.rem <= 600) h += '<span class="chip warn">' + ic('flag') + 'Leave in ' + Math.max(1, Math.ceil(S.rem / 60)) + ' min</span>';
  if (S.st === 'none' && S.t >= S.limit) h += '<span class="chip warn">' + ic('info') + 'Past the ' + tod(S.limit) + ' check-in limit</span>';
  return h ? '<div class="chips">' + h + '</div>' : '';
}

function weekHTML(S, fr) {
  const m = histModel(state.hist, S, fr, ctx());
  if (!m || !m.weekTarget) return '';
  const pc = Math.round(Math.min(1, m.weekTotal / m.weekTarget) * 100);
  return '<div class="wk" title="Monday to Sunday, from Attendance Record and today\u2019s live time">' +
    '<div class="wk-h">' + ic('target') + '<span>This week</span><b>' + dur(m.weekTotal) + '</b><small>of ' + dur(m.weekTarget) + '</small><em>' + pc + '%</em></div>' +
    '<div class="wk-b"><i style="width:' + pc + '%"></i></div></div>';
}

const SKELETON = '<div class="skel" aria-hidden="true"><i class="s1"></i><i class="s2"></i><i class="s3"></i><div class="s4"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>' +
  '<p class="hint">' + ic('info') + '<span>No attendance data for today yet. Open Attendance Record (More Info on the Timeline profile card) or Timeline once to load it.</span></p>';

export function renderToday(S, fr) {
  const p = $('[data-pane=today]'), K = state.keys, pr = state.prefs;
  if (S.st === 'unknown') {
    K.todayShell = null;
    if (K.today === 'unknown') return;
    K.today = 'unknown';
    morph(p, SKELETON);
    return;
  }
  K.today = null;
  const full = pr.cardSize !== 'compact', ring = pr.hero === 'ring';
  const shell = [S.source, pr.cardSize, pr.hero, pr.fWeek].join('|');
  if (K.todayShell !== shell) {
    K.todayShell = shell;
    K.kv = K.tiles = K.track = K.bans = K.portal = K.chips = K.week = K.brk = null;
    p.innerHTML =
      (ring
        ? '<div class="hero hring"><div class="ring" role="img" data-k="ringlbl"><svg viewBox="0 0 100 100"><circle class="rt" cx="50" cy="50" r="42"/><circle class="rv" data-k="ringv" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="0 100"/></svg><span><b data-k="pct"></b><small>of ' + pr.shiftH + 'h</small></span></div>' +
          '<div class="hr-t"><div class="big" data-k="big"></div><div class="biglbl" data-k="biglbl"></div><div class="hr-l"><small data-k="leavelbl"></small><b data-k="leave"></b></div></div></div>'
        : '<div class="hero"><div><div class="big" data-k="big"></div><div class="biglbl" data-k="biglbl"></div></div><div class="hero-r"><small data-k="leavelbl"></small><b data-k="leave"></b></div></div>') +
      '<div data-k="chips"></div><div data-k="bans"></div>' +
      '<section class="trk" data-k="trk" role="progressbar" aria-label="Shift progress" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="trk-h"><span>Shift progress</span>' + (ring ? '' : '<b data-k="pct"></b>') + '</div><div data-k="track"></div></section>' +
      '<div data-k="tiles"></div>' +
      (pr.fWeek ? '<div data-k="week"></div>' : '') +
      (full ? '<h3>' + ic('info') + 'More details</h3><div data-k="kv"></div>' : '') +
      (full && S.source !== 'portal' ? '<h3>' + ic('clock') + 'Sessions <small data-k="sessn"></small></h3><div data-k="sess"></div><h3>' + ic('coffee') + 'Breaks <small data-k="brkn"></small></h3><div data-k="brk"></div>' : '') +
      (full ? '<h3>' + ic('activity') + 'Portal values <small data-k="pat"></small></h3><div data-k="portal"></div>' : '');
  }

  // hero
  let big, lbl, ll, lv;
  if (S.st === 'live') { big = dur(S.rem, pr.seconds); lbl = 'Time remaining in ' + pr.shiftH + 'h shift'; ll = 'Leave at'; lv = tod(S.leave); }
  else if (S.st === 'over') { big = '+' + dur(-S.rem, pr.seconds); lbl = 'Overtime today'; ll = 'Shift ended'; lv = tod(S.t + S.rem); }
  else if (S.st === 'away') { big = dur(S.rem, pr.seconds); lbl = 'Remaining when you check in again'; ll = 'Checked out'; lv = S.lastOut != null ? tod(S.lastOut) : (S.outLabel || '\u2014'); }
  else if (S.st === 'done') { big = dur(S.worked, pr.seconds); lbl = 'Worked today, shift complete'; ll = 'Checked out'; lv = S.lastOut != null ? tod(S.lastOut) : (S.outLabel || '\u2014'); }
  else if (S.t < S.limit) { big = dur(S.limit - S.t, pr.seconds); lbl = 'Time left to check in'; ll = 'Check in by'; lv = tod(S.limit); }
  else { big = '+' + dur(S.t - S.limit, pr.seconds); lbl = 'Past the check-in limit'; ll = 'Limit was'; lv = tod(S.limit); }
  put($('[data-k=big]'), big); put($('[data-k=biglbl]'), lbl); put($('[data-k=leavelbl]'), ll); put($('[data-k=leave]'), lv);
  const pc = Math.round(Math.min(1, S.worked / S.shift) * 100);
  $('[data-k=trk]').setAttribute('aria-valuenow', String(pc));
  put($('[data-k=pct]'), pc + '%');
  if (ring) {
    const rv = $('[data-k=ringv]'), da = pc + ' 100';
    if (rv.getAttribute('stroke-dasharray') !== da) rv.setAttribute('stroke-dasharray', da);
    $('[data-k=ringlbl]').setAttribute('aria-label', 'Shift progress ' + pc + '%');
  }

  const ch = chipsHTML(S, pr);
  if (K.chips !== ch) { K.chips = ch; morph($('[data-k=chips]'), ch); }

  // notes
  const bk = S.notes.join('|') + (S.reset ? 'r' : '');
  if (K.bans !== bk) {
    K.bans = bk;
    let bh = S.notes.map(function (n) {
      const sl = /short\s*leave/i.test(n);
      return '<div class="ban' + (sl ? ' warn' : '') + '">' + ic('info') + '<span>Portal note for today: ' + esc(n) + (sl ? '. Required hours may be lower; check the shift length in Settings.' : '') + '</span></div>';
    }).join('');
    if (S.reset) bh += '<div class="ban">' + ic('info') + '<span>Earlier punches are excluded because of a gap longer than ' + GAP_H + ' hours.</span></div>';
    morph($('[data-k=bans]'), bh);
  }

  const th = trackHTML(S);
  if (K.track !== th) { K.track = th; morph($('[data-k=track]'), th); $('[data-k=trk]').hidden = !th; }

  // Key numbers: Actual Time, Active Time, Remaining / Check-In, Check-Out, Breaks
  const P = state.portal && state.portal.work === fr.work ? state.portal : null;
  const firstIn = S.firstIn != null ? S.firstIn : parse12(S.inLabel);
  const lastIn = S.sessions.length ? S.sessions[S.sessions.length - 1].a : null;
  const checkInNote = S.sessions.length > 1 ? 'last in ' + tod(lastIn) : firstIn != null ? limitNote(S) : 'by ' + tod(S.limit);
  const tl = tilesHTML([
    { k: 'act', icon: 'clock', label: 'Actual Time', value: dur(S.worked, true), note: S.source === 'portal' ? 'portal, live' : 'from punches',
      tip: 'Time worked today. From your punches, or the portal\u2019s Actual Time on Timeline.' },
    { k: 'actv', icon: 'activity', label: 'Active Time', value: P && P.actv != null ? dur(P.actv, true) : '\u2014', note: P && P.actv != null ? 'read ' + clockOf(P.at) : 'open Timeline',
      tip: 'Recorded by the Employee Active Time app, as last shown on the Timeline profile card today.' },
    { k: 'rem', icon: 'hourglass', label: 'Remaining', value: S.rem >= 0 ? dur(S.rem, true) : '0:00:00', cls: S.rem >= 0 ? 'pri' : 'warn',
      note: S.rem >= 0 ? (S.live ? 'leave ' + tod(S.leave) : '') : '+' + dur(-S.rem) + ' overtime', tip: 'Time left in your ' + pr.shiftH + '-hour shift.' },
    { k: 'in', icon: 'login', label: 'Check-In', value: S.firstIn != null ? tod(S.firstIn) : esc(S.inLabel || '\u2014'), cls: firstIn != null && firstIn > S.limit ? 'warn' : '',
      note: esc(checkInNote), tip: 'First check-in today, compared with the ' + tod(S.limit) + ' check-in limit.' },
    { k: 'out', icon: 'logout', label: 'Check-Out', value: S.live ? 'On shift' : S.lastOut != null ? tod(S.lastOut) : esc(S.outLabel || '\u2014'), cls: S.live ? 'ok' : '',
      note: S.live ? 'not yet' : S.st === 'away' ? 'on a break' : '', tip: 'Latest check-out today.' },
    { k: 'brk', icon: 'coffee', label: 'Breaks', value: S.breakN == null ? '\u2014' : String(S.breakN),
      note: S.breakN ? dur(S.breaks) + ' total' : S.breakN === 0 ? 'none yet' : 'needs punches', tip: 'A check-out followed by a check-in counts as a break.' }
  ], pr.fTips);
  if (K.tiles !== tl) {
    const box = $('[data-k=tiles]'), before = {};
    box.querySelectorAll('.tile').forEach(function (t) { before[t.getAttribute('data-t')] = t.querySelector('.v').textContent; });
    K.tiles = tl; morph(box, tl);
    ['actv', 'in', 'out', 'brk'].forEach(function (k) {
      const t = box.querySelector('[data-t=' + k + ']');
      if (t && before[k] != null && before[k] !== t.querySelector('.v').textContent) flash(t);
    });
  }

  if (pr.fWeek) {
    const wk = state.hist ? (state.hist.at + '|' + Math.floor(S.worked / 60) + pr.shiftH + fr.work) : '';
    if (K.week !== wk) { K.week = wk; morph($('[data-k=week]'), state.hist ? weekHTML(S, fr) : ''); }
  }
  if (!full) return;
  const items = [
    [S.st === 'over' ? 'Shift ended' : 'Expected out', S.st === 'over' ? tod(S.t + S.rem) : S.live ? tod(S.leave) : '\u2014'],
    ['Sessions', S.source === 'portal' ? '\u2014' : String(S.sessions.length)],
    ['Longest session', S.longest == null ? '\u2014' : dur(S.longest)],
    ['Office time', S.wfh == null ? '\u2014' : dur(S.worked - S.wfh)],
    ['WFH time', S.wfh == null ? '\u2014' : dur(S.wfh)],
    ['Check-in limit', tod(S.limit) + '<small>' + esc(limitNote(S)) + '</small>', firstIn != null && firstIn > S.limit ? 'warn' : '']
  ];
  const kh = kv(items);
  if (K.kv !== kh) { K.kv = kh; morph($('[data-k=kv]'), kh); }

  // sessions and breaks
  if (S.source !== 'portal') {
    put($('[data-k=sessn]'), S.sessions.length + (S.sessions.length === 1 ? ' session' : ' sessions'));
    morph($('[data-k=sess]'), S.sessions.length
      ? '<div class="box"><table class="tbl"><thead><tr><th>#</th><th>Check-in</th><th>Check-out</th><th class="r">Duration</th><th>Place</th></tr></thead><tbody>' +
        S.sessions.map(function (s, i) {
          const e = s.b == null ? S.t : s.b;
          return '<tr><td class="muted">' + (i + 1) + '</td><td>' + tod(s.a) + '</td><td>' + (s.b == null ? '<span class="live-c">Now</span>' : tod(s.b)) + '</td><td class="r">' + dur(e - s.a, true) + '</td>' +
            '<td><span class="tag' + (s.wfh ? ' wfh' : '') + '">' + (s.wfh ? 'WFH' : 'Office') + '</span></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<div class="empty">No sessions today yet.</div>');
    put($('[data-k=brkn]'), S.breakN + (S.breakN === 1 ? ' break' : ' breaks') + (S.breakN ? ', ' + dur(S.breaks) : ''));
    const bh2 = S.breakList.length
      ? '<div class="box"><table class="tbl"><thead><tr><th>From</th><th>To</th><th class="r">Length</th></tr></thead><tbody>' +
        S.breakList.map(function (b) { return '<tr><td>' + tod(b.a) + '</td><td>' + tod(b.b) + '</td><td class="r">' + dur(b.b - b.a) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="empty">No breaks today. A check-out followed by a check-in shows up here.</div>';
    if (K.brk !== bh2) { K.brk = bh2; morph($('[data-k=brk]'), bh2); }
  }

  // portal values (Timeline profile card)
  put($('[data-k=pat]'), P ? 'Timeline profile card, ' + clockOf(P.at) : '');
  let ph;
  if (!P) {
    ph = '<div class="empty">The portal\u2019s Actual and Active time are read from the profile card when Timeline is open.</div>';
  } else {
    const share = P.actv != null && P.act > 0 ? Math.round(Math.min(1, P.actv / P.act) * 100) + '%' : '—';
    let diff = '';
    if (S.source !== 'portal' && state.day && state.day.sessions) {
      const wAt = statsOf(state.day.sessions, frame(P.at).t).worked;
      diff = '<div class="cmp"><span>Difference (widget minus portal, at ' + clockOf(P.at) + ')</span><b>' + sdur(wAt - P.act) + '</b></div>';
    }
    ph = '<div class="box">' + kv([
      ['Actual Time', dur(P.act, true)], ['Active Time', P.actv != null ? dur(P.actv, true) : '—'],
      ['Active share', share], ['Shift Time (check-in limit)', esc(P.shift || '—')],
      ['Last Check In', esc(P.lastIn || '—')], ['Last Check Out', esc(P.out || '—')]
    ]).replace('class="kv"', 'class="kv" style="border:0;border-radius:0"') + diff +
      '<div class="cmp"><span>Active Time is recorded by the Employee Active Time app and shown by the portal.</span></div></div>';
  }
  if (K.portal !== ph) { K.portal = ph; morph($('[data-k=portal]'), ph); }
}
