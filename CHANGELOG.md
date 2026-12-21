# Changelog

## 0.9.0 — 21 Dec 2026

Pehla build, portal par QA ke liye.

- Live card har portal page par, bina click: default neeche left, Compact. Drag, jagah yaad rehti hai, Full details, minimize/dock, Alt+Shift+A.
- Today: countdown, Leave at, progress, shift track, 12 detail values, sessions, breaks, portal values aur farq.
- Check-in limit portal ke "Shift Time" se: check-in se pehle countdown, baad mein early/late, History mein late check-ins.
- History: is hafta, loaded period summary, daily hours chart, dinon ka table, missing check-outs.
- End-of-shift reminder (default 10 min pehle): notification ya page par message, din mein ek dafa.
- Settings: 6 themes, latest check-in, shift length, 12/24 ghante, seconds, reminder, timezone, card size, position, on-load view, dock size.
- Har waqt `Asia/Karachi` mein (browser US Eastern par hone se jo "Leave at 9:09 am" bug tha, woh nahi).
- Safety: koi network call, eval, token ya cookie nahi; portal DOM mein koi tabdeeli nahi (`npm run check`).
- 25 unit tests, live Attendance Record aur profile card ki shakal ke fixtures ke saath.
