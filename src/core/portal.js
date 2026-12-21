// Timeline profile card (read-only). Live text (21 Dec 2026):
//   "Last Check In: 11:09 AM  Shift Time: 04:00 PM  Last Check Out: -  Actual Time: 3:51:49  Active Time: 3:02:49"
// Active Time is recorded by the Employee Active Time app and printed by the portal.
// "Shift Time" is the duty timing: developers must check in before it (e.g. 04:00 PM).
import { parse12 } from './time.js';

export function readPortalText(text) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const sec = function (m) { return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) : null; };
  const a = /Actual Time:\s*(\d+):(\d{2})(?::(\d{2}))?/i.exec(t);
  if (!a) return null;
  const v = /Active Time:\s*(\d+):(\d{2})(?::(\d{2}))?/i.exec(t);
  const o = /Last Check Out:\s*(-|\d{1,2}:\d{2}\s*[AP]M)/i.exec(t);
  const li = /Last Check In:\s*(-|\d{1,2}:\d{2}\s*[AP]M)/i.exec(t);
  const sh = /Shift Time:\s*(\d{1,2}:\d{2}\s*[AP]M)/i.exec(t);
  return { act: sec(a), actv: sec(v), out: o ? o[1] : null, lastIn: li ? li[1] : null, shift: sh ? sh[1] : null };
}

// Latest check-in, in seconds of the day: a fixed setting ("16:00"), else the portal's Shift Time, else 4:00 PM.
export function limitSec(checkinBy, portal) {
  if (checkinBy && checkinBy !== 'auto') {
    const m = /^(\d{1,2}):(\d{2})$/.exec(checkinBy);
    if (m) return (+m[1]) * 3600 + (+m[2]) * 60;
  }
  const p = portal && parse12(portal.shift);
  return p != null ? p : 16 * 3600;
}
