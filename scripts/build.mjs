// Bouwt alle pagina's (NL en FR) naar public/. Geen pakketten nodig.
// Draaien: node scripts/build.mjs   (daarna de gewijzigde bestanden in public/ committen)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { MENU, MENU_TEASER } from './menu.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const BASE = 'https://www.deguldenhoorn.be';
const CSS = readFileSync(ROOT + 'scripts/site.css', 'utf8').replace(/\n\s*/g, '\n').replace(/\/\*[^*]*\*\//g, '').trim();
const IMG = JSON.parse(readFileSync(ROOT + 'scripts/images.json', 'utf8'));
const V = Date.now().toString(36); // versie voor JS-bestanden

const R = {
  home: { nl: '/', fr: '/fr/' },
  huis: { nl: '/vakantiehuis/', fr: '/fr/maison-de-vacances/' },
  v1: { nl: '/vakantiehuis/verdieping-1/', fr: '/fr/maison-de-vacances/1er-etage/' },
  v2: { nl: '/vakantiehuis/verdieping-2/', fr: '/fr/maison-de-vacances/2e-etage/' },
  kaart: { nl: '/kaart/', fr: '/fr/carte/' },
  zaal: { nl: '/zaal/', fr: '/fr/salle/' },
  contact: { nl: '/contact/', fr: '/fr/contact/' },
  airbnb: { nl: '/airbnb-halle/', fr: '/fr/airbnb-hal/' },
  overnachten: { nl: '/overnachten-halle/', fr: '/fr/logement-hal/' },
  cafe: { nl: '/cafe-halle/', fr: '/fr/cafe-hal/' },
  voorwaarden: { nl: '/voorwaarden/', fr: '/fr/conditions/' },
  privacy: { nl: '/privacy/', fr: '/fr/confidentialite/' },
  boeking: { nl: '/boeking/', fr: '/fr/reservation/' },
  hans: { nl: '/hans/', fr: '/fr/hans/' },
};
const UNITS = {
  v1: {
    name: { nl: 'Verdieping 1', fr: '1er étage' }, style: { nl: 'Kleurrijk en speels', fr: 'Coloré et ludique' },
    photo: 'woonkamer', alt: { nl: 'De woonkamer op de eerste verdieping, met rode zetel', fr: 'Le salon du 1er étage, avec canapé rouge' },
    title: { nl: 'Verdieping 1, kleurrijk en speels', fr: 'Le 1er étage, coloré et ludique' },
    lead: { nl: 'De vakantiewoning op de eerste verdieping, ingericht door interieurarchitecten Dries Otten en Axelle Vertommen.', fr: 'Le logement du 1er étage, aménagé par les architectes d’intérieur Dries Otten et Axelle Vertommen.' },
    short: { nl: 'Ingericht door interieurarchitecten Dries Otten en Axelle Vertommen.', fr: 'Aménagé par les architectes d’intérieur Dries Otten et Axelle Vertommen.' },
    h2: { nl: 'Kleur boven de Grote Markt', fr: 'De la couleur sur la Grand-Place' },
    text: { nl: ['Interieurarchitecten Dries Otten en Axelle Vertommen gaven deze woning een kleurrijke en speelse stijl, met veel licht van de ramen aan de Grote Markt.', 'Even groot en even goed uitgerust als de woning op de tweede verdieping, aan dezelfde prijs.'], fr: ['Les architectes d’intérieur Dries Otten et Axelle Vertommen ont donné à ce logement un style coloré et ludique, avec beaucoup de lumière par les fenêtres sur la Grand-Place.', 'Même taille, même équipement et même prix que le logement du 2e étage.'] },
    photos: [['woonkamer', { nl: 'De woonkamer', fr: 'Le salon' }], ['slaapkamer', { nl: 'De slaapkamer', fr: 'La chambre' }], ['eettafel', { nl: 'De eettafel aan de ramen', fr: 'La table à manger près des fenêtres' }], ['basiliek', { nl: 'Zicht op de basiliek', fr: 'Vue sur la basilique' }]],
    seoTitle: { nl: 'Vakantiewoning verdieping 1 op de Grote Markt van Halle · De Gulden Hoorn', fr: 'Logement 1er étage sur la Grand-Place de Hal · De Gulden Hoorn' },
    seoDesc: { nl: 'De kleurrijke vakantiewoning op de eerste verdieping van De Gulden Hoorn, ingericht door Dries Otten en Axelle Vertommen. Bekijk de vrije data en boek rechtstreeks.', fr: 'Le logement coloré du 1er étage de De Gulden Hoorn, aménagé par Dries Otten et Axelle Vertommen. Voyez les dates libres et réservez directement.' },
  },
  v2: {
    name: { nl: 'Verdieping 2', fr: '2e étage' }, style: { nl: 'Klassiek en historisch', fr: 'Classique et historique' },
    photo: 'gevel', alt: { nl: 'De gevel van De Gulden Hoorn aan de Grote Markt', fr: 'La façade de De Gulden Hoorn sur la Grand-Place' },
    title: { nl: 'Verdieping 2, klassiek en historisch', fr: 'Le 2e étage, classique et historique' },
    lead: { nl: 'De vakantiewoning op de tweede verdieping, met historische plafond- en muurschilderingen.', fr: 'Le logement du 2e étage, avec des peintures historiques au plafond et aux murs.' },
    short: { nl: 'Met historische plafond- en muurschilderingen, met liefde voor de erfgoedwaarde ingericht.', fr: 'Avec des peintures historiques au plafond et aux murs, aménagé avec amour pour sa valeur patrimoniale.' },
    h2: { nl: 'Wonen in een stuk erfgoed', fr: 'Habiter un morceau de patrimoine' },
    text: { nl: ['De tweede verdieping heeft historische plafond- en muurschilderingen en is met liefde voor de erfgoedwaarde ingericht, iets klassieker van stijl.', 'Even groot en even goed uitgerust als de woning op de eerste verdieping, aan dezelfde prijs.'], fr: ['Le 2e étage a des peintures historiques au plafond et aux murs, et a été aménagé avec amour pour sa valeur patrimoniale, dans un style plus classique.', 'Même taille, même équipement et même prix que le logement du 1er étage.'] },
    photos: [],
    seoTitle: { nl: 'Vakantiewoning verdieping 2 op de Grote Markt van Halle · De Gulden Hoorn', fr: 'Logement 2e étage sur la Grand-Place de Hal · De Gulden Hoorn' },
    seoDesc: { nl: 'De klassieke vakantiewoning op de tweede verdieping van De Gulden Hoorn, met historische plafond- en muurschilderingen. Bekijk de vrije data en boek rechtstreeks.', fr: 'Le logement classique du 2e étage de De Gulden Hoorn, avec des peintures historiques au plafond et aux murs. Voyez les dates libres et réservez directement.' },
  },
};
const tr = (o, l) => (o && typeof o === 'object' && 'nl' in o ? o[l] : o);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function img(name, alt, { sizes = '(max-width: 900px) 100vw, 50vw', eager = false, pos = '', cls = '' } = {}) {
  const m = IMG[name];
  const set = m.sizes.map((w) => `/assets/img/${name}-${w}.webp ${w}w`).join(', ');
  const mid = m.sizes.includes(800) ? 800 : m.sizes[m.sizes.length - 1];
  const w = 800, h = Math.round((800 * m.h) / m.w);
  return `<img src="/assets/img/${name}-${mid}.webp" srcset="${set}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${pos ? ` style="object-position:${pos}"` : ''}${cls ? ` class="${cls}"` : ''}>`;
}

const HOURS = {
  nl: [['Woensdag', '16u – 22u', 3], ['Donderdag', '10u – 22u', 4], ['Vrijdag', '16u – 00u', 5], ['Zaterdag', '10u – 00u', 6], ['Elke 3de zondag', '9u – 13u', 0]],
  fr: [['Mercredi', '16h – 22h', 3], ['Jeudi', '10h – 22h', 4], ['Vendredi', '16h – 00h', 5], ['Samedi', '10h – 00h', 6], ['Chaque 3e dimanche', '9h – 13h', 0]],
};
const SHORT_HOURS = { nl: ['Wo 16–22', 'Do 10–22', 'Vr 16–00', 'Za 10–00'], fr: ['Me 16–22', 'Je 10–22', 'Ve 16–00', 'Sa 10–00'] };

const UI = {
  nl: {
    skip: 'Naar de inhoud', nav: [['huis', 'Vakantiehuis'], ['kaart', 'Kaart'], ['zaal', 'Zaal'], ['home#verhaal', 'Verhaal'], ['hans', 'Hans'], ['contact', 'Contact']],
    book: 'Boek je verblijf', menu: 'Menu', close: 'Sluiten', open: 'Menu openen', mainnav: 'Hoofdmenu', langnav: 'Taal',
    addr: 'Grote Markt 15 · Halle', foot: { cafe: 'Café en events', huis: 'Vakantiehuis', follow: 'Volg ons', more: 'Meer', hours: 'Open' },
    footLinks: [['kaart', 'De kaart'], ['huis', 'Het vakantiehuis'], ['zaal', 'Zaal huren'], ['contact', 'Contact'], ['voorwaarden', 'Verhuurvoorwaarden'], ['privacy', 'Privacy']],
    seoLinks: [['airbnb', 'Airbnb in Halle?'], ['overnachten', 'Overnachten in Halle'], ['cafe', 'Café in Halle']],
    home: 'Home',
  },
  fr: {
    skip: 'Aller au contenu', nav: [['huis', 'Maison de vacances'], ['kaart', 'Carte'], ['zaal', 'Salle'], ['home#verhaal', 'Histoire'], ['hans', 'Hans'], ['contact', 'Contact']],
    book: 'Réserver un séjour', menu: 'Menu', close: 'Fermer', open: 'Ouvrir le menu', mainnav: 'Menu principal', langnav: 'Langue',
    addr: 'Grote Markt 15 · Hal', foot: { cafe: 'Café et événements', huis: 'Maison de vacances', follow: 'Suivez-nous', more: 'Plus', hours: 'Ouvert' },
    footLinks: [['kaart', 'La carte'], ['huis', 'La maison de vacances'], ['zaal', 'Louer la salle'], ['contact', 'Contact'], ['voorwaarden', 'Conditions de location'], ['privacy', 'Confidentialité']],
    seoLinks: [['airbnb', 'Un Airbnb à Hal ?'], ['overnachten', 'Logement à Hal'], ['cafe', 'Café à Hal']],
    home: 'Accueil',
  },
};
const href = (key, l) => { const [k, hash] = key.split('#'); return R[k][l] + (hash ? '#' + hash : ''); };

function langSwitch(key, l) {
  const other = l === 'nl' ? 'fr' : 'nl';
  const a = `<a href="${R[key][other]}" hreflang="${other}" lang="${other}" aria-label="${other === 'fr' ? 'Version française' : 'Nederlandse versie'}">${other.toUpperCase()}</a>`;
  const me = `<span aria-current="true">${l.toUpperCase()}</span>`;
  return `<div class="lang" role="navigation" aria-label="${UI[l].langnav}">${l === 'nl' ? me + a : a + me}</div>`;
}

function navLinks(key, l) {
  return UI[l].nav.map(([k, label]) => `<a href="${href(k, l)}"${k === key || (k === 'huis' && (key === 'v1' || key === 'v2')) ? ' aria-current="page"' : ''}>${label}</a>`).join('');
}

function bar(key, l) {
  const u = UI[l];
  return `<header class="bar" id="bar"><div class="in"><a class="logo" href="${R.home[l]}" aria-label="De Gulden Hoorn, ${u.home}"><img src="/assets/img/mono-mahonie.png" width="147" height="150" alt="De Gulden Hoorn"></a>
<nav class="nav lab" aria-label="${u.mainnav}">${navLinks(key, l)}</nav>
<div class="right">${langSwitch(key, l)}<a class="btn" href="${R.huis[l]}#boeken">${u.book}</a><button class="burger lab" type="button" aria-controls="menu" aria-expanded="false"><i></i>${u.menu}</button></div></div></header>`;
}

function menuOverlay(key, l) {
  const u = UI[l];
  return `<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="${u.mainnav}"><button class="x lab" type="button">${u.close}</button>
<img class="mlogo" src="/assets/img/mono-wit.png" width="147" height="150" alt="" loading="lazy"><span class="orn" aria-hidden="true"><i></i></span>
<a href="${R.home[l]}">${u.home}</a>${u.nav.map(([k, label]) => `<a href="${href(k, l)}">${label}</a>`).join('')}<a href="${R.huis[l]}#boeken">${u.book}</a>
<span class="orn" aria-hidden="true"><i></i></span>${langSwitch(key, l)}<p class="lab" style="margin:10px 0 0">${u.addr}</p></div>`;
}

function footer(l) {
  const u = UI[l];
  const hours = HOURS[l].map(([d, h]) => `<li>${d}${l === 'fr' ? '\u00a0: ' : ': '}${h}</li>`).join('');
  return `<footer class="foot"><div class="wrap"><div class="grid">
<div><a class="logo" href="${R.home[l]}" aria-label="De Gulden Hoorn"><img src="/assets/img/mono-wit.png" width="147" height="150" alt="De Gulden Hoorn" loading="lazy"></a><p style="margin:0">Grote Markt 15<br>1500 ${l === 'fr' ? 'Hal' : 'Halle'}</p></div>
<div><p class="lab">${u.foot.hours}</p><ul>${hours}</ul></div>
<div><p class="lab">${u.foot.cafe}</p><p style="margin:0 0 14px"><a href="mailto:info@deguldenhoorn.be">info@deguldenhoorn.be</a></p><p class="lab">${u.foot.huis}</p><p style="margin:0 0 14px"><a href="mailto:holiday@deguldenhoorn.be">holiday@deguldenhoorn.be</a></p><p class="lab">${u.foot.follow}</p><p style="margin:0"><a href="https://www.instagram.com/deguldenhoorn" rel="noopener">@deguldenhoorn</a></p></div>
<div><p class="lab">${u.foot.more}</p><ul>${u.footLinks.map(([k, t]) => `<li><a href="${R[k][l]}">${t}</a></li>`).join('')}${u.seoLinks.map(([k, t]) => `<li><a href="${R[k][l]}">${t}</a></li>`).join('')}</ul></div>
</div><div class="base"><span class="sc">De Gulden Hoorn · ${l === 'fr' ? 'Hal' : 'Halle'}</span><span>© 2026 De Gulden Hoorn</span></div></div></footer>`;
}

const LD_CAFE = (l) => ({
  '@context': 'https://schema.org', '@type': 'BarOrPub', name: 'De Gulden Hoorn', url: BASE + R.home[l], image: BASE + '/assets/img/gevel.jpg',
  email: 'info@deguldenhoorn.be', servesCuisine: l === 'fr' ? 'Bières belges et petites assiettes' : 'Belgisch bier en hapjes',
  address: { '@type': 'PostalAddress', streetAddress: 'Grote Markt 15', postalCode: '1500', addressLocality: l === 'fr' ? 'Hal' : 'Halle', addressCountry: 'BE' },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Wednesday', opens: '16:00', closes: '22:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Thursday', opens: '10:00', closes: '22:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Friday', opens: '16:00', closes: '23:59' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '10:00', closes: '23:59' },
  ],
  sameAs: ['https://www.instagram.com/deguldenhoorn'],
});
const LD_HUIS = (l) => ({
  '@context': 'https://schema.org', '@type': 'LodgingBusiness', name: l === 'fr' ? 'Maison de vacances De Gulden Hoorn' : 'Vakantiehuis De Gulden Hoorn',
  url: BASE + R.huis[l], image: BASE + '/assets/img/woonkamer.jpg', email: 'holiday@deguldenhoorn.be',
  address: { '@type': 'PostalAddress', streetAddress: 'Grote Markt 15', postalCode: '1500', addressLocality: l === 'fr' ? 'Hal' : 'Halle', addressCountry: 'BE' },
});

