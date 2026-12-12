/* Store screenshots for Pivot. Output: store/out/ (git-ignored).
     Play phone (1080x1920) and feature graphic:  node store/shots.js
     iPhone 6.9-inch (1320x2868):                 IOS=1 node store/shots.js
     iPad 13-inch (2064x2752):                    IPAD=1 node store/shots.js
     iPhone 6.3-inch (1206x2622), the size the App Store listing uses: IOS=63 node store/shots.js
   Needs Playwright (borrowed from ../CityRunner2/node_modules, read only). Analytics and ad requests are blocked,
   and every shot starts from fresh storage. */
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(path.join(__dirname, '..', '..', 'CityRunner2', 'node_modules', 'playwright'));
const IOS = !!process.env.IOS, IPAD = !!process.env.IPAD;
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.webmanifest': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
const VIEW = IPAD ? { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2 }
  : process.env.IOS === '63' ? { viewport: { width: 402, height: 874 }, deviceScaleFactor: 3 }
  : IOS ? { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 }
  : { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 };
const prefix = IPAD ? 'ipad-' : process.env.IOS === '63' ? 'ios63-' : IOS ? 'ios-' : 'play-';

(async () => {
  await new Promise(ok => server.listen(8123, ok));
  const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:\\Users\\dzink\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe' });
  /* page(date, mode, db): a fresh page on that day, difficulty already chosen and help already seen */
  async function page(date, mode, db) {
    const ctx = await b.newContext(Object.assign({ isMobile: true, hasTouch: true, colorScheme: 'light' }, VIEW));
    await ctx.route(/posthog|googlesyndication|doubleclick/, r => r.abort());
    await ctx.clock.setFixedTime(new Date(date + 'T12:00:00'));
    const p = await ctx.newPage();
    await p.addInitScript(([mode, db]) => {
      localStorage.setItem('pivot1-mode', JSON.stringify(mode));
      localStorage.setItem('pivot1-seen', 'true');
      localStorage.setItem('pivot1-db', JSON.stringify(db));
    }, [mode, db || { rated: { stars: 5, day: 0 } }]);   // rated: no rating prompt over the shots
    await p.goto('http://localhost:8123/');
    await p.waitForTimeout(800);
    p.guess = async w => { await p.fill('#guess', w); await p.click('#guess-form button[type=submit]'); await p.waitForTimeout(350); };
    p.shot = n => p.screenshot({ path: path.join(out, prefix + n + '.png') });
    return p;
  }
  const streaky = { stats: { played: 23, won: 21, streak: 9, best: 12, lastWon: 0, lastPlayed: 0 }, firstDay: -30, rated: { stars: 5, day: 0 }, rateAsked: 0 };

  /* 1 Hard, at the start: Water and three rows of letter slots */
  let p = await page('2026-12-11', 'hard');
  await p.shot('1-hard-start');
  /* 2 Hard, mid-game: Plant found, a miss, and the hint for the next word opened */
  await p.guess('plant'); await p.guess('machine');
  await p.click('[data-hint]'); await p.waitForTimeout(300);
  await p.locator('#guess').blur();
  await p.shot('2-hard-hint');
  /* 4 solved: every link explained */
  await p.guess('factory'); await p.guess('products'); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('#result').scrollIntoView({ block: 'end' })); await p.waitForTimeout(200);
  await p.shot('4-solved');
  await p.context().close();

  /* 3 Easy: both ends shown (puzzle 4, Space > ? > ? > Rating), one word found */
  p = await page('2026-12-14', 'easy');
  await p.guess('stars'); await p.locator('#guess').blur();
  await p.shot('3-easy');
  await p.context().close();

  /* 5 how to play */
  p = await page('2026-12-12', 'hard');
  await p.click('#btn-help'); await p.waitForTimeout(400);
  await p.shot('5-how-to-play');
  await p.context().close();

  /* 6 stats with a streak, over a solved puzzle */
  p = await page('2026-12-11', 'hard', streaky);
  for (const w of ['plant', 'factory', 'products']) await p.guess(w);
  await p.waitForTimeout(800);
  await p.click('#btn-stats'); await p.waitForTimeout(400);
  await p.shot('6-stats');
  await p.context().close();

  if (!IOS && !IPAD) {
    /* Play feature graphic 1024x500 */
    const fp = await (await b.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 })).newPage();
    const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(out, f)).toString('base64');
    const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'icons', 'icon-512.png')).toString('base64');
    await fp.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:1024px;height:500px;background:linear-gradient(135deg,#5b3df5,#3a22b8);font-family:system-ui,Segoe UI,sans-serif;color:#fff;position:relative;overflow:hidden}
    .t{position:absolute;left:64px;top:84px;width:540px}.ic{width:96px;height:96px;border-radius:22px;display:block;margin-bottom:22px}
    h1{font-size:92px;line-height:1;font-weight:900}h1 i{color:#c9bcff;font-style:normal}p{font-size:32px;line-height:1.25;margin-top:20px;font-weight:600}
    .ph{position:absolute;width:250px;height:445px;border-radius:26px;border:6px solid #1a1040;overflow:hidden;background:#f6f1e7;box-shadow:0 14px 40px #0006}
    .ph img{width:100%;display:block}.a{left:640px;top:70px;transform:rotate(6deg)}.b{left:820px;top:-6px;transform:rotate(-5deg)}</style>
    <div class=t><img class=ic src="${icon}"><h1>Pivot<i>.</i></h1><p>Four words, one chain.<br>Find the missing links.</p></div>
    <div class="ph a"><img src="${img('play-2-hard-hint.png')}"></div><div class="ph b"><img src="${img('play-4-solved.png')}"></div>`);
    await fp.screenshot({ path: path.join(out, 'play-feature-graphic-1024x500.png') });
  }
  await b.close(); server.close();
  console.log('done:', fs.readdirSync(out).filter(f => f.startsWith(prefix) || f.startsWith('play-feature')).join(', '));
})();
