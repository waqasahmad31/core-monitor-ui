# eGP Shift Tracker

Global Portal (eGP) ke liye personal attendance tool. Har portal page par ek live card dikhata hai: shift ka countdown, leave at, shift track, detail values, aur Attendance Record se poori History. Portal ki koi cheez badalta ya chhupata nahi.

**Version:** 0.9.0 (portal par QA ke baad 1.0.0)

## Kya karta hai

- **Card, bina click ke:** page khulte hi neeche left par, Compact size mein. Header pakar kar kahin bhi khinch sakte hain, aur jagah yaad rehti hai.
- **Today:** countdown, Leave at, progress, shift track (sessions, breaks, overtime), 12 detail values, sessions, breaks, portal ki Actual/Active values aur un se farq. Full size Settings se.
- **Check-in limit:** portal ka "Shift Time" (jaise 4:00 PM) developers ke liye check-in ki aakhri had hai. Check-in se pehle us tak ka countdown, baad mein kitna pehle ya late aaye.
- **History:** is hafte ke 7 din, loaded period ka summary (days worked, total, average, average check-in/out, shift poori hone wale din, short days, notes, WFH, missing check-outs, late check-ins), roz ke ghanton ka chart aur dinon ka table.
- **Reminder:** shift khatam hone se 10 minute pehle browser notification (ya page par message).
- **Settings:** 6 themes, latest check-in, shift length, 12/24 ghante, seconds, reminder, timezone, card size, jagah, minimize, dock size.
- **Minimize:** "–" se card chhota dock ban jata hai (countdown aur Leave at ke saath). Dock par click ya **Alt+Shift+A** se card wapas.

## Kya nahi karta

- Koi network call nahi: GitHub, gist, fonts, images ya WebSocket kuch nahi.
- Login token (`sessionStorage.authToken`), cookies ya koi portal API nahi.
- Portal ke andar koi element add, hide, move ya restyle nahi. Sirf `<body>` ke aakhir mein ek zero-size `<egpst-root>`, jis ke Shadow DOM mein card hai.
- Koi auto-update nahi. Naya version aap khud review karke paste karte hain.

`npm run check` yeh sab build par confirm karta hai.

## Install (User JavaScript and CSS)

1. Edge toolbar mein **User JavaScript and CSS** icon → team member wala `globalportal.mtbc.com/*` rule **disable ya delete** karein, taake dono ek saath na chalein.
2. **Naya rule** banayein. URL pattern:
   ```
   https://globalportal.mtbc.com/*
   ```
3. `dist\egp-shift-tracker.user.js` kholein, poora content copy karke rule ke **JS** tab mein paste karein. CSS tab khali rahe. **Modules / external libraries mein kuch na jorein.**
4. Save karke rule enable karein, phir portal refresh karein.
5. **Attendance Record** page ek dafa kholein: aaj ke punches aur History load ho jati hai. **Timeline** kholne se portal ki Actual/Active values aati hain.

PowerShell se file clipboard par copy karne ke liye:

```powershell
Get-Content -Raw "C:\Users\WAQASAHMAD7\source\repos\CUSTOM_PROJECTS\egp-shift-tracker\dist\egp-shift-tracker.user.js" | Set-Clipboard
```

Expected: koi output nahi; content clipboard par aa jata hai, phir JS tab mein Ctrl+V.

## Update

1. `npm run verify` (tests, build, check).
2. `dist\egp-shift-tracker.user.js` ka naya content rule ke JS tab mein dobara paste karein.
3. `CHANGELOG.md` mein likha hota hai ke kya badla.

Settings aur cache browser mein rehte hain (`egpst.*` keys), update se nahi mitte.

## Development

Node.js 18+ chahiye. Koi npm package install nahi karna (zero dependencies).

```powershell
cd "C:\Users\WAQASAHMAD7\source\repos\CUSTOM_PROJECTS\egp-shift-tracker"
npm run verify
```

Expected: `# pass 25`, `# fail 0`, phir `Built dist/egp-shift-tracker.user.js ...`, aur aakhir mein `All checks passed`.

