# De Gulden Hoorn: website

Website voor **Café De Gulden Hoorn**, café & vakantiehuis op de Grote Markt 15, 1500 Halle.
Uitbaters: Cleo Vandenbosch, Johan Merckx, Astrid Houthuys. Gebouwd door SUS Consult.

Het volledige concept (talen, boeken, beheer, Google, Viva, SEO) staat in **[CONCEPT.md](CONCEPT.md)**.

## Stand van zaken (2 december 2026)

- Volledige site in het **Nederlands en Frans** (22 pagina's), met boekingsmodule, beheer en formulieren.
- Testadres: https://gh.susio.be/ (het echte domein deguldenhoorn.be draait nog op Webflow en is **niet** verhuisd).
- Boeken werkt in **testmodus** zolang Viva Wallet niet gekoppeld is: boekingen komen binnen als aanvraag, zonder betaling.
- **Twee woningen** (verdieping 1 en verdieping 2), elk met een eigen Google-agenda. De gast kiest eerst de woning.
- Prijzen van Cleo: **€ 160 per nacht voor 2 personen, + € 25 per extra persoon per nacht**, schoonmaak inbegrepen. Maximum personen voorlopig **4 per woning** (Pieter vraagt het na). Alles aanpasbaar in het beheer, per woning.
- Annuleren: volledige terugbetaling tot 7 dagen voor aankomst, daarna 50%, vanaf 2 dagen voor aankomst het volledige bedrag.
- Google (agenda's, Sheet, mails) is **nog niet gekoppeld**. Account: **deguldenhoorn@gmail.com**. Sheet staat klaar in Drive (KLANTEN/De Gulden Hoorn), nog niet gedeeld.
- Lighthouse lokaal gemeten (2 december 2026): 100 op desktop voor alle geteste pagina's; op gsm 97 tot 100 voor prestaties (schommelt per meting), 100 voor toegankelijkheid, beste praktijken en SEO.

## Pagina's

| NL | FR | Inhoud |
|---|---|---|
| `/` | `/fr/` | Homepage: hero De gevel, vandaag open, verhaal, drie vitrines, kaart (uittreksel), avondfoto |
| `/vakantiehuis/` | `/fr/maison-de-vacances/` | Het huis + **boekingskalender** (`#boeken`) |
| `/vakantiehuis/verdieping-1/` | `/fr/maison-de-vacances/1er-etage/` | Woning verdieping 1 (kleurrijk, Dries Otten & Axelle Vertommen) + boeken, woning voorgekozen |
| `/hans/` | `/fr/hans/` | Getuigenis van Hans (Willemsfonds), logeerde op verdieping 1. **DEMO**: quote is voorbeeldtekst met zichtbaar label, pagina op noindex en niet in de sitemap tot Hans zijn eigen woorden en akkoord geeft |
| `/vakantiehuis/verdieping-2/` | `/fr/maison-de-vacances/2e-etage/` | Woning verdieping 2 (historische schilderingen) + boeken; **nog geen eigen foto's** |
| `/kaart/` | `/fr/carte/` | Volledige kaart (uit de menukaart-PDF, data in `scripts/menu.mjs`) |
| `/zaal/` | `/fr/salle/` | Zaal huren + aanvraagformulier |
| `/contact/` | `/fr/contact/` | Adres, uren, contactformulier |
| `/airbnb-halle/` | `/fr/airbnb-hal/` | SEO-landingspagina "Airbnb in Halle? Boek rechtstreeks" |
| `/overnachten-halle/` | `/fr/logement-hal/` | SEO: overnachten in Halle |
| `/cafe-halle/` | `/fr/cafe-hal/` | SEO: café, geuze en lambiek in Halle |
| `/voorwaarden/` | `/fr/conditions/` | Verhuur- en annuleringsvoorwaarden (tekst uit het beheer) |
| `/privacy/` | `/fr/confidentialite/` | Privacyverklaring |
| `/boeking/` | `/fr/reservation/` | Bevestiging na boeken of betalen (noindex) |
| `/beheer/` | | Beheer van de boekingen (noindex) |

## Hoe het gebouwd is

- **Pagina's**: worden gemaakt door `node scripts/build.mjs` (geen pakketten nodig) en staan als gewone HTML in `public/`. Teksten staan in `scripts/build.mjs`, de kaart in `scripts/menu.mjs`, de stijl in `scripts/site.css` (wordt in elke pagina gezet). **Na elke tekstwijziging: build draaien en `public/` mee committen.** Cloudflare bouwt zelf niets.
- **Foto's**: originelen in `foto/`. `node scripts/images.mjs` maakt WebP-versies (480, 640, 800, max 1200 breed) in `public/assets/img/` (heeft het pakket `sharp` nodig, enkel lokaal).
- **Lettertypes**: eigen bestanden in `public/assets/fonts/` (Cormorant Garamond, Cormorant SC, Libre Caslon Text, Public Sans), geen Google Fonts.
- **Scripts in de browser** (`public/assets/js/`): `site.js` (menu, hero, vandaag open, Turnstile laden, vloeiende scroll), `booking.js` (kalender), `forms.js`, `terms.js`, `boeking.js`, `beheer.js`, `lenis.min.js`.
- **Worker** (`src/index.js`): alles onder `/api/` en de inloglink `/beheer/login`. Database: Cloudflare D1 `gulden-hoorn-db` (binding `DB`), tabellen maakt de Worker zelf aan.
- **Google**: één Apps Script in de Google Sheet van De Gulden Hoorn (`google/apps-script.gs`, installatie staat bovenaan dat bestand). Leest bezette dagen uit de agenda, zet boekingen in de agenda, schrijft rijen in de Sheet en verstuurt de mails.
- **Eén keer per dag** (bij de eerste API-aanvraag van de dag; geen cron, want het gratis plan heeft maar 5 cron-triggers per account en die zijn op): verlopen betalingen opruimen, inlogcodes wissen, persoonsgegevens van boekingen 12 maanden na vertrek wissen, formulieren ouder dan 12 maanden wissen.

## Onderdelen

| Onderdeel | Hoe |
|---|---|
| Beschikbaarheid | Bezet = blokken in Google Calendar (2 minuten in cache) + boekingen + betalingen in behandeling (35 minuten vastgehouden) |
| Boeken | Live controle, nachten vasthouden, Viva-betaalpagina. Bevestigen pas na controle bij Viva (status F/C, bedrag, ordercode). De webhook zelf wordt nooit blind geloofd. |
| Betalen | Viva Wallet Smart Checkout. Bedrag in eurocent. Success- en failure-URL van de Viva-bron: `https://<domein>/boeking/` |
| Beheer | Inloggen met een link per mail (15 minuten, eenmalig). Alleen adressen op de toegangslijst. Enkel `SUPERADMINS` (Pieter) beheert die lijst. Sessie 30 dagen. |
| Formulieren | Contact en zaal: eerst in D1 bewaard, daarna naar de Sheet en een mail naar info@. Spamval + Turnstile. |
| Beveiliging | Turnstile op alle formulieren en de login, controle op herkomst bij schrijfacties, beveiligingsheaders en CSP in `public/_headers` |

## Cloudflare

- Worker: `gulden-hoorn-site`. Elke push naar `main` publiceert automatisch.
- D1-database `gulden-hoorn-db` wordt bij de eerste publicatie automatisch aangemaakt.
- **Variabelen in `wrangler.jsonc`** (geen geheimen): `SUPERADMINS` (pieter@susconsult.be), `INFO_EMAIL`, `HOLIDAY_EMAIL`, `VIVA_ENV` (`demo` of `live`).
- **In het dashboard (Settings → Variables and secrets), als Secret:**

| Naam | Waarvoor | Status |
|---|---|---|
| `TURNSTILE_SITEKEY` | Turnstile-widget (gewone variabele mag ook) | nog aan te maken; tot dan de testsleutel van Cloudflare (laat alles door) |
| `TURNSTILE_SECRET` | Turnstile-controle | idem |
| `APPS_SCRIPT_URL` | web-app-URL van het Apps Script (`.../exec`) | wacht op Google-account |
| `APPS_SCRIPT_TOKEN` | gedeelde code met het script (TOKEN) | idem |
| `VIVA_CLIENT_ID`, `VIVA_CLIENT_SECRET` | Smart Checkout (OAuth) | wacht op Viva-account |
| `VIVA_SOURCE_CODE` | betaalbron (4 cijfers) | idem |
| `VIVA_MERCHANT_ID`, `VIVA_API_KEY` | webhook-verificatie | idem |
| `SITE_URL` | optioneel, bv. `https://www.deguldenhoorn.be` (voor de inloglink) | |

- Viva-webhook (in Viva: Settings → API Access → Webhooks): URL `https://<domein>/api/viva/webhook`, gebeurtenis **Transaction Payment Created**.
- `DEV_MODE` en `VIVA_MOCK_BASE` zijn **enkel voor lokaal testen** (`.dev.vars`), nooit in Cloudflare zetten.

## Lokaal testen

```
node scripts/build.mjs
npx wrangler dev          # met .dev.vars, bv. DEV_MODE=1 (inloglink verschijnt dan op het scherm)
```

## Wat staat waar

| Wat | Waar | Login |
|---|---|---|
| Code | github.com/susconsult/gulden-hoorn-site | SUS Consult GitHub |
| Hosting + database | Cloudflare, Worker `gulden-hoorn-site`, D1 `gulden-hoorn-db` | SUS Consult Cloudflare |
| Testadres | gh.susio.be | SUS Consult Cloudflare |
| Agenda's (2), Sheet, mails | deguldenhoorn@gmail.com; Sheet in Drive van Pieter (KLANTEN/De Gulden Hoorn), te delen | Cleo |
| Betalingen | Viva Wallet | nog aan te maken, account van De Gulden Hoorn |
| Huidige site | deguldenhoorn.be op Webflow | account Cleo / Hurae |
| Mail | info@ en holiday@deguldenhoorn.be | nog na te vragen |

## Open punten
- Pagina Hans: voorbeeldtekst vervangen door Hans' eigen woorden (met zijn akkoord), dan het label weghalen, `noindex` uitzetten en `hans` toevoegen aan de sitemap in `scripts/build.mjs`. Foto van Hans in de woning als die er is.

- Nog na te vragen bij Cleo: maximum aantal personen per woning, verschil tussen de woningen (FAQ), verhuurvoorwaarden, e-mailadressen voor het beheer, bedrijfsgegevens.
- Apps Script: in de scripteigenschappen `TOKEN`, `CALENDAR_ID_V1` (agenda verdieping 1) en `CALENDAR_ID_V2` (agenda verdieping 2). Zie bovenaan `google/apps-script.gs`.
- Turnstile-sleutels aanmaken in Cloudflare en invullen.
- Google koppelen (Apps Script installeren) en Viva Wallet koppelen; daarna een echte testbetaling in Viva demo.
- Professionele foto's per verdieping (huidige foto's zijn gsm-foto's van Cleo; welke foto bij welke verdieping hoort is nog niet bevestigd). Foto's per woning staan in `UNITS` bovenaan `scripts/build.mjs`.
- Bedrijfsnaam, adres en ondernemingsnummer van de uitbatende vennootschap in de voettekst en de privacyverklaring.
- Domein deguldenhoorn.be verhuizen naar Cloudflare (pas na inventaris van de DNS-records, mail mag niet plat).
