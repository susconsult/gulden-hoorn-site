/**
 * De Gulden Hoorn: koppeling tussen de website en Google (agenda, sheet, mail).
 *
 * Installeren (eenmalig, in het Google-account van De Gulden Hoorn):
 * 1. Maak een nieuwe Google Sheet, bv. "Gulden Hoorn: boekingen en formulieren".
 * 2. Extensies > Apps Script. Plak dit hele bestand in Code.gs en bewaar.
 * 3. Projectinstellingen (tandwiel) > Scripteigenschappen > toevoegen:
 *      TOKEN        = een lange willekeurige code (dezelfde als APPS_SCRIPT_TOKEN in Cloudflare)
 *      CALENDAR_ID_V1 = de agenda-ID van de agenda "Vakantiewoning verdieping 1"
 *      CALENDAR_ID_V2 = de agenda-ID van de agenda "Vakantiewoning verdieping 2"
 *    (Agenda-ID: Google Agenda > instellingen van die agenda > Agenda integreren.)
 *    Blokkeer je een nacht in de agenda van een woning, dan is enkel die woning bezet op de site.
 * 4. Implementeren > Nieuwe implementatie > Type: Web-app
 *      Uitvoeren als: Ik
 *      Wie heeft toegang: Iedereen
 *    Sta de gevraagde rechten toe (agenda, spreadsheets, mail).
 * 5. Kopieer de web-app-URL (eindigt op /exec) naar APPS_SCRIPT_URL in Cloudflare.
 * Na elke wijziging aan dit script: Implementeren > Implementaties beheren > bewerken > Nieuwe versie.
 */

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    if (!req.token || req.token !== props.getProperty('TOKEN')) return reply({ ok: false, error: 'token' });
    var d = req.data || {};
    switch (req.action) {
      case 'busy': out = busy(d.unit, d.from, d.to); break;
      case 'event_create': out = eventCreate(d); break;
      case 'event_delete': out = eventDelete(d.unit, d.eventId); break;
      case 'sheet_append': out = sheetAppend(d.tab, d.row); break;
      case 'mail': out = mail(d); break;
      case 'ping': out = { ok: true, v1: calendar('v1').getName(), v2: calendar('v2').getName() }; break;
      default: out = { ok: false, error: 'onbekende actie' };
    }
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return reply(out);
}

function doGet() {
  return reply({ ok: true, info: 'De Gulden Hoorn koppeling actief' });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function calendar(unit) {
  var key = 'CALENDAR_ID_' + String(unit || '').toUpperCase();
  var id = PropertiesService.getScriptProperties().getProperty(key);
  if (!id) throw new Error('scripteigenschap ontbreekt: ' + key);
  var cal = CalendarApp.getCalendarById(id);
  if (!cal) throw new Error('agenda niet gevonden: ' + id);
  return cal;
}

function ymd(date, tz) {
  return Utilities.formatDate(date, tz, 'yyyy-MM-dd');
}

/** Bezette nachten (yyyy-MM-dd) tussen from en to. Een nacht = de datum van de avond. */
function busy(unit, from, to) {
  var cal = calendar(unit);
  var tz = cal.getTimeZone();
  var start = new Date(from + 'T00:00:00');
  var end = new Date(to + 'T00:00:00');
  var events = cal.getEvents(start, end);
  var nights = {};
  events.forEach(function (ev) {
    if (ev.getMyStatus && ev.getMyStatus() === CalendarApp.GuestStatus.NO) return;
    var s, eExcl;
    if (ev.isAllDayEvent()) {
      s = ev.getAllDayStartDate();
      eExcl = ev.getAllDayEndDate(); // dag na de laatste dag
    } else {
      s = ev.getStartTime();
      var e = ev.getEndTime();
      // een blok met tijden houdt de nachten bezet van de startdag tot de einddag;
      // eindigt het blok na de middag, dan telt de nacht van de einddag ook mee
      eExcl = new Date(e.getTime());
      var endHour = Number(Utilities.formatDate(e, tz, 'H'));
      if (endHour >= 12) eExcl = new Date(e.getTime() + 86400000);
    }
    var d = ymd(s, tz);
    var last = ymd(eExcl, tz);
    var guard = 0;
    while (d < last && guard < 400) {
      nights[d] = true;
      var nd = new Date(d + 'T12:00:00');
      nd.setDate(nd.getDate() + 1);
      d = ymd(nd, tz);
      guard++;
    }
  });
  return { ok: true, nights: Object.keys(nights).sort() };
}

function eventCreate(d) {
  var cal = calendar(d.unit);
  var start = new Date(d.start + 'T00:00:00');
  var end = new Date(d.end + 'T00:00:00');
  var ev = cal.createAllDayEvent(d.title, start, end, { description: d.description || '' });
  return { ok: true, eventId: ev.getId() };
}

function eventDelete(unit, id) {
  var ev = calendar(unit).getEventById(id);
  if (ev) ev.deleteEvent();
  return { ok: true };
}

function sheetAppend(tab, row) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(tab) || ss.insertSheet(tab);
  var keys = Object.keys(row);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var lastCol = sh.getLastColumn();
    var headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0] : [];
    keys.forEach(function (k) {
      if (headers.indexOf(k) === -1) {
        headers.push(k);
        sh.getRange(1, headers.length).setValue(k).setFontWeight('bold');
      }
    });
    if (!lastCol) sh.setFrozenRows(1);
    var values = headers.map(function (h) { return row[h] === undefined ? '' : String(row[h]); });
    sh.appendRow(values);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function mail(d) {
  var opts = { htmlBody: d.html, name: 'De Gulden Hoorn' };
  if (d.replyTo) opts.replyTo = d.replyTo;
  MailApp.sendEmail(d.to, d.subject, '', opts);
  return { ok: true };
}
