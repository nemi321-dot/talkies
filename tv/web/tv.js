// Filmový tip on the projector: remote-control navigation, Stremio playback, and the web-only features hidden.
(function () {
  if (window.__tv) return; window.__tv = 1;
  // The page's own TV mode (html.tv) handles navigation, playback and Back itself: stay out of its way.
  if (document.documentElement.classList.contains('tv')) return;
  var IDS = window.TV_IDS || {};   // ČSFD id -> "m:tt123" / "s:tt123" (ids.js)
  var css = document.createElement('style');
  css.textContent = [
    ':focus{outline:3px solid #ffc850!important;outline-offset:2px;border-radius:8px}',
    '.card:focus-within{box-shadow:0 0 0 3px #ffc850}',
    '.act.up,.act.down,.act.seen,#syncst,#recalc,#fbexp,#localonly,#localonly+*{display:none!important}',
    '.tvplay{background:#d6333a!important;color:#fff!important;border:0;border-radius:999px;padding:6px 14px;font-weight:600;cursor:pointer}',
    '.tvplay.none{background:#2a303c!important;color:#8e96a6!important}',
    'html{scroll-behavior:auto;zoom:.68}',
    '.plot{-webkit-line-clamp:2;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}',
    'article.card:focus,a.tile:focus{outline:4px solid #ffc850!important;outline-offset:3px;border-radius:14px}',
    'article.card .tvplay,article.card .actions .whyb,article.card .why{display:none!important}',
    '#tvd{position:fixed;inset:0;z-index:100;background:rgba(8,10,14,.96);display:flex;gap:44px;padding:48px 64px;box-sizing:border-box}',
    '#tvd img{width:340px;height:482px;object-fit:cover;border-radius:14px;flex:none;box-shadow:0 10px 40px #000}',
    '#tvd .r{flex:1;min-width:0;display:flex;flex-direction:column;gap:14px;overflow:auto}',
    '#tvd h1{margin:0;font-size:40px;line-height:1.1}',
    '#tvd .m{font-size:20px;color:#aab2c0}',
    '#tvd .sc{display:flex;gap:12px;align-items:center;font-size:20px}',
    '#tvd .sc b{padding:4px 12px;border-radius:8px;color:#fff}',
    '#tvd .p{font-size:22px;line-height:1.5;color:#e7eaf0}',
    '#tvd .pp{font-size:18px;color:#aab2c0;line-height:1.45}',
    '#tvd .bt{display:flex;gap:16px;margin-top:auto;padding-top:10px}',
    '#tvd .bt button{font-size:22px;padding:12px 28px;border-radius:999px;border:0;background:#2a303c;color:#fff;font-weight:600}',
    '#tvd .bt button.pl{background:#d6333a}',
    '#tvd .bt button:focus{outline:4px solid #ffc850!important;outline-offset:3px}'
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
  function scan() {
    sharpen(); fixPicker();
    document.querySelectorAll('article.card').forEach(function (c) { addPlay(c); if (!c.hasAttribute('tabindex')) c.tabIndex = 0; });
    // Tabs are rebuilt on every switch: put the cursor back on the chosen tab.
    if (wantTab && (!document.activeElement || document.activeElement === document.body)) {
      var on = document.querySelector('#tabs .tab.on'); if (on) on.focus({ preventScroll: true });
    }
    wantTab = false;
  }
  var wantTab = false;
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#tabs')) wantTab = true; }, true);

  // ---- Detail: OK on a film opens it; ▶ is focused, so a second OK plays. ----
  var D = null, back = null;
  function rec(id) {
    id = +id;
    try { if (typeof RID !== 'undefined' && RID.get(id)) return RID.get(id); } catch (e) {}
    var L = (window.RECS || []).concat(window.REWATCH || []);
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return null;
  }
  function h(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function openDetail(el) {
    var a = el.matches('a[href]') ? el : el.querySelector('a[href*="csfd.cz/film/"]');
    var id = a && csfdId(a.href); if (!id) return;
    var r = rec(id);
    if (!r) { play(id); return; }
    back = el;
    var poster = (r.p || '').replace(/\/cache\/resized\/w\d+h\d+\//, '/cache/resized/w360h510/');
    var tip = null; try { tip = P(r); } catch (e) {}
    var colr = function (v) { try { return col(v); } catch (e) { return '#2a9d5c'; } };
    var meta = [r.type === 'serial' ? 'seriál' : null, r.y, (r.c || []).join(' / '), r.len ? r.len + ' min' : null].filter(Boolean).join(' · ');
    var seq = ''; try { seq = seqHtml(r) || ''; } catch (e) {}
    D = document.createElement('div'); D.id = 'tvd';
    D.innerHTML = '<img src="' + h(poster.indexOf('//') === 0 ? 'https:' + poster : poster) + '" onerror="this.style.visibility=\'hidden\'">' +
      '<div class="r"><h1>' + h(r.t) + '</h1>' +
      '<div class="m">' + h(meta) + (r.ot && r.ot !== r.t ? ' · <i>' + h(r.ot) + '</i>' : '') + '</div>' +
      '<div class="m">' + h((r.g || []).join(', ')) + '</div>' +
      '<div class="sc">' + (tip != null ? '<b style="background:' + colr(tip) + '">Tip ' + tip + ' %</b>' : '') +
        (r.r != null ? '<b style="background:#d6333a">ČSFD ' + Math.floor(r.r) + ' %</b>' : '') +
        (r.mine != null ? '<span>Moje ' + '★'.repeat(r.mine) + '</span>' : (r.s ? '<span>Moje ' + '★'.repeat(r.s) + '</span>' : '')) +
        (r.want ? '<span>📌 Chci vidět</span>' : '') + '</div>' +
      '<div class="p">' + h(r.plot || 'Popis není k dispozici.') + '</div>' +
      ((r.d || []).length || (r.a || []).length ? '<div class="pp">' + ((r.d || []).length ? '<b>Režie</b> ' + h(r.d.join(', ')) + '<br>' : '') +
        ((r.a || []).length ? '<b>Hrají</b> ' + h(r.a.join(', ')) : '') + '</div>' : '') +
      (seq ? '<div class="pp tvseq">' + seq + '</div>' : '') +
      '<div class="bt"><button class="pl">' + (IDS[id] ? '▶ Přehrát ve Stremiu' : 'Ve Stremiu nenalezeno') + '</button>' +
      '<button class="tr">▶ Trailer</button></div></div>';
    D.querySelectorAll('.tvseq a').forEach(function (x) { x.removeAttribute('href'); });
    D.querySelector('.pl').onclick = function (e) { e.stopPropagation(); play(id); };
    D.querySelector('.tr').onclick = function (e) {
      e.stopPropagation();
      TV.open('https://www.youtube.com/results?search_query=' + encodeURIComponent((r.ot || r.t) + ' ' + r.y + ' trailer'));
    };
    document.body.appendChild(D);
    D.querySelector('.pl').focus();
  }
  function closeDetail() {
    if (!D) return false;
    D.remove(); D = null;
    if (back && document.contains(back)) back.focus({ preventScroll: true });
    return true;
  }
  // OK on a card or tile: short press plays in Stremio, long press (hold ~0.6 s) opens the trailer.
  function idOf(el) { var a = el.matches('a[href]') ? el : el.querySelector('a[href*="csfd.cz/film/"]'); return a && csfdId(a.href); }
  function trailer(id) {
    var r = rec(id); if (!r) return;
    TV.toast('Trailer: ' + r.t);
    TV.open('https://www.youtube.com/results?search_query=' + encodeURIComponent((r.ot || r.t) + ' ' + r.y + ' trailer'));
  }
  window.tvHold = function () { var a = onFilm(); var id = a && idOf(a); if (id) trailer(id); };
  var hold = null, held = false;
  function onFilm() { var a = document.activeElement; return a && (a.matches('article.card') || a.matches('a.tile')) ? a : null; }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || D) return;
    var a = onFilm(); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    if (hold || e.repeat) return;
    held = false;
    hold = setTimeout(function () { held = true; var id = idOf(a); if (id) trailer(id); }, 600);
  }, true);
  document.addEventListener('keyup', function (e) {
    if (e.key !== 'Enter' || !hold) return;
    e.preventDefault(); e.stopPropagation();
    clearTimeout(hold); hold = null;
    var a = onFilm(); if (!held && a) { var id = idOf(a); if (id) play(id); }
  }, true);

  // Links: a ČSFD film plays in Stremio; other links (trailers) open outside; never navigate the page away.
  document.addEventListener('click', function (e) {
    if (D && D.contains(e.target)) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.matches('a.tile')) { e.preventDefault(); e.stopPropagation(); var ti = csfdId(a.href); if (ti) play(ti); return; }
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
    if (D) return Array.prototype.filter.call(D.querySelectorAll('button'), visible);
    var drawer = document.getElementById('drawer');
    var scope = drawer && !drawer.hidden ? drawer : document;
    return Array.prototype.filter.call(scope.querySelectorAll(
      'a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])'), function (el) {
        if (scope === document && el.parentElement && el.parentElement.closest('article.card,a.tile')) return false;
        return visible(el);
      });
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
    if (D) { var rr = D.querySelector('.r'); if (dy && rr) rr.scrollBy(0, dy * 200); return true; }
    if (dy) { window.scrollBy(0, dy * window.innerHeight * 0.6); return true; }
    return false;
  }
  function go(el) {
    el.focus({ preventScroll: true });
    if (D) return;
    var bar = document.querySelector('.top'), top = bar ? bar.getBoundingClientRect().bottom + 12 : 90;
    var r = el.getBoundingClientRect(), bottom = window.innerHeight - 12;
    if (el.closest('.top')) return;
    if (r.top < top) window.scrollBy(0, r.top - top);
    else if (r.bottom > bottom) window.scrollBy(0, Math.min(r.bottom - bottom, r.top - top));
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
    if (closeDetail()) return true;
    var dr = document.getElementById('drawer');
    if (dr && !dr.hidden) { try { openF(false); } catch (e) { dr.hidden = true; } return true; }
    try { if (st.ser) { st.ser = null; render(); return true; } } catch (e) {}
    var on = document.querySelector('#tabs .tab.on'), a = document.activeElement;
    if (on && a !== on) { window.scrollTo(0, 0); on.focus({ preventScroll: true }); return true; }
    return false;
  };

  scan();
  new MutationObserver(function () { clearTimeout(window.__tvs); window.__tvs = setTimeout(scan, 60); })
    .observe(document.body, { childList: true, subtree: true });
  var first = document.querySelector('#tabs .on,#tabs [aria-selected="true"],#tabs button,#tabs a');
  if (first) first.focus();
})();
