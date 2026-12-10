/* Fits: Pivot. A daily chain of four words, each linked to the next by a common phrase or a second meaning.
   Easy: both ends shown, find the two middle words (5 misses). Hard: only the start shown, with letter slots for
   the other three (8 misses). Every guess is simply right or wrong; the links are explained at the end.
   Hard: guesses go down the chain one word at a time; a guess of the wrong length is an error, not a miss.
   Hints never show by themselves: the player taps Hint on a missing word. The final word has no hint. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const C = window.PIVOT_CHAINS;
  const q = new URLSearchParams(location.search);
  const testing = q.has('day');
  const today = () => { const n = new Date(); return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 1)) / 864e5); };
  const day = testing ? +q.get('day') : today();
  const [start, ...rest] = C[((day % C.length) + C.length) % C.length];
  const words = [[start, [start.toLowerCase()], '', null], ...rest];   // [shown, accepted forms, why, hint]
  const MAX = { easy: 5, hard: 8 };

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const valid = m => m === 'easy' || m === 'hard';
  let mode = valid(q.get('mode')) ? q.get('mode') : load('fitspivot2-mode', null);
  const chosen = valid(mode);
  let key, st, hidden;
  function setup(m) {
    mode = m;
    key = 'fitspivot2-' + m + (testing ? '-test-' + day : '');
    hidden = m === 'hard' ? [1, 2, 3] : [1, 2];
    st = load(key, null);
    if (!st || st.day !== day) st = { day, found: [], log: [], wrong: [], done: false, won: false };
    st.hints = st.hints || [];                                         // words whose hint the player opened
  }
  setup(chosen ? mode : 'easy');
  const keep = () => save(key, st);
  const nextHard = () => hidden.find(i => !st.found.includes(i));     // Hard: the word being guessed now

  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let toastTimer;
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900); };

  function render(fresh) {
    const dt = new Date(Date.UTC(2026, 10, 1) + day * 864e5);
    $('#day-label').textContent = 'Puzzle ' + (day + 1) + ' · ' + dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) + ' · ' + (mode === 'hard' ? 'Hard' : 'Easy');
    $('#mode-easy').setAttribute('aria-pressed', mode === 'easy');
    $('#mode-hard').setAttribute('aria-pressed', mode === 'hard');

    $('#chain').innerHTML = words.map(([shown, , why], i) => {
      let cls, inner;
      if (!hidden.includes(i)) { cls = 'known' + (i === 3 ? ' end' : ''); inner = esc(shown); }
      else if (st.found.includes(i)) { cls = 'found'; inner = esc(shown); }
      else if (st.done) { cls = 'missed'; inner = esc(shown); }
      else if (mode === 'hard') {
        cls = 'hidden' + (i === nextHard() ? ' active' : '');
        inner = '<span class="slots" aria-label="' + shown.length + ' letters">' + '<i></i>'.repeat(shown.length) + '</span>';
      }
      else { cls = 'hidden'; inner = '<span class="q">?</span>'; }
      if (fresh !== i && cls === 'found') cls += '" style="animation:none';
      /* hint: offered on a missing word that has one (Hard: only the word being guessed); shown once opened */
      const hint = words[i][3], open = hint && st.hints.includes(i);
      const offer = hint && !open && !st.done && hidden.includes(i) && !st.found.includes(i) && (mode === 'easy' || i === nextHard());
      const below = st.done && i > 0 ? '<div class="why">' + esc(why) + '</div>'
        : open && !st.found.includes(i) ? '<div class="hint-text">Hint: ' + esc(hint) + '</div>'
        : offer ? '<button class="hint-btn" data-hint="' + i + '">Hint</button>' : '';
      return '<li class="link"><div class="word ' + cls + '">' + inner + '</div>' + below + '</li>';
    }).join('');

    const left = MAX[mode] - st.wrong.length;
    $('#lives').textContent = st.done ? '' : '●'.repeat(left) + '○'.repeat(st.wrong.length) + '  ' + left + ' miss' + (left === 1 ? '' : 'es') + ' left';
    $('#guess-form').hidden = st.done;
    $('#tried').innerHTML = st.done ? '' : st.wrong.map(w => '<li>' + esc(w) + '</li>').join('');

    const res = $('#result');
    res.hidden = !st.done;
    if (st.done) {
      res.innerHTML = '<h2>' + (st.won ? (st.wrong.length ? 'Solved with ' + st.wrong.length + ' miss' + (st.wrong.length === 1 ? '' : 'es') : 'Perfect chain!') : 'Not this time') + '</h2>' +
        '<p class="why">' + words.map(w => esc(w[0])).join(' › ') + '</p>' +
        '<button class="go wide" id="btn-share">Share</button><p class="next" id="next"></p>';
      $('#btn-share').onclick = share;
      tick();
    }
  }

  function tick() {
    const el = $('#next'); if (!el) return;
    const n = new Date(), mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    const m = Math.max(0, Math.floor((mid - n) / 60000));
    el.textContent = 'Next puzzle in ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  }
  setInterval(tick, 30000);

  function shareText() {
    return 'Fits Pivot #' + (day + 1) + ' ' + (mode === 'hard' ? 'Hard' : 'Easy') + ' ' + (st.won ? '✅' : '❌') + '\n' +
      st.log.map(ok => ok ? '🟩' : '🟥').join('') + (st.hints.length ? '  💡' + st.hints.length : '') + '\n' + start + ' › ' + hidden.map(() => '?').join(' › ') + (mode === 'easy' ? ' › ' + words[3][0] : '') + '\nhttps://playfits.app';
  }
  async function share() {
    const text = shareText();
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch (e) { toast('Could not copy'); }
  }

  $('#guess-form').addEventListener('submit', e => {
    e.preventDefault();
    if (st.done) return;
    const input = $('#guess'), g = input.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const note = m => { $('#note').textContent = m; };
    if (!g) return note('Type a word first.');
    const shownIdx = words.findIndex((w, i) => !hidden.includes(i) && w[1].includes(g));
    if (shownIdx >= 0) return note('That one is already on the board.');
    if (st.wrong.includes(g)) return note('You already tried "' + g + '".');
    /* Easy: a guess can fill either gap. Hard: guesses go down the chain, one word at a time. */
    const next = nextHard();
    const hit = mode === 'hard' ? (words[next][1].includes(g) ? next : undefined)
      : hidden.find(i => !st.found.includes(i) && words[i][1].includes(g));
    /* Hard shows the letter slots, so a guess of the wrong length is a slip, not a miss */
    if (hit === undefined && mode === 'hard' && g.length !== words[next][0].length) return note('The next word has ' + words[next][0].length + ' letters.');
    input.value = '';
    note('');
    if (hit !== undefined) {
      st.found.push(hit); st.log.push(true);
      if (hidden.every(i => st.found.includes(i))) { st.done = true; st.won = true; }
    } else {
      st.wrong.push(g); st.log.push(false);
      if (st.wrong.length >= MAX[mode]) st.done = true;
      else note('"' + g + '" is not in the chain.');
    }
    keep();
    render(hit);
    if (!st.done) input.focus();
  });

  $('#chain').addEventListener('click', e => {
    const b = e.target.closest('[data-hint]');
    if (!b || st.done) return;
    const i = +b.dataset.hint;
    if (!st.hints.includes(i)) st.hints.push(i);
    keep(); render();
  });

  const switchTo = m => { if (m === mode) return; setup(m); save('fitspivot2-mode', m); $('#note').textContent = ''; render(); };
  $('#mode-easy').onclick = () => switchTo('easy');
  $('#mode-hard').onclick = () => switchTo('hard');

  $('#btn-help').onclick = () => $('#dlg-help').showModal();
  $('#help-close').onclick = () => $('#dlg-help').close();
  const dm = $('#dlg-mode');
  dm.addEventListener('cancel', e => e.preventDefault());
  const pick = m => { setup(m); save('fitspivot2-mode', m); dm.close(); render(); if (!load('fitspivot2-seen', false)) { save('fitspivot2-seen', true); $('#dlg-help').showModal(); } };
  $('#pick-hard').onclick = () => pick('hard');
  $('#pick-easy').onclick = () => pick('easy');

  render();
  if (!chosen) dm.showModal();
})();
