/* Fits: The Rule. One of four rules is true. Clues arrive one at a time, marked Fits or Doesn't fit.
   Lock in the rule using as few clues as possible. A wrong lock-in costs a clue. */
(() => {
  'use strict';
  const P = window.RULE_PUZZLES;
  const $ = s => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const testing = q.has('day');                                  // ?day=N previews puzzle N without saving real progress
  const today = () => { const n = new Date(); return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 1)) / 864e5); };
  const day = testing ? +q.get('day') : today();
  const pz = P[((day % P.length) + P.length) % P.length];
  const N = pz.clues.length;

  const KEY = 'fitsrule1' + (testing ? '-test-' + day : '');
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  let st = load(KEY, null);
  if (!st || st.day !== day) st = { day, seen: 1, wrong: [], crossed: [], picked: null, done: false, won: false };
  const keep = () => save(KEY, st);

  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let toastTimer;
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900); };

  function render() {
    const dt = new Date(Date.UTC(2026, 10, 1) + day * 864e5);
    $('#day-label').textContent = 'Puzzle ' + (day + 1) + ' · ' + dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    $('#theme').innerHTML = '<span class="chip">' + pz.icon + ' ' + esc(pz.theme) + ': ' + esc(pz.title) + '</span>';

    $('#clues').innerHTML = pz.clues.slice(0, st.done ? N : st.seen).map((c, i) =>
      '<li class="clue ' + (c.fits ? 'fits' : 'nofit') + (i >= st.seen ? ' unseen' : '') + '"><span class="n">' + (i + 1) + '</span><span class="name">' + esc(c.name) +
      (st.done && c.note ? '<span class="fact">' + esc(c.note) + '</span>' : '') + '</span><span class="tag">' + (c.fits ? 'Fits' : "Doesn't fit") + '</span></li>'
    ).join('');
    const left = N - st.seen;
    $('#more').textContent = st.done ? '' : left ? left + ' more clue' + (left === 1 ? '' : 's') + ' available' : 'No clues left. Pick a rule.';

    $('#rules').innerHTML = pz.rules.map((r, i) => {
      const cls = st.done ? (i === pz.answer ? 'right' : st.wrong.includes(i) ? 'wrong' : 'crossed')
        : st.wrong.includes(i) ? 'wrong' : (st.crossed.includes(i) ? 'crossed' : '') + (st.picked === i ? ' picked' : '');
      const lockedOut = st.done || st.wrong.includes(i);
      return '<li class="rule ' + cls + '"><button class="pick" data-i="' + i + '"' + (lockedOut ? ' disabled' : '') + '><span class="rt">' + esc(r.text) + '</span>' +
        (st.done && r.out ? '<span class="out">' + esc(r.out) + '</span>' : '') + '</button>' +
        (lockedOut ? '' : '<button class="x" data-x="' + i + '" aria-label="Cross out">✕</button>') + '</li>';
    }).join('');

    $('#actions').hidden = st.done;
    $('#pick-title').textContent = st.done ? 'The rule' : 'Which rule is it?';
    $('#btn-next').disabled = st.seen >= N;
    $('#btn-next').textContent = st.seen >= N ? 'No more clues' : 'Next clue';
    $('#btn-lock').disabled = st.picked === null;

    const res = $('#result');
    res.hidden = !st.done;
    if (st.done) {
      res.innerHTML = '<h2>' + (st.won ? (st.seen === 1 ? 'Solved on the first clue!' : 'Solved on clue ' + st.seen + ' of ' + N) : 'Not this time') + '</h2>' +
        '<p class="why">' + esc(pz.rules[pz.answer].text) + '</p>' +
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
    const squares = pz.clues.slice(0, st.seen).map(c => c.fits ? '🟩' : '🟥').join('') + '⬜'.repeat(N - st.seen);
    return 'Fits: The Rule #' + (day + 1) + ' ' + pz.icon + '\n' + squares + ' ' + (st.won ? '✅' : '❌') +
      '\n' + (st.won ? 'Solved on clue ' + st.seen + ' of ' + N : 'Not solved') + (st.wrong.length ? ', ' + st.wrong.length + ' wrong' : '') + '\nhttps://playfits.app';
  }
  async function share() {
    const text = shareText();
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch (e) { toast('Could not copy'); }
  }

  $('#rules').addEventListener('click', e => {
    if (st.done) return;
    const p = e.target.closest('[data-i]'), x = e.target.closest('[data-x]');
    if (x) {
      const i = +x.dataset.x;
      st.crossed = st.crossed.includes(i) ? st.crossed.filter(j => j !== i) : [...st.crossed, i];
      if (st.picked === i) st.picked = null;
    } else if (p) {
      const i = +p.dataset.i;
      st.picked = st.picked === i ? null : i;
      st.crossed = st.crossed.filter(j => j !== i);
    } else return;
    keep(); render();
  });

  $('#btn-next').onclick = () => {
    if (st.done || st.seen >= N) return;
    st.seen++; keep(); render();
  };

  $('#btn-lock').onclick = () => {
    if (st.done || st.picked === null) return;
    const i = st.picked;
    st.picked = null;
    if (i === pz.answer) { st.done = true; st.won = true; }
    else {
      st.wrong.push(i);
      if (st.seen < N) { st.seen++; toast('Not the rule. That cost you a clue.'); }
      else { st.done = true; toast('Not the rule.'); }
    }
    keep(); render();
  };

  $('#btn-help').onclick = () => $('#dlg-help').showModal();
  $('#help-close').onclick = () => $('#dlg-help').close();
  if (!load('fitsrule1-seen', false)) { save('fitsrule1-seen', true); $('#dlg-help').showModal(); }

  render();
})();
