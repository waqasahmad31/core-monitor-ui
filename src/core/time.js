// Time helpers. Every clock value in the tool goes through here, so the dock, card and reminder
// always agree, whatever timezone the browser itself is set to (live portal: America/New_York).

export const ROLLOVER_H = 5; // punches before 05:00 belong to the previous work day
export const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const timeCfg = { tz: 'Asia/Karachi', clock: '12' };
let tzFormat = null, tzFormatZone = '';

export function configureTime(c) {
  if (c && c.tz) timeCfg.tz = c.tz;
  if (c && c.clock) timeCfg.clock = c.clock;
}

export function pad(n) { return (n < 10 ? '0' : '') + n; }

// Wall-clock parts of an instant in the configured timezone.
export function parts(ms) {
  if (!tzFormat || tzFormatZone !== timeCfg.tz) {
    tzFormat = new Intl.DateTimeFormat('en-US', { timeZone: timeCfg.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    tzFormatZone = timeCfg.tz;
  }
  const o = {};
  tzFormat.formatToParts(new Date(ms)).forEach(function (p) { o[p.type] = p.value; });
  return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute, s: +o.second };
}

// [y, m, d] <-> the portal's MM/DD/YYYY
export function dkey(a) { return pad(a[1]) + '/' + pad(a[2]) + '/' + a[0]; }
export function parseKey(k) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(k || ''); return m ? [+m[3], +m[1], +m[2]] : null; }
export function addDay(a, n) { const t = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
export function dow(a) { return new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay(); }
export function dayLabel(a) { return WD[dow(a)] + ' ' + a[2] + ' ' + MO[a[1] - 1]; }

// The work day an instant belongs to, and its position in that day's frame
// (seconds since the work day's midnight; after midnight it continues past 86400).
export function frame(ms) {
  const p = parts(ms), secs = p.h * 3600 + p.mi * 60 + p.s;
  let wd = [p.y, p.m, p.d], off = 0;
  if (p.h < ROLLOVER_H) { wd = addDay(wd, -1); off = 1; }
  return { work: dkey(wd), ymd: wd, t: off * 86400 + secs };
}

// 4:48 / 4:48:45
export function dur(s, withSec) {
  if (s == null || isNaN(s)) return '—';
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return h + ':' + pad(m) + (withSec ? ':' + pad(x) : '');
}
// +0:13 / −0:05 / 0:00 (rounded to minutes, no sign for zero)
export function sdur(s) {
  const m = Math.round(s / 60);
  return m === 0 ? '0:00' : (m < 0 ? '−' : '+') + dur(Math.abs(m) * 60);
}
// Frame seconds -> time of day in the chosen format.
export function tod(t) {
  if (t == null || isNaN(t)) return '—';
  t = ((Math.round(t) % 86400) + 86400) % 86400;
  const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60);
  if (timeCfg.clock === '24') return pad(h) + ':' + pad(m);
  return ((h % 12) || 12) + ':' + pad(m) + (h < 12 ? ' AM' : ' PM');
}
export function clockOf(ms) { const p = parts(ms); return tod(p.h * 3600 + p.mi * 60); }

// "14:00:00" / "08:20:41" / "9:05" -> seconds
export function hms(s) {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(s || '').trim());
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) : null;
}
// "04:00 PM" / "11:09 AM" -> seconds of the day
export function parse12(s) {
  const m = /(\d{1,2}):(\d{2})\s*([AP]M)/i.exec(s || '');
  if (!m) return null;
  return ((+m[1]) % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 3600 + (+m[2]) * 60;
}
