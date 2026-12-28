/* Checks that an answer page can never show the puzzle someone is playing, or one they will play soon.
   Simulates every hour from launch to 2028, in every time zone from UTC-12 to UTC+14 (15-minute steps).
   Run: node tools/answers-test.js (also runs in the daily Action before any page is published). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pageDays, EPOCH, DAY, HOLD } = require('./answers.js');
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'puzzles.js'), 'utf8'), ctx);
const L = ctx.window.PIVOT_CHAINS.length, chain = d => ((d % L) + L) % L;
const H = 36e5, END = Date.UTC(2028, 0, 1);
let checks = 0, fail = 0;
for (let now = EPOCH - 2 * DAY; now < END; now += H) {
  const pages = pageDays(now, L);
  for (let tz = -12 * 60; tz <= 14 * 60; tz += 15) {
    const local = new Date(now + tz * 6e4);                      // the player's wall-clock date
    const today = Math.floor((Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - EPOCH) / DAY);
    for (const d of pages) {
      checks++;
      if (d >= today) { fail++; if (fail < 10) console.log('page for today or later', new Date(now).toISOString(), 'tz', tz / 60, 'page', d, 'today', today); continue; }
      for (let f = today; f < today + HOLD - 1; f++) if (chain(f) === chain(d)) {
        fail++; if (fail < 10) console.log('page shows a coming puzzle', new Date(now).toISOString(), 'tz', tz / 60, 'page', d, 'plays again on', f);
        break;
      }
    }
  }
}
console.log(checks + ' checks, ' + fail + ' failures');
process.exit(fail ? 1 : 0);
