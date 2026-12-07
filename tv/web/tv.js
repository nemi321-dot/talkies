// Filmový tip on the projector: remote-control navigation, Stremio playback, and the web-only features hidden.
(function () {
  if (window.__tv) return; window.__tv = 1;
  var IDS = window.TV_IDS || {};   // ČSFD id -> "m:tt123" / "s:tt123" (ids.js)
  var css = document.createElement('style');
  css.textContent = [
    ':focus{outline:3px solid #ffc850!important;outline-offset:2px;border-radius:8px}',
    '.card:focus-within{box-shadow:0 0 0 3px #ffc850}',
    '.act.up,.act.down,.act.seen,#syncst,#recalc,#fbexp,#localonly,#localonly+*{display:none!important}',
    '.tvplay{background:#d6333a!important;color:#fff!important;border:0;border-radius:999px;padding:6px 14px;font-weight:600;cursor:pointer}',
    '.tvplay.none{background:#2a303c!important;color:#8e96a6!important}',
    'html{scroll-behavior:auto;zoom:.68}',
    '.plot{-webkit-line-clamp:2;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}'
  ].join('\n');
  document.head.appendChild(css);

  // "Vyber za mě": only the blind tip and "outside the bubble" (no Claude, no tournament).
  function fixPicker() {
    try { if (PK.mode === 'ask' || PK.mode === 'turnaj') { PK.mode = 'slepy'; if (st.tab === 'vyber') render(); } } catch (e) {}
    document.querySelectorAll('button,.chip,a').forEach(function (b) {
      var t = b.textContent || '';
      if (t.indexOf('Zeptej se Clauda') >= 0 || /Turnaj/.test(t) && !b.closest('.card')) b.style.display = 'none';
    });

    var sub = document.getElementById('sub');
    if (sub && sub.textContent.indexOf('zeptej se Clauda') >= 0) sub.firstChild.textContent = 'slepý tip, nebo něco mimo tvou bublinu';
  }
  function csfdId(href) { var m = /csfd\.cz\/film\/(\d+)/.exec(href || ''); return m ? m[1] : null; }
  function play(id) {
    var v = IDS[id];
    if (!v) { TV.toast('Tenhle titul ve Stremiu nenajdu'); return; }
    TV.play(v[0] === 's' ? 'series' : 'movie', v.slice(2));
  }
  // Each card: a "▶ Stremio" button first in its actions.
  function addPlay(card) {
    if (card.__tv) return; card.__tv = 1;
    var a = card.querySelector('a[href*="csfd.cz/film/"]'); var id = a && csfdId(a.href);
    if (!id) return;
    var box = card.querySelector('.actions') || card.querySelector('.links') || card.querySelector('.body') || card;
    var b = document.createElement('button');
    b.className = 'act tvplay' + (IDS[id] ? '' : ' none');
    b.textContent = IDS[id] ? '▶ Přehrát ve Stremiu' : 'Ve Stremiu nenalezeno';
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); play(id); };
    box.insertBefore(b, box.firstChild);
  }
  // Sharper posters: ČSFD's 60×85 and 240×340 thumbnails -> 360×510.
  function sharpen() {
    document.querySelectorAll('img[src*="/cache/resized/w"]').forEach(function (im) {
      var u = im.getAttribute('src'), v = u.replace(/\/cache\/resized\/w(60h85|240h340)\//, '/cache/resized/w360h510/');
      if (v !== u) { im.onerror = function () { if (im.src !== u) im.src = u; else im.style.visibility = 'hidden'; }; im.setAttribute('src', v); }
    });
  }
  function scan() { sharpen(); fixPicker(); document.querySelectorAll('article.card').forEach(addPlay); }

  // Links: a ČSFD film plays in Stremio; other links (trailers) open outside; never navigate the page away.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#' || href === '' || href.indexOf('javascript:') === 0) return;
    e.preventDefault(); e.stopPropagation();
    var id = csfdId(a.href);
    if (id) play(id); else TV.open(a.href);
  }, true);

  // Spatial navigation with the remote's arrows.
  function visible(el) {
    if (el.disabled || el.closest('[hidden]')) return false;
    var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    var s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none';
  }
  function focusables() {
    var drawer = document.getElementById('drawer');
    var scope = drawer && !drawer.hidden ? drawer : document;
    return Array.prototype.filter.call(scope.querySelectorAll(
      'a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])'), visible);
  }
  function move(dx, dy) {
    var a = document.activeElement, list = focusables();
    if (!a || a === document.body || list.indexOf(a) < 0) { if (list[0]) go(list[0]); return true; }
    var c = a.getBoundingClientRect(), best = null, bs = Infinity;
    list.forEach(function (el) {
      if (el === a || a.contains(el) || el.contains(a)) return;
      var r = el.getBoundingClientRect(), main, cross;
      if (dx) {
        main = dx > 0 ? r.left - c.right : c.left - r.right;
        if (main < -c.width / 2) return;
        cross = Math.max(0, Math.max(r.top, c.top) - Math.min(r.bottom, c.bottom));
      } else {
        main = dy > 0 ? r.top - c.bottom : c.top - r.bottom;
        if (main < -c.height / 2) return;
        cross = Math.max(0, Math.max(r.left, c.left) - Math.min(r.right, c.right));
      }
      var score = Math.max(main, 0) + cross * 4 + (cross > 0 ? 200 : 0);
      if (score < bs) { bs = score; best = el; }
    });
    if (best) { go(best); return true; }
    if (dy) { window.scrollBy(0, dy * window.innerHeight * 0.6); return true; }
    return false;
  }
  function go(el) {
    el.focus({ preventScroll: true });
    var r = el.getBoundingClientRect(), top = 90;
    if (r.top < top || r.bottom > window.innerHeight - 20) {
      var card = el.closest('.card') || el;
      card.scrollIntoView({ block: card.offsetHeight < window.innerHeight * 0.8 ? 'center' : 'start' });
    }
  }
  document.addEventListener('keydown', function (e) {
    var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!d) return;
    var a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' && /text|search/.test(a.type)) && d[0] && a.value) return;
    if (a && a.tagName === 'INPUT' && a.type === 'range' && d[0]) return;   // sliders: left/right change the value
    if (move(d[0], d[1])) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // Back: close the filter drawer, an open plot or the series filter first; else leave the app.
  window.tvBack = function () {
    var dr = document.getElementById('drawer');
    if (dr && !dr.hidden) { try { openF(false); } catch (e) { dr.hidden = true; } return true; }
    try { if (st.ser) { st.ser = null; render(); return true; } } catch (e) {}
    if (window.scrollY > 300) { window.scrollTo(0, 0); var t = document.querySelector('#tabs button,#tabs a'); if (t) t.focus(); return true; }
    return false;
  };

  scan();
  new MutationObserver(function () { clearTimeout(window.__tvs); window.__tvs = setTimeout(scan, 60); })
    .observe(document.body, { childList: true, subtree: true });
  var first = document.querySelector('#tabs .on,#tabs [aria-selected="true"],#tabs button,#tabs a');
  if (first) first.focus();
})();
