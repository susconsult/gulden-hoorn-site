/* Verhuurvoorwaarden: tekst komt uit het beheer */
(function () {
  var root = document.getElementById('terms');
  if (!root) return;
  var fr = root.getAttribute('data-lang') === 'fr';
  fetch('/api/terms').then(function (r) { return r.json(); }).then(function (d) {
    var v = { checkinTime: d.checkinTime, checkoutTime: d.checkoutTime, maxGuests: d.maxGuests, minNights: d.minNights, cancel: fr ? d.cancelFr : d.cancelNl, terms: fr ? d.termsFr : d.termsNl };
    [].forEach.call(root.querySelectorAll('[data-t]'), function (el) { el.textContent = v[el.getAttribute('data-t')]; });
  }).catch(function () {
    [].forEach.call(root.querySelectorAll('.pre'), function (el) { el.textContent = fr ? 'Les conditions n’ont pas pu être chargées. Rechargez la page.' : 'De voorwaarden konden niet laden. Herlaad de pagina.'; });
  });
})();
