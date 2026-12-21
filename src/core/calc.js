// Sessions and the summary every view renders. Pure: no DOM, no storage, no clock of its own.
import { dur, parse12 } from './time.js';

export const GAP_H = 6; // a gap longer than this starts a fresh shift (earlier sessions are excluded)

// punches [{ t, kind: 'in'|'out', wfh }] (sorted) -> { list: [{ a, b|null, wfh }], reset }
export function sessionsOf(punches) {
  let list = [], open = null, lastOut = null, reset = false;
  punches.forEach(function (p) {
    if (p.kind === 'in') {
      if (open) return; // a second In without an Out is ignored
      if (lastOut != null && p.t - lastOut > GAP_H * 3600) { list = []; reset = true; }
      open = { a: p.t, b: null, wfh: p.wfh };
    } else if (open) { open.b = p.t; list.push(open); lastOut = p.t; open = null; }
    // an Out without an In is ignored
  });
  if (open) list.push(open);
  return { list: list, reset: reset };
}

// t: "now" in the day frame for an open session; null = count closed sessions only.
export function statsOf(ss, t) {
  const r = { worked: 0, wfh: 0, breaks: 0, breakN: 0, breakList: [], longest: 0, firstIn: ss.length ? ss[0].a : null, lastOut: null, open: false };
  ss.forEach(function (s, i) {
    const e = s.b == null ? (t != null ? Math.max(s.a, t) : s.a) : s.b, d = e - s.a;
    r.worked += d;
    if (s.wfh) r.wfh += d;
    if (d > r.longest) r.longest = d;
    if (s.b != null) r.lastOut = s.b;
    if (i > 0 && ss[i - 1].b != null) {
      r.breaks += s.a - ss[i - 1].b; r.breakN++;
      r.breakList.push({ a: ss[i - 1].b, b: s.a });
    }
  });
  r.open = ss.length > 0 && ss[ss.length - 1].b == null;
  return r;
}

function statusOf(hasData, live, rem) {
  return !hasData ? 'none' : live ? (rem <= 0 ? 'over' : 'live') : (rem <= 0 ? 'done' : 'away');
}

// From today's sessions (Attendance table, live or cached). ctx: { shiftH, limit }
export function sessionSummary(d, t, source, ctx) {
  const shift = ctx.shiftH * 3600, ss = d.sessions || [], st = statsOf(ss, t), rem = shift - st.worked, notes = d.notes || [];
  return Object.assign(st, {
    shift: shift, rem: rem, st: statusOf(ss.length > 0, st.open, rem), live: st.open, t: t, sessions: ss,
    leave: st.open ? t + rem : null, notes: notes,
    shortLeave: notes.some(function (n) { return /short\s*leave/i.test(n); }),
    reset: !!d.reset, source: source, at: d.at, limit: ctx.limit
  });
}

// From the Timeline profile card values. p: { act, actv, out, lastIn, at }, nowMs: current time.
export function portalSummary(p, t, nowMs, ctx) {
  const shift = ctx.shiftH * 3600, live = p.act > 0 && p.out === '-';
  const worked = p.act + (live ? Math.max(0, (nowMs - p.at) / 1000) : 0), rem = shift - worked;
  return {
    shift: shift, worked: worked, rem: rem, st: statusOf(p.act > 0, live, rem), live: live, t: t, sessions: [],
    leave: live ? t + rem : null, notes: [], shortLeave: false, reset: false,
    wfh: null, breaks: null, breakN: null, breakList: [], longest: null, firstIn: null, lastOut: null,
    outLabel: p.out && p.out !== '-' ? p.out : null, inLabel: p.lastIn, source: 'portal', at: p.at, limit: ctx.limit
  };
}

export function unknownSummary(t, ctx) {
  return { st: 'unknown', shift: ctx.shiftH * 3600, worked: 0, rem: ctx.shiftH * 3600, t: t, sessions: [], notes: [], breakList: [], source: 'none', limit: ctx.limit };
}

// "4:50 early" / "0:10 late" / "6:19 to go" / "missed"
export function limitNote(S) {
  const first = S.firstIn != null ? S.firstIn : parse12(S.inLabel), L = S.limit;
  if (first == null) return S.t < L ? dur(L - S.t) + ' to go' : 'missed';
  return first <= L ? dur(L - first) + ' early' : dur(first - L) + ' late';
}
