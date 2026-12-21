# Changelog

## 0.11.0 — 21 Dec 2026

Design and features update for all tabs.

- **Icons:** inline SVG icons for the tabs, header buttons, tiles, sections and buttons. No icon files or fonts are loaded.
- **Header:** quick buttons for light/dark and Compact/Full next to minimize.
- **Animations:** sliding tab indicator, tab fade, card and dock pop-in, a gliding progress needle and bars, a highlight when Active Time, Check-In, Check-Out or Breaks change, a pulse in the last 10 minutes, a drawn check mark when the shift completes, and a loading skeleton. Off with the Animations switch or when Windows asks for reduced motion.
- **Effects:** tile and card hover lift, gradient progress bars, Glass theme with background blur, optional Peek mode.
- **Themes:** 12 (new: Portal, Forest, Rose, Midnight, Nord, Glass), an accent colour picker, spacing (Comfortable/Compact) and text size (90/100/110%).
- **Today:** progress ring view (option), break timer, "Leave in N min" chip, shift-complete chip, this week's hours against the weekly target, tooltips on every tile.
- **History:** filters with counts, days grouped by week with totals, a header that stays in view, details for a day on click, a month calendar, CSV export.
- **Settings:** sections (Appearance, Shift, Card, Notifications, Features, Data), theme cards, accent swatches, switches for every optional feature, notification permission status, a test reminder, an optional chime, export/import of settings, clearing of cached data.
- **Dock:** progress ring with the status colour.
- **Keyboard:** 1, 2, 3 and M while the card has focus.
- Rendering: the card is updated in place (`morph()`), so the 1-second tick no longer rebuilds tiles and bars; hover, focus and animations stay smooth.
- The empty-state buttons are gone; the hints point to More Info on the Timeline profile card.
- Size budget raised to 140 KB (the build is about 118 KB, unminified).

## 0.10.1 — 21 Dec 2026

- Fix: the Settings and History tabs were rebuilt every second on Timeline (the portal's profile card updates its Actual Time each second), which closed an open dropdown and reset the scroll position. New data now refreshes only the views that use it; Settings re-renders only when a setting changes.
- Fix: History no longer rebuilds every minute while on shift (now every 5 minutes), and the Attendance Record table is re-read only when its rows change.
- The scroll position of the card, and of the History day table, is kept when a tab refreshes.
- History: the card widens to 464 px on the History tab, so the day table fits without sideways scrolling and notes such as "Alternate Saturday" show in full. Today and Settings keep the 384 px width.
- The portal values are saved to the browser on a real change or every 30 seconds, not on every tick of the portal clock.

## 0.10.0 — 21 Dec 2026

- Install: the portal rule is now one line, `EGPST.start();`. The code is added to the rule as a module (from a URL, or from a local shared rule). Loading the file alone starts nothing, and calling `EGPST.start()` twice still shows one card.
- Key numbers in both Compact and Full size: Actual Time, Active Time, Check-In, Check-Out, Remaining and Breaks. Active Time is the portal's value from the last Timeline read today, with the time it was read. In Full size, the list continues with expected out, sessions, longest session, office and WFH time, and the check-in limit.
- Shift progress: the progress bar and the shift track are now one element. With punches it shows sessions, breaks and overtime; with only the Timeline values it shows check-in to leave time; before check-in it is hidden. The empty "built from the punches" message and its button are gone.
- Refreshed card design: segmented tabs, a larger countdown, key numbers as tiles with a short note under each value, a lighter header and a shorter footer. The legend under the shift progress shows in Full size only.
- README, CHANGELOG and the dev preview are in English.
- The repository is public: the test fixtures use synthetic punch times, the dev preview uses a sample employee, and the README has no local user paths.
- README: install with the module URL from this repository and one line in the rule.

## 0.9.1 — 21 Dec 2026

- Fix: characters such as `—`, `’` and `−` showed up as `â€"` on the card. Windows PowerShell 5.1 reads a UTF-8 file without a BOM as ANSI when it is copied with `Get-Content`. The `dist` file is now ASCII only (non-ASCII characters are `\uXXXX` escapes), so it pastes correctly however it is copied.
- New `npm run check` rule: "ASCII only".
- The README's PowerShell command uses `-Encoding UTF8`.

## 0.9.0 — 21 Dec 2026

First build, for QA on the portal.

- Live card on every portal page with no click needed: bottom left and Compact by default. Drag, remembered position, Full details, minimize to a dock, Alt+Shift+A.
- Today: countdown, Leave at, progress, shift track, 12 detail values, sessions, breaks, portal values and the difference.
- Check-in limit from the portal's "Shift Time": a countdown before check-in, early or late after it, and late check-ins in History.
- History: this week, a summary of the loaded period, a daily hours chart, a table of days, missing check-outs.
- End-of-shift reminder (10 minutes before by default): a notification or an on-page message, once a day.
- Settings: 6 themes, latest check-in, shift length, 12 or 24 hour clock, seconds, reminder, timezone, card size, position, view on load, dock size.
- All times in `Asia/Karachi` (fixes the "Leave at 9:09 am" bug that came from the browser running on US Eastern time).
- Safety: no network calls, eval, token or cookies; no changes to the portal DOM (`npm run check`).
- 25 unit tests, with fixtures in the shape of the live Attendance Record and profile card.
