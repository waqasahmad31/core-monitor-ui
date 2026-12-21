// Safety and budget check for the built userscript.
//   node scripts/check.mjs   (exit code 1 on any failure)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(ROOT, 'dist', 'egp-shift-tracker.user.js');
const src = readFileSync(file, 'utf8');
const body = src.slice(src.indexOf('(function () {'));
const BUDGET_KB = 140;  // unminified; no minifier, so the file stays readable before you paste it

const rules = [
  ['no network: fetch()', /\bfetch\s*\(/],
  ['no network: XMLHttpRequest', /XMLHttpRequest/],
  ['no network: WebSocket', /\bWebSocket\b/],
  ['no network: sendBeacon', /sendBeacon/],
  ['no remote scripts: importScripts', /importScripts/],
  ['no dynamic code: eval()', /\beval\s*\(/],
  ['no dynamic code: new Function()', /new\s+Function\s*\(/],
  ['no dynamic code: string setTimeout', /setTimeout\s*\(\s*['"`]/],
  ['no login token: sessionStorage', /sessionStorage/],
  ['no login token: authToken', /authToken/i],
  ['no cookies', /document\.cookie/],
  ['no external URLs in code', /https?:\/\/(?!globalportal\.mtbc\.com)[a-z0-9.-]+\.[a-z]{2,}/i]
];

let failed = 0;
for (const [name, re] of rules) {
  const hit = body.match(re);
  if (hit) { failed++; console.log('FAIL  ' + name + '  (found: ' + JSON.stringify(hit[0]) + ')'); }
  else console.log('ok    ' + name);
}
const nonAscii = src.match(/[^\x00-\x7f]/);
console.log((nonAscii ? 'FAIL  ' : 'ok    ') + 'ASCII only (safe to copy with any PowerShell encoding)' + (nonAscii ? '  (found: ' + JSON.stringify(nonAscii[0]) + ')' : '')); if (nonAscii) failed++;
const header = /^\/\/ ==UserScript==[\s\S]*?@match\s+https:\/\/globalportal\.mtbc\.com\/\*[\s\S]*?\/\/ ==\/UserScript==/.test(src);
console.log((header ? 'ok    ' : 'FAIL  ') + 'userscript header with @match for the portal only'); if (!header) failed++;
const kb = Buffer.byteLength(src) / 1024;
console.log((kb <= BUDGET_KB ? 'ok    ' : 'FAIL  ') + 'size ' + kb.toFixed(1) + ' KB (budget ' + BUDGET_KB + ' KB)'); if (kb > BUDGET_KB) failed++;
try { new (Object.getPrototypeOf(function () {}).constructor)(body); console.log('ok    bundle parses'); }
catch (e) { failed++; console.log('FAIL  bundle does not parse: ' + e.message); }

if (failed) { console.log('\n' + failed + ' check(s) failed'); process.exit(1); }
console.log('\nAll checks passed');
