/* Writes the answer pages for past chains: answers/index.html, answers/N.html (N = puzzle number), and sitemap.xml.
   A chain gets a page once its day has ended everywhere in the world (two days after its date, in UTC), so no page
   gives away a puzzle someone could still be playing. Run daily: node tools/answers.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), dir = path.join(root, 'answers');
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'puzzles.js'), 'utf8'), ctx);
const CHAINS = ctx.window.PIVOT_CHAINS;
const EPOCH = Date.UTC(2026, 11, 11), DAY = 864e5;
/* Which days get a page. Safe means the answer can't be today's (or a coming) puzzle for anyone:
   - the day has ended in every time zone: its date is at least 2 days before today's UTC date (UTC+14 is one day ahead);
   - its chain is not coming back soon: the game reuses chain d % CHAINS.length, so a page is taken down
     HOLD days before the day its chain is played again, and that day's page then shows instead. */
const HOLD = 60;
function pageDays(now, L) {
  const utc = Math.floor((now - EPOCH) / DAY), out = [];
  for (let d = 0; d <= utc - 2; d++) {
    const nextUse = d + L * Math.ceil((utc - 1 - d) / L || 1);   // first later day (from yesterday on) that plays this chain
    if (nextUse - utc > HOLD) out.push(d);
  }
  return out;
}
module.exports = { pageDays, EPOCH, DAY, HOLD };
if (require.main !== module) return;
const days = pageDays(Date.now(), CHAINS.length);
const last = days.length ? days[days.length - 1] : -1;
const shown = new Set(days);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dateOf = d => new Date(EPOCH + d * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const chainOf = d => { const c = CHAINS[d % CHAINS.length]; return { start: c[0], words: c.slice(1) }; };

const head = (title, desc, canon) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="https://playfits.app/answers/${canon}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5785870881254475" crossorigin="anonymous"></script>
<link rel="stylesheet" href="../style.css?v=44">
<style>html, body { height: auto; overscroll-behavior: auto; }</style>
</head>
<body>
<div class="page answers">
  <p><a href="../Pivot/">&lsaquo; Play today&rsquo;s chain</a> &middot; <a href="./">All past answers</a> &middot; <a href="../guide.html">How to play</a></p>
`;
const foot = `  <p class="small"><a href="../privacy.html">Privacy</a></p>
</div>
</body>
</html>
`;

fs.mkdirSync(dir, { recursive: true });
/* reveal.js: one word at a time (each needs the one before), and a play-again offer for chains already played here */
fs.writeFileSync(path.join(dir, 'reveal.js'), `(function () {
  var board = document.getElementById('board'); if (!board) return;
  board.className += ' js';
  var links = board.querySelectorAll('li[data-i]');
  function draw() {
    var next = -1;
    for (var i = 0; i < links.length; i++) {
      var li = links[i], shown = li.classList.contains('shown');
      li.querySelector('.word').className = 'word ' + (shown ? 'found' : 'hidden' + (next < 0 ? ' active' : ''));
      li.querySelector('.pills').hidden = shown || next >= 0;
      if (!shown && next < 0) next = i;
    }
    document.getElementById('full').hidden = next >= 0;
  }
  board.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-do]'); if (!b) return;
    var li = b.closest('li');
    if (b.getAttribute('data-do') === 'hint') { li.querySelector('.hint-text').hidden = false; b.hidden = true; }
    else { li.classList.add('shown'); li.querySelector('.hint-text').hidden = true; }
    draw();
  });
  draw();
  var box = document.getElementById('play-box'); if (!box) return;
  var d = box.getAttribute('data-day'), g = null;
  try {
    ['hard', 'easy'].forEach(function (m) { var s = JSON.parse(localStorage.getItem('pivot1-' + m + '-' + d) || 'null'); if (!g && s && s.done && !s.quit) g = s; });
  } catch (e) { return; }
  if (!g) return;
  document.getElementById('play-text').textContent = (g.won ? 'You solved this one' : 'You played this one') + '. Fancy another go? A replay starts fresh and won’t change your record.';
  var a = document.getElementById('play-link'); a.textContent = 'Play it again'; a.href = '../Pivot/?preview=' + d;
})();
`);
for (const f of fs.readdirSync(dir)) if (/^\d+\.html$/.test(f)) fs.rmSync(path.join(dir, f));   // rebuilt below
for (const d of days) {
  const n = d + 1, { start, words } = chainOf(d), all = [start, ...words.map(w => w[0])];
  const clues = words.map((w, i) => `    <li>Word ${i + 2} (${w[0].length} letters): ${esc(w[3])}</li>`).join('\n');
  const tiles = words.map((w, i) => `    <li class="link" data-i="${i}">
      <div class="word hidden"><span class="letters" aria-label="${w[0].length} letters">${'<i></i>'.repeat(w[0].length)}</span><span class="ans">${esc(w[0])}</span></div>
      <p class="hint-text" hidden>Hint: ${esc(w[3])}</p>
      <p class="why ans">${esc(all[i])} &rsaquo; ${esc(w[0])}: ${esc(w[2])}.</p>
      <p class="pills"><button class="hint-btn" data-do="hint">Hint</button> <button class="hint-btn" data-do="show">Show word</button></p>
    </li>`).join('\n');
  const nav = `  <p class="nav"><span>${shown.has(d - 1) ? `<a href="${n - 1}.html">&lsaquo; Pivot #${n - 1}</a>` : ''}</span><span>${shown.has(d + 1) ? `<a href="${n + 1}.html">Pivot #${n + 1} &rsaquo;</a>` : ''}</span></p>\n`;
  fs.writeFileSync(path.join(dir, n + '.html'), head(`Pivot #${n} answer, ${dateOf(d)} | Pivot daily word chain`,
    `Clues and answer for Pivot #${n}, the daily word chain for ${dateOf(d)}, starting from ${start}. Play it first, then reveal one word at a time.`, n + '.html') +