| Command | Kaam |
|---|---|
| `npm test` | Unit tests (`node --test`) |
| `npm run build` | `dist\egp-shift-tracker.user.js` aur `dev\preview.html` banata hai |
| `npm run check` | No network / eval / token / cookies, header, size budget (80 KB) |
| `npm run verify` | Teeno ek saath |

**Dev preview:** `npm run build` ke baad `dev\preview.html` browser mein kholein. Yeh asal build ko mock portal aur simulated clock par chalata hai (scenarios, clock speed, Attendance/Dashboard, themes). Preview hooks (`__EGPST_PREVIEW__`, `__EGPST_CLOCK__`) portal par ignore hote hain.

### Structure

```
src\
  core\time.js         timezone frame, work day (05:00 rollover), formatting
  core\parse.js        Attendance Record rows -> work days, punches, notes, Actual hours
  core\calc.js         punches -> sessions -> summary, check-in limit note
  core\portal.js       Timeline profile card text -> Actual / Active / Last Check In/Out / Shift Time
  core\history.js      week, period summary, calendar
  app\store.js         settings + caches (localStorage, egpst.*)
  app\state.js         shared runtime state
  app\reminder.js      end-of-shift reminder
  ui\styles.css        tokens + 6 themes (Shadow DOM only)
  ui\dom.js            helpers, escaping
  ui\root.js           <egpst-root>, card, drag, tabs, settings events
  ui\dock.js           minimized dock
  ui\today.js          Today tab
  ui\panel-history.js  History tab + chart
  ui\settings.js       Settings tab
  main.js              boot, read-only page watching, 1 s tick, window.EGPST
scripts\build.mjs      modules -> one IIFE userscript (+ dev preview)
scripts\check.mjs      safety and size checks
test\                  node:test, fixtures in the live table's shape
dev\                   preview template and generated preview.html
dist\                  egp-shift-tracker.user.js (paste this)
```

## Calculation rules

| Rule | Behaviour |
|---|---|
| Columns | Date = cell 1 (`MM/DD/YYYY`), Time = cell 3, Check In/Out = cell 4, Actual hour(s) = cell 5 (In row) |
| Timezone | Default `Asia/Karachi`, chahe browser kisi bhi timezone par ho. Settings se badal sakte hain. |
| Work day | Subah 05:00 se pehle ke punches pichle din ke shift mein (raat ki shift) |
| Session | In → Out. Out baghair In ke, aur doosra In baghair Out ke, ignore. Aaj ka open session "abhi" tak. Pichle din ka open session = missing check-out. |
| Long gap | 6 ghante se lamba gap naya shift shuru karta hai; pehle ke sessions alag aur note dikhaya jata hai |
| Shift length | Settings se, default 8h |
| Check-in limit | Settings "Auto": portal ka "Shift Time"; warna fixed waqt; kuch na mile to 4:00 PM |
| Approved rows | 5 se kam cells wali dated row (Alternate Saturday, Short Leave) note banti hai. Short leave par hisaab khud nahi badalta. |
| Total row | Skip; History mein "Portal total" ki tarah |
| History hours | Portal ka Actual hour(s); na ho to punches se (`*`). Totals aur averages mein sirf mukammal din. |
| Portal values | "Actual Time" + live tick jab "Last Check Out: -". "Active Time" Employee Active Time app ka, jaisa portal dikhata hai. |
| WFH | Row par `set-purple` class (live portal par abhi verify karna hai) |

Har jagah yeh estimate hai; official record portal ka Actual hour(s) hai.

## Known limitations

- Doosre pages par card Attendance Record ke aakhri read (ya Timeline values) se chalta hai. Punch ke baad Attendance ya Timeline ek dafa kholne se data taaza hota hai.
- WFH ki `set-purple` class live portal par abhi tak nahi dekhi gayi.
- Portal ka HTML badla (table columns, profile card labels) to parser ko update karna parega; tests ke fixtures isi liye live shakal mein hain.
- Card ek floating layer hai: jahan rakha ho, us hisse ko dhakta hai. Drag, Compact ya minimize se hata sakte hain.
