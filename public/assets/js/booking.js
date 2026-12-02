/* Boekingskalender vakantiehuis */
(function () {
  var root = document.getElementById('booking');
  if (!root) return;
  var l = root.getAttribute('data-lang') === 'fr' ? 'fr' : 'nl';
  var T = {
    nl: {
      wd: ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'], arrive: 'Kies je dag van aankomst', leave: 'Kies je dag van vertrek', done: 'Je data zijn gekozen',
      min: function (n) { return 'Minimum ' + n + (n > 1 ? ' nachten' : ' nacht'); }, blocked: 'Er zitten bezette nachten in die periode. Kies andere data.',
      choose: 'Kies eerst je data', pay: function (s) { return 'Betaal ' + s + ' en boek'; }, req: 'Verstuur je boekingsaanvraag',
      payNote: 'Je betaalt veilig via de betaalpagina van Viva Wallet. Daarna krijg je meteen een bevestiging.',
      testNote: 'Testmodus: online betalen is nog niet actief. Je aanvraag komt bij ons binnen en we nemen contact met je op.',
      testPrice: 'Let op: de prijzen zijn nog testprijzen.', style: { v1: 'Kleurrijk en speels', v2: 'Klassiek en historisch' }, unitLine: function (p, b, m) { return p + ' per nacht voor ' + b + ' pers. · max. ' + m; }, busy: 'bezet', free: 'vrij', selected: 'gekozen',
      sending: 'Even geduld…', fields: 'Vul je naam, e-mail en telefoon in en ga akkoord met de voorwaarden.', ts: 'Even wachten: de beveiligingscontrole is nog niet klaar.',
      errors: { unit: 'Kies een woning.', taken: 'Net iemand anders voor: deze nachten zijn intussen bezet. Kies andere data.', calendar: 'De agenda is even niet bereikbaar. Probeer het over een paar minuten opnieuw.', payment: 'De betaalpagina is even niet bereikbaar. Probeer opnieuw.', minNights: 'Je verblijf is te kort.', guests: 'Kies het aantal personen.', email: 'Dat e-mailadres klopt niet.', phone: 'Dat telefoonnummer klopt niet.', name: 'Vul je naam in.', turnstile: 'De beveiligingscontrole is mislukt. Probeer opnieuw.', rate: 'Te veel pogingen. Probeer later opnieuw.', other: 'Er ging iets mis. Probeer opnieuw of mail naar holiday@deguldenhoorn.be.' },
      night: function (n) { return n + (n > 1 ? ' nachten' : ' nacht'); }, loadErr: 'De kalender kon niet laden. Herlaad de pagina of mail naar holiday@deguldenhoorn.be.',
    },
    fr: {
      wd: ['lu', 'ma', 'me', 'je', 've', 'sa', 'di'], arrive: "Choisissez votre jour d'arrivée", leave: 'Choisissez votre jour de départ', done: 'Vos dates sont choisies',
      min: function (n) { return 'Minimum ' + n + (n > 1 ? ' nuits' : ' nuit'); }, blocked: 'Cette période contient des nuits occupées. Choisissez d’autres dates.',
      choose: 'Choisissez d’abord vos dates', pay: function (s) { return 'Payer ' + s + ' et réserver'; }, req: 'Envoyer votre demande',
      payNote: 'Vous payez en toute sécurité via la page de paiement de Viva Wallet. Vous recevez ensuite une confirmation.',
      testNote: 'Mode test : le paiement en ligne n’est pas encore actif. Votre demande nous parvient et nous vous contactons.',
      testPrice: 'Attention : les prix sont encore des prix de test.', style: { v1: 'Coloré et ludique', v2: 'Classique et historique' }, unitLine: function (p, b, m) { return p + ' par nuit pour ' + b + ' pers. · max. ' + m; }, busy: 'occupé', free: 'libre', selected: 'choisi',
      sending: 'Un instant…', fields: 'Indiquez votre nom, e-mail et téléphone et acceptez les conditions.', ts: 'Un instant : le contrôle de sécurité n’est pas encore prêt.',
      errors: { unit: 'Choisissez un logement.', taken: 'Quelqu’un a été plus rapide : ces nuits sont maintenant occupées. Choisissez d’autres dates.', calendar: 'Le calendrier est momentanément indisponible. Réessayez dans quelques minutes.', payment: 'La page de paiement est momentanément indisponible. Réessayez.', minNights: 'Votre séjour est trop court.', guests: 'Choisissez le nombre de personnes.', email: 'Cette adresse e-mail n’est pas valable.', phone: 'Ce numéro de téléphone n’est pas valable.', name: 'Indiquez votre nom.', turnstile: 'Le contrôle de sécurité a échoué. Réessayez.', rate: 'Trop de tentatives. Réessayez plus tard.', other: 'Une erreur est survenue. Réessayez ou écrivez à holiday@deguldenhoorn.be.' },
      night: function (n) { return n + (n > 1 ? ' nuits' : ' nuit'); }, loadErr: 'Le calendrier n’a pas pu être chargé. Rechargez la page ou écrivez à holiday@deguldenhoorn.be.',
    },
  }[l];
  var loc = l === 'fr' ? 'fr-BE' : 'nl-BE';
  var $ = function (id) { return document.getElementById(id); };
  var money = function (v) { return new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR' }).format(v); };
  var D = function (s) { return new Date(s + 'T00:00:00Z'); };
  var iso = function (dt) { return dt.toISOString().slice(0, 10); };
  var add = function (s, n) { var t = D(s); t.setUTCDate(t.getUTCDate() + n); return iso(t); };
  var nights = function (a, b) { return Math.round((D(b) - D(a)) / 86400000); };
  var LF = new Intl.DateTimeFormat(loc, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  var long = function (s) { return LF.format(D(s)); };
  var MF = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' });

  var st = { busy: {}, s: null, today: null, last: null, cin: null, cout: null, view: null, pay: 'test', unit: null };
  var ugrid = document.querySelector('#bk-units .ugrid');
  var bkEl = document.getElementById('booking'), pageUnit = bkEl && bkEl.getAttribute('data-unit'); if (pageUnit) st.unit = pageUnit;
  var months = $('cal-months'), hint = $('cal-hint'), form = $('bk-form'), msg = $('bk-msg'), btn = $('bk-submit'), ts = $('bk-ts');

  function load() {
    return fetch('/api/availability' + (st.unit ? '?unit=' + encodeURIComponent(st.unit) : '')).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) throw new Error();
      st.busy = {}; d.busy.forEach(function (n) { st.busy[n] = 1; });
      st.s = d.settings; st.today = d.today; st.last = d.lastDay; st.pay = d.payment; st.unit = d.unit;
      if (!st.view) st.view = d.today.slice(0, 8) + '01';
      // gekozen data nog vrij in deze woning? anders opnieuw kiezen
      if (st.cin && (!canArrive(st.cin) || (st.cout && !rangeFree(st.cin, st.cout)))) { st.cin = st.cout = null; }
      fillUnits(); fillInfo(); fillGuests(); render(); summary();
    }).catch(function () { months.innerHTML = '<p class="msg-err">' + T.loadErr + '</p>'; });
  }
  var U = function () { for (var i = 0; i < st.s.units.length; i++) if (st.s.units[i].id === st.unit) return st.s.units[i]; return st.s.units[0]; };
  var uname = function (u) { return l === 'fr' ? u.nameFr : u.nameNl; };
  function fillUnits() {
    ugrid.innerHTML = '';
    st.s.units.forEach(function (u) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ucard'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', u.id === st.unit ? 'true' : 'false');
      b.innerHTML = '<b></b><span></span>';
      b.children[0].textContent = uname(u);
      b.children[1].textContent = (T.style[u.id] ? T.style[u.id] + ' · ' : '') + T.unitLine(money(u.price), u.baseGuests, u.maxGuests);
      b.addEventListener('click', function () { if (st.unit === u.id) return; st.unit = u.id; months.setAttribute('aria-busy', 'true'); load().then(function () { months.removeAttribute('aria-busy'); }); });
      ugrid.appendChild(b);
    });
    ugrid.parentNode.setAttribute('role', 'radiogroup');
  }

  function fillInfo() {
    var s = st.s;
    var list = s.units.filter(function (u) { return !pageUnit || u.id === pageUnit; }); if (!list.length) list = s.units;
    var u0 = list[0], num = function (v) { return new Intl.NumberFormat(loc, { maximumFractionDigits: 2 }).format(v); };
    var vals = { maxGuests: Math.max.apply(null, list.map(function (u) { return u.maxGuests; })), checkinTime: s.checkinTime, checkoutTime: s.checkoutTime, minNights: s.minNights, price: num(Math.min.apply(null, list.map(function (u) { return u.price; }))), extra: num(Math.min.apply(null, list.map(function (u) { return u.extraPerPerson; }))), baseGuests: u0.baseGuests };
    [].forEach.call(document.querySelectorAll('[data-set]'), function (el) { var k = el.getAttribute('data-set'); if (k in vals) el.textContent = vals[k]; });
    [].forEach.call(document.querySelectorAll('[data-test]'), function (el) { el.hidden = !s.testPrices; });
    $('bk-pricenote').textContent = s.testPrices ? T.testPrice : '';
    $('bk-paynote').textContent = st.pay === 'viva' ? T.payNote : T.testNote;
  }
  function fillGuests() {
    var sel = $('bk-guests'), cur = parseInt(sel.value || '2', 10);
    sel.innerHTML = '';
    var max = U().maxGuests;
    for (var i = 1; i <= max; i++) { var o = document.createElement('option'); o.value = i; o.textContent = i; sel.appendChild(o); }
    sel.value = Math.min(cur, max);
  }

  function rangeFree(a, b) { for (var d = a; d < b; d = add(d, 1)) if (st.busy[d]) return false; return true; }
  function canArrive(d) { return d >= st.today && d < st.last && !st.busy[d]; }
  function canLeave(d) { return st.cin && !st.cout && d > st.cin && d <= st.last && rangeFree(st.cin, d); }

  function click(d) {
    msg.textContent = ''; msg.className = '';
    if (st.cin && !st.cout && d > st.cin) {
      if (!rangeFree(st.cin, d)) { hint.textContent = T.blocked; return; }
      if (nights(st.cin, d) < st.s.minNights) { hint.textContent = T.min(st.s.minNights); return; }
      st.cout = d;
    } else if (canArrive(d)) { st.cin = d; st.cout = null; }
    render(); summary();
  }

  function month(first) {
    var dt = D(first), y = dt.getUTCFullYear(), m = dt.getUTCMonth();
    var title = MF.format(dt);
    var offset = (dt.getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var h = '<div class="cal-month"><h3>' + title + '</h3><div class="cal-grid">';
    T.wd.forEach(function (w) { h += '<span class="wd" aria-hidden="true">' + w + '</span>'; });
    for (var i = 0; i < offset; i++) h += '<span></span>';
    for (var day = 1; day <= days; day++) {
      var d = iso(new Date(Date.UTC(y, m, day))), cls = [], ok = false, state = T.free;
      if (d < st.today || d > st.last) cls.push('past');
      else if (canLeave(d)) { ok = true; if (st.busy[d]) cls.push('co-only'); }
      else if (st.busy[d]) { cls.push('busy'); state = T.busy; }
      else ok = d < st.last;
      if (st.cout && st.cin && (d === st.cin || d === st.cout)) cls.push('sel');
      else if (st.cin && d === st.cin) cls.push('sel');
      if (st.cin && st.cout && d > st.cin && d < st.cout) cls.push('in');
      if (cls.indexOf('sel') > -1) state = T.selected;
      h += '<button type="button" data-d="' + d + '" class="' + cls.join(' ') + '"' + (ok ? '' : ' disabled') + ' aria-label="' + long(d) + ', ' + state + '"' + (cls.indexOf('sel') > -1 ? ' aria-pressed="true"' : '') + '>' + day + '</button>';
    }
    return h + '</div></div>';
  }
  function render() {
    var second = D(st.view); second.setUTCMonth(second.getUTCMonth() + 1);
    var focused = document.activeElement && document.activeElement.getAttribute('data-d');
    months.innerHTML = month(st.view) + month(iso(second));
    $('cal-prev').disabled = st.view <= st.today.slice(0, 8) + '01';
    $('cal-next').disabled = iso(second) > st.last;
    hint.textContent = !st.cin ? T.arrive : !st.cout ? T.leave : T.done;
    if (focused) { var f = months.querySelector('[data-d="' + focused + '"]'); if (f && !f.disabled) f.focus(); }
  }
  months.addEventListener('click', function (e) { var b = e.target.closest('button[data-d]'); if (b && !b.disabled) click(b.getAttribute('data-d')); });
  $('cal-prev').addEventListener('click', function () { var t = D(st.view); t.setUTCMonth(t.getUTCMonth() - 1); st.view = iso(t); render(); });
  $('cal-next').addEventListener('click', function () { var t = D(st.view); t.setUTCMonth(t.getUTCMonth() + 1); st.view = iso(t); render(); });

  function quote() {
    if (!st.cin || !st.cout) return null;
    var n = nights(st.cin, st.cout), g = parseInt($('bk-guests').value, 10) || 1, s = st.s, u = U();
    var perNight = Math.round((u.price + Math.max(0, g - u.baseGuests) * u.extraPerPerson) * 100);
    var lodging = perNight * n, clean = Math.round(s.cleaningFee * 100), tax = Math.round(s.touristTaxPerPersonNight * 100) * n * g;
    return { n: n, perNight: perNight / 100, lodging: lodging / 100, clean: clean / 100, tax: tax / 100, total: (lodging + clean + tax) / 100 };
  }
  function summary() {
    var q = quote(), s = st.s;
    $('s-unit').textContent = uname(U());
    $('s-in').textContent = st.cin ? long(st.cin) + ', ' + s.checkinTime : '–';
    $('s-out').textContent = st.cout ? long(st.cout) + ', ' + s.checkoutTime : '–';
    $('s-n').textContent = q ? T.night(q.n) : '–';
    $('s-lodging').textContent = q ? q.n + ' × ' + money(q.perNight) : '–';
    $('s-clean-row').hidden = !(s.cleaningFee > 0); $('s-clean').textContent = money(s.cleaningFee);
    $('s-tax-row').hidden = !(s.touristTaxPerPersonNight > 0); $('s-tax').textContent = q ? money(q.tax) : '–';
    $('s-total').textContent = q ? money(q.total) : '–';
    btn.textContent = !q ? T.choose : st.pay === 'viva' ? T.pay(money(q.total)) : T.req;
    btn.disabled = !q;
  }
  $('bk-guests').addEventListener('change', summary);

  var startTs = function () { window.ghTs && window.ghTs.render(ts); };
  form.addEventListener('focusin', startTs, { once: true });
  form.addEventListener('pointerdown', startTs, { once: true });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.className = ''; msg.textContent = '';
    if (!quote()) return;
    if (!form.checkValidity()) { msg.className = 'msg-err'; msg.textContent = T.fields; form.reportValidity(); return; }
    var token = window.ghTs ? window.ghTs.token(ts) : '';
    if (!token) { startTs(); msg.className = 'msg-err'; msg.textContent = T.ts; return; }
    var body = {
      unit: st.unit, checkin: st.cin, checkout: st.cout, guests: parseInt($('bk-guests').value, 10), name: $('bk-name').value, email: $('bk-email').value,
      phone: $('bk-phone').value, note: $('bk-note').value, terms: $('bk-terms').checked, website: $('bk-web').value, lang: l, turnstile: token,
    };
    var label = btn.textContent; btn.disabled = true; btn.textContent = T.sending;
    fetch('/api/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.ok && d.redirect) { location.href = d.redirect; return; }
        msg.className = 'msg-err'; msg.textContent = T.errors[d.error] || T.errors.other;
        if (d.error === 'taken') { st.cin = st.cout = null; load(); }
        btn.disabled = false; btn.textContent = label; window.ghTs.reset(ts);
      })
      .catch(function () { msg.className = 'msg-err'; msg.textContent = T.errors.other; btn.disabled = false; btn.textContent = label; window.ghTs.reset(ts); });
  });

  load();
})();