function page({ key, l, title, desc, body, home = false, js = [], noindex = false, ld = null, og = 'gevel', hero = null }) {
  const u = UI[l];
  const alt = l === 'nl' ? 'fr' : 'nl';
  const ldj = ld ? (Array.isArray(ld) ? ld : [ld]).map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('') : '';
  const pre = home
    ? `<link rel="preload" as="image" href="/assets/img/gevel-800.webp" imagesrcset="/assets/img/gevel-480.webp 480w, /assets/img/gevel-800.webp 800w, /assets/img/gevel-1050.webp 1050w" imagesizes="(max-width: 860px) 100vw, 58vw" fetchpriority="high">`
    : hero ? `<link rel="preload" as="image" href="/assets/img/${hero}-800.webp" imagesrcset="${IMG[hero].sizes.map((w) => `/assets/img/${hero}-${w}.webp ${w}w`).join(', ')}" imagesizes="(max-width: 900px) min(100vw, 520px), 480px" fetchpriority="high">` : '';
  const html = `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${BASE}${R[key][l]}">
<link rel="alternate" hreflang="nl" href="${BASE}${R[key].nl}">
<link rel="alternate" hreflang="fr" href="${BASE}${R[key].fr}">
<link rel="alternate" hreflang="x-default" href="${BASE}${R[key].nl}">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${BASE}/assets/img/${og}.jpg">
<meta property="og:locale" content="${l === 'fr' ? 'fr_BE' : 'nl_BE'}">
<meta name="theme-color" content="#4D071D">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/cormorant-garamond-latin-300-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/public-sans-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
${pre}
<style>${CSS}</style>
${ldj}
</head>
<body class="${home ? 'home' : 'sub'}" data-lang="${l}">
<a class="skip" href="#inhoud">${u.skip}</a>
${bar(key, l)}
${menuOverlay(key, l)}
<main id="inhoud">
${body}
</main>
${footer(l)}
<script src="/assets/js/lenis.min.js" defer></script>
<script src="/assets/js/site.js?v=${V}" defer></script>
${js.map((f) => `<script src="/assets/js/${f}.js?v=${V}" defer></script>`).join('\n')}
</body>
</html>
`;
  const file = ROOT + 'public' + R[key][l] + 'index.html';
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  return R[key][l];
}

/* ---------- bouwstenen ---------- */

const kicker = (t) => `<p class="lab kicker">${t}</p>`;
const orn = (style = '') => `<span class="orn" aria-hidden="true"${style ? ` style="${style}"` : ''}><i></i></span>`;
const crumb = (l, label, mid = null) => `<p class="crumb"><a href="${R.home[l]}">${UI[l].home}</a> &nbsp;/&nbsp; ${mid ? `<a href="${R[mid[0]][l]}">${mid[1]}</a> &nbsp;/&nbsp; ` : ''}${label}</p>`;

function menuItem(it, l) {
  const [n, note, p] = it;
  const nn = tr(n, l), no = tr(note, l);
  return `<div class="mi"><span class="n">${esc(nn)}${no ? ` <small>(${esc(no)})</small>` : ''}</span><span class="d" aria-hidden="true"></span><span class="p">${esc(p)}</span></div>`;
}

function phead(l, { label, title, lead, photo, alt, pos = '', btns = '', mid = null }) {
  return `<section class="phead"><div class="wrap"><div class="two">
<div>${crumb(l, label, mid)}${kicker(label)}<h1>${title}</h1><p class="lead-p">${lead}</p>${btns}</div>
<div class="arc r45">${img(photo, alt, { eager: true, pos, sizes: '(max-width: 900px) min(100vw, 520px), 480px' })}</div>
</div></div></section>`;
}

function bookingWidget(l, unit = '') {
  const fr = l === 'fr';
  return `<section class="sec" id="boeken" aria-labelledby="boeken-titel"><div class="wrap">
${kicker(fr ? 'Réserver' : 'Boeken')}<h2 id="boeken-titel">${fr ? 'Choisissez vos dates' : 'Kies je data'}</h2>
<p class="note" id="bk-pricenote" style="margin-top:-10px"></p>
<fieldset class="units" id="bk-units"><legend class="lab">${fr ? '1. Choisissez votre logement' : '1. Kies je woning'}</legend><div class="ugrid"></div></fieldset>
<div class="booking" id="booking" data-lang="${l}"${unit ? ` data-unit="${unit}"` : ''}>
<div class="cal-wrap">
<div class="cal-nav"><button type="button" id="cal-prev" aria-label="${fr ? 'Mois précédent' : 'Vorige maand'}">‹</button><p class="lab" id="cal-hint" aria-live="polite" style="margin:0;text-align:center">${fr ? "Choisissez votre jour d'arrivée" : 'Kies je dag van aankomst'}</p><button type="button" id="cal-next" aria-label="${fr ? 'Mois suivant' : 'Volgende maand'}">›</button></div>
<div class="cal-months" id="cal-months"><p>${fr ? 'Chargement du calendrier…' : 'Kalender laden…'}</p></div>
<div class="cal-legend"><span><i style="background:var(--mah)"></i>${fr ? 'Vos dates' : 'Jouw data'}</span><span><i style="background:#f0e2c6"></i>${fr ? 'Nuits' : 'Nachten'}</span><span><i style="border:1px solid #8b7d80"></i><s>12</s>&nbsp;${fr ? 'Occupé' : 'Bezet'}</span></div>
</div>
<div class="sum" id="sum">
<h3>${fr ? 'Votre séjour' : 'Jouw verblijf'}</h3>
<dl class="info" id="sum-info">
<div><dt>${fr ? 'Logement' : 'Woning'}</dt><dd id="s-unit">–</dd></div>
<div><dt>${fr ? 'Arrivée' : 'Aankomst'}</dt><dd id="s-in">–</dd></div>
<div><dt>${fr ? 'Départ' : 'Vertrek'}</dt><dd id="s-out">–</dd></div>
<div><dt>${fr ? 'Nuits' : 'Nachten'}</dt><dd id="s-n">–</dd></div>
<div><dt>${fr ? 'Séjour' : 'Verblijf'}</dt><dd id="s-lodging">–</dd></div>
<div id="s-clean-row" hidden><dt>${fr ? 'Nettoyage' : 'Schoonmaak'}</dt><dd id="s-clean">–</dd></div>
<div id="s-tax-row" hidden><dt>${fr ? 'Taxe de séjour' : 'Toeristenbelasting'}</dt><dd id="s-tax">–</dd></div>
<div class="total"><dt>${fr ? 'Total' : 'Totaal'}</dt><dd id="s-total">–</dd></div>
</dl>
<form class="form" id="bk-form" novalidate>
<div class="field"><label for="bk-guests">${fr ? 'Personnes' : 'Personen'}</label><select id="bk-guests" name="guests"></select></div>
<div class="field"><label for="bk-name">${fr ? 'Nom' : 'Naam'}</label><input id="bk-name" name="name" autocomplete="name" required></div>
<div class="row"><div class="field"><label for="bk-email">E-mail</label><input id="bk-email" name="email" type="email" autocomplete="email" required></div>
<div class="field"><label for="bk-phone">${fr ? 'Téléphone' : 'Telefoon'}</label><input id="bk-phone" name="phone" type="tel" autocomplete="tel" required></div></div>
<div class="field"><label for="bk-note">${fr ? 'Remarque (facultatif)' : 'Opmerking (niet verplicht)'}</label><textarea id="bk-note" name="note" rows="3" style="min-height:90px"></textarea></div>
<div class="hp" aria-hidden="true"><label for="bk-web">Website</label><input id="bk-web" name="website" tabindex="-1" autocomplete="off"></div>
<label class="check"><input type="checkbox" id="bk-terms" name="terms" required><span>${fr ? `J'accepte les <a href="${R.voorwaarden.fr}" target="_blank" rel="noopener">conditions de location et d'annulation</a>.` : `Ik ga akkoord met de <a href="${R.voorwaarden.nl}" target="_blank" rel="noopener">verhuur- en annuleringsvoorwaarden</a>.`}</span></label>
<div class="ts" id="bk-ts"></div>
<div id="bk-msg" role="alert"></div>
<button class="btn" type="submit" id="bk-submit">${fr ? 'Choisissez d’abord vos dates' : 'Kies eerst je data'}</button>
<p class="note" id="bk-paynote" style="margin:0"></p>
</form>
</div>
</div>
</div></section>`;
}

