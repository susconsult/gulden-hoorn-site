# Concept: volledige site De Gulden Hoorn (2 december 2026)

Afgesproken met Pieter (spraakgesprek, 2 december 2026). Wat nog bij Cleo nagevraagd moet worden, staat onderaan.

## 1. Twee talen
- Nederlands op `/`, Frans op `/fr/`. Elke pagina heeft een tegenhanger en een taalknop (NL | FR) in de navigatie.
- `hreflang`-links tussen de twee versies, zodat Google de juiste taal toont.

## 2. Pagina's

| NL | FR | Inhoud |
|---|---|---|
| `/` | `/fr/` | Homepage: hero De gevel, vandaag open, verhaal, drie vitrines, kaart (uittreksel), terras, contact |
| `/vakantiehuis/` | `/fr/maison-de-vacances/` | Het huis, foto's, prijs, **boekingskalender en boeken** |
| `/kaart/` | `/fr/carte/` | Volledige drankkaart en hapjes als webpagina (uit de menukaart-PDF) |
| `/zaal/` | `/fr/salle/` | Zaal huren voor een klein feest, met **aanvraagformulier** |
| `/contact/` | `/fr/contact/` | Adres, uren, mail, **contactformulier** |
| `/airbnb-halle/` | `/fr/airbnb-hal/` | SEO-landingspagina: "Op zoek naar een Airbnb in Halle? Sla Airbnb over en boek rechtstreeks." |
| `/overnachten-halle/` | `/fr/logement-hal/` | SEO: overnachten / vakantiehuis Grote Markt Halle |
| `/cafe-halle/` | `/fr/cafe-hal/` | SEO: café aan de Grote Markt, geuze en lambiek in Halle |
| `/voorwaarden/` | `/fr/conditions/` | Verhuurvoorwaarden en annulering (tekst komt uit het beheer) |
| `/privacy/` | `/fr/confidentialite/` | Privacyverklaring |
| `/boeking/` | `/fr/reservation/` | Bevestiging na betalen (niet in Google) |
| `/beheer/` | (enkel NL) | Beheer van de boekingen (niet in Google) |

## 3. Boeken (gast)
1. Gast kiest aankomst en vertrek in de kalender. Bezette nachten zijn grijs.
2. Bezet = elk blok in de Google Calendar van het vakantiehuis + elke bevestigde boeking + boekingen die net worden betaald (30 minuten vastgehouden).
3. Gast vult in: naam, e-mail, telefoon, aantal personen, eventueel een opmerking. Akkoord met de voorwaarden. Turnstile.
4. De site kijkt nog één keer live of de nachten vrij zijn, houdt ze 30 minuten vast en stuurt de gast naar de betaalpagina van Viva Wallet.
5. **De gast betaalt alles bij het boeken.**
6. Na betaling bevestigt Viva de betaling aan de site (webhook). De site controleert de betaling zelf bij Viva (bedrag en status) en pas dan:
   - staat de boeking als blok in de Google Calendar, met naam, e-mail, telefoon, personen en bedrag in de beschrijving;
   - komt er een rij in de Google Sheet;
   - krijgt de gast een bevestigingsmail (in zijn taal) en krijgt het team een melding.
7. Zolang Viva niet gekoppeld is, draait de module in **testmodus**: de boeking komt binnen als aanvraag (calendar, sheet, mail) en de gast ziet duidelijk dat online betalen nog niet actief is.

## 4. Beheer (`/beheer/`)
- Enkel voor de boekingen, geen websitebeheer.
- **Inloggen met een link per mail**: e-mailadres invullen + Turnstile, de site mailt een link die 15 minuten geldig is.
- Alleen e-mailadressen op de **toegangslijst** kunnen inloggen. Een ander adres krijgt geen mail (en ziet hetzelfde bericht, zodat niemand kan uitzoeken welke adressen bestaan).
- **Alleen Pieter** (superbeheerder, ingesteld in Cloudflare) kan adressen op de toegangslijst zetten of eraf halen.
- Cleo, Johan en Astrid zien:
  - **Boekingen**: komende en voorbije, met enkel wat nodig is (naam, e-mail, telefoon, personen, data, bedrag, status). Een boeking kan geannuleerd worden (het blok verdwijnt dan uit de agenda; terugbetalen gebeurt in Viva).
  - **Kalender**: maandoverzicht met boekingen en blokken uit Google Calendar. Blokkeren gebeurt in Google Calendar zelf.
  - **Instellingen**: per woning naam (NL/FR), prijs per nacht, personen in die prijs, prijs per extra persoon en maximum personen; verder schoonmaakkost, minimum aantal nachten, aankomst- en vertrekuur, hoe ver vooruit boekbaar, annuleringsregels (NL/FR) en verhuurvoorwaarden (NL/FR).
- Prijzen (Cleo, december 2026): € 160 per nacht voor 2 personen, + € 25 per extra persoon per nacht, schoonmaak inbegrepen. Twee woningen: verdieping 1 en verdieping 2.
- Privacy: persoonsgegevens van een boeking worden 12 maanden na vertrek automatisch gewist (de cijfers blijven).

## 5. Google
- Google-account van De Gulden Hoorn: deguldenhoorn@gmail.com, met **één agenda per woning**.
- In de Google Sheet van dat account zit een klein script (Apps Script, gepubliceerd als web-app). De site praat alleen met dat script. Het script:
  - leest de bezette dagen uit de agenda van elke woning;
  - zet een bevestigde boeking als blok in de agenda van die woning, met de gegevens van de gast;
  - schrijft elke boeking en elk formulier (contact, zaal) als rij in de Sheet;
  - verstuurt de mails (inloglink, bevestiging, melding) vanuit dat account.
- De agenda moet **privé** blijven: alleen Cleo, Johan en Astrid (de gegevens van gasten staan erin).

## 6. Beveiliging
- Cloudflare Turnstile op elk formulier: boeken, contact, zaal, inloggen.
- Geen wachtwoorden. Sessies in een beveiligde cookie, inloglinks eenmalig.
- Sleutels (Viva, Turnstile, Apps Script) staan als geheim in Cloudflare, nooit in de code.

## 7. Snelheid en vindbaarheid
- Doel: 100/100 op Google Lighthouse (prestaties, toegankelijkheid, beste praktijken, SEO), op gsm en desktop.
- Eigen lettertypes (geen Google Fonts-verzoeken), foto's in WebP in de juiste maat, CSS in de pagina zelf, Turnstile pas laden als iemand een formulier gebruikt.
- Per pagina een eigen titel, beschrijving, structured data (café en vakantiehuis), sitemap met beide talen.

## 8. Nog na te vragen bij Cleo
- Welk Google-account gebruiken jullie (voor agenda, sheet en mails)?
- Welke betaalmethodes willen jullie aanvaarden? Wij stellen Viva Wallet voor.
- Prijs per nacht (en verschil weekend/week of seizoen?), schoonmaakkost, toeristenbelasting.
- Minimum aantal nachten, maximum aantal personen, slaapkamers en bedden.
- Annuleringsregels: tot wanneer gratis, wat daarna?
- Aankomst- en vertrekuur, sleuteloverdracht.
- Verhuurvoorwaarden (huisregels, huisdieren, roken, waarborg).
- E-mailadressen van Cleo, Johan en Astrid voor het beheer.
- Bedrijfsnaam, adres en ondernemingsnummer van de uitbatende vennootschap.
- Telefoonnummer voor de site (ja/nee).
