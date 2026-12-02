/* Bevestiging na het boeken of betalen */
(function () {
  var root = document.getElementById('bk-status');
  if (!root) return;
  var l = root.getAttribute('data-lang') === 'fr' ? 'fr' : 'nl', loc = l === 'fr' ? 'fr-BE' : 'nl-BE';
  var T = {
    nl: { ok: 'Je boeking is bevestigd', okT: 'Bedankt! Je betaling is ontvangen en het huis is voor jou gereserveerd. Je krijgt een bevestiging per mail.',
      req: 'Je aanvraag is verstuurd', reqT: 'Bedankt! Online betalen is nog niet actief: we nemen zo snel mogelijk contact met je op om je verblijf te bevestigen.',
      wait: 'Je betaling wordt verwerkt', waitT: 'Dat kan even duren. Je krijgt een mail zodra de betaling bevestigd is. Je mag deze pagina sluiten.',
      fail: 'De betaling is niet gelukt', failT: 'Er is niets aangerekend. Probeer opnieuw of mail naar holiday@deguldenhoorn.be.',
      cancel: 'Deze boeking is geannuleerd', cancelT: 'Vragen? Mail naar holiday@deguldenhoorn.be.',
      nf: 'Boeking niet gevonden', nfT: 'We vinden deze boeking niet. Mail naar holiday@deguldenhoorn.be met je naam en data.',
      ref: 'Boekingsnummer', unit: 'Woning', in: 'Aankomst', out: 'Vertrek', g: 'Personen', tot: 'Totaal', from: 'vanaf', until: 'tot', again: 'Opnieuw proberen' },
    fr: { ok: 'Votre réservation est confirmée', okT: 'Merci ! Votre paiement a été reçu et la maison vous est réservée. Vous recevez une confirmation par e-mail.',
      req: 'Votre demande est envoyée', reqT: 'Merci ! Le paiement en ligne n’est pas encore actif : nous vous contactons au plus vite pour confirmer votre séjour.',
      wait: 'Votre paiement est en cours de traitement', waitT: 'Cela peut prendre un moment. Vous recevrez un e-mail dès que le paiement est confirmé. Vous pouvez fermer cette page.',
      fail: 'Le paiement n’a pas abouti', failT: 'Rien n’a été débité. Réessayez ou écrivez à holiday@deguldenhoorn.be.',
      cancel: 'Cette réservation est annulée', cancelT: 'Une question ? Écrivez à holiday@deguldenhoorn.be.',
      nf: 'Réservation introuvable', nfT: 'Nous ne trouvons pas cette réservation. Écrivez à holiday@deguldenhoorn.be avec votre nom et vos dates.',
      ref: 'Numéro de réservation', unit: 'Logement', in: 'Arrivée', out: 'Départ', g: 'Personnes', tot: 'Total', from: 'à partir de', until: 'avant', again: 'Réessayer' },
  }[l];
  var q = new URLSearchParams(location.search), tries = 0;
  var title = document.getElementById('bs-title'), text = document.getElementById('bs-text'), info = document.getElementById('bs-info');
  var long = function (s) { return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(s + 'T00:00:00Z')); };
  var set = function (a, b) { title.textContent = a; text.textContent = b; };
  function show(d) {
    var rows = [[T.ref, d.ref], [T.unit, d.unitName || ''], [T.in, long(d.checkin) + ', ' + T.from + ' ' + d.checkinTime], [T.out, long(d.checkout) + ', ' + T.until + ' ' + d.checkoutTime], [T.g, d.guests], [T.tot, new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR' }).format(d.amount)]];
    info.innerHTML = rows.map(function (r) { return '<div><dt></dt><dd></dd></div>'; }).join('');
    [].forEach.call(info.children, function (el, i) { el.children[0].textContent = rows[i][0]; el.children[1].textContent = rows[i][1]; });
    info.hidden = false;
  }
  function check() {
    var url = '/api/booking?' + (q.get('s') ? 's=' + encodeURIComponent(q.get('s')) + '&t=' + encodeURIComponent(q.get('t') || '') : 'ref=' + encodeURIComponent(q.get('ref') || ''));
    fetch(url).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) { if (q.get('s') && !q.get('t')) return set(T.fail, T.failT); return set(T.nf, T.nfT); }
      if (d.lang && d.lang !== l) { location.replace((d.lang === 'fr' ? '/fr/reservation/' : '/boeking/') + location.search); return; }
      if (d.status === 'confirmed') { set(T.ok, T.okT); show(d); }
      else if (d.status === 'request') { set(T.req, T.reqT); show(d); }
      else if (d.status === 'cancelled') set(T.cancel, T.cancelT);
      else if (!q.get('t')) set(T.fail, T.failT);
      else if (tries++ < 8) { set(T.wait, T.waitT); show(d); setTimeout(check, 4000); }
      else set(T.wait, T.waitT);
    }).catch(function () { set(T.nf, T.nfT); });
  }
  check();
})();
