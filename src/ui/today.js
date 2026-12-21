// Today tab: countdown, progress, shift track, detail values, sessions, breaks, portal values.
import { state } from '../app/state.js';
import { $, esc, put, kv } from './dom.js';
import { dur, sdur, tod, clockOf, frame, parse12 } from '../core/time.js';
import { statsOf, limitNote, GAP_H } from '../core/calc.js';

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

// Key number tiles: [label, value, class, note under the value]
function tiles(items) {
  return '<dl class="tiles">' + items.map(function (i) {
    return '<div class="tile"><dt>' + esc(i[0]) + '</dt><dd class="' + (i[2] || '') + '">' + i[1] + '</dd>' +
      (i[3] ? '<dd class="nt">' + i[3] + '</dd>' : '') + '</div>';
  }).join('') + '</dl>';
}

export function renderToday(S, fr) {
  const p = $('[data-pane=today]'), K = state.keys, pr = state.prefs;
  if (S.st === 'unknown') {
    K.todayShell = null;
    if (K.today === 'unknown') return;
    K.today = 'unknown';
    p.innerHTML = '<div class="empty" style="margin-top:16px">No attendance data for today yet. Open Attendance Record once to load today’s punches and your history, or open Timeline to read the portal’s Actual and Active time.<br>' +
      '<button type="button" data-a="goatt">Open Attendance Record</button> <button type="button" data-a="gotl">Open Timeline</button></div>';
    return;
  }
  K.today = null;
  const full = pr.cardSize !== 'compact';
  if (K.todayShell !== S.source + pr.cardSize) {
    K.todayShell = S.source + pr.cardSize;
    K.kv = K.tiles = K.track = K.bans = K.portal = null;
    p.innerHTML = '<div class="hero"><div><div class="big" data-k="big"></div><div class="biglbl" data-k="biglbl"></div></div><div class="hero-r"><small data-k="leavelbl"></small><b data-k="leave"></b></div></div>' +
      '<div data-k="bans"></div>' +
      '<section class="trk" data-k="trk" role="progressbar" aria-label="Shift progress" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="trk-h"><span>Shift progress</span><b data-k="pct"></b></div><div data-k="track"></div></section>' +
      '<div data-k="tiles"></div>' +
      (full ? '<h3>More details</h3><div data-k="kv"></div>' : '') +
      (full && S.source !== 'portal' ? '<h3>Sessions <small data-k="sessn"></small></h3><div data-k="sess"></div><h3>Breaks <small data-k="brkn"></small></h3><div data-k="brk"></div>' : '') +
      (full ? '<h3>Portal values <small data-k="pat"></small></h3><div data-k="portal"></div>' : '');
  }

  // hero
  let big, lbl, ll, lv;
  if (S.st === 'live') { big = dur(S.rem, pr.seconds); lbl = 'Time remaining in ' + pr.shiftH + 'h shift'; ll = 'Leave at'; lv = tod(S.leave); }
  else if (S.st === 'over') { big = '+' + dur(-S.rem, pr.seconds); lbl = 'Overtime today'; ll = 'Shift ended'; lv = tod(S.t + S.rem); }
  else if (S.st === 'away') { big = dur(S.rem, pr.seconds); lbl = 'Remaining when you check in again'; ll = 'Checked out'; lv = S.lastOut != null ? tod(S.lastOut) : (S.outLabel || '—'); }
  else if (S.st === 'done') { big = dur(S.worked, pr.seconds); lbl = 'Worked today, shift complete'; ll = 'Checked out'; lv = S.lastOut != null ? tod(S.lastOut) : (S.outLabel || '—'); }
  else if (S.t < S.limit) { big = dur(S.limit - S.t, pr.seconds); lbl = 'Time left to check in'; ll = 'Check in by'; lv = tod(S.limit); }
  else { big = '+' + dur(S.t - S.limit, pr.seconds); lbl = 'Past the check-in limit'; ll = 'Limit was'; lv = tod(S.limit); }
  put($('[data-k=big]'), big); put($('[data-k=biglbl]'), lbl); put($('[data-k=leavelbl]'), ll); put($('[data-k=leave]'), lv);
  const pc = Math.round(Math.min(1, S.worked / S.shift) * 100);
  $('[data-k=trk]').setAttribute('aria-valuenow', String(pc));
  put($('[data-k=pct]'), pc + '%');

  // notes
  const bk = S.notes.join('|') + (S.reset ? 'r' : '');
  if (K.bans !== bk) {
    K.bans = bk;
    let bh = S.notes.map(function (n) {
      const sl = /short\s*leave/i.test(n);
      return '<div class="ban' + (sl ? ' warn' : '') + '">Portal note for today: ' + esc(n) + (sl ? '. Required hours may be lower; check the shift length in Settings.' : '') + '</div>';
    }).join('');
    if (S.reset) bh += '<div class="ban">Earlier punches are excluded because of a gap longer than ' + GAP_H + ' hours.</div>';
    $('[data-k=bans]').innerHTML = bh;
  }

  const th = trackHTML(S);
  if (K.track !== th) { K.track = th; $('[data-k=track]').innerHTML = th; $('[data-k=trk]').hidden = !th; }

  // Key numbers (compact and full): Actual Time, Active Time, Check-In, Check-Out, Remaining, Breaks
  const P = state.portal && state.portal.work === fr.work ? state.portal : null;
  const firstIn = S.firstIn != null ? S.firstIn : parse12(S.inLabel);
  const lastIn = S.sessions.length ? S.sessions[S.sessions.length - 1].a : null;
  const checkInNote = S.sessions.length > 1 ? 'last in ' + tod(lastIn) : firstIn != null ? limitNote(S) : 'by ' + tod(S.limit);
  const checkOut = S.live ? '<span class="live-c">On shift</span>'
    : S.lastOut != null ? tod(S.lastOut) : esc(S.outLabel || '\u2014');
  const tileItems = [
    ['Actual Time', dur(S.worked, true), '', S.source === 'portal' ? 'portal, live' : 'from punches'],
    ['Active Time', P && P.actv != null ? dur(P.actv, true) : '\u2014', '', P && P.actv != null ? 'read ' + clockOf(P.at) : 'open Timeline'],
    ['Remaining', S.rem >= 0 ? dur(S.rem, true) : '0:00:00', S.rem >= 0 ? 'pri' : 'warn', S.rem >= 0 ? (S.live ? 'leave ' + tod(S.leave) : '') : '+' + dur(-S.rem) + ' overtime'],
    ['Check-In', S.firstIn != null ? tod(S.firstIn) : esc(S.inLabel || '\u2014'), firstIn != null && firstIn > S.limit ? 'warn' : '', esc(checkInNote)],
    ['Check-Out', checkOut, '', S.live ? 'not yet' : S.st === 'away' ? 'on a break' : ''],
    ['Breaks', S.breakN == null ? '\u2014' : String(S.breakN), '', S.breakN ? dur(S.breaks) + ' total' : S.breakN === 0 ? 'none yet' : 'needs punches']
  ];
  const tl = tiles(tileItems);
  if (K.tiles !== tl) { K.tiles = tl; $('[data-k=tiles]').innerHTML = tl; }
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
  if (K.kv !== kh) { K.kv = kh; $('[data-k=kv]').innerHTML = kh; }

  // sessions and breaks
  if (S.source !== 'portal') {
    put($('[data-k=sessn]'), S.sessions.length + (S.sessions.length === 1 ? ' session' : ' sessions'));
    $('[data-k=sess]').innerHTML = S.sessions.length
      ? '<div class="box"><table class="tbl"><thead><tr><th>#</th><th>Check-in</th><th>Check-out</th><th class="r">Duration</th><th>Place</th></tr></thead><tbody>' +
        S.sessions.map(function (s, i) {
          const e = s.b == null ? S.t : s.b;
          return '<tr><td class="muted">' + (i + 1) + '</td><td>' + tod(s.a) + '</td><td>' + (s.b == null ? '<span class="live-c">Now</span>' : tod(s.b)) + '</td><td class="r">' + dur(e - s.a, true) + '</td>' +
            '<td><span class="tag' + (s.wfh ? ' wfh' : '') + '">' + (s.wfh ? 'WFH' : 'Office') + '</span></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<div class="empty">No sessions today yet.</div>';
    put($('[data-k=brkn]'), S.breakN + (S.breakN === 1 ? ' break' : ' breaks') + (S.breakN ? ', ' + dur(S.breaks) : ''));
    const bh2 = S.breakList.length
      ? '<div class="box"><table class="tbl"><thead><tr><th>From</th><th>To</th><th class="r">Length</th></tr></thead><tbody>' +
        S.breakList.map(function (b) { return '<tr><td>' + tod(b.a) + '</td><td>' + tod(b.b) + '</td><td class="r">' + dur(b.b - b.a) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="empty">No breaks today. A check-out followed by a check-in shows up here.</div>';
    if (K.brk !== bh2) { K.brk = bh2; $('[data-k=brk]').innerHTML = bh2; }
  }

  // portal values (Timeline profile card)
  put($('[data-k=pat]'), P ? 'Timeline profile card, ' + clockOf(P.at) : '');
  let ph;
  if (!P) {
    ph = '<div class="empty">The portal’s Actual and Active time are read from the profile card on Timeline.<br><button type="button" data-a="gotl">Open Timeline</button></div>';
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
  if (K.portal !== ph) { K.portal = ph; $('[data-k=portal]').innerHTML = ph; }
}
