/* Contact- en zaalformulier */
(function () {
  var forms = [].slice.call(document.querySelectorAll('.js-form'));
  var T = {
    nl: { sending: 'Versturen…', ok: 'Bedankt! Je bericht is goed ontvangen. We antwoorden zo snel mogelijk.', ts: 'Even wachten: de beveiligingscontrole is nog niet klaar.', fields: 'Vul de verplichte velden in (met een geldig e-mailadres).', err: 'Er ging iets mis. Probeer opnieuw, of mail naar info@deguldenhoorn.be.', send: 'Versturen' },
    fr: { sending: 'Envoi…', ok: 'Merci ! Votre message a bien été reçu. Nous répondons au plus vite.', ts: 'Un instant : le contrôle de sécurité n’est pas encore prêt.', fields: 'Remplissez les champs obligatoires (avec une adresse e-mail valide).', err: 'Une erreur est survenue. Réessayez ou écrivez à info@deguldenhoorn.be.', send: 'Envoyer' },
  };
  forms.forEach(function (f) {
    var l = f.getAttribute('data-lang') === 'fr' ? 'fr' : 'nl', t = T[l];
    var ts = f.querySelector('.ts'), msg = f.querySelector('.js-msg'), btn = f.querySelector('button[type=submit]');
    var start = function () { window.ghTs && window.ghTs.render(ts); };
    f.addEventListener('focusin', start, { once: true });
    f.addEventListener('pointerdown', start, { once: true });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.className = 'js-msg'; msg.textContent = '';
      if (!f.checkValidity()) { msg.className = 'js-msg msg-err'; msg.textContent = t.fields; f.reportValidity(); return; }
      var token = window.ghTs ? window.ghTs.token(ts) : '';
      if (!token) { start(); msg.className = 'js-msg msg-err'; msg.textContent = t.ts; return; }
      var data = { type: f.getAttribute('data-type'), lang: l, turnstile: token };
      [].forEach.call(f.elements, function (el) { if (el.name) data[el.name] = el.value; });
      btn.disabled = true; btn.textContent = t.sending;
      fetch('/api/form', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.ok) { f.reset(); msg.className = 'js-msg msg-ok'; msg.textContent = t.ok; }
          else { msg.className = 'js-msg msg-err'; msg.textContent = t.err; }
        })
        .catch(function () { msg.className = 'js-msg msg-err'; msg.textContent = t.err; })
        .then(function () { btn.disabled = false; btn.textContent = t.send; window.ghTs.reset(ts); });
    });
  });
})();