function contactForm(l, type) {
  const fr = l === 'fr';
  const zaal = type === 'zaal';
  return `<form class="form js-form" data-type="${type}" data-lang="${l}" novalidate>
<div class="row"><div class="field"><label for="${type}-name">${fr ? 'Nom' : 'Naam'}</label><input id="${type}-name" name="name" autocomplete="name" required></div>
<div class="field"><label for="${type}-email">E-mail</label><input id="${type}-email" name="email" type="email" autocomplete="email" required></div></div>
<div class="row"><div class="field"><label for="${type}-phone">${fr ? 'Téléphone' : 'Telefoon'}${zaal ? '' : fr ? ' (facultatif)' : ' (niet verplicht)'}</label><input id="${type}-phone" name="phone" type="tel" autocomplete="tel"${zaal ? ' required' : ''}></div>
${zaal ? `<div class="field"><label for="zaal-date">${fr ? 'Date souhaitée' : 'Gewenste datum'}</label><input id="zaal-date" name="date" type="date" required></div></div>
<div class="row"><div class="field"><label for="zaal-guests">${fr ? 'Nombre de personnes' : 'Aantal personen'}</label><input id="zaal-guests" name="guests" type="number" min="1" max="30" inputmode="numeric" required></div>
<div class="field"><label for="zaal-occasion">${fr ? 'Occasion' : 'Gelegenheid'}</label><input id="zaal-occasion" name="occasion" placeholder="${fr ? 'anniversaire, baby shower…' : 'verjaardag, babyborrel…'}"></div></div>` : '<div></div></div>'}
<div class="field"><label for="${type}-message">${fr ? 'Message' : 'Bericht'}${zaal ? (fr ? ' (facultatif)' : ' (niet verplicht)') : ''}</label><textarea id="${type}-message" name="message"${zaal ? '' : ' required'}></textarea></div>
<div class="hp" aria-hidden="true"><label for="${type}-web">Website</label><input id="${type}-web" name="website" tabindex="-1" autocomplete="off"></div>
<div class="ts"></div>
<div class="js-msg" role="alert"></div>
<div class="btns"><button class="btn" type="submit">${fr ? 'Envoyer' : 'Versturen'}</button></div>
<p class="note" style="margin:0">${fr ? `Nous utilisons vos données uniquement pour répondre à votre demande. <a href="${R.privacy.fr}">Confidentialité</a>` : `We gebruiken je gegevens enkel om je vraag te beantwoorden. <a href="${R.privacy.nl}">Privacy</a>`}</p>
</form>`;
}

const SLIDES = {
  nl: [
    { k: UI.nl.addr, t: ['Een herberg', 'sinds de', 'zestiende eeuw'], p: 'Geuze aan de toog, twee vakantiewoningen boven de zaak en een terras aan de voet van de basiliek.', b1: ['Bekijk de kaart', R.kaart.nl], b2: [UI.nl.book, R.huis.nl + '#boeken'] },
    { k: 'Het café', t: ['Geuze, koffie', 'en een sterk', 'verhaal'], p: 'Lambiek uit de Zennevallei, streekbier en een hapje bij de babbel. Open van woensdag tot zaterdag.', b1: ['Bekijk de kaart', R.kaart.nl], b2: ['Uren en adres', R.contact.nl] },
    { k: 'Het vakantiehuis', t: ['Slapen boven', 'de Grote', 'Markt'], p: 'Twee vakantiewoningen boven het café, recht tegenover de basiliek. Je boekt rechtstreeks bij ons.', b1: ['Bekijk de vrije data', R.huis.nl + '#boeken'], b2: ['Ontdek het huis', R.huis.nl] },
    { k: 'Het terras', t: ['Een geuze', 'aan de voet van', 'de basiliek'], p: 'Een terras op de Grote Markt van Halle, met zicht op de poort van de basiliek.', b1: ['Bekijk de kaart', R.kaart.nl], b2: ['Uren en adres', R.contact.nl] },
  ],
  fr: [
    { k: UI.fr.addr, t: ['Une auberge', 'depuis le', 'seizième siècle'], p: 'De la gueuze au comptoir, deux logements de vacances au-dessus du café et une terrasse au pied de la basilique.', b1: ['Voir la carte', R.kaart.fr], b2: [UI.fr.book, R.huis.fr + '#boeken'] },
    { k: 'Le café', t: ['Gueuze, café', 'et belles', 'histoires'], p: 'Lambic de la vallée de la Senne, bières régionales et de quoi grignoter. Ouvert du mercredi au samedi.', b1: ['Voir la carte', R.kaart.fr], b2: ['Heures et adresse', R.contact.fr] },
    { k: 'La maison de vacances', t: ['Dormir', 'sur la', 'Grand-Place'], p: 'Deux logements de vacances au-dessus du café, face à la basilique. Réservez directement chez nous.', b1: ['Voir les dates libres', R.huis.fr + '#boeken'], b2: ['Découvrir la maison', R.huis.fr] },
    { k: 'La terrasse', t: ['Une gueuze', 'au pied de', 'la basilique'], p: 'Une terrasse sur la Grand-Place de Hal, face au portail de la basilique.', b1: ['Voir la carte', R.kaart.fr], b2: ['Heures et adresse', R.contact.fr] },
  ],
};

/* ---------- pagina's ---------- */

const built = [];

