/* Fits, word edition. One puzzle a day: a word that fits, a word that doesn't, and six guesses to find the one other
   word that fits. Each wrong guess unlocks a hint about the answer we had in mind.
   Easy and Hard share the board. Easy asks for the obvious word, Hard for the less obvious one. */
(() => {
  'use strict';
  const P = window.FITS_PUZZLES, MAX = 6;
  const $ = s => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const testing = q.has('day');                                  // ?day=N previews puzzle N without touching real stats

  const today = () => { const n = new Date(); return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 1)) / 864e5); };
  const day = testing ? +q.get('day') : today();
  const [fits, nofit, words, sentence] = P[((day % P.length) + P.length) % P.length];   // words[0] easy, words[1] hard, then near words

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const PREFIX = 'fitsw1' + (testing ? '-test' : '');
  const valid = m => m === 'easy' || m === 'hard';

  let mode = valid(q.get('mode')) ? q.get('mode') : load('fitsw1-mode', null);   // chosen on first open
  let key, answer, near, st;
  function setup(m) {
    mode = m;
    key = PREFIX + '-' + m;
    answer = m === 'hard' ? words[1] : words[0];
    near = words.filter(w => w !== answer);                      // same meaning, not the word: shown amber
    st = load(key, null);
    if (!st || st.day !== day) st = { day, guesses: [] };
  }
  const chosen = valid(mode);                                    // false on the very first open
  setup(chosen ? mode : 'easy');
  const stats = () => load(key + '-stats', { played: 0, wins: 0, streak: 0, best: 0, lastWin: -9, dist: [0, 0, 0, 0, 0, 0] });
  const modeName = () => (mode === 'hard' ? 'Hard' : 'Easy');

  const won = () => st.guesses.includes(answer);
  const done = () => won() || st.guesses.length >= MAX;
  const wrongCount = () => st.guesses.filter(g => g !== answer).length;

  /* the ladder: a rung opens once this many wrong guesses have been made */
  const vowels = () => answer.replace(/[^aeiou]/g, '').length;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const RUNGS = [
    { after: 2, title: 'Hint 1', text: () => 'Our answer has <em>' + plural(vowels(), 'vowel') + '</em>.' },
    { after: 3, title: 'Hint 2', text: () => 'It has <em>' + answer.length + ' letters</em>: ' + plural(vowels(), 'vowel') + ' and ' + plural(answer.length - vowels(), 'consonant') + '.' },
    { after: 4, title: 'Hint 3', text: () => '“' + sentence.replace(new RegExp('\\b(' + fits + '\\w*)', 'i'), '<em>$1</em>') + '”' },
    { after: 5, title: 'Hint 4', text: () => 'It starts with <em>' + answer[0].toUpperCase() + '</em>.' },
  ];

  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let toastTimer;
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800); };

  function render(justUnlocked) {
    $('#w-fits').textContent = fits;
    $('#w-no').textContent = nofit;
    const dt = new Date(Date.UTC(2026, 10, 1) + day * 864e5);
    $('#day-label').textContent = 'Puzzle ' + (day + 1) + ' · ' + dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) + ' · ' + modeName();

    const over = done();
    $('#slots').innerHTML = st.guesses.map(g => {
      const k = g === answer ? 'right' : near.includes(g) ? 'near' : 'wrong';
      return '<li class="slot ' + k + '">' + esc(g) + '<span class="mark">' + (k === 'right' ? '✓' : k === 'near' ? 'Fits' : '✕') + '</span></li>';
    }).join('');

    $('#guess-form').hidden = over;
    $('#ask').hidden = over;
    $('#ask').textContent = 'Guess ' + (st.guesses.length + 1) + ' of ' + MAX + ' · which word fits too?';
    const wrong = wrongCount();
    const shown = RUNGS.filter(r => wrong >= r.after);
    const next = over ? null : RUNGS.find(r => wrong < r.after);
    $('#ladder').innerHTML = shown.map(r =>
      '<div class="rung open' + (justUnlocked && wrong === r.after ? ' fresh' : '') + '"><span class="when">' + r.title + '</span><span class="what">' + r.text() + '</span></div>'
    ).join('') + (next ? '<div class="rung locked"><span class="when">' + next.title + '</span><span class="what">Unlocks after guess ' + next.after + '</span></div>' : '');

    const res = $('#result');
    res.hidden = !over;
    if (over) {
      const n = st.guesses.length, ok = won();
      const others = st.guesses.filter(g => near.includes(g));
      res.innerHTML =
        '<h2>' + (ok ? (n === 1 ? 'First guess!' : 'Got it in ' + n) : 'Not this time') + '</h2>' +
        '<div class="answer">' + esc(answer) + '</div>' +
        '<p class="why"><strong>' + esc(fits) + '</strong> can mean <strong>' + esc(nofit) + '</strong> or <strong>' + esc(answer) + '</strong>. Today it meant ' + esc(answer) + '.</p>' +
        (others.length ? '<p class="also">Close, but not the word: ' + others.map(esc).join(', ') + '</p>' : '') +
        '<button class="go wide" id="btn-share">Share</button>' +
        '<p class="next" id="next"></p>';
      $('#btn-share').onclick = share;
      tick();
    }
    if (!over) $('#note').textContent = '';
  }

  function tick() {
    const el = $('#next'); if (!el) return;
    const n = new Date(), mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    const m = Math.max(0, Math.floor((mid - n) / 60000));
    el.textContent = 'Next puzzle in ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  }
  setInterval(tick, 30000);

  function shareText() {
    const squares = st.guesses.map(g => g === answer ? '🟩' : near.includes(g) ? '🟨' : '🟥').join('');
    return 'Fits #' + (day + 1) + ' ' + modeName() + ' ' + (won() ? st.guesses.length : 'X') + '/' + MAX + '\n' + squares + '\nhttps://playfits.app';
  }
  async function share() {
    const text = shareText();
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch (e) { toast('Could not copy'); }
  }

  function finish() {
    if (testing) return;
    const s = stats(), ok = won();
    s.played++;
    if (ok) { s.wins++; s.streak = s.lastWin === day - 1 ? s.streak + 1 : 1; s.lastWin = day; s.best = Math.max(s.best, s.streak); s.dist[st.guesses.length - 1]++; }
    else s.streak = 0;
    save(key + '-stats', s);
  }

  $('#guess-form').addEventListener('submit', e => {
    e.preventDefault();
    if (done()) return;
    const input = $('#guess'), g = input.value.trim().toLowerCase().replace(/[^a-z]/g, '');
    const note = m => { $('#note').textContent = m; };
    if (g.length < 2) return note('Type a word first.');
    if (g === fits || g === nofit) return note('That one is already on the board.');
    if (st.guesses.includes(g)) return note('You already tried that.');
    st.guesses.push(g);
    save(key, st);
    input.value = '';
    note('');
    if (done()) finish();
    render(true);
    if (!done()) input.focus();
  });

  /* dialogs */
  const dlg = (open, dialog, close) => { $(open).onclick = () => { if (open === '#btn-stats') drawStats(); $(dialog).showModal(); }; $(close).onclick = () => $(dialog).close(); };
  dlg('#btn-help', '#dlg-help', '#help-close');
  dlg('#btn-stats', '#dlg-stats', '#stats-close');
  function drawStats() {
    const s = stats(), max = Math.max(1, ...s.dist);
    $('#mode-easy').setAttribute('aria-pressed', mode !== 'hard');
    $('#mode-hard').setAttribute('aria-pressed', mode === 'hard');
    $('#stats-grid').innerHTML = [[s.played, 'Played'], [s.played ? Math.round(100 * s.wins / s.played) : 0, 'Win %'], [s.streak, 'Streak'], [s.best, 'Best']].map(x => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('');
    $('#stats-dist').innerHTML = s.dist.map((n, i) => '<div>' + (i + 1) + '<i class="' + (done() && won() && st.guesses.length === i + 1 ? 'hit' : '') + '" style="width:' + Math.max(8, 100 * n / max) + '%">' + n + '</i></div>').join('');
  }
  const switchTo = m => { if (m === mode) return; setup(m); save('fitsw1-mode', m); render(false); drawStats(); };
  $('#mode-easy').onclick = () => switchTo('easy');
  $('#mode-hard').onclick = () => switchTo('hard');

  /* first open: choose Hard or Easy, then show how to play */
  const dm = $('#dlg-mode');
  dm.addEventListener('cancel', e => e.preventDefault());       // the choice cannot be skipped
  const pick = m => { setup(m); save('fitsw1-mode', m); dm.close(); render(false); if (!load('fitsw1-seen', false)) { save('fitsw1-seen', true); $('#dlg-help').showModal(); } };
  $('#pick-hard').onclick = () => pick('hard');
  $('#pick-easy').onclick = () => pick('easy');

  render(false);
  if (!chosen) dm.showModal();
})();
