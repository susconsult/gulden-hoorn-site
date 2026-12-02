/* De Gulden Hoorn: gedeeld script (vloeiende scroll, menu, hero, vandaag open) */
(function () {
  var d = document, body = d.body, lang = body.getAttribute('data-lang') || 'nl';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // vloeiende scroll
  // pas starten bij het eerste scrollwiel: geen werk op de achtergrond zolang niemand scrolt
  function startLenis() {
    if (window.__lenis || reduce || !window.Lenis) return;
    var lenis = new Lenis({ duration: 1.2, smoothWheel: true, anchors: { offset: -80 } });
    window.__lenis = lenis;
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }
  addEventListener('wheel', startLenis, { passive: true, once: true });

  requestAnimationFrame(function () { setTimeout(function () { body.classList.add('ready'); }, 80); });

  // menu (volledig scherm)
  var menu = d.getElementById('menu'), lastFocus = null;
  var burgers = [].slice.call(d.querySelectorAll('.burger'));
  function openMenu(e) {
    lastFocus = e && e.currentTarget;
    menu.classList.add('open');
    burgers.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    if (window.__lenis) window.__lenis.stop();
    setTimeout(function () { var x = menu.querySelector('.x'); if (x) x.focus(); }, 50);
  }
  function closeMenu() {
    if (!menu.classList.contains('open')) return;
    menu.classList.remove('open');
    burgers.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (window.__lenis) window.__lenis.start();
    if (lastFocus) lastFocus.focus();
  }
  if (menu) {
    burgers.forEach(function (b) { b.addEventListener('click', openMenu); });
    menu.querySelector('.x').addEventListener('click', closeMenu);
    [].forEach.call(menu.querySelectorAll('a'), function (a) { a.addEventListener('click', function () { menu.classList.remove('open'); if (window.__lenis) window.__lenis.start(); }); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
      if (e.key === 'Tab' && menu.classList.contains('open')) {
        var f = menu.querySelectorAll('a,button'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // homepage: balk verschijnt na de hero
  var bar = d.getElementById('bar'), hero = d.getElementById('hero');
  if (bar && hero && body.classList.contains('home')) {
    var chk = function () { bar.classList.toggle('show', hero.getBoundingClientRect().bottom < 70); };
    addEventListener('scroll', chk, { passive: true }); chk();
  }

  // homepage: foto's in de boog wisselen vanzelf
  var texts = [].slice.call(d.querySelectorAll('.hero .st')), figs = [].slice.call(d.querySelectorAll('.arch figure')), dots = [].slice.call(d.querySelectorAll('.dots button'));
  if (figs.length > 1) {
    var cur = 0, n = figs.length, timer = null;
    var set = function (i) {
      cur = (i + n) % n;
      figs.forEach(function (f, k) { f.classList.toggle('on', k === cur); });
      texts.forEach(function (t, k) { var on = k === cur; t.classList.toggle('on', on); t.inert = !on; if (on) t.removeAttribute('aria-hidden'); else t.setAttribute('aria-hidden', 'true'); });
      dots.forEach(function (b, k) { b.classList.toggle('on', k === cur); b.setAttribute('aria-pressed', k === cur ? 'true' : 'false'); });
    };
    var stop = function () { if (timer) clearInterval(timer); timer = null; };
    var start = function () { if (reduce) return; stop(); timer = setInterval(function () { set(cur + 1); }, 5500); };
    dots.forEach(function (b, k) { b.addEventListener('click', function () { set(k); start(); }); });
    var go = function (dir) { set(cur + dir); start(); };
    var pv = d.getElementById('s-prev'), nx = d.getElementById('s-next');
    if (pv) pv.addEventListener('click', function () { go(-1); });
    if (nx) nx.addEventListener('click', function () { go(1); });
    // vegen op gsm
    var x0 = null, y0 = null, archEl = d.getElementById('arch');
    archEl.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    archEl.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      x0 = null;
    }, { passive: true });
    // pijltjestoetsen als de focus in de hero staat
    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    var arch = d.getElementById('arch');
    arch.addEventListener('mouseenter', stop); arch.addEventListener('mouseleave', start);
    d.addEventListener('visibilitychange', function () { if (d.hidden) stop(); else start(); });
    setTimeout(start, 2600);
  }


  // Turnstile: pas laden als iemand een formulier gebruikt (snellere pagina)
  var tsLoad = null, cfg = null;
  function loadTs() {
    if (tsLoad) return tsLoad;
    tsLoad = fetch('/api/config').then(function (r) { return r.json(); }).then(function (c) {
      cfg = c;
      return new Promise(function (res, rej) {
        window.ghTsReady = res;
        var s = d.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=ghTsReady';
        s.async = true; s.onerror = rej; d.head.appendChild(s);
      });
    });
    return tsLoad;
  }
  window.ghTs = {
    config: function () { return cfg; },
    render: function (el) {
      if (el.getAttribute('data-wid')) return Promise.resolve(el.getAttribute('data-wid'));
      return loadTs().then(function () {
        var id = window.turnstile.render(el, { sitekey: cfg.turnstileSiteKey, language: lang === 'fr' ? 'fr' : 'nl', theme: 'light', size: 'flexible' });
        el.setAttribute('data-wid', id);
        return id;
      });
    },
    token: function (el) { var id = el.getAttribute('data-wid'); return id && window.turnstile ? window.turnstile.getResponse(id) : ''; },
    reset: function (el) { var id = el.getAttribute('data-wid'); if (id && window.turnstile) window.turnstile.reset(id); },
  };

  // vandaag open
  var dag = d.getElementById('dag'), msg = d.getElementById('vandaag');
  if (dag && msg) {
    var now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Brussels' }));
    var w = now.getDay();
    var third = w === 0 && now.getDate() >= 15 && now.getDate() <= 21;
    var names = { nl: ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'], fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] }[lang];
    var txt = {
      nl: { 3: 'Open van 16u tot 22u. Johan schenkt de koffie, met een sterk verhaal erbij.', 4: 'Open van 10u tot 22u. Astrid staat achter de toog.', 5: 'Open van 16u tot middernacht. Cleo tapt een vers pintje.', 6: 'Open van 10u tot middernacht. Astrid staat achter de toog.', sun: 'Het is de derde zondag: open van 9u tot 13u.', closed: 'Vandaag gesloten. Tot woensdag, vanaf 16u.' },
      fr: { 3: 'Ouvert de 16h à 22h. Johan sert le café, avec une bonne histoire.', 4: 'Ouvert de 10h à 22h. Astrid est au comptoir.', 5: 'Ouvert de 16h à minuit. Cleo tire une bière fraîche.', 6: 'Ouvert de 10h à minuit. Astrid est au comptoir.', sun: "C'est le troisième dimanche : ouvert de 9h à 13h.", closed: "Fermé aujourd'hui. À mercredi, dès 16h." },
    }[lang];
    dag.textContent = names[w];
    msg.textContent = txt[w] || (third ? txt.sun : txt.closed);
    var row = d.querySelector('.leader[data-dag="' + w + '"]');
    if (row && (w !== 0 || third)) row.classList.add('on');
  }
})();
