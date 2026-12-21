# eGP Shift Tracker

A personal attendance tool for Global Portal (eGP). On every portal page it shows a live card with the shift countdown, the time to leave, a shift track, the key numbers, and the full history from Attendance Record. It never changes or hides anything on the portal.

**Version:** 0.11.0 (1.0.0 after QA on the portal)

## What it does

- **Card, no click needed:** opens at the bottom left in Compact size. Drag the header to move it; the position is remembered. Header buttons switch light/dark and Compact/Full, and minimize the card.
- **Today:** countdown with Leave at (as a number and bar, or a progress ring), status chips (break timer after a check-out, "Leave in N min" in the last 10 minutes, a check mark when the shift completes), one shift progress bar, and key number tiles with icons: Actual Time, Active Time, Remaining, Check-In, Check-Out, Breaks. Below them, this week's hours against the weekly target. Full size adds expected out, sessions, longest session, office and WFH time, the check-in limit, session and break tables, and the portal's own values with the difference.
- **Check-in limit:** the portal's "Shift Time" (for example 4:00 PM) is the latest check-in time for developers. Before check-in the card counts down to it; after check-in it shows how early or late you were.
- **History:** this week's 7 days, a summary of the loaded period, a daily hours chart, a month calendar, and the day table with filters (All, Short, Notes, WFH, Late), days grouped by week with totals, a header that stays in view, details for a day on click, and CSV export.
- **Settings:** 12 themes (Auto, Light, Dark, Portal, Ocean, Forest, Rose, Midnight, Nord, Graphite, Glass, High contrast), accent colour, spacing, text size, countdown style; shift, card and reminder options; a test reminder and an optional chime; a switch for every optional feature; export, import and clearing of data.
- **Reminder:** a browser notification (or an on-page message) 10 minutes before the shift ends.
- **Minimize:** "–" or M turns the card into a small dock with a progress ring, the countdown and Leave at. Click the dock or press Alt+Shift+A to bring the card back.
- **Keyboard:** while the card has focus, 1, 2 and 3 switch tabs and M minimizes.

### Feature switches (Settings > Features)

| Switch | Default |
|---|---|
| Animations (always off when Windows asks for reduced motion) | On |
| Explanations on hover | On |
| Peek mode (card turns see-through while the pointer is elsewhere) | Off |
| Break timer | On |
| This week on Today | On |
| Group days by week (History) | On |
| Calendar (History) | On |
| Keyboard shortcuts | On |
| Progress ring in the dock | On |

Sound (with the reminder) is off by default and lives under Notifications.

## What it does not do

- No network calls: no GitHub, gist, fonts, images or WebSocket.
- No login token (`sessionStorage.authToken`), cookies or portal API.
- No element inside the portal is added, hidden, moved or restyled. The only addition is one zero-size `<egpst-root>` at the end of `<body>`, with the card in its Shadow DOM.
- No auto-update when Library updates is Manual. A new version reaches the browser only when you press Download again.

`npm run check` confirms all of this on every build.

## Install (User JavaScript and CSS)

The rule holds one line of JavaScript. The code comes from a module that User JavaScript and CSS downloads once, keeps in its own storage and runs before the rule. Pages do not fetch it.

1. **Turn off the old rule.** Disable or delete any other rule for `globalportal.mtbc.com` (for example the old AttendanceTimeCheckerPlus loader).
2. **Create a rule.**
   - URL pattern: `https://globalportal.mtbc.com/*`
   - Modules: add this URL

     ```
     https://raw.githubusercontent.com/waqasahmad7-carecloud/egp-shift-tracker/main/dist/egp-shift-tracker.user.js
     ```

   - JS tab:

     ```js
     EGPST.start();
     ```

   - CSS tab: empty
3. **Keep updates manual.** In the extension's settings, set **Library updates** to **Manual**, so new code arrives only when you choose.
4. **Save, enable the rule, and refresh the portal with Ctrl+F5.** The card appears at the bottom left.
5. **Load the data once.** Open Attendance Record (More Info on the Timeline profile card) to load today's punches and the history. Opening Timeline reads the portal's Actual and Active time.

**Check:** in the browser console (F12), `EGPST.version` returns the installed version, for example `'0.11.0'`.

Loading the module alone starts nothing; only `EGPST.start();` does. Calling it twice still shows one card.

**Without a module:** paste the whole `dist/egp-shift-tracker.user.js` into the JS tab and add `EGPST.start();` as the last line. From the repository folder, this PowerShell command copies the file:

```powershell
Get-Content -Raw -Encoding UTF8 .\dist\egp-shift-tracker.user.js | Set-Clipboard
```

