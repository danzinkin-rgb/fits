/* Pivot. A daily chain of four words, each linked to the next by a common phrase or a second meaning.
   Easy: both ends shown, find the two middle words (5 misses). Hard: only the start shown, with letter slots for
   the other three (8 misses). Every guess is simply right or wrong; the links are explained at the end.
   Hard: guesses go down the chain; a guess of the wrong length is an error, not a miss; a later word guessed early
   still counts. Hints never show by themselves: the player taps Hint. The final word has a hint in Hard only.
   Easy shows the last word, so once today's Easy board has been seen, Hard stays closed until tomorrow. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const C = window.PIVOT_CHAINS;
  const CFG = Object.assign({ adsenseClient: '', adsenseBannerSlot: '', rewardedAds: false, posthogKey: '', posthogHost: 'https://eu.i.posthog.com' }, window.FITS_CONFIG || {});
  const CAP = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? window.Capacitor : null;
  const STORE = CAP ? { ios: 'https://apps.apple.com/app/id6834337603?action=write-review', android: 'https://play.google.com/store/apps/details?id=uk.co.zinkin.fits' }[CAP.getPlatform()] : null;
  const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const VERSION = '2.0';
  const MAX = { easy: 5, hard: 8 };

  /* ---------- days ----------
     Puzzle 1 is 11 Dec 2026 in the player's own time zone. ?preview=N (0-based) replays a past puzzle, saved apart
     from real play and never counted; on localhost it opens any puzzle, for testing. ?day=N opens a past puzzle as
     Past puzzles does (the answer pages link here). Neither can open today's or a later puzzle on the live site. */
  const EPOCH = Date.UTC(2026, 11, 11);
  const today = () => { const n = new Date(); return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - EPOCH) / 864e5); };
  const q = new URLSearchParams(location.search);
  const num = k => /^\d{1,5}$/.test(q.get(k) || '') ? +q.get(k) : null;
  const devHost = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const askPreview = num('preview'), preview = askPreview !== null && (askPreview < today() || devHost) ? askPreview : null;
  const askDay = num('day');
  const chainFor = d => C[((d % C.length) + C.length) % C.length];
  const dateOf = d => new Date(EPOCH + d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

  /* ---------- storage ---------- */
  const P = 'pivot1-';
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(P + k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const db = Object.assign({ stats: { played: 0, won: 0, streak: 0, best: 0, lastWon: null, lastPlayed: null }, firstDay: null, rated: null, rateAsked: null }, load('db', {}));
  const persist = () => save('db', db);
  const valid = m => m === 'easy' || m === 'hard';

  /* ---------- the game on screen ---------- */
  let day, words, start, mode, key, st, hidden, sfx, past;
  const stateOf = m => { const s = load(m + sfx, null); return s && s.day === day ? s : null; };
  const easySeen = () => load('easyseen' + sfx, null) === day;
  /* Easy shows the last word, so once a player has seen today's Easy board, Hard closes until tomorrow.
     Leaving Hard for Easy closes it too. On a player's first day Easy to Hard is always open, because new
     players start on Easy. */
  const hardLocked = () => {
    const h = stateOf('hard') || {};
    if (h.done && !h.quit) return false;
    if (h.quit) return true;
    return day !== db.firstDay && easySeen();
  };
  const keep = () => save(key, st);
  const nextHard = () => hidden.find(i => !st.found.includes(i));     // Hard: the word being guessed now

  function setup(m) {
    if (m === 'hard' && hardLocked()) m = 'easy';
    mode = m;
    key = m + sfx;
    hidden = m === 'hard' ? [1, 2, 3] : [1, 2];
    st = stateOf(m) || { day, found: [], log: [], wrong: [], done: false, won: false };
    st.hints = st.hints || [];                                         // words whose hint the player opened
    if (m === 'easy') save('easyseen' + sfx, day);
  }
  /* open(d, m): puzzle d (0-based) in mode m */
  function open(d, m) {
    day = d;
    past = preview === null && d < today();
    sfx = preview !== null ? '-preview-' + d : '-' + d;
    start = chainFor(d)[0];
    words = [[start, [start.toLowerCase()], '', null], ...chainFor(d).slice(1)];   // [shown, accepted forms, why, hint]
    setup(m);
    $('#note').textContent = '';
    render();
    Track.send('puzzle_open', gp());
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const note = m => { $('#note').textContent = m; };
  let toastTimer;
  function toast(m) {
    const t = $('#toast'); t.textContent = m; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.remove('show'); }, 2200);
  }

  function render(fresh) {
    $('#day-label').textContent = (past ? 'Past puzzle ' : 'Puzzle ') + (day + 1) + ' · ' + dateOf(day) + ' · ' + (mode === 'hard' ? 'Hard' : 'Easy');
    $('#mode-easy').setAttribute('aria-pressed', mode === 'easy');
    $('#mode-hard').setAttribute('aria-pressed', mode === 'hard');
    $('#back-today').hidden = !past;

    $('#chain').innerHTML = words.map(([shown, , why], i) => {
      let cls, inner;
      if (!hidden.includes(i)) { cls = 'known' + (i === 3 ? ' end' : ''); inner = esc(shown); }
      else if (st.found.includes(i)) { cls = 'found'; inner = esc(shown); }
      else if (st.done) { cls = 'missed'; inner = esc(shown); }
      else if (mode === 'hard') {
        cls = 'hidden' + (i === nextHard() ? ' active' : '');
        inner = '<span class="letters" aria-label="' + shown.length + ' letters">' + '<i></i>'.repeat(shown.length) + '</span>';
      }
      else { cls = 'hidden'; inner = '<span class="q">?</span>'; }
      if (fresh !== i && cls === 'found') cls += '" style="animation:none';
      const hint = words[i][3], opened = hint && st.hints.includes(i);
      const offer = hint && !opened && !st.done && hidden.includes(i) && !st.found.includes(i) && (mode === 'easy' || i === nextHard());
      const below = st.done && i > 0 ? '<div class="why">' + esc(why) + '</div>'
        : opened && !st.found.includes(i) ? '<div class="hint-text">Hint: ' + esc(hint) + '</div>'
        : offer ? '<button class="hint-btn" data-hint="' + i + '">Hint</button>' : '';
      return '<li class="link"><div class="word ' + cls + '">' + inner + '</div>' + below + '</li>';
    }).join('');

    const left = (st.max || MAX[mode]) - st.wrong.length;
    $('#lives').textContent = st.done ? '' : '●'.repeat(left) + '○'.repeat(st.wrong.length) + '  ' + left + ' miss' + (left === 1 ? '' : 'es') + ' left';
    $('#guess-form').hidden = st.done;
    $('#tried').innerHTML = st.done ? '' : st.wrong.map(w => '<li>' + esc(w) + '</li>').join('');

    const res = $('#result');
    res.hidden = !st.done;
    if (st.done) {
      res.innerHTML = '<h2>' + (st.won ? (st.wrong.length ? 'Solved with ' + st.wrong.length + ' miss' + (st.wrong.length === 1 ? '' : 'es') : 'Perfect chain!') : 'Not this time') + '</h2>' +
        '<p class="why">' + words.map(w => esc(w[0])).join(' › ') + '</p>' +
        '<button class="go wide" id="btn-share">Share</button>' +
        (STORE && db.storeRated == null ? '<button class="go wide easy" id="btn-rate">Rate Pivot</button>' : '') +
        '<p class="next" id="next"></p>';
      $('#btn-share').onclick = share;
      if ($('#btn-rate')) $('#btn-rate').onclick = () => rateInStore('result');
      tick();
    }
    Ads.banner(st.done);
  }

  function tick() {
    const el = $('#next'); if (!el) return;
    if (past) { el.textContent = 'Today\'s puzzle is waiting: tap "Back to today".'; return; }
    const n = new Date(), mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1);
    const m = Math.max(0, Math.floor((mid - n) / 60000));
    el.textContent = 'Next puzzle in ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
  }
  setInterval(tick, 30000);

  /* The shared message leads with the puzzle, so someone who has never heard of Pivot can try it from the message alone. */
  function shareText() {
    const hard = mode === 'hard', gaps = hidden.length;
    const which = past || preview !== null ? 'Pivot #' + (day + 1) : "today's Pivot";
    const marks = st.log.map(ok => ok ? '🟩' : '🟥').join('') + (st.hints.length ? ' 💡' + st.hints.length : '');
    const opener = st.won ? 'I solved ' + which + (hard ? ' on Hard' : '') + ' ' + marks + '. Can you?'
      : which.charAt(0).toUpperCase() + which.slice(1) + ' beat me ' + marks + '. Can you do it?';
    const chain = start + ' › ' + hidden.map(() => '?').join(' › ') + (hard ? '' : ' › ' + words[3][0]);
    const ask = hard ? 'Find the next ' + gaps + ' words. Each one links to the word before.'
      : 'Fill the ' + gaps + ' gaps. Each word links to the next.';
    return opener + '\n\n' + chain + '\n' + ask + '\n\nFree daily word puzzle: https://playfits.app/Pivot';
  }
  async function share() {
    const text = shareText();
    Track.send('share', gp());
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.'); } catch (e) { toast('Could not copy'); }
  }

  /* ---------- end of a game ---------- */
  function finish() {
    Track.send('puzzle_end', Object.assign(gp(), { won: st.won, misses: st.wrong.length, hints: st.hints.length, guesses: st.log.length }));
    if (preview === null && !past && db.stats.lastPlayed !== day) {
      const s = db.stats;
      s.played++; s.lastPlayed = day;
      if (st.won) { s.won++; s.streak = s.lastWon === day - 1 ? s.streak + 1 : 1; s.lastWon = day; s.best = Math.max(s.best, s.streak); }
      else s.streak = 0;
      persist();
    }
    render();
  }

  $('#guess-form').addEventListener('submit', e => {
    e.preventDefault();
    if (st.done) return;
    const input = $('#guess'), g = input.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!g) return note('Type a word first.');
    if (words.some((w, i) => !hidden.includes(i) && w[1].includes(g))) return note('That one is already on the board.');
    if (st.wrong.includes(g)) return note('You already tried "' + g + '".');
    if (st.found.some(i => words[i][1].includes(g))) return note('You already found that one.');
    const next = nextHard();
    const hit = hidden.find(i => !st.found.includes(i) && words[i][1].includes(g));
    if (hit === undefined && mode === 'hard' && g.length !== words[next][0].length) return note('The next word has ' + words[next][0].length + ' letters.');
    input.value = '';
    note('');
    if (hit !== undefined) {
      st.found.push(hit); st.log.push(true);
      if (hidden.every(i => st.found.includes(i))) { st.done = true; st.won = true; }
    } else {
      st.wrong.push(g); st.log.push(false);
      if (st.wrong.length >= (st.max || MAX[mode])) st.done = true;
      else note('"' + g + '" is not in the chain.');
    }
    keep();
    Track.send('guess', Object.assign(gp(), { right: hit !== undefined, word: hit === undefined ? null : hit, early: mode === 'hard' && hit !== undefined && hit !== next }));
    if (st.done) { input.blur(); return finish(); }
    render(hit);
    if (mode === 'hard' && hit !== undefined && hit !== next) note('Not the next word, but it is in the chain!');
    input.focus();
  });

  $('#chain').addEventListener('click', e => {
    const b = e.target.closest('[data-hint]');
    if (!b || st.done) return;
    const i = +b.dataset.hint;
    if (!st.hints.includes(i)) st.hints.push(i);
    keep(); render();
    Track.send('hint', Object.assign(gp(), { word: i }));
  });

  /* ---------- Easy and Hard ---------- */
  const switchTo = m => { setup(m); save('mode', m); note(''); render(); Track.send('mode_switch', gp()); };
  $('#mode-hard').onclick = () => {
    if (mode === 'hard') return;
    if (hardLocked()) { save('mode', 'hard'); return toast('Easy showed today\'s last word, so Hard opens again tomorrow.'); }
    switchTo('hard');
  };
  /* Hard to Easy mid-game: ask first. The Hard game ends; found words and hints carry over, and Easy gives fresh
     misses by the middle words still missing: 4 for two, 2 for one. With only the last word left, Easy would show
     it, so the switch ends the game as a loss. */
  const mid = i => i === 1 || i === 2;
  const easyMisses = () => ({ 2: 4, 1: 2, 0: 0 })[[1, 2].filter(i => !st.found.includes(i)).length];
  $('#mode-easy').onclick = () => {
    if (mode === 'easy') return;
    if (st.done) return switchTo('easy');
    const n = easyMisses();
    $('#switch-text').textContent = n
      ? 'Easy shows the last word, so this Hard game ends here and Hard stays closed until tomorrow. Words you\'ve found carry over, and you get ' + n + ' misses in Easy.'
      : 'You only have the last word left, and Easy shows it. Switching now ends this game as a loss.';
    $('#switch-go').textContent = n ? 'Switch to Easy' : 'Give up';
    $('#dlg-switch').showModal();
  };
  $('#switch-stay').onclick = () => $('#dlg-switch').close();
  $('#switch-go').onclick = () => {
    $('#dlg-switch').close();
    const h = st, n = easyMisses();
    if (!stateOf('easy')) {
      save('easy' + sfx, { day, found: h.found.filter(mid), log: h.log.slice(), wrong: h.wrong.slice(),
        max: h.wrong.length + n, hints: h.hints.filter(mid), done: n === 0, won: false });
    }
    h.done = true; h.quit = true; save(key, h);                        // this Hard game is over, and stays closed
    switchTo('easy');
    if (st.done) finish();
  };

  /* ---------- ads ----------
     Website: an AdSense banner in the bar at the foot of the screen, once config.js has a banner slot.
     Apps: an AdMob banner at the foot of the screen, there all through play and hidden only while a dialog is up.
     When the game ends it swaps for a bigger ad (300x250) under the result. Past puzzles in the apps ask to play a
     short ad first. Any failure means no ad, never a blocked game. */
  const adsOn = /^ca-pub-\d+$/.test(CFG.adsenseClient) && !window.Capacitor;
  const amIds = CAP && CFG.admob ? CFG.admob[CAP.getPlatform()] : null;
  const amTest = CFG.admobTest !== false;
  const am = (method, opts) => CAP.nativePromise('AdMob', method, opts || {});
  const amReady = !amIds ? Promise.resolve(false) : (async () => {
    try {
      await am('initialize', { initializeForTesting: amTest });
      let consent;
      try {
        consent = await am('requestConsentInfo');
        if (!consent.canRequestAds && consent.isConsentFormAvailable) consent = await am('showConsentForm');
      } catch (e) { if (!amTest) return false; consent = {}; }
      if (CAP.getPlatform() === 'ios') {
        const t = await am('trackingAuthorizationStatus');
        if (t.status === 'notDetermined') await am('requestTrackingAuthorization');
      }
      return consent.canRequestAds !== false;
    } catch (e) { return false; }
  })();
  let amSize = null, amWant = null, amBusy = false, amHeard = false, amHidden = false, adH = 0, typing = false;
  const SMALL = 'ADAPTIVE_BANNER', BIG = 'MEDIUM_RECTANGLE';
  const Ads = {
    /* big: the game is over, so show the larger ad under the result */
    async banner(big) {
      if (amIds) {
        amWant = big ? BIG : SMALL;
        if (amBusy || amSize === amWant) return;
        amBusy = true;
        try {
          if (!(await amReady)) return;
          if (!amHeard) {
            amHeard = true;
            CAP.addListener('AdMob', 'bannerAdSizeChanged', s => {
              adH = s && s.height ? s.height : 0;
              document.body.style.paddingBottom = adH + 'px';
              document.documentElement.style.setProperty('--ad-h', adH + 'px');
              if (amSize === BIG && st.done) requestAnimationFrame(() => $('#result').scrollIntoView({ block: 'start', behavior: 'smooth' }));
            });
          }
          while (amSize !== amWant) {
            const size = amWant;
            if (amSize) await am('removeBanner').catch(() => {});
            amSize = size; amHidden = false;
            await am('showBanner', { adId: amIds.banner, adSize: size, position: 'BOTTOM_CENTER', margin: 0, isTesting: amTest });
            if (size === BIG) Track.send('ad_shown', Object.assign(gp(), { format: 'result' }));
          }
          Ads.cover();
        } catch (e) { amSize = null; } finally { amBusy = false; }
        return;
      }
      /* Names here avoid 'ad' on purpose: ad blockers hide anything called .has-ad, .ad-bar and the like, and one
         hid the whole page when the body carried has-ad.
      /* Website: a 320 x 50 AdSense banner fixed to the foot of the screen. The bar stays invisible (and the page
         leaves no room for it) until Google has actually put an ad in it, so no empty strip shows before approval
         or when there is no ad. */
      const box = $('#foot-strip'), on = adsOn && !!CFG.adsenseBannerSlot;
      box.hidden = !on;
      document.body.classList.toggle('strip-on', on && box.dataset.filled === 'yes');
      if (!on || box.dataset.filled) return;
      box.dataset.filled = 'wait'; box.classList.add('strip-wait');
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle'; ins.style.cssText = 'display:inline-block;width:320px;height:50px';
      ins.dataset.adClient = CFG.adsenseClient; ins.dataset.adSlot = CFG.adsenseBannerSlot;
      /* Show the strip only when the ad is really there: Google marks it filled, and its frame is visible
         (an ad blocker can hide the frame after Google has filled it). */
      const show = () => {
        const f = ins.querySelector('iframe');
        if (box.dataset.filled === 'yes' || ins.dataset.adStatus !== 'filled' || !f || !f.offsetHeight) return;
        box.dataset.filled = 'yes'; box.classList.remove('strip-wait'); document.body.classList.add('strip-on');
      };
      new MutationObserver(() => { show(); [500, 2000, 5000].forEach(t => setTimeout(show, t)); })
        .observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
      box.append(ins);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* ad blocked */ }
    },
    cover() {
      if (!amSize) return;
      const hide = !!document.querySelector('dialog[open]');
      if (hide === amHidden) return;
      amHidden = hide;
      am(hide ? 'hideBanner' : 'resumeBanner').catch(() => {});
    },
    /* Resolves true when the player may go ahead: ad watched, or no ad available. Closing the ad early gives nothing. */
    rewarded(what) {
      if (!amIds) return Promise.resolve(true);
      return new Promise(resolve => {
        const d = $('#dlg-ad');
        let settled = false; const subs = [];
        const done = ok => { if (settled) return; settled = true; subs.forEach(s => { try { s.remove(); } catch (e) { /* gone */ } }); resolve(ok); };
        $('#ad-what').textContent = 'Watch a short ad to ' + what + '?';
        $('#ad-no').onclick = () => { d.close(); done(false); };
        d.oncancel = () => done(false);
        $('#ad-yes').onclick = async () => {
          d.close();
          if (!(await amReady)) return done(true);
          let earned = false, shown = false;
          const on = (ev, fn) => subs.push(CAP.addListener('AdMob', ev, fn));
          on('onRewardedVideoAdReward', () => { earned = true; });
          on('onRewardedVideoAdShowed', () => { shown = true; });
          on('onRewardedVideoAdDismissed', () => done(earned));
          on('onRewardedVideoAdFailedToLoad', () => done(true));
          on('onRewardedVideoAdFailedToShow', () => done(true));
          setTimeout(() => { if (!shown) done(true); }, 12000);
          try {
            await am('prepareRewardVideoAd', { adId: amIds.rewarded, isTesting: amTest });
            await am('showRewardVideoAd');
          } catch (e) { done(true); }
        };
        d.showModal();
      });
    },
  };
  /* While typing on a phone the keyboard leaves little room: the banner steps aside. */
  if (TOUCH) {
    $('#guess').addEventListener('focus', () => {
      typing = true; document.body.classList.add('typing');
      /* keep the box clear of the app's banner once the keyboard has opened */
      setTimeout(() => {
        if (!typing || !adH) return;
        const r = $('#guess').getBoundingClientRect(), h = window.visualViewport ? visualViewport.height : innerHeight;
        const over = r.bottom - (h - adH - 8);
        if (over > 0) scrollBy(0, over);
      }, 400);
    });
    $('#guess').addEventListener('blur', () => { typing = false; document.body.classList.remove('typing'); });
  }

  /* ---------- play data ----------
     Anonymous events sent to PostHog when config.js has a project key. No account, no cookie, and no identifier
     kept on the device: each visit gets a throwaway id held in memory only. */
  const Track = {
    on: /^phc_\w+$/.test(CFG.posthogKey),
    visit: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'v' + Date.now() + Math.random().toString(36).slice(2),
    send(event, props) {
      if (!this.on) return;
      const body = JSON.stringify({
        api_key: CFG.posthogKey, event, distinct_id: this.visit, timestamp: new Date().toISOString(),
        properties: Object.assign({
          $process_person_profile: false, $lib: 'pivot', game: 'pivot', app_version: VERSION, touch: TOUCH,
          platform: window.Capacitor ? window.Capacitor.getPlatform() : 'web', installed: matchMedia('(display-mode: standalone)').matches,
          games_played: db.stats.played, streak: shownStreak(), days_since_first_play: today() - (db.firstDay == null ? today() : db.firstDay),
        }, props),
      });
      try { fetch(CFG.posthogHost + '/i/v0/e/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {}); } catch (e) { /* offline */ }
    },
  };
  const gp = () => ({ puzzle: day + 1, mode, past, preview: preview !== null, start_word: start });

  /* ---------- stats ---------- */
  const shownStreak = () => db.stats.lastWon != null && db.stats.lastWon >= today() - 1 ? db.stats.streak : 0;
  function renderStats() {
    const s = db.stats;
    $('#st-played').textContent = s.played;
    $('#st-win').textContent = s.played ? Math.round(100 * s.won / s.played) : 0;
    $('#st-streak').textContent = shownStreak();
    $('#st-best').textContent = s.best;
  }

  /* ---------- past puzzles ---------- */
  function renderPast() {
    const t = today(), list = $('#past-list');
    if (t <= 0) { list.innerHTML = '<p class="small">Past puzzles appear here from tomorrow.</p>'; return; }
    list.innerHTML = Array.from({ length: t }, (_, k) => t - 1 - k).map(d => {
      const g = [load('hard-' + d, null), load('easy-' + d, null)].find(s => s && s.day === d && s.done && !s.quit);
      const mark = g ? (g.won ? '✅' : '❌') : '';
      return '<button class="past-item" data-day="' + d + '"><b>' + (d + 1) + '</b><span>' + dateOf(d) + '</span><span class="m">' + mark + '</span></button>';
    }).join('');
  }
  $('#past-list').addEventListener('click', async e => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    $('#dlg-past').close();
    const d = +b.dataset.day;
    if (amIds && !(await Ads.rewarded('play past puzzle ' + (d + 1)))) return;
    open(d, mode);
  });
  $('#back-today').onclick = () => open(today(), load('mode', mode));

  /* ---------- rating and feedback ----------
     Apps: "Rate Pivot" opens the store's review page, only when the player chooses it (Apple does not allow
     our own rating pop-ups). Feedback is a short message sent with the play data, on every platform. */
  function rateInStore(source) {
    Track.send('store_rating_opened', { source });
    db.storeRated = today(); persist();
    window.open(STORE, '_blank');
    render();
  }
  $('#fb-send').onclick = () => {
    const text = $('#fb-text').value.trim().slice(0, 500);
    $('#dlg-feedback').close();
    if (!text) return;
    Track.send('feedback', { comment: text, puzzle: day + 1 });
    toast('Thanks for the feedback');
  };

  /* ---------- menus and dialogs ---------- */
  $('#btn-help').onclick = () => { $('#dlg-help').showModal(); Track.send('help_opened'); };
  $('#btn-stats').onclick = () => { renderStats(); $('#dlg-stats').showModal(); };
  $('#btn-menu').onclick = () => {
    $('#menu-rate').hidden = !STORE; $('#menu-feedback').hidden = !Track.on;
    $('#menu-rate-where').textContent = CAP && CAP.getPlatform() === 'ios' ? 'Leave a rating on the App Store' : 'Leave a rating on Google Play';
    $('#dlg-menu').showModal();
  };
  $('#menu-today').onclick = () => { $('#dlg-menu').close(); open(today(), load('mode', mode)); };
  $('#menu-past').onclick = () => { $('#dlg-menu').close(); renderPast(); $('#dlg-past').showModal(); };
  $('#menu-rate').onclick = () => { $('#dlg-menu').close(); rateInStore('menu'); };
  $('#menu-feedback').onclick = () => { $('#dlg-menu').close(); $('#fb-text').value = ''; $('#dlg-feedback').showModal(); Track.send('feedback_opened'); };
  $('#menu-about').onclick = () => {
    const F = window.PLAYFITS, box = $('#about-games'), where = CAP ? CAP.getPlatform() : null; box.textContent = '';
    $('#about-copy').textContent = '© ' + F.year + ' ' + F.owner + '. All rights reserved.';
    F.games.filter(g => g.id !== 'pivot').forEach(g => {
      const row = document.createElement('div'), name = document.createElement('b'), line = document.createElement('span'), go = document.createElement('p'); name.textContent = g.name; line.textContent = g.line;
      F.links(g, where).filter(l => l[1]).forEach(l => { const a = document.createElement('a'); a.href = l[1]; a.textContent = l[0]; a.target = '_blank'; a.rel = 'noopener'; go.append(a); });
      row.append(name, line, go); box.append(row);
    });
    /* On the website, an Android player can ask to become a tester. The apps do not show this. */
    const test = !CAP && F.links(F.games.find(g => g.id === 'pivot')).find(l => l[1].startsWith('mailto:'));
    if (test) { $('#about-test a').href = test[1]; $('#about-test').hidden = false; }
    $('#dlg-menu').close(); $('#dlg-about').showModal();
  };
  document.querySelectorAll('dialog').forEach(d => {
    d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close());
    if (d.id !== 'dlg-ad') d.addEventListener('click', e => { if (e.target === d) d.close(); });
    const show = d.showModal;
    d.showModal = function () { show.call(this); this.scrollTop = 0; Ads.cover(); };   // open at the top, not at the focused Close button
    d.addEventListener('close', () => Ads.cover());
  });

  /* A tab left open overnight moves on to the new puzzle when it is next looked at. */
  const cameAt = Date.now();
  addEventListener('pagehide', () => Track.send('app_close', { seconds: Math.round((Date.now() - cameAt) / 1000) }));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && preview === null && !past && day !== today()) open(today(), load('mode', mode));
  });

  /* ---------- start ---------- */
  if (db.firstDay == null) { db.firstDay = today(); persist(); }
  const chosen = load('mode', null);
  Track.send('app_open', { first_visit: !valid(chosen) });
  const pastAsked = askDay !== null && askDay < today() ? askDay : null;
  open(preview !== null ? preview : pastAsked !== null ? pastAsked : today(), valid(chosen) ? chosen : 'easy');   // new players start on Easy
  if (!load('seen', false)) { save('seen', true); $('#dlg-help').showModal(); }

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
