# De Gulden Hoorn — website

Website voor **Café De Gulden Hoorn**, café & vakantiehuis op de Grote Markt 15, 1500 Halle.
Uitbaters: Cleo Vandenbosch, Johan Merckx, Astrid Houthuys. Gebouwd door SUS Consult.

## Stand van zaken (2 december 2026)

- Eerste versie van de homepage, gebouwd naar het concept **"De vitrine van 1907"**.
- Testadres: https://gh.susio.be/
- Het echte domein (deguldenhoorn.be) draait nog op Webflow en is **niet** verhuisd.

## Concept

De site is de art-nouveauvitrine van het pand (1907): je kijkt erdoor naar binnen.

- Foto's staan altijd in de boogvorm van het raam.
- Huisstijl volgens de huidige site en de menukaart:
  - Kleuren: gebroken wit `#FFFDE6` en mahonie `#4D071D`.
  - Logo: het GH-monogram.
  - Stijl van de menukaart: rubrieken met `|`, stippellijnen naar prijzen, dunne lijnen, grote beginletter.
- Letters (Google Fonts, zo dicht mogelijk bij de menukaart):
  - Cormorant Garamond en Cormorant SC (namen en titels).
  - Libre Caslon Text (lopende tekst).
  - Public Sans, vet (labels).
- Ontwerp op het Claude-canvas: https://claude.ai/artifact/J4v8fRmmQtcvzCsh6GV8kh

## Pagina's

| Adres | Inhoud |
|---|---|
| `/` | Homepage: hero "De gevel" (mahonie vlak + boog die opent bij laden; 4 foto's wisselen vanzelf, klikbare streepjes), vandaag open + wie achter de toog staat, verhaal, drie vitrines, kaart, terras, contact |
| `/404` | Eigen foutpagina |

Navigatie: na de hero schuift een dunne balk in (monogram, links, "Boek het huis"); op de gsm een knop "Menu" met een volledig scherm-menu.

De hero-proeven (A, B, C, /hero/gevel) en ongebruikte foto's zijn opgeruimd op 2 december 2026; ze zitten nog in de git-geschiedenis (commit 278eb44 en ouder).

"Vandaag" wordt in de browser berekend: woensdag Johan, donderdag en zaterdag Astrid, vrijdag Cleo.

## Onderdelen

- Statische HTML in `public/`, zonder bouwstap.
- Geen formulier, geen database, geen meetscripts, geen cookiebanner nodig.
- Vloeiende scroll: Lenis (`/assets/js/lenis.min.js`, lokaal, geen externe dienst) + `/assets/js/site.js`. Respecteert 'minder beweging' in het besturingssysteem.

## Cloudflare

- Worker: `gulden-hoorn-site` (naam staat in `wrangler.jsonc`).
- Elke push naar `main` publiceert automatisch.
- Variabelen: geen.

## Wat staat waar

| Wat | Waar | Login |
|---|---|---|
| Code | github.com/susconsult/gulden-hoorn-site | SUS Consult GitHub |
| Hosting | Cloudflare, Worker `gulden-hoorn-site` | SUS Consult Cloudflare |
| Testadres | gh.susio.be | SUS Consult Cloudflare |
| Huidige site | deguldenhoorn.be op Webflow | account Cleo / Hurae |
| Mail | info@ en holiday@deguldenhoorn.be | nog na te vragen |

## Open punten

- Foto's zijn gsm-foto's van Cleo: later vervangen door een professionele fotoshoot.
- Teksten bij vakantiehuis en zaal laten nalezen door Cleo.
- Openingsuren nakijken (site en subsidiedossier verschillen).
- Volledige kaart als webpagina in plaats van PDF.
- Vakantiehuis: boekingstool (prijzen, aantal personen, minimum nachten, annulatie).
- Franse versie (pelgrims en toeristen).
- Domein deguldenhoorn.be: waar staat het en waar loopt de mail? Pas verhuizen na een inventaris van de DNS-records.
- Bedrijfsnaam, adres en ondernemingsnummer van de uitbatende vennootschap in de voettekst.