`  <h1>Pivot #${n} answer</h1>
  <p class="small">${dateOf(d)}</p>
    <div class="play-box" id="play-box" data-day="${d}">
    <p id="play-text">Haven&rsquo;t played it yet? Try it before you look.</p>
    <p><a class="play-cta" id="play-link" href="../Pivot/?day=${d}">Play Pivot #${n}</a></p>
  </div>
  <h2>The chain</h2>
  <p>Stuck? Take a hint, or show one word at a time.</p>
  <ol class="chain board" id="board">
    <li class="link"><div class="word known">${esc(start)}</div></li>
${tiles}
  </ol>
  <p class="small center" id="full" hidden>${all.map(esc).join(' &rsaquo; ')}</p>
${nav}  <script src="reveal.js"></script>
${foot}`);
}

const rows = [];
for (const d of days.slice().reverse()) rows.push(`    <li><a href="${d + 1}.html">Pivot #${d + 1}</a> &middot; ${dateOf(d)} &middot; starts with ${esc(chainOf(d).start)}</li>`);
fs.writeFileSync(path.join(dir, 'index.html'), head('Pivot answers: every past daily word chain', 'Answers, clues and explanations for every past Pivot daily word chain.', '') +
`  <h1>Past Pivot answers</h1>
  <p>Every past Pivot chain, with clues, the answer and how each link works. A chain appears here two days after its date, once it has finished everywhere in the world. Today&rsquo;s chain is never here.</p>
  <ul class="list">
${rows.join('\n')}
  </ul>
${foot}`);

const urls = ['', 'Pivot/', 'TokenRush/', 'guide.html', 'answers/', ...days.map(d => `answers/${d + 1}.html`), 'privacy.html'];
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>https://playfits.app/${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log('answer pages: ' + days.length + (days.length ? ' (Pivot #' + (days[0] + 1) + ' to #' + (last + 1) + ')' : ''));