## Update

1. Run `npm run verify` (tests, build, checks), commit, and push to `main`.
2. In User JavaScript and CSS, open the module and press **Download again**, then refresh the portal.
3. The rule (`EGPST.start();`) does not change.

`CHANGELOG.md` lists what changed. Settings and caches stay in the browser (`egpst.*` keys) and are kept across updates.

## Development

Requires Node.js 18 or later. There are no npm packages to install (zero dependencies).

```powershell
cd egp-shift-tracker
npm run verify
```

Expected: `# pass 26`, `# fail 0`, then `Built dist/egp-shift-tracker.user.js ...`, and finally `All checks passed`.

| Command | Purpose |
|---|---|
| `npm test` | Unit tests (`node --test`) |
| `npm run build` | Builds `dist\egp-shift-tracker.user.js` and `dev\preview.html` |
| `npm run check` | No network, eval, token or cookies; ASCII only; header; size budget (140 KB) |
| `npm run verify` | All three in order |

**Dev preview:** after `npm run build`, open `dev\preview.html` in a browser. It runs the real build on a mock portal with a simulated clock (scenarios, clock speed, Attendance and Dashboard pages, themes). The preview hooks (`__EGPST_PREVIEW__`, `__EGPST_CLOCK__`) are ignored on the portal.

### Structure

```
src\
  core\time.js         timezone frame, work day (05:00 rollover), formatting
  core\parse.js        Attendance Record rows -> work days, punches, notes, Actual hours
  core\calc.js         punches -> sessions -> summary, check-in limit note
  core\portal.js       Timeline profile card text -> Actual / Active / Last Check In/Out / Shift Time
  core\history.js      week, period summary, calendar, filters, week groups, CSV
  app\store.js         settings and caches (localStorage, egpst.*)
  app\state.js         shared runtime state
  app\reminder.js      end-of-shift reminder, toast, chime
  ui\styles.css        tokens, 12 themes, accents, animations (Shadow DOM only)
  ui\dom.js            helpers, escaping, themes, icons, morph()
  ui\root.js           <egpst-root>, card, drag, tabs, settings events
  ui\dock.js           minimized dock
  ui\today.js          Today tab
  ui\panel-history.js  History tab and chart
  ui\settings.js       Settings tab
  main.js              EGPST.start(), read-only page watching, 1 s tick
scripts\build.mjs      modules -> one ASCII-only IIFE (and the dev preview)
scripts\check.mjs      safety and size checks
test\                  node:test, fixtures in the live table's shape
dev\                   preview template and generated preview.html
dist\                  egp-shift-tracker.user.js (the module)
```

## Calculation rules

| Rule | Behaviour |
|---|---|
| Columns | Date = cell 1 (`MM/DD/YYYY`), Time = cell 3, Check In/Out = cell 4, Actual hour(s) = cell 5 (In row) |
| Timezone | `Asia/Karachi` by default, whatever timezone the browser uses. Can be changed in Settings. |
| Work day | Punches before 05:00 belong to the previous day's shift (night shift) |
| Session | In → Out. An Out without an In, and a second In without an Out, are ignored. Today's open session runs until now. An open session on an earlier day is a missing check-out. |
| Long gap | A gap longer than 6 hours starts a new shift; earlier sessions are excluded and a note is shown |
| Shift length | From Settings, 8h by default |
| Check-in limit | Settings "Auto": the portal's "Shift Time"; otherwise a fixed time; 4:00 PM if neither is available |
| Approved rows | A dated row with fewer than 5 cells (Alternate Saturday, Short Leave) becomes a note. A short leave does not change the hours by itself. |
| Total row | Skipped; shown in History as "Portal total" |
| History hours | The portal's Actual hour(s); calculated from punches when missing (`*`). Totals and averages use completed days only. |
| Actual Time | Worked time from the punches, or the portal's "Actual Time" with a live tick while "Last Check Out: -" |
| Active Time | The portal's "Active Time" from the Employee Active Time app, as last read on Timeline today |
| WFH | `set-purple` class on the row (not yet verified on the live portal) |

All values are estimates; the official record is the portal's Actual hour(s).

## Known limitations

- On other pages the card uses the last Attendance Record read (or the Timeline values). After a punch, open Attendance Record or Timeline once to refresh the data.
- Active Time is only as recent as the last Timeline visit; the card shows when it was read.
- The WFH `set-purple` class has not been seen on the live portal yet.
- If the portal's HTML changes (table columns, profile card labels), the parser needs an update; the test fixtures follow the live shape for this reason.
- The card is a floating layer and covers the part of the page under it. Drag it, use Compact, or minimize it.
