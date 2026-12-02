/* Gedeelde scroll-motor voor de hero-proeven: vloeiende scroll (Lenis) + voortgang per sectie */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.25, smoothWheel: true, anchors: true });
    function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var handlers = [];
  window.onScrollProgress = function (el, fn) { handlers.push({ el: el, fn: fn }); };
  function tick() {
    var vh = window.innerHeight;
    handlers.forEach(function (h) {
      var r = h.el.getBoundingClientRect();
      var span = Math.max(1, r.height - vh);
      var p = reduce ? 0 : clamp(-r.top / span, 0, 1);
      h.fn(p, ease, r);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  /* woorden die oplichten tijdens het scrollen */
  window.wordReveal = function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="w">' + w.replace(/</g, '&lt;') + '</span>'; }).join(' ');
    var spans = el.querySelectorAll('.w');
    function upd() {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      spans.forEach(function (s, i) { s.style.opacity = reduce ? 1 : (i / spans.length < p ? 1 : 0.16); });
      requestAnimationFrame(upd);
    }
    requestAnimationFrame(upd);
  };
})();
