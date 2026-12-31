/* Fills the home page from games.js, shows the one advert, and counts visits the way Pivot does: no cookie, and a code that is forgotten when the page closes. */
(function () {
  var P = window.PLAYFITS, C = window.FITS_CONFIG || {}, made = Date.now(), id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'v' + made + Math.random().toString(36).slice(2);
  function send(event, more) {
    if (!/^phc_\w+$/.test(C.posthogKey || '') || location.hostname !== 'playfits.app') return;
    var p = { $process_person_profile: false, $lib: 'playfits', game: 'home' }; for (var k in more) p[k] = more[k];
    try { fetch((C.posthogHost || 'https://eu.i.posthog.com') + '/i/v0/e/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ api_key: C.posthogKey, event: event, distinct_id: id, timestamp: new Date().toISOString(), properties: p }) }).catch(function () {}); } catch (e) { /* offline */ }
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  P.games.forEach(function (g) {
    var s = el('section', 'game'), pic = el('a', 'pic'), img = el('img'), words = el('div'), go = el('div', 'go'); s.id = g.id;
    pic.href = g.play; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true'); img.src = 'img/' + g.id + '.jpg'; img.alt = ''; img.width = 760; img.height = 475; pic.append(img);
    P.links(g).forEach(function (l) { var a = el(l[1] ? 'a' : 'span', '', l[0]); if (l[1]) { a.href = l[1]; a.addEventListener('click', function () { send('home_link', { to: g.id, link: l[0] }); }); } go.append(a); });
    words.append(el('h2', '', g.name), el('p', 'line', g.line), el('p', 'about', g.about), el('p', 'needs', g.needs), go); s.append(pic, words); document.getElementById('games').append(s);
  });
  document.getElementById('copy').textContent = '© ' + P.year + ' ' + P.owner + '. All rights reserved.';
  if (/^ca-pub-\d+$/.test(C.adsenseClient || '') && /^\d+$/.test(C.adsenseBannerSlot || '')) {
    var box = document.getElementById('ad'), ins = el('ins', 'adsbygoogle'); ins.style.cssText = 'display:block;width:100%;height:90px'; ins.dataset.adClient = C.adsenseClient; ins.dataset.adSlot = C.adsenseBannerSlot; box.lastElementChild.append(ins); box.hidden = false;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* blocked */ }
    setTimeout(function () { if (!ins.querySelector('iframe') || ins.dataset.adStatus === 'unfilled') box.hidden = true; }, 6000);
  }
  send('home_open', { from: document.referrer ? new URL(document.referrer).hostname : '', source: (new URLSearchParams(location.search).get('utm_source') || '').slice(0, 40) });
  addEventListener('pagehide', function () { send('home_close', { seconds: Math.round((Date.now() - made) / 1000) }); });
})();
