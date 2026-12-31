(function () {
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
