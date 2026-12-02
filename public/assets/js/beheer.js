/* Beheer vakantiehuis De Gulden Hoorn */
(function () {
  var app = document.getElementById('app'), who = document.getElementById('who');
  var me = null, tab = 'boekingen';
  var h = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var euro = function (v) { return new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(v); };
  var dlong = function (s) { return new Intl.DateTimeFormat('nl-BE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z')); };
  var api = function (path, opt) {
    opt = opt || {};
    opt.headers = Object.assign({ 'content-type': 'application/json' }, opt.headers || {});
    opt.credentials = 'same-origin';
    return fetch('/api/admin' + path, opt).then(function (r) {
      return r.json().then(function (d) { if (r.status === 401) { me = null; login(); throw new Error('login'); } return d; });
    });
  };
  var STATUS = { confirmed: 'betaald', request: 'aanvraag', cancelled: 'geannuleerd', pending: 'betaling bezig' };

  /* ---------- inloggen ---------- */
  function login() {
    who.innerHTML = '';
    var m = new URLSearchParams(location.search).get('melding');
    var note = { verlopen: 'Die inloglink is verlopen of al gebruikt. Vraag een nieuwe aan.', ongeldig: 'Die inloglink klopt niet. Vraag een nieuwe aan.', 'geen-toegang': 'Dit e-mailadres heeft geen toegang (meer).' }[m];
    app.innerHTML = '<div class="box narrow" style="max-width:520px">' +
      '<h1 style="font-size:44px;margin-bottom:12px">Inloggen</h1>' +
      '<p>Vul je e-mailadres in. Je krijgt een mail met een link om in te loggen. Alleen adressen die toegang kregen, ontvangen die mail.</p>' +
      (note ? '<p class="msg-err">' + note + '</p>' : '') +
      '<form class="form" id="lf" novalidate><div class="field"><label for="lf-email">E-mailadres</label><input id="lf-email" type="email" autocomplete="email" required></div>' +
      '<div class="ts" id="lf-ts"></div><div id="lf-msg" role="alert"></div><div class="btns"><button class="btn" type="submit">Stuur inloglink</button></div></form></div>';
    var f = document.getElementById('lf'), ts = document.getElementById('lf-ts'), msg = document.getElementById('lf-msg');
    loadTs().then(function () { renderTs(ts); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = document.getElementById('lf-email').value.trim(), token = tsToken(ts);
      msg.className = ''; msg.textContent = '';
      if (!f.checkValidity()) { msg.className = 'msg-err'; msg.textContent = 'Vul een geldig e-mailadres in.'; return; }
      if (!token) { msg.className = 'msg-err'; msg.textContent = 'Even wachten: de beveiligingscontrole is nog niet klaar.'; return; }
      var b = f.querySelector('button'); b.disabled = true;
      fetch('/api/auth/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email, turnstile: token }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.ok) {
            msg.className = 'msg-ok';
            msg.innerHTML = 'Als dit adres toegang heeft, staat er nu een mail met een inloglink in je mailbox. De link werkt 15 minuten.' + (d.devLink ? '<br><br>Testlink (enkel lokaal): <a href="' + h(d.devLink) + '">inloggen</a>' : '');
          } else { msg.className = 'msg-err'; msg.textContent = d.error === 'rate' ? 'Te veel pogingen. Probeer later opnieuw.' : 'Dat lukte niet. Probeer opnieuw.'; }
        })
        .catch(function () { msg.className = 'msg-err'; msg.textContent = 'Dat lukte niet. Probeer opnieuw.'; })
        .then(function () { b.disabled = false; tsReset(ts); });
    });
  }

  var tsP = null, sitekey = null;
  function loadTs() {
    if (tsP) return tsP;
    tsP = fetch('/api/config').then(function (r) { return r.json(); }).then(function (c) {
      sitekey = c.turnstileSiteKey;
      return new Promise(function (res) { window.ghTsReady = res; var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=ghTsReady'; s.async = true; document.head.appendChild(s); });
    });
    return tsP;
  }
  function renderTs(el) { el.setAttribute('data-wid', window.turnstile.render(el, { sitekey: sitekey, language: 'nl', theme: 'light', size: 'flexible' })); }
  function tsToken(el) { var id = el.getAttribute('data-wid'); return id && window.turnstile ? window.turnstile.getResponse(id) : ''; }
  function tsReset(el) { var id = el.getAttribute('data-wid'); if (id && window.turnstile) window.turnstile.reset(id); }

  /* ---------- na inloggen ---------- */
  function shell() {
    who.innerHTML = '<span>' + h(me.email) + '</span> &nbsp; <button class="textlink" type="button" id="logout" style="all:unset;cursor:pointer;border-bottom:1px solid currentColor;font-family:var(--sans);font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase">Uitloggen</button>';
    document.getElementById('logout').addEventListener('click', function () { api('/logout', { method: 'POST' }).then(function () { location.href = '/beheer/'; }); });
    var tabs = [['boekingen', 'Boekingen'], ['kalender', 'Kalender'], ['instellingen', 'Instellingen']];
    if (me.superadmin) tabs.push(['toegang', 'Toegang'], ['logboek', 'Logboek']);
    var warn = '';
    if (me.payment !== 'viva') warn += '<p class="msg-err" style="margin:0 0 10px"><b>Testmodus:</b> online betalen (Viva Wallet) is nog niet gekoppeld. Boekingen komen binnen als aanvraag zonder betaling.</p>';
    if (!me.google) warn += '<p class="msg-err" style="margin:0 0 10px"><b>Google is nog niet gekoppeld:</b> geen agenda, geen Sheet en geen mails.</p>';
    app.innerHTML = warn + '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button role="tab" type="button" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div><div id="view"></div>';
    [].forEach.call(app.querySelectorAll('[data-tab]'), function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-tab'); shell(); }); });
    ({ boekingen: bookings, kalender: calendar, instellingen: settings, toegang: access, logboek: logbook })[tab]();
  }
  var view = function () { return document.getElementById('view'); };

  var UNITS = { v1: 'Verdieping 1', v2: 'Verdieping 2' };
  function unitLabel(id) { return UNITS[id] || id || ''; }
  function bookings(scope) {
    scope = scope || 'upcoming';
    view().innerHTML = '<div class="btns" style="margin-bottom:16px"><button class="btn' + (scope === 'upcoming' ? '' : ' line') + '" data-s="upcoming" type="button">Komend</button><button class="btn' + (scope === 'past' ? '' : ' line') + '" data-s="past" type="button">Voorbij</button></div><div id="bl">Laden…</div>';
    [].forEach.call(view().querySelectorAll('[data-s]'), function (b) { b.addEventListener('click', function () { bookings(b.getAttribute('data-s')); }); });
    api('/bookings?scope=' + scope).then(function (d) {
      var el = document.getElementById('bl');
      if (!d.bookings.length) { el.innerHTML = '<p>Geen boekingen.</p>'; return; }
      el.innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Woning</th><th>Gast</th><th>Contact</th><th>Pers.</th><th>Bedrag</th><th>Status</th><th></th></tr></thead><tbody>' +
        d.bookings.map(function (b) {
          return '<tr><td><b>' + dlong(b.checkin) + '</b><br>tot ' + dlong(b.checkout) + '<br><span class="note">' + b.nights + ' n. · ' + h(b.ref) + '</span></td><td>' + h(unitLabel(b.unit)) + '</td>' +
            '<td>' + (b.anonymised ? '<i>gewist</i>' : h(b.name)) + (b.note ? '<br><span class="note">' + h(b.note) + '</span>' : '') + '</td>' +
            '<td>' + (b.email ? '<a href="mailto:' + h(b.email) + '">' + h(b.email) + '</a><br><a href="tel:' + h(b.phone) + '">' + h(b.phone) + '</a>' : '') + '</td>' +
            '<td>' + b.guests + '</td><td>' + euro(b.amount) + '</td><td><span class="st">' + (STATUS[b.status] || b.status) + '</span></td>' +
            '<td>' + (b.status === 'confirmed' || b.status === 'request' ? '<button type="button" class="textlink" style="all:unset;cursor:pointer;border-bottom:1px solid currentColor;font-size:12px" data-c="' + b.id + '" data-r="' + h(b.ref) + '">Annuleren</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="note" style="margin-top:12px">Persoonsgegevens worden automatisch gewist 12 maanden na vertrek. Terugbetalen gebeurt in Viva Wallet.</p>';
      [].forEach.call(el.querySelectorAll('[data-c]'), function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Boeking ' + b.getAttribute('data-r') + ' annuleren? Het blok verdwijnt uit de agenda. Terugbetalen doe je zelf in Viva Wallet.')) return;
          api('/bookings/' + b.getAttribute('data-c') + '/cancel', { method: 'POST' }).then(function (r) { if (r.ok) bookings(scope); else alert('Annuleren lukte niet.'); });
        });
      });
    }).catch(function () {});
  }

  var calMonth = null, calUnit = 'v1';
  function calendar(fresh) {
    view().innerHTML = '<p>Laden…</p>';
    api('/calendar' + (fresh ? '?fresh=1' : '')).then(function (d) {
      if (!calMonth) calMonth = d.today.slice(0, 8) + '01';
      d.units.forEach(function (u) { UNITS[u.id] = u.name; });
      if (!d.google[calUnit]) calUnit = d.units[0].id;
      var g = {}; (d.google[calUnit] || []).forEach(function (n) { g[n] = 1; });
      var ubtns = '<div class="btns" style="margin-bottom:14px">' + d.units.map(function (u) { return '<button class="btn' + (u.id === calUnit ? '' : ' line') + '" type="button" data-u="' + h(u.id) + '" aria-pressed="' + (u.id === calUnit) + '">' + h(u.name) + '</button>'; }).join('') + '</div>';
      var first = new Date(calMonth + 'T00:00:00Z'), y = first.getUTCFullYear(), m = first.getUTCMonth();
      var title = new Intl.DateTimeFormat('nl-BE', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
      var off = (first.getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      var html = ubtns + '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px"><div class="btns"><button class="btn line" type="button" id="cp">‹ Vorige</button><button class="btn line" type="button" id="cn">Volgende ›</button></div><h2 style="margin:0;font-size:36px">' + title + '</h2><button class="btn line" type="button" id="cr">Agenda opnieuw lezen</button></div>';
      html += '<div class="acal">' + ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(function (w) { return '<span class="wd">' + w + '</span>'; }).join('');
      for (var i = 0; i < off; i++) html += '<span></span>';
      for (var day = 1; day <= days; day++) {
        var iso = new Date(Date.UTC(y, m, day)).toISOString().slice(0, 10);
        var bks = d.bookings.filter(function (b) { return (b.unit || 'v1') === calUnit && b.checkin <= iso && b.checkout > iso; });
        var gOnly = g[iso] && !bks.length;
        html += '<div class="d' + (gOnly ? ' g' : '') + (iso < d.today ? ' out' : '') + '"><b>' + day + '</b>' + bks.map(function (b) { return '<div class="bk' + (b.status === 'request' ? ' rq' : '') + '" title="' + h(b.name) + '">' + h(b.name || b.ref) + '</div>'; }).join('') + (gOnly ? '<div class="small">blok</div>' : '') + '</div>';
      }
      html += '</div><p class="note" style="margin-top:14px">Donker = boeking via de site (bruin = aanvraag in testmodus). Beige = geblokkeerd in de Google-agenda van deze woning. ' +
        (d.googleConnected ? (d.googleOk ? 'Blokkeren of vrijgeven doe je in Google Calendar; de site neemt het binnen 2 minuten over.' : '<b>Google Calendar was nu niet bereikbaar.</b>') : '<b>Google Calendar is nog niet gekoppeld.</b>') + '</p>';
      view().innerHTML = html;
      document.getElementById('cp').onclick = function () { first.setUTCMonth(m - 1); calMonth = first.toISOString().slice(0, 10); calendar(); };
      document.getElementById('cn').onclick = function () { first.setUTCMonth(m + 1); calMonth = first.toISOString().slice(0, 10); calendar(); };
      document.getElementById('cr').onclick = function () { calendar(true); };
      [].forEach.call(view().querySelectorAll('[data-u]'), function (b) { b.onclick = function () { calUnit = b.getAttribute('data-u'); calendar(); }; });
    }).catch(function () {});
  }

  function settings() {
    view().innerHTML = '<p>Laden…</p>';
    api('/settings').then(function (d) {
      var s = d.settings;
      var num = function (k, label, step, help) { return '<div class="field"><label for="s-' + k + '">' + label + '</label><input id="s-' + k + '" name="' + k + '" type="number" min="0" step="' + step + '" value="' + h(s[k]) + '" inputmode="decimal">' + (help ? '<p class="note" style="margin:6px 0 0">' + help + '</p>' : '') + '</div>'; };
      var time = function (k, label) { return '<div class="field"><label for="s-' + k + '">' + label + '</label><input id="s-' + k + '" name="' + k + '" type="time" value="' + h(s[k]) + '"></div>'; };
      var area = function (k, label) { return '<div class="field"><label for="s-' + k + '">' + label + '</label><textarea id="s-' + k + '" name="' + k + '" rows="8">' + h(s[k]) + '</textarea></div>'; };
      var uf = function (u, i, k, label, type, step) { return '<div class="field"><label for="u' + i + '-' + k + '">' + label + '</label><input id="u' + i + '-' + k + '" data-ui="' + i + '" data-uk="' + k + '" type="' + type + '"' + (type === 'number' ? ' min="0" step="' + step + '" inputmode="decimal"' : '') + ' value="' + h(u[k]) + '"></div>'; };
      var unitsHtml = s.units.map(function (u, i) {
        return '<fieldset style="border:0;padding:0;margin:0"><legend style="font-family:var(--serif);font-size:26px;margin-bottom:8px">' + h(u.nameNl) + '</legend><div class="gridset">' +
          uf(u, i, 'nameNl', 'Naam (Nederlands)', 'text') + uf(u, i, 'nameFr', 'Naam (Frans)', 'text') + uf(u, i, 'price', 'Prijs per nacht (€)', 'number', '0.01') +
          uf(u, i, 'baseGuests', 'Personen in die prijs', 'number', '1') + uf(u, i, 'extraPerPerson', 'Per extra persoon per nacht (€)', 'number', '0.01') + uf(u, i, 'maxGuests', 'Maximum aantal personen', 'number', '1') + '</div></fieldset>';
      }).join('');
      view().innerHTML = '<form class="form box" id="sf"><h2 style="font-size:34px;margin:0">Woningen en prijs</h2>' + unitsHtml +
        '<h2 style="font-size:34px;margin:18px 0 0">Verblijf</h2><div class="gridset">' + num('cleaningFee', 'Schoonmaakkost per verblijf (€)', '0.01', '0 = inbegrepen') + num('touristTaxPerPersonNight', 'Toeristenbelasting p.p. per nacht (€)', '0.01') +
        num('minNights', 'Minimum aantal nachten', '1') + num('monthsAhead', 'Boekbaar tot hoeveel maanden vooruit', '1') +
        time('checkinTime', 'Aankomst vanaf') + time('checkoutTime', 'Vertrek voor') + '</div>' +
        '<label class="check"><input type="checkbox" name="testPrices" id="s-testPrices"' + (s.testPrices ? ' checked' : '') + '><span>Toon op de site dat de prijzen <b>testprijzen</b> zijn (uitvinken zodra de echte prijzen ingevuld zijn)</span></label>' +
        '<h2 style="font-size:34px;margin:18px 0 0">Annuleren</h2><div class="cols2" style="gap:18px">' + area('cancelNl', 'Annuleringsregels (Nederlands)') + area('cancelFr', 'Annuleringsregels (Frans)') + '</div>' +
        '<h2 style="font-size:34px;margin:18px 0 0">Verhuurvoorwaarden</h2><div class="cols2" style="gap:18px">' + area('termsNl', 'Verhuurvoorwaarden (Nederlands)') + area('termsFr', 'Verhuurvoorwaarden (Frans)') + '</div>' +
        '<div id="sf-msg" role="alert"></div><div class="btns"><button class="btn" type="submit">Bewaren</button><a class="btn line" href="/voorwaarden/" target="_blank" rel="noopener">Bekijk op de site</a></div></form>';
      document.getElementById('sf').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, data = {};
        [].forEach.call(f.elements, function (el) { if (!el.name) return; data[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
        data.units = s.units.map(function (u, i) { var o = { id: u.id }; [].forEach.call(f.querySelectorAll('[data-ui="' + i + '"]'), function (el) { o[el.getAttribute('data-uk')] = el.value; }); return o; });
        var msg = document.getElementById('sf-msg');
        api('/settings', { method: 'PUT', body: JSON.stringify(data) }).then(function (r) {
          msg.className = r.ok ? 'msg-ok' : 'msg-err';
          msg.textContent = r.ok ? 'Bewaard. De site toont de nieuwe waarden meteen.' : 'Niet bewaard: controleer ' + (r.error === 'waarde:units' ? 'de woningen (het maximum moet minstens het aantal personen in de prijs zijn)' : String(r.error || '').replace('waarde:', '')) + '.';
        }).catch(function () {});
      });
    }).catch(function () {});
  }

  function access() {
    view().innerHTML = '<p>Laden…</p>';
    api('/access').then(function (d) {
      view().innerHTML = '<div class="box"><h2 style="font-size:34px">Toegang tot het beheer</h2><p>Enkel deze e-mailadressen kunnen inloggen. Alleen de superbeheerder (' + h(d.superadmins.join(', ')) + ') ziet deze pagina.</p>' +
        '<div class="tbl-wrap" style="margin-bottom:22px"><table class="tbl"><thead><tr><th>E-mail</th><th>Naam</th><th>Toegevoegd</th><th></th></tr></thead><tbody>' +
        (d.admins.length ? d.admins.map(function (a) { return '<tr><td>' + h(a.email) + '</td><td>' + h(a.name) + '</td><td>' + h((a.added_at || '').slice(0, 10)) + '</td><td><button type="button" style="all:unset;cursor:pointer;border-bottom:1px solid currentColor;font-family:var(--sans);font-size:12px" data-del="' + h(a.email) + '">Verwijderen</button></td></tr>'; }).join('') : '<tr><td colspan="4">Nog niemand toegevoegd.</td></tr>') +
        '</tbody></table></div><form class="form" id="af"><div class="row"><div class="field"><label for="af-email">E-mailadres</label><input id="af-email" type="email" required></div><div class="field"><label for="af-name">Naam</label><input id="af-name"></div></div><div id="af-msg" role="alert"></div><div class="btns"><button class="btn" type="submit">Toegang geven</button></div></form></div>';
      document.getElementById('af').addEventListener('submit', function (e) {
        e.preventDefault();
        api('/access', { method: 'POST', body: JSON.stringify({ email: document.getElementById('af-email').value, name: document.getElementById('af-name').value }) }).then(function (r) {
          if (r.ok) access(); else { var m = document.getElementById('af-msg'); m.className = 'msg-err'; m.textContent = 'Dat e-mailadres klopt niet.'; }
        }).catch(function () {});
      });
      [].forEach.call(view().querySelectorAll('[data-del]'), function (b) {
        b.addEventListener('click', function () {
          if (!confirm(b.getAttribute('data-del') + ' de toegang ontnemen? Die persoon wordt meteen uitgelogd.')) return;
          api('/access?email=' + encodeURIComponent(b.getAttribute('data-del')), { method: 'DELETE' }).then(function () { access(); }).catch(function () {});
        });
      });
    }).catch(function () {});
  }

  function logbook() {
    api('/log').then(function (d) {
      view().innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Wanneer</th><th>Wat</th><th>Detail</th></tr></thead><tbody>' +
        d.log.map(function (r) { return '<tr><td style="white-space:nowrap">' + h(r.at.slice(0, 16).replace('T', ' ')) + '</td><td>' + h(r.kind) + '</td><td>' + h(r.detail) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }).catch(function () {});
  }

  fetch('/api/admin/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
    if (d.ok) { me = d; history.replaceState(null, '', '/beheer/'); shell(); } else login();
  }).catch(login);
})();
