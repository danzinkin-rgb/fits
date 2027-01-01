/* Fills the home page from games.js, shows one advert, and counts visits the way Pivot does: no cookie, and a code that is forgotten when the page closes. */
(function () {
  var P = window.PLAYFITS, C = window.FITS_CONFIG || {}, made = Date.now(), id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'v' + made + Math.random().toString(36).slice(2);
  function send(event, more) {
    if (!/^phc_\w+$/.test(C.posthogKey || '') || location.hostname !== 'playfits.app') return;
    var p = { $process_person_profile: false, $lib: 'playfits', game: 'home' }; for (var k in more) p[k] = more[k];
    try { fetch((C.posthogHost || 'https://eu.i.posthog.com') + '/i/v0/e/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ api_key: C.posthogKey, event: event, distinct_id: id, timestamp: new Date().toISOString(), properties: p }) }).catch(function () {}); } catch (e) { /* offline */ }
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  /* A silent loop that plays only while it is on the screen. People who ask their device for less motion get the picture. */
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver;
  function clip(g) {
    var v = el('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'none'; v.poster = 'img/' + g.id + '.jpg'; v.width = 760; v.height = 475;
    v.src = 'img/' + g.id + '.mp4';
    new IntersectionObserver(function (seen) { if (seen[seen.length - 1].isIntersecting) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }, { threshold: 0.3 }).observe(v); return v;
  }
  P.games.forEach(function (g) {
    var s = el('section', 'game'), pic = el('a', 'pic'), img = el('img'), words = el('div'), go = el('div', 'go'); s.id = g.id;
    pic.href = g.play || (/Android/.test(navigator.userAgent) && g.google) || g.apple; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true'); img.src = 'img/' + g.id + '.jpg'; img.alt = ''; img.width = 760; img.height = 475; pic.append(g.clip && !still ? clip(g) : img); pic.target = '_blank'; pic.rel = 'noopener'; pic.addEventListener('click', function () { send('home_link', { to: g.id, link: 'picture' }); });
    P.links(g).forEach(function (l) { var a = el(l[1] ? 'a' : 'span', '', l[0]); if (l[1]) { a.href = l[1]; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', function () { send('home_link', { to: g.id, link: l[0] }); }); } go.append(a); });
    words.append(el('h2', '', g.name), el('p', 'line', g.line), el('p', 'about', g.about), el('p', 'needs', g.needs), go); s.append(pic, words); document.getElementById('games').append(s);
  });
  document.getElementById('copy').textContent = '© ' + P.year + ' ' + P.owner + '. All rights reserved.';
  if (/^ca-pub-\d+$/.test(C.adsenseClient || '') && /^\d+$/.test(C.adsenseBannerSlot || '')) {
    var box = document.getElementById('ad'), ins = el('ins', 'adsbygoogle'); ins.style.cssText = 'display:inline-block;width:' + (innerWidth < 768 ? '320px;height:50px' : '728px;height:90px');
    ins.dataset.adClient = C.adsenseClient; ins.dataset.adSlot = C.adsenseBannerSlot; box.lastElementChild.append(ins);
    new MutationObserver(function () { box.classList.toggle('on', ins.dataset.adStatus === 'filled'); }).observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* blocked */ }
  }
  var me = document.getElementById('linkedin'); if (P.linkedin) me.href = P.linkedin; else me.parentNode.hidden = true;
  me.addEventListener('click', function () { send('home_link', { to: 'me', link: 'LinkedIn' }); });
  send('home_open', { from: document.referrer ? new URL(document.referrer).hostname : '', source: (new URLSearchParams(location.search).get('utm_source') || '').slice(0, 40) });
  addEventListener('pagehide', function () { send('home_close', { seconds: Math.round((Date.now() - made) / 1000) }); });
})();