for (const l of ['nl', 'fr']) {
  const fr = l === 'fr';
  const Halle = fr ? 'Hal' : 'Halle';

  /* ===== HOME ===== */
  const figs = [
    ['gevel', fr ? 'La façade en acajou avec les lettres dorées Gulden' : 'De mahoniehouten gevel met de gouden letters Gulden', fr ? 'La vitrine de 1907' : 'De vitrine van 1907', '50% 28%'],
    ['zaal', fr ? 'La salle rouge aux banquettes en chêne' : 'De rode zaal met eiken banken', fr ? 'La salle rouge' : 'De rode zaal', ''],
    ['woonkamer', fr ? 'Le salon de la maison de vacances' : 'De woonkamer van het vakantiehuis', fr ? 'Au-dessus du café' : 'Boven de zaak', ''],
    ['basiliek', fr ? 'La terrasse face à la porte de la basilique' : 'Het terras met zicht op de poort van de basiliek', fr ? 'La terrasse' : 'Het terras', ''],
  ];
  const roman = ['I', 'II', 'III', 'IV'];
  const homeBody = `
<section class="hero dark" id="hero" aria-label="De Gulden Hoorn">
<div class="left">
<div class="top"><a class="logo" href="${R.home[l]}" aria-label="De Gulden Hoorn"><img src="/assets/img/mono-wit.png" width="147" height="150" alt="De Gulden Hoorn"></a>
<nav class="lab" aria-label="${UI[l].mainnav}">${UI[l].nav.slice(0, 5).map(([k, t]) => `<a class="tl" href="${href(k, l)}">${t}</a>`).join('')}${langSwitch('home', l)}<button class="burger lab" type="button" aria-controls="menu" aria-expanded="false"><i></i>${UI[l].menu}</button></nav></div>
<div class="mid">
${SLIDES[l].map((sl, i) => `<div class="st${i ? '' : ' on'}"${i ? ' aria-hidden="true" inert' : ''}>
<p class="lab kicker">${sl.k}</p>
<${i ? 'p' : 'h1'} class="h1">${sl.t.map((x) => `<span class="ln"><span>${x}</span></span>`).join('')}</${i ? 'p' : 'h1'}>
<p class="lead-p">${sl.p}</p>
<div class="btns"><a class="btn" href="${sl.b1[1]}">${sl.b1[0]}</a><a class="btn line" href="${sl.b2[1]}">${sl.b2[0]}</a></div>
</div>`).join('\n')}
</div>
<div class="bottom"><div class="hours">${SHORT_HOURS[l].map((h) => `<span>${h}</span>`).join('')}</div>
<div class="snav" role="group" aria-label="${fr ? 'Photos' : "Foto's"}"><button type="button" class="sarrow" id="s-prev" aria-label="${fr ? 'Photo précédente' : 'Vorige foto'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="dots">${figs.map((f, i) => `<button type="button" class="${i ? '' : 'on'}" aria-label="${f[2]}"${i ? '' : ' aria-pressed="true"'}></button>`).join('')}</div><button type="button" class="sarrow" id="s-next" aria-label="${fr ? 'Photo suivante' : 'Volgende foto'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
</div>
<div class="right">
<div class="frame" aria-hidden="true"></div><span class="key" aria-hidden="true"></span><span class="side" aria-hidden="true">${fr ? 'Depuis le XVIe siècle' : 'Sinds de XVIde eeuw'}</span>
<div class="arch" id="arch">
${figs.map((f, i) => `<figure class="${i ? '' : 'on'}">${img(f[0], f[1], { eager: i === 0, pos: f[3], sizes: '(max-width: 860px) 100vw, 58vw' })}<figcaption class="cap"><b class="rn">${roman[i]}</b>${f[2]}</figcaption></figure>`).join('\n')}
<div class="ring" aria-hidden="true"></div>
</div></div>
</section>

<section class="today" aria-label="${fr ? "Aujourd'hui" : 'Vandaag'}"><div class="wrap grid">
<div><p class="lab" style="margin:0 0 8px">${fr ? "Aujourd'hui" : 'Vandaag'}, <span id="dag"></span></p><p class="msg" id="vandaag">${fr ? 'Ouvert du mercredi au samedi, et chaque troisième dimanche du mois.' : 'Open van woensdag tot zaterdag, en elke derde zondag van de maand.'}</p></div>
<div class="rows">${HOURS[l].map(([d, h, n]) => `<div class="leader" data-dag="${n}"><span>${d}</span><span aria-hidden="true"></span><span>${h}</span></div>`).join('')}</div>
</div></section>

<section id="verhaal" class="sec"><div class="wrap two">
<div class="arc r45">${img('vitrine', fr ? 'Statuettes de la Vierge dans la vitrine Art nouveau d’origine' : 'Mariabeelden in de originele art-nouveauvitrine', { sizes: '(max-width: 900px) 100vw, 45vw' })}</div>
<div>${kicker(fr ? "L'histoire" : 'Het verhaal')}
<h2>${fr ? 'D’auberge à boutique de statuettes, et retour' : 'Van herberg tot Mariabeeldenwinkeltje, en weer terug'}</h2>
${fr
    ? `<p class="drop">Au XVIe siècle déjà, ce bâtiment s’appelait De Gulden Hoorn. C’était alors une auberge. Le « hoorn » renvoyait sans doute à une corne à boire, ou même à un coin, plutôt qu’à un cor de chasse. En 1907, la famille Baetens-De Maeght offre à la maison d’angle une façade Art nouveau et y ouvre une boutique d’articles religieux.</p>
<p>Jusque dans les années 2000, les Hallois la connaissaient comme « la boutique des statuettes de la Vierge ». Pèlerins et habitants y achetaient statues et médailles. Par la vitrine latérale, les enfants et les farceurs venaient chercher pétards et attrapes.</p>
<p>Avec vous, nous refaisons de cette maison l’auberge chaleureuse qu’elle a toujours été.</p>`
    : `<p class="drop">De Gulden Hoorn was al in de zestiende eeuw de naam van dit gebouw. Het was toen een herberg. ‘Hoorn’ verwees wellicht naar een drinkhoorn, of zelfs naar een hoek, eerder dan naar een post- of jachthoorn. In 1907 kreeg het hoekhuis een art-nouveaumake-over door de familie Baetens-De Maeght en werd het een winkel met religieuze artikelen.</p>
<p>Tot in de jaren 2000 kenden de Hallenaren het als het Mariabeeldenwinkeltje. Pelgrims en inwoners kochten er heiligenbeelden en medailles. Aan het zijraam kwamen kinderen en grappenmakers petards en fopartikelen halen.</p>
<p>Samen met u maken we dit huis opnieuw tot de warme herberg die het ooit was.</p>`}
<div class="facts"><div><b>${fr ? 'XVIe' : '16de eeuw'}</b>${fr ? 'auberge' : 'herberg'}</div><div><b>1907</b>art nouveau</div><div><b>2026</b>${fr ? 'à nouveau ouvert' : 'weer open'}</div></div>
</div></div></section>

<section id="cafe" class="sec dark"><div class="wrap">
${orn('margin-bottom:56px')}
<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;margin-bottom:48px"><h2 style="margin:0">${fr ? 'Trois vitrines' : 'Drie vitrines'}</h2>
<p style="margin:0;max-width:440px;font-size:16px;opacity:.92">${fr ? 'Un café de 36 places, deux logements de vacances au-dessus et une salle pour votre propre fête.' : 'Een café met 36 plaatsen, twee vakantiewoningen boven de zaak en een zaal voor uw eigen feest.'}</p></div>
<div class="three">
<a class="card" href="${R.kaart[l]}"><div class="arc r34">${img('interieur', fr ? 'Clients attablés dans le café' : 'Gasten aan tafel in het café', { sizes: '(max-width: 900px) 100vw, 33vw' })}</div><p class="lab">${fr ? 'Le café' : 'Het café'}</p><h3>${fr ? 'Gueuze, café et belles histoires' : 'Geuze, koffie en een sterk verhaal'}</h3><p>${fr ? 'Lambic de la vallée de la Senne, bières régionales et de quoi grignoter.' : 'Lambiek uit de Zennevallei, streekbier en een hapje bij de babbel.'}</p></a>
<a class="card" href="${R.huis[l]}"><div class="arc r34">${img('slaapkamer', fr ? 'La chambre de la maison de vacances' : 'De slaapkamer van het vakantiehuis', { sizes: '(max-width: 900px) 100vw, 33vw' })}</div><p class="lab">${fr ? 'La maison de vacances' : 'Het vakantiehuis'}</p><h3>${fr ? 'Dormir sur la Grand-Place' : 'Slapen boven de Grote Markt'}</h3><p>${fr ? 'Deux logements, calmes, lumineux et au cœur de Hal. Voyez les dates libres et réservez tout de suite.' : 'Twee woningen, rustig, licht en midden in Halle. Bekijk de vrije data en boek meteen.'}</p></a>
<a class="card" href="${R.zaal[l]}"><div class="arc r34">${img('tafel', fr ? 'Table fleurie avec une statuette de la Vierge en vase' : 'Tafel met bloemen en een Mariabeeldje als vaas', { sizes: '(max-width: 900px) 100vw, 33vw' })}</div><p class="lab">${fr ? 'Louer la salle' : 'Zaal huren'}</p><h3>${fr ? 'Votre fête, notre auberge' : 'Uw feest, onze herberg'}</h3><p>${fr ? 'Les jours de fermeture, jusqu’à 30 invités. Baby shower, réception ou anniversaire.' : 'Op sluitingsdagen, tot 30 gasten. Babyborrel, koffietafel of verjaardag.'}</p></a>
</div></div></section>

<section id="kaart" class="sec"><div class="wrap">
<div class="menu-head"><img src="/assets/img/mono-mahonie.png" width="147" height="150" alt="" loading="lazy"><h2>${fr ? 'La carte' : 'De kaart'}</h2>${orn()}</div>
<div class="cols2" style="max-width:980px;margin:0 auto">
${[MENU_TEASER.left, MENU_TEASER.right].map((g) => `<div class="mgroup"><h3 class="big">${tr(g.title, l)}</h3>${g.items.map((it) => menuItem(it, l)).join('')}</div>`).join('')}
</div>
<div class="btns" style="justify-content:center;margin-top:12px"><a class="btn line" href="${R.kaart[l]}">${fr ? 'Voir toute la carte' : 'Bekijk de volledige kaart'}</a></div>
</div></section>

<section class="bleed" aria-label="${fr ? 'La façade le soir' : 'De gevel bij avond'}">${img('avond', fr ? 'La façade du café le soir, sur la Grand-Place' : 'De gevel van het café bij avond aan de Grote Markt', { sizes: '100vw', pos: '50% 60%' })}<p class="tag">${fr ? 'À ce soir, sur la Grand-Place' : 'Tot vanavond, op de Grote Markt'}</p></section>
`;
  built.push(page({ key: 'home', l, home: true, ld: LD_CAFE(l),
    title: fr ? 'De Gulden Hoorn · café et maison de vacances sur la Grand-Place de Hal' : 'De Gulden Hoorn · café & vakantiehuis op de Grote Markt in Halle',
    desc: fr ? 'Café De Gulden Hoorn : une auberge chaleureuse au pied de la basilique de Hal, avec gueuze, lambic et bières régionales, deux logements de vacances au-dessus et une salle pour les petites fêtes.' : 'Café De Gulden Hoorn: een warme herberg aan de voet van de basiliek van Halle, met geuze, lambiek en streekbier, twee vakantiewoningen boven de zaak en een zaal voor kleine feesten.',
    body: homeBody }));

  /* ===== VAKANTIEHUIS ===== */
  const huisBody = `
${phead(l, {
    label: fr ? 'Maison de vacances' : 'Vakantiehuis', photo: 'woonkamer', alt: fr ? 'Le salon lumineux avec canapé rouge' : 'De lichte woonkamer met rode zetel',
    title: fr ? 'Dormir au-dessus de la Grand-Place' : 'Slapen boven de Grote Markt',
    lead: fr ? 'Deux logements de vacances au-dessus du café, au 1er et au 2e étage, face à la basilique de Hal. Réservez directement chez nous, sans plateforme intermédiaire.' : 'Twee vakantiewoningen boven het café, op de eerste en de tweede verdieping, recht tegenover de basiliek van Halle. Je boekt rechtstreeks bij ons, zonder platform ertussen.',
    btns: `<div class="btns"><a class="btn" href="#boeken">${fr ? 'Voir les dates libres' : 'Bekijk de vrije data'}</a><a class="btn line" href="${R.voorwaarden[l]}">${fr ? 'Conditions' : 'Voorwaarden'}</a></div>`,
  })}
<section class="sec-tight"><div class="wrap two" style="align-items:start">
<div>${kicker(fr ? 'La maison' : 'Het huis')}<h2>${fr ? 'Au cœur de Hal' : 'Midden in Halle'}</h2>
<p>${fr ? 'Vous logez dans l’un des deux logements, un par étage, du bâtiment historique de De Gulden Hoorn, une ancienne auberge du XVIe siècle avec sa façade Art nouveau de 1907. Le matin, la Grand-Place s’éveille sous vos fenêtres ; le soir, le café vous attend en bas.' : 'Je logeert in een van de twee woningen, één per verdieping, in het historische pand van De Gulden Hoorn, een herberg uit de zestiende eeuw met een art-nouveaugevel uit 1907. ’s Ochtends ontwaakt de Grote Markt onder je ramen, ’s avonds wacht het café beneden.'}</p>
<p>${fr ? 'La basilique Notre-Dame, les ruelles de la vieille ville et la gare sont à distance de marche. Bruxelles est à un quart d’heure en train.' : 'De basiliek van Onze-Lieve-Vrouw, de straatjes van de oude stad en het station liggen op wandelafstand. Brussel is een kwartiertje met de trein.'}</p>
<ul class="ticks">${(fr ? ['Réservation directe : pas de frais de plateforme', 'Contact direct avec vos hôtes', 'Paiement sécurisé en ligne', 'Le café De Gulden Hoorn juste en dessous'] : ['Rechtstreeks boeken: geen platformkosten', 'Rechtstreeks contact met je gastheren en -vrouwen', 'Veilig online betalen', 'Café De Gulden Hoorn net beneden']).map((x) => `<li>${x}</li>`).join('')}</ul>
</div>
<div>${kicker(fr ? 'En bref' : 'In het kort')}
<dl class="info" id="huis-info">
<div><dt>${fr ? 'Adresse' : 'Adres'}</dt><dd>Grote Markt 15, 1500 ${Halle}</dd></div>
<div><dt>${fr ? 'Logements' : 'Woningen'}</dt><dd>${fr ? '2 : au 1er et au 2e étage' : '2: verdieping 1 en verdieping 2'}</dd></div>
<div><dt>${fr ? 'Prix' : 'Prijs'}</dt><dd>€ <span data-set="price">160</span> ${fr ? 'par nuit pour' : 'per nacht voor'} <span data-set="baseGuests">2</span> ${fr ? 'pers.' : 'pers.'} <span class="badge" data-test hidden>${fr ? 'prix test' : 'testprijs'}</span></dd></div>
<div><dt>${fr ? 'Personne en plus' : 'Extra persoon'}</dt><dd>€ <span data-set="extra">25</span> ${fr ? 'par nuit' : 'per nacht'}</dd></div>
<div><dt>${fr ? 'Nettoyage' : 'Schoonmaak'}</dt><dd>${fr ? 'compris' : 'inbegrepen'}</dd></div>
<div><dt>${fr ? 'Personnes' : 'Personen'}</dt><dd>${fr ? 'maximum' : 'maximum'} <span data-set="maxGuests">4</span> ${fr ? 'par logement' : 'per woning'}</dd></div>
<div><dt>${fr ? 'Arrivée' : 'Aankomst'}</dt><dd>${fr ? 'à partir de' : 'vanaf'} <span data-set="checkinTime">15:00</span></dd></div>
<div><dt>${fr ? 'Départ' : 'Vertrek'}</dt><dd>${fr ? 'avant' : 'voor'} <span data-set="checkoutTime">11:00</span></dd></div>
</dl>
<p class="note" style="margin-top:14px">${fr ? 'Questions avant de réserver ?' : 'Vragen voor je boekt?'} <a href="mailto:holiday@deguldenhoorn.be">holiday@deguldenhoorn.be</a></p>
</div>
</div></section>
<section class="sec-tight" aria-label="${fr ? 'Photos' : "Foto's"}"><div class="wrap gallery">
<div class="arc">${img('woonkamer', fr ? 'Le salon' : 'De woonkamer', { sizes: '(max-width: 900px) 50vw, 25vw' })}</div>
<div class="arc">${img('slaapkamer', fr ? 'La chambre' : 'De slaapkamer', { sizes: '(max-width: 900px) 50vw, 25vw' })}</div>
<div class="arc">${img('eettafel', fr ? 'La table à manger près des fenêtres' : 'De eettafel aan de ramen', { sizes: '(max-width: 900px) 50vw, 25vw' })}</div>
<div class="arc">${img('basiliek', fr ? 'Vue sur la basilique depuis la terrasse' : 'Zicht op de basiliek vanaf het terras', { sizes: '(max-width: 900px) 50vw, 25vw' })}</div>
</div></section>
<section class="sec-tight" aria-labelledby="h-units"><div class="wrap">
${kicker(fr ? 'Les deux logements' : 'De twee woningen')}
<h2 id="h-units">${fr ? 'Même confort, deux styles' : 'Zelfde comfort, twee stijlen'}</h2>
<p class="note" style="margin:6px 0 28px">${fr ? 'Les deux logements ont la même taille, le même équipement et le même prix.' : 'Beide woningen zijn even groot, even goed uitgerust en kosten hetzelfde.'}</p>
<div class="cols2">${['v1', 'v2'].map((u) => { const d = UNITS[u]; return `<a class="card" href="${R[u][l]}"><div class="arc r34">${img(d.photo, tr(d.alt, l), { sizes: '(max-width: 900px) 100vw, 45vw' })}</div><p class="lab">${tr(d.name, l)}</p><h3>${tr(d.style, l)}</h3><p>${tr(d.short, l)}</p><p class="lab" style="margin-top:14px;text-decoration:underline">${fr ? 'Voir ce logement' : 'Bekijk deze woning'}</p></a>`; }).join('')}</div>
</div></section>
${bookingWidget(l)}
<section class="sec dark"><div class="wrap narrow faq">
${kicker(fr ? 'Questions fréquentes' : 'Veelgestelde vragen')}<h2>${fr ? 'Bon à savoir' : 'Goed om te weten'}</h2>
${(fr ? [
    ['Quelle est la différence entre les deux logements ?', 'Aucune différence d’équipement : les deux logements ont la même taille et le même prix, seul le style change. Le 1er étage a été aménagé par les architectes d’intérieur Dries Otten et Axelle Vertommen dans un style coloré et ludique. Le 2e étage a des peintures historiques au plafond et aux murs, et a été aménagé avec amour pour sa valeur patrimoniale, dans un style plus classique.'],
    ['Comment se passe le paiement ?', 'Vous payez le montant total en ligne au moment de la réservation, via la page de paiement sécurisée de notre partenaire. Vous recevez ensuite une confirmation par e-mail.'],
    ['Puis-je annuler ?', `Les règles d’annulation figurent dans nos <a href="${R.voorwaarden.fr}">conditions de location</a>.`],
    ['Pourquoi réserver en direct plutôt que via une plateforme ?', 'Vous ne payez pas de frais de service à une plateforme et vous êtes en contact direct avec nous, avant, pendant et après votre séjour.'],
    ['Où puis-je me garer ?', 'Parkings payants à proximité : place Possoz (2 minutes à pied), De Bres (5 minutes) et Nederhem (10 minutes). Attention : le jeudi et le samedi matin, il y a marché sur la place Possoz et les voitures y sont enlevées.'],
  ] : [
    ['Wat is het verschil tussen de twee woningen?', 'Er is geen verschil in uitrusting: beide woningen zijn even groot en kosten hetzelfde, alleen de stijl verschilt. De eerste verdieping is ingericht door interieurarchitecten Dries Otten en Axelle Vertommen, in een kleurrijke en speelse stijl. De tweede verdieping heeft historische plafond- en muurschilderingen en is met liefde voor de erfgoedwaarde ingericht, iets klassieker van stijl.'],
    ['Hoe betaal ik?', 'Je betaalt het volledige bedrag online bij het boeken, via de beveiligde betaalpagina van onze partner. Daarna krijg je een bevestiging per mail.'],
    ['Kan ik annuleren?', `De annuleringsregels staan in onze <a href="${R.voorwaarden.nl}">verhuurvoorwaarden</a>.`],
    ['Waarom rechtstreeks boeken en niet via een platform?', 'Je betaalt geen servicekosten aan een platform en je hebt rechtstreeks contact met ons, voor, tijdens en na je verblijf.'],
    ['Waar kan ik parkeren?', 'Betalend parkeren kan op het Possozplein (2 minuten lopen), De Bres (5 minuten) en Nederhem (10 minuten). Let op: op donderdag- en zaterdagochtend is er markt op het Possozplein en worden de wagens weggesleept.'],
  ]).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
</div></section>`;
  built.push(page({ key: 'huis', l, hero: 'woonkamer', js: ['booking'], og: 'woonkamer', ld: LD_HUIS(l),
    title: fr ? 'Maison de vacances sur la Grand-Place de Hal · De Gulden Hoorn' : 'Vakantiehuis op de Grote Markt van Halle · De Gulden Hoorn',
    desc: fr ? 'Logez dans l’un des deux logements au-dessus du café De Gulden Hoorn, face à la basilique de Hal. Voyez les dates libres et réservez directement en ligne.' : 'Logeer in een van de twee vakantiewoningen boven café De Gulden Hoorn, recht tegenover de basiliek van Halle. Bekijk de vrije data en boek rechtstreeks online.',
    body: huisBody }));

  /* ===== WONINGEN ===== */
  for (const u of ['v1', 'v2']) {
    const d = UNITS[u], other = u === 'v1' ? 'v2' : 'v1';
    const body = `
${phead(l, { label: tr(d.name, l), mid: ['huis', fr ? 'Maison de vacances' : 'Vakantiehuis'], photo: d.photo, alt: tr(d.alt, l),
    title: tr(d.title, l), lead: tr(d.lead, l),
    btns: `<div class="btns"><a class="btn" href="#boeken">${fr ? 'Voir les dates libres' : 'Bekijk de vrije data'}</a><a class="btn line" href="${R[other][l]}">${fr ? 'Voir l’autre étage' : 'Bekijk de andere verdieping'}</a></div>` })}
<section class="sec-tight"><div class="wrap two" style="align-items:start">
<div>${kicker(tr(d.style, l))}<h2>${tr(d.h2, l)}</h2>${tr(d.text, l).map((t) => `<p>${t}</p>`).join('')}</div>
<div>${kicker(fr ? 'En bref' : 'In het kort')}
<dl class="info">
<div><dt>${fr ? 'Étage' : 'Verdieping'}</dt><dd>${tr(d.name, l)}</dd></div>
<div><dt>${fr ? 'Prix' : 'Prijs'}</dt><dd>€ <span data-set="price">160</span> ${fr ? 'par nuit pour' : 'per nacht voor'} <span data-set="baseGuests">2</span> pers.</dd></div>
<div><dt>${fr ? 'Personne en plus' : 'Extra persoon'}</dt><dd>€ <span data-set="extra">25</span> ${fr ? 'par nuit' : 'per nacht'}</dd></div>
<div><dt>${fr ? 'Nettoyage' : 'Schoonmaak'}</dt><dd>${fr ? 'compris' : 'inbegrepen'}</dd></div>
<div><dt>${fr ? 'Personnes' : 'Personen'}</dt><dd>maximum <span data-set="maxGuests">4</span></dd></div>
<div><dt>${fr ? 'Arrivée' : 'Aankomst'}</dt><dd>${fr ? 'à partir de' : 'vanaf'} <span data-set="checkinTime">15:00</span></dd></div>
<div><dt>${fr ? 'Départ' : 'Vertrek'}</dt><dd>${fr ? 'avant' : 'voor'} <span data-set="checkoutTime">11:00</span></dd></div>
</dl></div>
</div></section>
${d.photos.length ? `<section class="sec-tight" aria-label="${fr ? 'Photos' : "Foto's"}"><div class="wrap gallery">${d.photos.map(([n, alt]) => `<div class="arc">${img(n, tr(alt, l), { sizes: '(max-width: 900px) 50vw, 25vw' })}</div>`).join('')}</div></section>` : `<section class="sec-tight"><div class="wrap narrow" style="text-align:center"><p class="note">${fr ? 'Les photos de ce logement arrivent bientôt.' : 'Foto’s van deze woning volgen binnenkort.'}</p></div></section>`}
${bookingWidget(l, u)}`;
    built.push(page({ key: u, l, hero: d.photo, js: ['booking'], og: d.photo, ld: LD_HUIS(l), title: tr(d.seoTitle, l), desc: tr(d.seoDesc, l), body }));
  }

  /* ===== HANS (getuigenis, DEMO: voorbeeldtekst tot Hans zijn eigen woorden geeft) ===== */
  {
    const demo = `<p class="note" style="margin:0 0 18px"><span class="badge">${fr ? 'texte d’exemple' : 'voorbeeldtekst'}</span> ${fr ? 'Démo : ce texte sera remplacé par les propres mots de Hans.' : 'Demo: deze tekst wordt vervangen door Hans’ eigen woorden.'}</p>`;
    const quote = fr
      ? ['Je suis venu à Hal pour le Willemsfonds et j’ai logé au premier étage. Le matin, la lumière de la Grand-Place entre par les grandes fenêtres et on voit la basilique en prenant le café.', 'Le logement est coloré, calme et très bien équipé. En bas, le café vous accueille comme un habitué.', 'Je le recommande vivement à tous ceux qui veulent découvrir Hal.']
      : ['Ik kwam voor het Willemsfonds naar Halle en logeerde op de eerste verdieping. ’s Ochtends valt het licht van de Grote Markt door de grote ramen binnen en zie je de basiliek bij je koffie.', 'De woning is kleurrijk, rustig en heel goed uitgerust. Beneden in het café word je ontvangen alsof je er al jaren komt.', 'Ik raad het iedereen die Halle wil ontdekken van harte aan.'];
    const body = `
${phead(l, { label: 'Hans', photo: 'woonkamer', alt: fr ? 'Le salon du 1er étage, avec canapé rouge' : 'De woonkamer op de eerste verdieping, met rode zetel',
    title: fr ? 'Hans a logé au premier étage' : 'Hans logeerde op de eerste verdieping',
    lead: fr ? 'Hans, du Willemsfonds, a passé quelques nuits dans notre logement de vacances. Voici son expérience.' : 'Hans van het Willemsfonds verbleef enkele nachten in onze vakantiewoning. Dit is zijn ervaring.',
    btns: `<div class="btns"><a class="btn" href="${R.v1[l]}#boeken">${fr ? 'Réserver le 1er étage' : 'Boek verdieping 1'}</a><a class="btn line" href="${R.v1[l]}">${fr ? 'Voir le logement' : 'Bekijk de woning'}</a></div>` })}
<section class="sec-tight"><div class="wrap narrow" style="text-align:center">
<p class="lab kicker" style="justify-content:center">${fr ? 'En ses mots' : 'In zijn woorden'}</p>${demo}
<blockquote class="getuigenis">${quote.map((t) => `<p>${t}</p>`).join('')}<footer class="lab">Hans · Willemsfonds</footer></blockquote>
${orn('margin-top:28px')}</div></section>
<section class="sec-tight dark"><div class="wrap narrow" style="text-align:center">
<h2>${fr ? 'Logez vous aussi au-dessus du café' : 'Logeer zelf boven het café'}</h2>
<p>${fr ? 'Deux logements de vacances sur la Grand-Place de Hal, jusqu’à 4 personnes chacun. Réservez directement chez nous.' : 'Twee vakantiewoningen op de Grote Markt van Halle, elk tot 4 personen. Boek rechtstreeks bij ons.'}</p>
<div class="btns" style="justify-content:center;margin-top:24px"><a class="btn" href="${R.huis[l]}#boeken">${UI[l].book}</a><a class="btn line" style="color:var(--wit);border-color:var(--wit)" href="${R.v1[l]}">${fr ? 'Le 1er étage' : 'Verdieping 1'}</a></div>
</div></section>`;
    built.push(page({ key: 'hans', l, hero: 'woonkamer', og: 'woonkamer', noindex: true,
      title: fr ? 'Hans du Willemsfonds a logé chez nous · De Gulden Hoorn' : 'Hans van het Willemsfonds logeerde bij ons · De Gulden Hoorn',
      desc: fr ? 'Hans, du Willemsfonds, a logé au 1er étage de De Gulden Hoorn, sur la Grand-Place de Hal, et raconte son séjour.' : 'Hans van het Willemsfonds logeerde op de eerste verdieping van De Gulden Hoorn, op de Grote Markt van Halle, en vertelt over zijn verblijf.',
      body }));
  }

  /* ===== KAART ===== */
  const kaartBody = `
<section class="phead" style="padding-bottom:0"><div class="wrap narrow" style="text-align:center">${crumb(l, fr ? 'La carte' : 'De kaart')}
<img src="/assets/img/mono-mahonie.png" width="147" height="150" alt="" style="height:72px;width:auto;margin:0 auto 18px"><h1>${fr ? 'La carte' : 'De kaart'}</h1>
<p class="lead-p">${fr ? 'Gueuze et lambic de la vallée de la Senne, bières régionales, vins bio et de quoi grignoter. Prix en euros.' : 'Geuze en lambiek uit de Zennevallei, streekbier, biowijn en een hapje bij de babbel. Prijzen in euro.'}</p>${orn('margin-top:10px')}</div></section>
<section class="sec" style="padding-top:clamp(40px,5vw,64px)"><div class="wrap"><div class="menu-cols">
${MENU.map((part) => `<h2 class="part-title">${tr(part.title, l)}</h2>${part.note ? `<p class="note" style="text-align:center;column-span:all;margin-top:-16px">${tr(part.note, l)}</p>` : ''}${part.groups.map((g) => `<div class="mgroup"><h3>${tr(g.title, l)}</h3>${g.items.map((it) => menuItem(it, l)).join('')}</div>`).join('')}`).join('\n')}
</div>
<p class="note" style="text-align:center;margin-top:24px">${fr ? 'Allergies ? Demandez-nous, nous vous renseignons volontiers.' : 'Allergieën? Vraag het ons, we helpen je graag verder.'}</p>
</div></section>`;
  built.push(page({ key: 'kaart', l, ld: LD_CAFE(l),
    title: fr ? 'La carte · De Gulden Hoorn, café à Hal' : 'De kaart · De Gulden Hoorn, café in Halle',
    desc: fr ? 'Toute la carte de De Gulden Hoorn : gueuze, lambic, bières régionales et trappistes, vins, cafés, thés et petites assiettes, sur la Grand-Place de Hal.' : 'De volledige kaart van De Gulden Hoorn: geuze, lambiek, streekbier en trappist, wijn, koffie, thee en hapjes, op de Grote Markt van Halle.',
    body: kaartBody }));

  /* ===== ZAAL ===== */
  const zaalBody = `
${phead(l, { label: fr ? 'Louer la salle' : 'Zaal huren', photo: 'zaal', alt: fr ? 'La salle rouge aux banquettes en chêne' : 'De rode zaal met eiken banken',
    title: fr ? 'Votre fête, notre auberge' : 'Uw feest, onze herberg',
    lead: fr ? 'Les jours de fermeture, le café est à vous : jusqu’à 30 invités pour une baby shower, une réception après des funérailles ou un anniversaire.' : 'Op sluitingsdagen is het café van u: tot 30 gasten voor een babyborrel, een koffietafel of een verjaardag.',
    btns: `<div class="btns"><a class="btn" href="#aanvraag">${fr ? 'Demander une date' : 'Vraag een datum aan'}</a></div>` })}
<section class="sec-tight"><div class="wrap two" style="align-items:start">
<div>${kicker(fr ? 'Comment ça marche' : 'Hoe werkt het')}<h2>${fr ? 'Simple et chaleureux' : 'Eenvoudig en warm'}</h2>
<ul class="ticks">${(fr ? ['Jusqu’à 30 personnes', 'Les jours où le café est fermé (dimanche à mardi, sauf le troisième dimanche)', 'Boissons de notre carte, petites assiettes sur demande', 'Envoyez votre demande, nous vous recontactons avec une proposition'] : ['Tot 30 personen', 'Op dagen dat het café gesloten is (zondag tot dinsdag, behalve de derde zondag)', 'Drank van onze kaart, hapjes op aanvraag', 'Stuur je aanvraag, we komen bij je terug met een voorstel']).map((x) => `<li>${x}</li>`).join('')}</ul>
</div>
<div id="aanvraag">${kicker(fr ? 'Demande' : 'Aanvraag')}<h2>${fr ? 'Demandez votre date' : 'Vraag je datum aan'}</h2>${contactForm(l, 'zaal')}</div>
</div></section>`;
  built.push(page({ key: 'zaal', l, hero: 'zaal', js: ['forms'],
    title: fr ? 'Louer une salle à Hal pour une petite fête · De Gulden Hoorn' : 'Zaal huren in Halle voor een klein feest · De Gulden Hoorn',
    desc: fr ? 'Louez le café De Gulden Hoorn sur la Grand-Place de Hal pour votre fête : jusqu’à 30 invités, les jours de fermeture. Demandez votre date en ligne.' : 'Huur café De Gulden Hoorn op de Grote Markt van Halle voor je feest: tot 30 gasten, op sluitingsdagen. Vraag je datum online aan.',
    body: zaalBody }));

  /* ===== CONTACT ===== */
  const contactBody = `
<section class="phead"><div class="wrap two" style="align-items:start">
<div>${crumb(l, 'Contact')}${kicker('Contact')}<h1>${fr ? 'Passez nous voir' : 'Kom eens langs'}</h1>
<p class="lead-p">${fr ? 'Sur la Grand-Place de Hal, au pied de la basilique.' : 'Op de Grote Markt van Halle, aan de voet van de basiliek.'}</p>
<dl class="info">
<div><dt>${fr ? 'Adresse' : 'Adres'}</dt><dd><a href="https://www.google.com/maps/search/?api=1&query=Grote+Markt+15+1500+Halle" rel="noopener">Grote Markt 15, 1500 ${Halle}</a></dd></div>
<div><dt>${fr ? 'Café et événements' : 'Café en events'}</dt><dd><a href="mailto:info@deguldenhoorn.be">info@deguldenhoorn.be</a></dd></div>
<div><dt>${fr ? 'Maison de vacances' : 'Vakantiehuis'}</dt><dd><a href="mailto:holiday@deguldenhoorn.be">holiday@deguldenhoorn.be</a></dd></div>
<div><dt>Instagram</dt><dd><a href="https://www.instagram.com/deguldenhoorn" rel="noopener">@deguldenhoorn</a></dd></div>
</dl>
<h2 style="font-size:32px;margin:40px 0 14px">${fr ? 'Heures d’ouverture' : 'Openingsuren'}</h2>
<div class="rows">${HOURS[l].map(([d, h]) => `<div class="leader"><span>${d}</span><span aria-hidden="true"></span><span>${h}</span></div>`).join('')}</div>
</div>
<div>${kicker(fr ? 'Écrivez-nous' : 'Schrijf ons')}<h2>${fr ? 'Une question ?' : 'Een vraag?'}</h2>${contactForm(l, 'contact')}</div>
</div></section>`;
  built.push(page({ key: 'contact', l, js: ['forms'], ld: LD_CAFE(l),
    title: fr ? 'Contact et heures d’ouverture · De Gulden Hoorn, Hal' : 'Contact en openingsuren · De Gulden Hoorn, Halle',
    desc: fr ? 'Adresse, heures d’ouverture et formulaire de contact de De Gulden Hoorn, Grote Markt 15 à Hal.' : 'Adres, openingsuren en contactformulier van De Gulden Hoorn, Grote Markt 15 in Halle.',
    body: contactBody }));

  /* ===== SEO: AIRBNB ===== */
  const airbnbBody = `
${phead(l, { label: fr ? 'Airbnb à Hal' : 'Airbnb in Halle', photo: 'woonkamer', alt: fr ? 'Le salon de la maison de vacances De Gulden Hoorn' : 'De woonkamer van vakantiehuis De Gulden Hoorn',
    title: fr ? 'Vous cherchez un Airbnb à Hal ?' : 'Op zoek naar een Airbnb in Halle?',
    lead: fr ? 'Ne cherchez plus et passez Airbnb : réservez directement l’un de nos deux logements sur la Grand-Place. Sans frais de plateforme, avec des hôtes juste en bas.' : 'Zoek niet verder en sla Airbnb over: boek een van onze twee vakantiewoningen op de Grote Markt rechtstreeks. Zonder platformkosten, met je gastheren en -vrouwen net beneden.',
    btns: `<div class="btns"><a class="btn" href="${R.huis[l]}#boeken">${fr ? 'Voir les dates libres' : 'Bekijk de vrije data'}</a><a class="btn line" href="${R.huis[l]}">${fr ? 'Découvrir la maison' : 'Ontdek het huis'}</a></div>` })}
<section class="sec-tight"><div class="wrap two" style="align-items:start">
<div>${kicker(fr ? 'Pourquoi en direct' : 'Waarom rechtstreeks')}<h2>${fr ? 'Le même confort, sans intermédiaire' : 'Hetzelfde comfort, zonder tussenpersoon'}</h2>
<ul class="ticks">${(fr ? ['Pas de frais de service de plateforme', 'Vous voyez tout de suite les dates libres et réservez en ligne', 'Paiement sécurisé, confirmation immédiate par e-mail', 'Une question ? Vous parlez directement aux propriétaires', 'Un café historique juste en dessous, avec gueuze et lambic'] : ['Geen servicekosten van een platform', 'Je ziet meteen de vrije data en boekt online', 'Veilig betalen, meteen een bevestiging per mail', 'Een vraag? Je spreekt rechtstreeks met de eigenaars', 'Een historisch café net beneden, met geuze en lambiek']).map((x) => `<li>${x}</li>`).join('')}</ul>
</div>
<div>${kicker(fr ? 'Logement à Hal' : 'Logeren in Halle')}<h2>${fr ? 'Au cœur de la ville' : 'Midden in de stad'}</h2>
<p>${fr ? 'Hal, à un quart d’heure de Bruxelles en train, est connue pour sa basilique Notre-Dame et comme porte d’entrée du Pajottenland, le pays de la gueuze et du lambic. Les deux logements de De Gulden Hoorn se trouvent sur la Grand-Place, au-dessus de notre café, dans un bâtiment du XVIe siècle avec une façade Art nouveau de 1907.' : 'Halle, op een kwartiertje van Brussel met de trein, is bekend om de basiliek van Onze-Lieve-Vrouw en als poort naar het Pajottenland, het land van geuze en lambiek. De twee vakantiewoningen van De Gulden Hoorn liggen op de Grote Markt, boven ons café, in een pand uit de zestiende eeuw met een art-nouveaugevel uit 1907.'}</p>
<p>${fr ? 'Idéal pour un city trip, une visite à la famille, un pèlerinage ou une étape à vélo dans la vallée de la Senne.' : 'Ideaal voor een citytrip, familiebezoek, een bedevaart of een fietstocht door de Zennevallei.'}</p>
</div></div></section>
<section class="sec-tight" style="padding-bottom:clamp(64px,9vw,112px)"><div class="wrap narrow" style="text-align:center">${orn('margin-bottom:28px')}
<p class="lead-p">${fr ? 'Pas besoin d’Airbnb : réservez la maison directement et en toute sécurité chez nous.' : 'Geen Airbnb nodig: boek het huis rechtstreeks en veilig bij ons.'}</p>
<div class="btns" style="justify-content:center"><a class="btn" href="${R.huis[l]}#boeken">${UI[l].book}</a></div>
<p class="note" style="margin-top:28px">${fr ? 'Airbnb est une marque d’Airbnb, Inc. De Gulden Hoorn n’est pas lié à Airbnb.' : 'Airbnb is een merk van Airbnb, Inc. De Gulden Hoorn is niet verbonden aan Airbnb.'}</p></div></section>`;
  built.push(page({ key: 'airbnb', l, hero: 'woonkamer', og: 'woonkamer', ld: LD_HUIS(l),
    title: fr ? 'Airbnb à Hal ? Réservez en direct · De Gulden Hoorn' : 'Airbnb in Halle? Boek rechtstreeks · De Gulden Hoorn',
    desc: fr ? 'Vous cherchez un Airbnb à Hal ? Passez Airbnb et réservez directement un logement De Gulden Hoorn sur la Grand-Place, sans frais de plateforme.' : 'Op zoek naar een Airbnb in Halle? Sla Airbnb over en boek een vakantiewoning van De Gulden Hoorn op de Grote Markt rechtstreeks, zonder platformkosten.',
    body: airbnbBody }));

  /* ===== SEO: OVERNACHTEN ===== */
  const overBody = `
${phead(l, { label: fr ? 'Logement à Hal' : 'Overnachten in Halle', photo: 'slaapkamer', alt: fr ? 'La chambre de la maison de vacances' : 'De slaapkamer van het vakantiehuis',
    title: fr ? 'Logement sur la Grand-Place de Hal' : 'Overnachten op de Grote Markt van Halle',
    lead: fr ? 'Deux logements de vacances dans un bâtiment historique, face à la basilique. Réservation directe en ligne.' : 'Twee vakantiewoningen in een historisch pand, recht tegenover de basiliek. Rechtstreeks online boeken.',
    btns: `<div class="btns"><a class="btn" href="${R.huis[l]}#boeken">${fr ? 'Voir les dates libres' : 'Bekijk de vrije data'}</a></div>` })}
<section class="sec-tight" style="padding-bottom:clamp(64px,9vw,112px)"><div class="wrap two" style="align-items:start">
<div>${kicker(fr ? 'À faire à Hal' : 'Te doen in Halle')}<h2>${fr ? 'Tout à pied' : 'Alles te voet'}</h2>
<ul class="ticks">${(fr ? ['La basilique Notre-Dame de Hal, juste en face', 'Les ruelles et les terrasses de la vieille ville', 'Le Pajottenland et la vallée de la Senne, pays de la gueuze', 'Le Hallerbos et ses jacinthes au printemps, à quelques kilomètres', 'Bruxelles à un quart d’heure en train'] : ['De basiliek van Onze-Lieve-Vrouw, recht tegenover het huis', 'De straatjes en terrassen van de oude stad', 'Het Pajottenland en de Zennevallei, het land van de geuze', 'Het Hallerbos met de boshyacinten in de lente, op enkele kilometers', 'Brussel op een kwartiertje met de trein']).map((x) => `<li>${x}</li>`).join('')}</ul>
</div>
<div>${kicker(fr ? 'La maison' : 'Het huis')}<h2>${fr ? 'Au-dessus du café' : 'Boven het café'}</h2>
<p>${fr ? 'Vous logez au premier ou au deuxième étage de De Gulden Hoorn, une auberge depuis le XVIe siècle. Lumineux, calme et au centre de tout. Le soir, une gueuze vous attend en bas.' : 'Je logeert op de eerste of de tweede verdieping van De Gulden Hoorn, een herberg sinds de zestiende eeuw. Licht, rustig en midden in alles. ’s Avonds wacht beneden een geuze.'}</p>
<div class="btns"><a class="btn line" href="${R.huis[l]}">${fr ? 'Découvrir la maison' : 'Ontdek het huis'}</a><a class="btn line" href="${R.airbnb[l]}">${fr ? 'Un Airbnb à Hal ?' : 'Airbnb in Halle?'}</a></div>
</div></div></section>`;
  built.push(page({ key: 'overnachten', l, hero: 'slaapkamer', og: 'woonkamer', ld: LD_HUIS(l),
    title: fr ? 'Logement à Hal, sur la Grand-Place · De Gulden Hoorn' : 'Overnachten in Halle, op de Grote Markt · De Gulden Hoorn',
    desc: fr ? 'Où dormir à Hal ? Dans les logements de vacances De Gulden Hoorn, sur la Grand-Place face à la basilique. Voyez les dates libres et réservez directement.' : 'Overnachten in Halle? In de vakantiewoningen van De Gulden Hoorn, op de Grote Markt tegenover de basiliek. Bekijk de vrije data en boek rechtstreeks.',
    body: overBody }));

  /* ===== SEO: CAFE ===== */
  const cafeBody = `
${phead(l, { label: fr ? 'Café à Hal' : 'Café in Halle', photo: 'interieur', alt: fr ? 'Clients dans le café De Gulden Hoorn' : 'Gasten in café De Gulden Hoorn',
    title: fr ? 'Un café sur la Grand-Place de Hal' : 'Een café op de Grote Markt van Halle',
    lead: fr ? 'Gueuze, lambic et bières régionales dans une auberge du XVIe siècle, au pied de la basilique.' : 'Geuze, lambiek en streekbier in een herberg uit de zestiende eeuw, aan de voet van de basiliek.',
    btns: `<div class="btns"><a class="btn" href="${R.kaart[l]}">${fr ? 'Voir la carte' : 'Bekijk de kaart'}</a><a class="btn line" href="${R.contact[l]}">${fr ? 'Heures et adresse' : 'Uren en adres'}</a></div>` })}
<section class="sec-tight" style="padding-bottom:clamp(64px,9vw,112px)"><div class="wrap two" style="align-items:start">
<div>${kicker(fr ? 'Au comptoir' : 'Aan de toog')}<h2>${fr ? 'Le pays de la gueuze' : 'Het land van de geuze'}</h2>
<p>${fr ? 'Hal se trouve aux portes du Pajottenland et de la vallée de la Senne, là où naissent la gueuze et le lambic. Au comptoir de De Gulden Hoorn, vous trouvez la Oude Geuze Boon de Lembeek, Oud Beersel, Girardin, les créations de la Lambiek Fabriek et de Den Herberg, et une belle sélection de bières régionales et trappistes.' : 'Halle ligt aan de poort van het Pajottenland en de Zennevallei, waar geuze en lambiek vandaan komen. Aan de toog van De Gulden Hoorn vind je Oude Geuze Boon uit Lembeek, Oud Beersel, Girardin, het werk van de Lambiek Fabriek en Den Herberg, en een mooie keuze streekbieren en trappisten.'}</p>
<p>${fr ? 'Pas de bière ? Café, thés du Palais des Thés, jus frais, mocktails et une petite carte des vins.' : 'Geen bier? Koffie, thee van Palais des Thés, verse sappen, mocktails en een kleine wijnkaart.'}</p>
</div>
<div>${kicker(fr ? 'Ouvert' : 'Open')}<h2>${fr ? 'Quand passer ?' : 'Wanneer langskomen?'}</h2>
<div class="rows" style="margin-bottom:24px">${HOURS[l].map(([d, h]) => `<div class="leader"><span>${d}</span><span aria-hidden="true"></span><span>${h}</span></div>`).join('')}</div>
<p>${fr ? 'Envie d’y passer la nuit ? Nos deux logements sont juste au-dessus.' : 'Zin om te blijven slapen? Onze twee vakantiewoningen liggen net boven het café.'} <a href="${R.huis[l]}">${fr ? 'Découvrir la maison' : 'Ontdek het huis'}</a></p>
</div></div></section>`;
  built.push(page({ key: 'cafe', l, hero: 'interieur', ld: LD_CAFE(l),
    title: fr ? 'Café à Hal : gueuze et lambic sur la Grand-Place · De Gulden Hoorn' : 'Café in Halle: geuze en lambiek op de Grote Markt · De Gulden Hoorn',
    desc: fr ? 'Café De Gulden Hoorn sur la Grand-Place de Hal : gueuze, lambic, bières régionales et trappistes dans une auberge historique au pied de la basilique.' : 'Café De Gulden Hoorn op de Grote Markt van Halle: geuze, lambiek, streekbier en trappist in een historische herberg aan de voet van de basiliek.',
    body: cafeBody }));

  /* ===== VOORWAARDEN ===== */
  const vwBody = `
<section class="phead" style="padding-bottom:0"><div class="wrap narrow">${crumb(l, fr ? 'Conditions' : 'Voorwaarden')}${kicker(fr ? 'Maison de vacances' : 'Vakantiehuis')}<h1>${fr ? 'Conditions de location' : 'Verhuurvoorwaarden'}</h1></div></section>
<section class="sec" style="padding-top:32px"><div class="wrap narrow prose" id="terms" data-lang="${l}">
<h2>${fr ? 'Arrivée et départ' : 'Aankomst en vertrek'}</h2><p>${fr ? 'Arrivée à partir de' : 'Aankomst vanaf'} <span data-t="checkinTime">–</span>, ${fr ? 'départ avant' : 'vertrek voor'} <span data-t="checkoutTime">–</span>. ${fr ? 'Maximum' : 'Maximum'} <span data-t="maxGuests">–</span> ${fr ? 'personnes, minimum' : 'personen, minimum'} <span data-t="minNights">–</span> ${fr ? 'nuit(s).' : 'nacht(en).'}</p>
<h2>${fr ? 'Paiement' : 'Betaling'}</h2><p>${fr ? 'Le montant total est payé en ligne au moment de la réservation. La réservation est définitive après la confirmation du paiement.' : 'Het volledige bedrag wordt online betaald bij het boeken. De boeking is definitief na de bevestiging van de betaling.'}</p>
<h2>${fr ? 'Annulation' : 'Annuleren'}</h2><p class="pre" data-t="cancel">…</p>
<h2>${fr ? 'Conditions' : 'Voorwaarden'}</h2><p class="pre" data-t="terms">…</p>
</div></section>`;
  built.push(page({ key: 'voorwaarden', l, js: ['terms'],
    title: fr ? 'Conditions de location · Maison de vacances De Gulden Hoorn' : 'Verhuurvoorwaarden · Vakantiehuis De Gulden Hoorn',
    desc: fr ? 'Conditions de location et d’annulation de la maison de vacances De Gulden Hoorn à Hal.' : 'Verhuur- en annuleringsvoorwaarden van vakantiehuis De Gulden Hoorn in Halle.',
    body: vwBody }));

  /* ===== PRIVACY ===== */
  const privBody = `
<section class="phead" style="padding-bottom:0"><div class="wrap narrow">${crumb(l, fr ? 'Confidentialité' : 'Privacy')}<h1>${fr ? 'Confidentialité' : 'Privacy'}</h1></div></section>
<section class="sec" style="padding-top:32px"><div class="wrap narrow prose">${fr ? `
<p>De Gulden Hoorn, Grote Markt 15, 1500 Hal, traite vos données personnelles avec soin et uniquement pour les finalités décrites ici.</p>
<h2>Quelles données ?</h2><ul><li><b>Réservation de la maison de vacances</b> : nom, e-mail, téléphone, nombre de personnes, dates, remarque et statut du paiement.</li><li><b>Formulaire de contact ou de salle</b> : nom, e-mail, téléphone et votre message.</li><li><b>Sécurité</b> : pour bloquer les robots, Cloudflare Turnstile vérifie votre navigateur lorsque vous envoyez un formulaire.</li></ul>
<h2>Pourquoi ?</h2><p>Pour traiter votre réservation ou votre question (exécution du contrat), pour la comptabilité (obligation légale) et pour protéger le site contre les abus (intérêt légitime).</p>
<h2>Avec qui ?</h2><ul><li>Cloudflare (hébergement du site et sécurité)</li><li>Google (agenda, tableau des réservations et e-mails)</li><li>Viva Wallet (paiement en ligne). Nous ne voyons jamais les données de votre carte.</li></ul>
<h2>Combien de temps ?</h2><p>Vos données de réservation sont effacées automatiquement 12 mois après votre séjour. Les messages de contact sont effacés après 12 mois. Les données comptables sont conservées aussi longtemps que la loi l’exige.</p>
<h2>Cookies</h2><p>Ce site n’utilise pas de cookies publicitaires ni de mesures d’audience. Seule la partie gestion réservée à l’équipe utilise un cookie de connexion.</p>
<h2>Vos droits</h2><p>Vous pouvez consulter, corriger ou faire effacer vos données. Écrivez-nous à <a href="mailto:info@deguldenhoorn.be">info@deguldenhoorn.be</a>. Vous pouvez aussi porter plainte auprès de l’Autorité de protection des données (autoriteprotectiondonnees.be).</p>` : `
<p>De Gulden Hoorn, Grote Markt 15, 1500 Halle, gaat zorgvuldig om met je persoonsgegevens en gebruikt ze enkel voor wat hier beschreven staat.</p>
<h2>Welke gegevens?</h2><ul><li><b>Boeking van het vakantiehuis</b>: naam, e-mail, telefoon, aantal personen, data, opmerking en de status van de betaling.</li><li><b>Contact- of zaalformulier</b>: naam, e-mail, telefoon en je bericht.</li><li><b>Beveiliging</b>: om robots tegen te houden, controleert Cloudflare Turnstile je browser wanneer je een formulier verstuurt.</li></ul>
<h2>Waarom?</h2><p>Om je boeking of vraag af te handelen (uitvoering van de overeenkomst), voor de boekhouding (wettelijke plicht) en om de site te beschermen tegen misbruik (gerechtvaardigd belang).</p>
<h2>Met wie?</h2><ul><li>Cloudflare (hosting van de site en beveiliging)</li><li>Google (agenda, overzicht van de boekingen en e-mail)</li><li>Viva Wallet (online betalen). Je kaartgegevens zien wij nooit.</li></ul>
<h2>Hoe lang?</h2><p>Je boekingsgegevens worden automatisch gewist 12 maanden na je verblijf. Berichten via het contactformulier worden na 12 maanden gewist. Boekhoudkundige gegevens bewaren we zo lang als de wet vraagt.</p>
<h2>Cookies</h2><p>Deze site gebruikt geen advertentiecookies en geen bezoekersstatistieken. Alleen het beheer, dat enkel voor ons team is, gebruikt een inlogcookie.</p>
<h2>Je rechten</h2><p>Je kan je gegevens inkijken, laten verbeteren of laten wissen. Mail ons op <a href="mailto:info@deguldenhoorn.be">info@deguldenhoorn.be</a>. Je kan ook klacht indienen bij de Gegevensbeschermingsautoriteit (gegevensbeschermingsautoriteit.be).</p>`}
</div></section>`;
  built.push(page({ key: 'privacy', l,
    title: fr ? 'Confidentialité · De Gulden Hoorn' : 'Privacy · De Gulden Hoorn',
    desc: fr ? 'Comment De Gulden Hoorn traite vos données personnelles lors d’une réservation ou d’un message.' : 'Hoe De Gulden Hoorn omgaat met je persoonsgegevens bij een boeking of een bericht.',
    body: privBody }));

  /* ===== BOEKING (na betalen) ===== */
  const bkBody = `
<section class="sec"><div class="wrap narrow" style="text-align:center" id="bk-status" data-lang="${l}">
<img src="/assets/img/mono-mahonie.png" width="147" height="150" alt="" style="height:72px;width:auto;margin:0 auto 18px">
<h1 style="font-size:clamp(40px,5vw,64px);margin-bottom:18px" id="bs-title">${fr ? 'Un instant…' : 'Even geduld…'}</h1>
<p class="lead-p" id="bs-text">${fr ? 'Nous vérifions votre réservation.' : 'We kijken je boeking na.'}</p>
<dl class="info" id="bs-info" hidden style="text-align:left;margin:28px auto;max-width:460px"></dl>
<div class="btns" style="justify-content:center"><a class="btn line" href="${R.home[l]}">${fr ? 'Retour à l’accueil' : 'Terug naar de homepage'}</a></div>
</div></section>`;
  built.push(page({ key: 'boeking', l, js: ['boeking'], noindex: true,
    title: fr ? 'Votre réservation · De Gulden Hoorn' : 'Je boeking · De Gulden Hoorn',
    desc: fr ? 'Confirmation de votre réservation.' : 'Bevestiging van je boeking.', body: bkBody }));
}

/* ===== BEHEER (enkel NL) ===== */
{
  const html = `<!doctype html>
<html lang="nl">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>Beheer · De Gulden Hoorn</title><meta name="description" content="Beheer van de boekingen van het vakantiehuis De Gulden Hoorn."><link rel="icon" type="image/png" href="/assets/img/favicon.png"><meta name="theme-color" content="#4D071D">
<style>${CSS}
.adm-top{background:var(--mah);color:var(--wit)}.adm-top .in{max-width:var(--max);margin:0 auto;padding:12px var(--pad);display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.adm-top img{height:40px;width:auto}.adm-top a,.adm-top button{color:var(--wit)}
.tabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid var(--mah);margin:28px 0 24px}
.tabs button{all:unset;cursor:pointer;padding:12px 16px;font-family:var(--sans);font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;border:1px solid transparent;border-bottom:0}
.tabs button[aria-selected="true"]{background:var(--mah);color:var(--wit)}
.tabs button:focus-visible{outline:2px solid var(--mah)}
.tbl{width:100%;border-collapse:collapse;font-family:var(--sans);font-size:14px}
.tbl th{text-align:left;font-size:11px;letter-spacing:.12em;text-transform:uppercase;padding:10px 8px;border-bottom:1px solid var(--mah)}
.tbl td{padding:12px 8px;border-bottom:1px solid var(--lijn);vertical-align:top}
.tbl .st{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
.tbl-wrap{overflow-x:auto;background:#fff;border:1px solid var(--lijn)}
.box{background:#fff;border:1px solid var(--lijn);padding:clamp(18px,2.4vw,28px)}
.gridset{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.small{font-family:var(--sans);font-size:13px}
.acal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-family:var(--sans);font-size:13px}
.acal .d{min-height:74px;background:#fff;border:1px solid var(--lijn);padding:6px;overflow:hidden}
.acal .d b{display:block;font-size:12px}
.acal .g{background:#eadfd0}
.acal .bk{background:var(--mah);color:var(--wit);font-size:11px;padding:2px 4px;margin-top:2px;border-radius:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.acal .rq{background:#9a6a2a}
.acal .wd{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:6px 0;text-align:center}
.acal .out{opacity:.35}
@media(max-width:760px){.gridset{grid-template-columns:minmax(0,1fr)}.acal .d{min-height:54px;font-size:11px}.acal .bk{font-size:9px}
.tbl thead{display:none}.tbl tr{display:block;border-bottom:1px solid var(--mah);padding:10px 4px}.tbl td{display:block;border:0;padding:3px 8px}}
</style></head>
<body class="sub">
<header class="adm-top"><div class="in"><a href="/" aria-label="Naar de website"><img src="/assets/img/mono-wit.png" width="147" height="150" alt="De Gulden Hoorn"></a><p class="lab" style="margin:0">Beheer vakantiehuis</p><div id="who" class="small"></div></div></header>
<main id="inhoud" class="wrap" style="padding-top:36px;padding-bottom:80px">
<div id="app"><p>Laden…</p></div>
</main>
<script src="/assets/js/beheer.js?v=${V}" defer></script>
</body></html>`;
  mkdirSync(ROOT + 'public/beheer', { recursive: true });
  writeFileSync(ROOT + 'public/beheer/index.html', html);
}

/* ===== 404 ===== */
{
  const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Pagina niet gevonden · De Gulden Hoorn</title><link rel="icon" type="image/png" href="/assets/img/favicon.png"><style>${CSS}</style></head>
<body class="sub"><main class="sec"><div class="wrap narrow" style="text-align:center">
<img src="/assets/img/mono-mahonie.png" width="147" height="150" alt="De Gulden Hoorn" style="height:72px;width:auto;margin:0 auto 18px">
<h1 style="font-size:clamp(40px,6vw,72px);margin-bottom:16px">Deze pagina bestaat niet</h1><p class="lead-p">Cette page n’existe pas.</p>
<div class="btns" style="justify-content:center;margin-top:24px"><a class="btn" href="/">Naar de homepage</a><a class="btn line" href="/fr/">Vers l’accueil</a></div>
</div></main></body></html>`;
  writeFileSync(ROOT + 'public/404.html', html);
}

/* ===== sitemap en robots ===== */
{
  const keys = ['home', 'huis', 'v1', 'v2', 'kaart', 'zaal', 'contact', 'airbnb', 'overnachten', 'cafe', 'voorwaarden', 'privacy'];
  const urls = keys.flatMap((k) => ['nl', 'fr'].map((l) => `<url><loc>${BASE}${R[k][l]}</loc><xhtml:link rel="alternate" hreflang="nl" href="${BASE}${R[k].nl}"/><xhtml:link rel="alternate" hreflang="fr" href="${BASE}${R[k].fr}"/></url>`));
  writeFileSync(ROOT + 'public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
  writeFileSync(ROOT + 'public/robots.txt', `User-agent: *\nDisallow: /beheer/\nDisallow: /api/\n\nSitemap: ${BASE}/sitemap.xml\n`);
}

console.log('Gebouwd:', built.length, 'pagina\'s +', 'beheer, 404, sitemap');
