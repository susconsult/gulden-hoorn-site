/*
 * De Gulden Hoorn: Worker voor boekingen, formulieren en beheer.
 * Statische pagina's komen uit public/ (ASSETS). Alles onder /api/ en /beheer/login draait hier.
 * Uitleg in README.md en CONCEPT.md.
 */

const TEST_SITEKEY = '1x00000000000000000000AA';
const TEST_SECRET = '1x0000000000000000000000000000000AA';
const HOLD_MIN = 35; // minuten dat nachten vastgehouden worden tijdens betalen
const SESSION_DAYS = 30;
const LOGIN_MIN = 15;

const DEFAULT_SETTINGS = {
  // twee vakantiewoningen in hetzelfde pand; elk een eigen agenda in Google Calendar
  units: [
    { id: 'v1', nameNl: 'Verdieping 1', nameFr: '1er étage', price: 160, baseGuests: 2, extraPerPerson: 25, maxGuests: 4 },
    { id: 'v2', nameNl: 'Verdieping 2', nameFr: '2e étage', price: 160, baseGuests: 2, extraPerPerson: 25, maxGuests: 4 },
  ],
  cleaningFee: 0,
  touristTaxPerPersonNight: 0,
  minNights: 1,
  checkinTime: '15:00',
  checkoutTime: '11:00',
  monthsAhead: 12,
  testPrices: false,
  cancelNl: 'Annuleren is kosteloos tot 7 dagen voor aankomst: je krijgt het volledige bedrag terug.\nVanaf 7 dagen voor aankomst betaal je 50% van het bedrag.\nVanaf 2 dagen voor aankomst is het volledige bedrag verschuldigd.',
  cancelFr: "L'annulation est gratuite jusqu'à 7 jours avant l'arrivée : le montant total vous est remboursé.\nÀ partir de 7 jours avant l'arrivée, 50 % du montant est dû.\nÀ partir de 2 jours avant l'arrivée, le montant total est dû.",
  termsNl: 'Deze verhuurvoorwaarden zijn een voorstel en worden nog aangevuld door De Gulden Hoorn.\n\nAankomst vanaf het aankomstuur, vertrek voor het vertrekuur.\nRoken is niet toegelaten in de woning.\nHet maximum aantal gasten mag niet overschreden worden.\nLaat de woning achter zoals je ze aantrof.',
  termsFr: "Ces conditions de location sont une proposition et seront encore complétées par De Gulden Hoorn.\n\nArrivée à partir de l'heure d'arrivée, départ avant l'heure de départ.\nIl est interdit de fumer dans le logement.\nLe nombre maximum de personnes ne peut pas être dépassé.\nLaissez le logement comme vous l'avez trouvé.",
};
const SETTING_TYPES = {
  units: 'units', cleaningFee: 'money', touristTaxPerPersonNight: 'money',
  minNights: 'int', monthsAhead: 'int',
  checkinTime: 'time', checkoutTime: 'time', testPrices: 'bool',
  cancelNl: 'text', cancelFr: 'text', termsNl: 'text', termsFr: 'text',
};

/* ---------------- hulpfuncties ---------------- */

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const bad = (msg, status = 400) => json({ ok: false, error: msg }, status);

const enc = new TextEncoder();
async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function randomToken(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function bookingRef() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const a = crypto.getRandomValues(new Uint8Array(6));
  return 'GH-' + [...a].map((x) => abc[x % abc.length]).join('');
}
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const nightsBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
function todayBrussels() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function nightList(a, b) { const out = []; for (let d = a; d < b; d = addDays(d, 1)) out.push(d); return out; }
const clean = (s, max = 500) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const validEmail = (s) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euro = (cents) => '€ ' + (cents / 100).toFixed(2).replace('.', ',');
const fmtDate = (d, lang) => new Intl.DateTimeFormat(lang === 'fr' ? 'fr-BE' : 'nl-BE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
const siteUrl = (env, req) => (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');

/* ---------------- database ---------------- */

let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT, updated_by TEXT)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT UNIQUE NOT NULL, status TEXT NOT NULL,
      checkin TEXT NOT NULL, checkout TEXT NOT NULL, nights INTEGER NOT NULL, guests INTEGER NOT NULL,
      name TEXT, email TEXT, phone TEXT, note TEXT, lang TEXT NOT NULL DEFAULT 'nl',
      amount_cents INTEGER NOT NULL, viva_order TEXT, viva_tx TEXT, event_id TEXT,
      hold_until TEXT, created_at TEXT NOT NULL, confirmed_at TEXT, cancelled_at TEXT, cancelled_by TEXT, anonymised INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS bookings_dates ON bookings (checkin, checkout)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS bookings_order ON bookings (viva_order)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS forms (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, lang TEXT, data TEXT NOT NULL, created_at TEXT NOT NULL, forwarded INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS admins (email TEXT PRIMARY KEY, name TEXT, added_at TEXT NOT NULL, added_by TEXT)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS login_tokens (hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires TEXT NOT NULL, created_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS rate (key TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS log (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, kind TEXT NOT NULL, detail TEXT)`),
  ]);
  try { await env.DB.prepare("ALTER TABLE bookings ADD COLUMN unit TEXT NOT NULL DEFAULT 'v1'").run(); } catch (e) { /* kolom bestaat al */ }
  schemaReady = true;
}
const nowIso = () => new Date().toISOString();
const unitOf = (s, id) => s.units.find((u) => u.id === id);
const unitName = (s, id, lang) => { const u = unitOf(s, id); return u ? (lang === 'fr' ? u.nameFr : u.nameNl) : id; };
async function logEvent(env, kind, detail) {
  try { await env.DB.prepare('INSERT INTO log (at, kind, detail) VALUES (?,?,?)').bind(nowIso(), kind, String(detail).slice(0, 2000)).run(); } catch (e) { /* niets */ }
}

async function getSettings(env) {
  const rows = (await env.DB.prepare('SELECT key, value FROM settings').all()).results || [];
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) { try { s[r.key] = JSON.parse(r.value); } catch (e) { /* negeer */ } }
  if (!Array.isArray(s.units) || s.units.length !== DEFAULT_SETTINGS.units.length) s.units = DEFAULT_SETTINGS.units;
  return s;
}

async function rateLimit(env, key, max, minutes) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT count, window_start FROM rate WHERE key = ?').bind(key).first();
  if (!row || now - Date.parse(row.window_start) > minutes * 60000) {
    await env.DB.prepare('INSERT OR REPLACE INTO rate (key, count, window_start) VALUES (?, 1, ?)').bind(key, new Date(now).toISOString()).run();
    return true;
  }
  if (row.count >= max) return false;
  await env.DB.prepare('UPDATE rate SET count = count + 1 WHERE key = ?').bind(key).run();
  return true;
}

/* ---------------- Turnstile ---------------- */

async function verifyTurnstile(env, token, ip) {
  if (!token) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET || TEST_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const d = await r.json();
    return d.success === true;
  } catch (e) { return false; }
}

/* ---------------- Google (Apps Script web-app) ---------------- */

async function gas(env, action, data) {
  if (!env.APPS_SCRIPT_URL || !env.APPS_SCRIPT_TOKEN) return { ok: false, skipped: true };
  try {
    const r = await fetch(env.APPS_SCRIPT_URL, {
      method: 'POST', redirect: 'follow',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: env.APPS_SCRIPT_TOKEN, action, data }),
      signal: AbortSignal.timeout(20000),
    });
    const text = await r.text();
    let d; try { d = JSON.parse(text); } catch (e) { d = { ok: false, error: 'geen JSON: ' + text.slice(0, 200) }; }
    if (d.ok !== true) await logEvent(env, 'google-fout', action + ': ' + (d.error || r.status));
    return d;
  } catch (e) {
    await logEvent(env, 'google-fout', action + ': ' + e.message);
    return { ok: false, error: e.message };
  }
}

async function googleBusy(env, unit, { fresh = false } = {}) {
  const key = 'gbusy:' + unit;
  if (!env.APPS_SCRIPT_URL) return { ok: true, nights: [], skipped: true };
  if (!fresh) {
    const c = await env.DB.prepare('SELECT value, updated_at FROM cache WHERE key = ?').bind(key).first();
    if (c && Date.now() - Date.parse(c.updated_at) < 120000) return { ok: true, nights: JSON.parse(c.value) };
  }
  const from = todayBrussels();
  const d = await gas(env, 'busy', { from, to: addDays(from, 400), unit });
  if (d.ok && Array.isArray(d.nights)) {
    await env.DB.prepare('INSERT OR REPLACE INTO cache (key, value, updated_at) VALUES (?, ?, ?)').bind(key, JSON.stringify(d.nights), nowIso()).run();
    return { ok: true, nights: d.nights };
  }
  const c = await env.DB.prepare('SELECT value FROM cache WHERE key = ?').bind(key).first();
  return { ok: false, nights: c ? JSON.parse(c.value) : [] };
}

async function sendMail(env, to, subject, html, replyTo) {
  const r = await gas(env, 'mail', { to, subject, html, replyTo: replyTo || '' });
  return r.ok === true;
}

/* ---------------- Viva Wallet ---------------- */

const vivaLive = (env) => (env.VIVA_ENV || 'demo') === 'live';
const vivaHosts = (env) => env.VIVA_MOCK_BASE // alleen voor lokale tests
  ? { accounts: env.VIVA_MOCK_BASE, api: env.VIVA_MOCK_BASE, www: env.VIVA_MOCK_BASE }
  : vivaLive(env)
  ? { accounts: 'https://accounts.vivapayments.com', api: 'https://api.vivapayments.com', www: 'https://www.vivapayments.com' }
  : { accounts: 'https://demo-accounts.vivapayments.com', api: 'https://demo-api.vivapayments.com', www: 'https://demo.vivapayments.com' };
const vivaReady = (env) => !!(env.VIVA_CLIENT_ID && env.VIVA_CLIENT_SECRET && env.VIVA_SOURCE_CODE);

let vivaTokenCache = null;
async function vivaToken(env) {
  if (vivaTokenCache && vivaTokenCache.exp > Date.now() + 60000) return vivaTokenCache.token;
  const r = await fetch(vivaHosts(env).accounts + '/connect/token', {
    method: 'POST',
    headers: { authorization: 'Basic ' + btoa(env.VIVA_CLIENT_ID + ':' + env.VIVA_CLIENT_SECRET), 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('Viva token ' + r.status);
  const d = await r.json();
  vivaTokenCache = { token: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return d.access_token;
}
async function vivaCreateOrder(env, b) {
  const token = await vivaToken(env);
  const r = await fetch(vivaHosts(env).api + '/checkout/v2/orders', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({
      amount: b.amount_cents, // bedrag in eurocent
      customerTrns: (b.lang === 'fr' ? 'Maison de vacances De Gulden Hoorn ' : 'Vakantiewoning De Gulden Hoorn ') + (b.unitLabel || '') + ' ' + b.checkin + ' > ' + b.checkout,
      customer: { email: b.email, fullName: b.name, phone: b.phone, requestLang: b.lang === 'fr' ? 'fr-BE' : 'nl-BE' },
      paymentTimeout: HOLD_MIN * 60 - 300,
      merchantTrns: b.ref,
      sourceCode: env.VIVA_SOURCE_CODE,
      tags: ['vakantiehuis', b.ref],
    }),
  });
  const text = await r.text();
  if (!r.ok) throw new Error('Viva order ' + r.status + ' ' + text.slice(0, 200));
  const m = text.match(/"orderCode"\s*:\s*"?(\d+)"?/); // als tekst lezen: 16 cijfers passen niet in een JS-getal
  if (!m) throw new Error('Viva order zonder orderCode');
  return m[1];
}
async function vivaTransaction(env, txId) {
  const token = await vivaToken(env);
  const r = await fetch(vivaHosts(env).api + '/checkout/v2/transactions/' + encodeURIComponent(txId), { headers: { authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('Viva transactie ' + r.status);
  const text = await r.text();
  const d = JSON.parse(text);
  const m = text.match(/"orderCode"\s*:\s*"?(\d+)"?/);
  return { statusId: d.statusId, amount: d.amount, orderCode: m ? m[1] : String(d.orderCode) };
}
function vivaAmountMatches(amount, cents) {
  const a = Number(amount);
  return Math.abs(a * 100 - cents) < 1 || Math.abs(a - cents) < 1; // v2 geeft euro's; voor de zekerheid ook cent aanvaard
}

/* ---------------- beschikbaarheid en prijs ---------------- */

async function siteBusyNights(env, unit, { fresh = false, excludeId = null } = {}) {
  const today = todayBrussels();
  const rows = (await env.DB.prepare(
    `SELECT id, checkin, checkout, status, hold_until FROM bookings WHERE unit = ? AND checkout > ? AND (status IN ('confirmed','request') OR (status = 'pending' AND hold_until > ?))`
  ).bind(unit, today, nowIso()).all()).results || [];
  const set = new Set();
  for (const r of rows) if (r.id !== excludeId) for (const n of nightList(r.checkin, r.checkout)) set.add(n);
  const g = await googleBusy(env, unit, { fresh });
  for (const n of g.nights) set.add(n);
  return { nights: set, googleOk: g.ok };
}

function quote(s, unit, nights, guests) {
  const u = unitOf(s, unit);
  const night = Math.round((Number(u.price) + Math.max(0, guests - u.baseGuests) * Number(u.extraPerPerson)) * 100);
  const cleaning = Math.round(Number(s.cleaningFee) * 100);
  const tax = Math.round(Number(s.touristTaxPerPersonNight) * 100) * nights * guests;
  return { nights, perNight: night, lodging: night * nights, cleaning, tax, total: night * nights + cleaning + tax };
}

function validateStay(s, unit, checkin, checkout, guests) {
  const u = unitOf(s, unit);
  if (!u) return 'unit';
  const today = todayBrussels();
  if (!isDate(checkin) || !isDate(checkout)) return 'dates';
  if (checkin < today) return 'past';
  const n = nightsBetween(checkin, checkout);
  if (n < 1) return 'dates';
  if (n < s.minNights) return 'minNights';
  if (n > 60) return 'tooLong';
  const lastDay = addDays(today, Math.round(s.monthsAhead * 30.5));
  if (checkout > lastDay) return 'tooFar';
  if (!Number.isInteger(guests) || guests < 1 || guests > u.maxGuests) return 'guests';
  return null;
}

/* ---------------- boeking bevestigen ---------------- */

function bookingDescription(b) {
  return [
    'Boeking ' + b.ref + (b.status === 'request' ? ' (AANVRAAG, NIET BETAALD: testmodus)' : ' (betaald via Viva)'),
    'Woning: ' + (b.unitName || b.unit),
    'Naam: ' + b.name, 'E-mail: ' + b.email, 'Telefoon: ' + b.phone,
    'Personen: ' + b.guests, 'Nachten: ' + b.nights, 'Bedrag: ' + euro(b.amount_cents),
    'Taal: ' + b.lang.toUpperCase(), b.note ? 'Opmerking: ' + b.note : '',
    b.viva_tx ? 'Viva-transactie: ' + b.viva_tx : '',
  ].filter(Boolean).join('\n');
}

const T = {
  nl: {
    subjOk: (b) => 'Je boeking bij De Gulden Hoorn (' + b.ref + ')',
    subjReq: (b) => 'Je aanvraag bij De Gulden Hoorn (' + b.ref + ')',
    hi: (b) => 'Dag ' + esc(b.name.split(' ')[0]) + ',',
    ok: 'Bedankt voor je boeking. Je betaling is goed ontvangen, het vakantiehuis is voor jou gereserveerd.',
    req: 'Bedankt voor je aanvraag. Online betalen is nog niet actief: we nemen zo snel mogelijk contact met je op om je verblijf te bevestigen.',
    arrive: 'Aankomst', leave: 'Vertrek', guests: 'Personen', unit: 'Woning', total: 'Totaal', ref: 'Boekingsnummer',
    from: 'vanaf', until: 'tot',
    end: 'Vragen? Antwoord gewoon op deze mail.<br>Tot binnenkort op de Grote Markt.<br><br>De Gulden Hoorn<br>Grote Markt 15, 1500 Halle',
  },
  fr: {
    subjOk: (b) => 'Votre réservation chez De Gulden Hoorn (' + b.ref + ')',
    subjReq: (b) => 'Votre demande chez De Gulden Hoorn (' + b.ref + ')',
    hi: (b) => 'Bonjour ' + esc(b.name.split(' ')[0]) + ',',
    ok: 'Merci pour votre réservation. Votre paiement a bien été reçu, la maison de vacances vous est réservée.',
    req: "Merci pour votre demande. Le paiement en ligne n'est pas encore actif : nous vous contactons au plus vite pour confirmer votre séjour.",
    arrive: 'Arrivée', leave: 'Départ', guests: 'Personnes', unit: 'Logement', total: 'Total', ref: 'Numéro de réservation',
    from: 'à partir de', until: "jusqu'à",
    end: 'Une question ? Répondez simplement à cet e-mail.<br>À bientôt sur la Grand-Place.<br><br>De Gulden Hoorn<br>Grote Markt 15, 1500 Hal',
  },
};

function mailWrap(inner) {
  return `<div style="background:#FFFDE6;padding:28px 16px;font-family:Georgia,serif;color:#4D071D"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e8dcc0;padding:32px">
<p style="margin:0 0 24px;font-size:13px;letter-spacing:.3em;text-transform:uppercase">De Gulden Hoorn</p>${inner}</div></div>`;
}

async function afterBooking(env, b, settings) {
  const t = T[b.lang] || T.nl;
  b.unitName = unitName(settings, b.unit, 'nl');
  const unitGuest = unitName(settings, b.unit, b.lang);
  const title = (b.status === 'request' ? 'AANVRAAG ' : 'Boeking ') + b.name + ' (' + b.guests + ' p.) ' + b.ref;
  const ev = await gas(env, 'event_create', { unit: b.unit, title, start: b.checkin, end: b.checkout, description: bookingDescription(b) });
  if (ev.ok && ev.eventId) await env.DB.prepare('UPDATE bookings SET event_id = ? WHERE id = ?').bind(ev.eventId, b.id).run();
  await env.DB.prepare("DELETE FROM cache WHERE key LIKE 'gbusy%'").run();
  await gas(env, 'sheet_append', {
    tab: 'Boekingen',
    row: {
      Datum: nowIso().slice(0, 16).replace('T', ' '), Boekingsnummer: b.ref, Status: b.status === 'request' ? 'aanvraag (testmodus)' : 'betaald', Woning: b.unitName,
      Aankomst: b.checkin, Vertrek: b.checkout, Nachten: b.nights, Personen: b.guests, Naam: b.name, 'E-mail': b.email, Telefoon: b.phone,
      Bedrag: (b.amount_cents / 100).toFixed(2), Taal: b.lang, Opmerking: b.note || '', 'Viva-transactie': b.viva_tx || '',
    },
  });
  const rows = `<table style="border-collapse:collapse;width:100%;font-size:15px;margin:18px 0">
<tr><td style="padding:6px 0;border-bottom:1px dotted #c9b">${t.ref}</td><td style="text-align:right;border-bottom:1px dotted #c9b"><b>${b.ref}</b></td></tr>
<tr><td style="padding:6px 0;border-bottom:1px dotted #c9b">${t.unit}</td><td style="text-align:right;border-bottom:1px dotted #c9b">${esc(unitGuest)}</td></tr>
<tr><td style="padding:6px 0;border-bottom:1px dotted #c9b">${t.arrive}</td><td style="text-align:right;border-bottom:1px dotted #c9b">${fmtDate(b.checkin, b.lang)}, ${t.from} ${settings.checkinTime}</td></tr>
<tr><td style="padding:6px 0;border-bottom:1px dotted #c9b">${t.leave}</td><td style="text-align:right;border-bottom:1px dotted #c9b">${fmtDate(b.checkout, b.lang)}, ${t.until} ${settings.checkoutTime}</td></tr>
<tr><td style="padding:6px 0;border-bottom:1px dotted #c9b">${t.guests}</td><td style="text-align:right;border-bottom:1px dotted #c9b">${b.guests}</td></tr>
<tr><td style="padding:6px 0">${t.total}</td><td style="text-align:right"><b>${euro(b.amount_cents)}</b></td></tr></table>`;
  const guestHtml = mailWrap(`<p>${t.hi(b)}</p><p>${b.status === 'request' ? t.req : t.ok}</p>${rows}<p style="font-size:14px;line-height:1.6">${t.end}</p>`);
  await sendMail(env, b.email, b.status === 'request' ? t.subjReq(b) : t.subjOk(b), guestHtml, env.HOLIDAY_EMAIL || 'holiday@deguldenhoorn.be');
  const team = env.HOLIDAY_EMAIL || 'holiday@deguldenhoorn.be';
  const teamHtml = mailWrap(`<p>${b.status === 'request' ? 'Nieuwe <b>aanvraag</b> (testmodus, niet betaald)' : 'Nieuwe <b>betaalde boeking</b>'} voor het vakantiehuis.</p><pre style="font-family:inherit;font-size:15px;line-height:1.6;white-space:pre-wrap">${esc(bookingDescription(b))}</pre><p>Staat ook in de agenda en in de Sheet.</p>`);
  await sendMail(env, team, (b.status === 'request' ? 'Aanvraag ' : 'Boeking ') + b.ref + ' (' + b.unitName + '): ' + b.checkin + ' tot ' + b.checkout, teamHtml, b.email);
}

async function confirmPaid(env, b, txId) {
  const res = await env.DB.prepare(
    "UPDATE bookings SET status = 'confirmed', viva_tx = ?, confirmed_at = ? WHERE id = ? AND status IN ('pending','expired')"
  ).bind(txId, nowIso(), b.id).run();
  if (!res.meta || res.meta.changes !== 1) return false; // al bevestigd: niets dubbel doen
  const fresh = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(b.id).first();
  if (b.status === 'expired') {
    const busy = await siteBusyNights(env, b.unit, { fresh: true, excludeId: b.id });
    if (nightList(b.checkin, b.checkout).some((n) => busy.nights.has(n))) {
      fresh.note = ((fresh.note || '') + ' [LET OP: betaald na het verlopen van de wachttijd, controleer of de nachten nog vrij zijn]').trim();
      await env.DB.prepare('UPDATE bookings SET note = ? WHERE id = ?').bind(fresh.note, b.id).run();
    }
  }
  await afterBooking(env, fresh, await getSettings(env));
  return true;
}

async function checkVivaPayment(env, b, txId) {
  if (!txId || !vivaReady(env)) return false;
  try {
    const tx = await vivaTransaction(env, txId);
    if (tx.orderCode !== String(b.viva_order)) { await logEvent(env, 'viva', 'ordercode klopt niet ' + b.ref); return false; }
    if (!['F', 'C'].includes(tx.statusId)) return false;
    if (!vivaAmountMatches(tx.amount, b.amount_cents)) { await logEvent(env, 'viva', 'bedrag klopt niet ' + b.ref + ' ' + tx.amount); return false; }
    return await confirmPaid(env, b, txId);
  } catch (e) {
    await logEvent(env, 'viva-fout', e.message);
    return false;
  }
}

/* ---------------- publieke API ---------------- */

async function apiConfig(env) {
  return json({ ok: true, turnstileSiteKey: env.TURNSTILE_SITEKEY || TEST_SITEKEY, payment: vivaReady(env) ? 'viva' : 'test' });
}

async function apiAvailability(env, url) {
  const s = await getSettings(env);
  const unit = unitOf(s, url.searchParams.get('unit')) ? url.searchParams.get('unit') : s.units[0].id;
  const { nights } = await siteBusyNights(env, unit);
  const today = todayBrussels();
  return json({
    ok: true, today, lastDay: addDays(today, Math.round(s.monthsAhead * 30.5)), busy: [...nights].filter((n) => n >= today).sort(),
    unit,
    settings: {
      units: s.units, cleaningFee: s.cleaningFee, touristTaxPerPersonNight: s.touristTaxPerPersonNight,
      minNights: s.minNights, checkinTime: s.checkinTime, checkoutTime: s.checkoutTime, testPrices: !!s.testPrices,
    },
    payment: vivaReady(env) ? 'viva' : 'test',
  });
}

async function apiTerms(env) {
  const s = await getSettings(env);
  return json({ ok: true, termsNl: s.termsNl, termsFr: s.termsFr, cancelNl: s.cancelNl, cancelFr: s.cancelFr, checkinTime: s.checkinTime, checkoutTime: s.checkoutTime, maxGuests: Math.max(...s.units.map((u) => u.maxGuests)), minNights: s.minNights });
}

async function apiBook(env, req, ctx) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  let d; try { d = await req.json(); } catch (e) { return bad('json'); }
  if (d.website) return json({ ok: true }); // spamval
  if (!(await rateLimit(env, 'book:' + ip, 10, 60))) return bad('rate', 429);
  if (!(await verifyTurnstile(env, d.turnstile, ip))) return bad('turnstile', 403);
  const lang = d.lang === 'fr' ? 'fr' : 'nl';
  const name = clean(d.name, 120), email = clean(d.email, 200).toLowerCase(), phone = clean(d.phone, 40), note = clean(d.note, 1000);
  const guests = parseInt(d.guests, 10);
  if (name.length < 2) return bad('name');
  if (!validEmail(email)) return bad('email');
  if (!/^[+0-9 ()./-]{6,40}$/.test(phone)) return bad('phone');
  if (d.terms !== true) return bad('terms');
  const s = await getSettings(env);
  const unit = String(d.unit || '');
  const err = validateStay(s, unit, d.checkin, d.checkout, guests);
  if (err) return bad(err);

  const busy = await siteBusyNights(env, unit, { fresh: true });
  if (env.APPS_SCRIPT_URL && !busy.googleOk) return bad('calendar', 503);
  if (nightList(d.checkin, d.checkout).some((n) => busy.nights.has(n))) return bad('taken', 409);

  const q = quote(s, unit, nightsBetween(d.checkin, d.checkout), guests);
  if (q.total < 1) return bad('price');
  const pay = vivaReady(env);
  const b = {
    ref: bookingRef(), unit, unitLabel: unitName(s, unit, lang), status: pay ? 'pending' : 'request', checkin: d.checkin, checkout: d.checkout, nights: q.nights, guests,
    name, email, phone, note, lang, amount_cents: q.total, hold_until: new Date(Date.now() + HOLD_MIN * 60000).toISOString(), created_at: nowIso(),
  };
  const ins = await env.DB.prepare(
    `INSERT INTO bookings (ref, unit, status, checkin, checkout, nights, guests, name, email, phone, note, lang, amount_cents, hold_until, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(b.ref, b.unit, b.status, b.checkin, b.checkout, b.nights, b.guests, b.name, b.email, b.phone, b.note, b.lang, b.amount_cents, b.hold_until, b.created_at).run();
  b.id = ins.meta.last_row_id;

  // dubbele controle tegen twee gelijktijdige boekingen: de oudste wint
  const clash = await env.DB.prepare(
    `SELECT id FROM bookings WHERE id <> ? AND unit = ? AND checkin < ? AND checkout > ? AND (status IN ('confirmed','request') OR (status='pending' AND hold_until > ?)) AND id < ? LIMIT 1`
  ).bind(b.id, b.unit, b.checkout, b.checkin, nowIso(), b.id).first();
  if (clash) {
    await env.DB.prepare("UPDATE bookings SET status = 'expired' WHERE id = ?").bind(b.id).run();
    return bad('taken', 409);
  }

  if (!pay) {
    ctx.waitUntil(afterBooking(env, b, s));
    return json({ ok: true, mode: 'test', ref: b.ref, redirect: (lang === 'fr' ? '/fr/reservation/' : '/boeking/') + '?ref=' + b.ref });
  }
  try {
    const orderCode = await vivaCreateOrder(env, b);
    await env.DB.prepare('UPDATE bookings SET viva_order = ? WHERE id = ?').bind(orderCode, b.id).run();
    return json({ ok: true, mode: 'viva', ref: b.ref, redirect: vivaHosts(env).www + '/web/checkout?ref=' + orderCode + '&color=4D071D' });
  } catch (e) {
    await logEvent(env, 'viva-fout', e.message);
    await env.DB.prepare("UPDATE bookings SET status = 'expired' WHERE id = ?").bind(b.id).run();
    return bad('payment', 502);
  }
}

async function apiBookingStatus(env, url) {
  const ref = clean(url.searchParams.get('ref'), 20);
  const order = clean(url.searchParams.get('s'), 30);
  const tx = clean(url.searchParams.get('t'), 60);
  let b = null;
  if (order && /^\d+$/.test(order)) b = await env.DB.prepare('SELECT * FROM bookings WHERE viva_order = ?').bind(order).first();
  else if (/^GH-[A-Z0-9]{6}$/.test(ref)) b = await env.DB.prepare("SELECT * FROM bookings WHERE ref = ? AND status = 'request'").bind(ref).first();
  if (!b) return json({ ok: false, error: 'notfound' });
  if (b.status === 'pending' || b.status === 'expired') {
    if (tx && await checkVivaPayment(env, b, tx)) b = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(b.id).first();
  }
  const s = await getSettings(env);
  return json({
    ok: true, ref: b.ref, status: b.status, unit: b.unit, unitName: unitName(s, b.unit, b.lang), checkin: b.checkin, checkout: b.checkout, nights: b.nights, guests: b.guests,
    amount: b.amount_cents / 100, lang: b.lang, checkinTime: s.checkinTime, checkoutTime: s.checkoutTime,
  });
}

async function vivaWebhook(env, req) {
  if (req.method === 'GET') {
    // Viva controleert de URL: we geven de sleutel terug die Viva ons zelf geeft
    if (!env.VIVA_MERCHANT_ID || !env.VIVA_API_KEY) return json({ Key: '' });
    const c = await env.DB.prepare("SELECT value FROM cache WHERE key = 'vivakey'").first();
    if (c) return json(JSON.parse(c.value));
    const r = await fetch(vivaHosts(env).www + '/api/messages/config/token', { headers: { authorization: 'Basic ' + btoa(env.VIVA_MERCHANT_ID + ':' + env.VIVA_API_KEY) } });
    const d = await r.json().catch(() => ({}));
    if (d.Key) await env.DB.prepare("INSERT OR REPLACE INTO cache (key, value, updated_at) VALUES ('vivakey', ?, ?)").bind(JSON.stringify({ Key: d.Key }), nowIso()).run();
    return json({ Key: d.Key || '' });
  }
  let d; try { d = await req.json(); } catch (e) { return json({ ok: true }); }
  const ev = d.EventData || {};
  if (d.EventTypeId === 1796 && ev.TransactionId) {
    const order = String(JSON.stringify(ev).match(/"OrderCode"\s*:\s*"?(\d+)/)?.[1] || ev.OrderCode || '');
    const b = await env.DB.prepare('SELECT * FROM bookings WHERE viva_order = ?').bind(order).first();
    if (b) await checkVivaPayment(env, b, String(ev.TransactionId)); // nooit de webhook zelf geloven: altijd nakijken bij Viva
    else await logEvent(env, 'viva', 'webhook voor onbekende order ' + order);
  }
  return json({ ok: true });
}

async function apiForm(env, req, ctx) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  let d; try { d = await req.json(); } catch (e) { return bad('json'); }
  if (d.website) return json({ ok: true });
  if (!(await rateLimit(env, 'form:' + ip, 10, 60))) return bad('rate', 429);
  if (!(await verifyTurnstile(env, d.turnstile, ip))) return bad('turnstile', 403);
  const type = d.type === 'zaal' ? 'zaal' : 'contact';
  const lang = d.lang === 'fr' ? 'fr' : 'nl';
  const f = { Naam: clean(d.name, 120), 'E-mail': clean(d.email, 200).toLowerCase(), Telefoon: clean(d.phone, 40), Bericht: clean(d.message, 3000) };
  if (type === 'zaal') { f.Datum = clean(d.date, 20); f.Personen = clean(d.guests, 10); f.Gelegenheid = clean(d.occasion, 120); }
  if (f.Naam.length < 2) return bad('name');
  if (!validEmail(f['E-mail'])) return bad('email');
  if (type === 'contact' && f.Bericht.length < 2) return bad('message');
  if (type === 'zaal' && !isDate(f.Datum)) return bad('date');
  const ins = await env.DB.prepare('INSERT INTO forms (type, lang, data, created_at) VALUES (?,?,?,?)').bind(type, lang, JSON.stringify(f), nowIso()).run();
  ctx.waitUntil((async () => {
    const row = { Datum: nowIso().slice(0, 16).replace('T', ' '), Taal: lang, ...f };
    const a = await gas(env, 'sheet_append', { tab: type === 'zaal' ? 'Zaal' : 'Contact', row });
    const html = mailWrap(`<p>${type === 'zaal' ? 'Nieuwe aanvraag om de <b>zaal</b> te huren' : 'Nieuw bericht via het <b>contactformulier</b>'}.</p><table style="font-size:15px;line-height:1.6">${Object.entries(f).map(([k, v]) => `<tr><td style="padding-right:16px;vertical-align:top">${k}</td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`);
    const m = await sendMail(env, env.INFO_EMAIL || 'info@deguldenhoorn.be', (type === 'zaal' ? 'Zaal huren: ' : 'Contact: ') + f.Naam, html, f['E-mail']);
    if (a.ok && m) await env.DB.prepare('UPDATE forms SET forwarded = 1 WHERE id = ?').bind(ins.meta.last_row_id).run();
  })());
  return json({ ok: true });
}

/* ---------------- inloggen ---------------- */

const superadmins = (env) => String(env.SUPERADMINS || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
async function isAllowed(env, email) {
  if (superadmins(env).includes(email)) return true;
  return !!(await env.DB.prepare('SELECT email FROM admins WHERE email = ?').bind(email).first());
}

async function apiLoginRequest(env, req) {
  const ip = req.headers.get('cf-connecting-ip') || '';
  let d; try { d = await req.json(); } catch (e) { return bad('json'); }
  const email = clean(d.email, 200).toLowerCase();
  if (!validEmail(email)) return bad('email');
  if (!(await rateLimit(env, 'loginip:' + ip, 20, 60))) return bad('rate', 429);
  if (!(await verifyTurnstile(env, d.turnstile, ip))) return bad('turnstile', 403);
  const answer = { ok: true }; // altijd hetzelfde antwoord, of het adres nu bestaat of niet
  if (!(await isAllowed(env, email))) { await logEvent(env, 'login-geweigerd', email); return json(answer); }
  if (!(await rateLimit(env, 'loginmail:' + email, 5, 60))) return json(answer);
  const token = randomToken();
  await env.DB.prepare('INSERT INTO login_tokens (hash, email, expires) VALUES (?,?,?)').bind(await sha256(token), email, new Date(Date.now() + LOGIN_MIN * 60000).toISOString()).run();
  const link = siteUrl(env, req) + '/beheer/login?token=' + token;
  const html = mailWrap(`<p>Klik op de knop om in te loggen in het beheer van het vakantiehuis. De link werkt ${LOGIN_MIN} minuten en één keer.</p>
<p style="margin:28px 0"><a href="${link}" style="background:#4D071D;color:#FFFDE6;padding:14px 24px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;letter-spacing:.12em;text-transform:uppercase">Inloggen</a></p>
<p style="font-size:13px;color:#7a5a62">Heb je niet gevraagd om in te loggen? Dan mag je deze mail negeren.</p>`);
  const sent = await sendMail(env, email, 'Inloggen: beheer De Gulden Hoorn', html);
  if (env.DEV_MODE === '1') return json({ ok: true, sent, devLink: link }); // enkel lokaal testen, nooit in Cloudflare zetten
  return json(answer);
}

async function loginWithToken(env, req, url) {
  const token = url.searchParams.get('token') || '';
  const back = (msg) => Response.redirect(siteUrl(env, req) + '/beheer/?melding=' + msg, 302);
  if (!token) return back('ongeldig');
  const h = await sha256(token);
  const row = await env.DB.prepare('SELECT * FROM login_tokens WHERE hash = ?').bind(h).first();
  if (!row || row.used || Date.parse(row.expires) < Date.now()) return back('verlopen');
  await env.DB.prepare('UPDATE login_tokens SET used = 1 WHERE hash = ?').bind(h).run();
  if (!(await isAllowed(env, row.email))) return back('geen-toegang');
  const sess = randomToken();
  await env.DB.prepare('INSERT INTO sessions (hash, email, expires, created_at) VALUES (?,?,?,?)').bind(await sha256(sess), row.email, new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(), nowIso()).run();
  await logEvent(env, 'login', row.email);
  return new Response(null, {
    status: 302,
    headers: { location: '/beheer/', 'set-cookie': `gh_s=${sess}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`, 'cache-control': 'no-store' },
  });
}

async function currentUser(env, req) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)gh_s=([^;]+)/);
  if (!m) return null;
  const s = await env.DB.prepare('SELECT email, expires FROM sessions WHERE hash = ?').bind(await sha256(m[1])).first();
  if (!s || Date.parse(s.expires) < Date.now()) return null;
  if (!(await isAllowed(env, s.email))) return null; // van de lijst gehaald = meteen geen toegang meer
  return { email: s.email, superadmin: superadmins(env).includes(s.email) };
}

/* ---------------- beheer-API ---------------- */

async function adminApi(env, req, url, user, ctx) {
  const path = url.pathname.replace('/api/admin', '');
  const m = req.method;

  if (path === '/me') return json({ ok: true, email: user.email, superadmin: user.superadmin, payment: vivaReady(env) ? 'viva' : 'test', google: !!env.APPS_SCRIPT_URL });

  if (path === '/bookings' && m === 'GET') {
    const scope = url.searchParams.get('scope') || 'upcoming';
    const today = todayBrussels();
    const q = scope === 'past'
      ? "SELECT * FROM bookings WHERE status IN ('confirmed','request','cancelled') AND checkout <= ? ORDER BY checkin DESC LIMIT 200"
      : "SELECT * FROM bookings WHERE status IN ('confirmed','request','cancelled','pending') AND checkout > ? ORDER BY checkin ASC LIMIT 200";
    const rows = (await env.DB.prepare(q).bind(today).all()).results || [];
    return json({
      ok: true, bookings: rows.filter((r) => r.status !== 'pending' || r.hold_until > nowIso()).map((r) => ({
        id: r.id, ref: r.ref, unit: r.unit, status: r.status, checkin: r.checkin, checkout: r.checkout, nights: r.nights, guests: r.guests,
        name: r.name, email: r.email, phone: r.phone, note: r.note, lang: r.lang, amount: r.amount_cents / 100, createdAt: r.created_at, anonymised: !!r.anonymised,
      })),
    });
  }

  const cancel = path.match(/^\/bookings\/(\d+)\/cancel$/);
  if (cancel && m === 'POST') {
    const b = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(cancel[1]).first();
    if (!b || !['confirmed', 'request'].includes(b.status)) return bad('notfound', 404);
    await env.DB.prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ?, cancelled_by = ? WHERE id = ?").bind(nowIso(), user.email, b.id).run();
    ctx.waitUntil((async () => {
      if (b.event_id) await gas(env, 'event_delete', { unit: b.unit, eventId: b.event_id });
      await env.DB.prepare("DELETE FROM cache WHERE key LIKE 'gbusy%'").run();
      await gas(env, 'sheet_append', { tab: 'Boekingen', row: { Datum: nowIso().slice(0, 16).replace('T', ' '), Boekingsnummer: b.ref, Status: 'geannuleerd door ' + user.email, Aankomst: b.checkin, Vertrek: b.checkout, Naam: b.name } });
    })());
    await logEvent(env, 'annulering', b.ref + ' door ' + user.email);
    return json({ ok: true });
  }

  if (path === '/calendar' && m === 'GET') {
    const s = await getSettings(env);
    const fresh = url.searchParams.get('fresh') === '1';
    const google = {}; let googleOk = true;
    for (const u of s.units) { const g = await googleBusy(env, u.id, { fresh }); google[u.id] = g.nights; googleOk = googleOk && g.ok; }
    const today = todayBrussels();
    const rows = (await env.DB.prepare("SELECT ref, unit, status, checkin, checkout, name, guests FROM bookings WHERE checkout > ? AND status IN ('confirmed','request')").bind(addDays(today, -62)).all()).results || [];
    return json({ ok: true, today, units: s.units.map((u) => ({ id: u.id, name: u.nameNl })), google, googleOk, googleConnected: !!env.APPS_SCRIPT_URL, bookings: rows });
  }

  if (path === '/settings' && m === 'GET') return json({ ok: true, settings: await getSettings(env) });
  if (path === '/settings' && m === 'PUT') {
    let d; try { d = await req.json(); } catch (e) { return bad('json'); }
    const stmts = [];
    for (const [k, type] of Object.entries(SETTING_TYPES)) {
      if (!(k in d)) continue;
      let v = d[k];
      if (type === 'money') { v = Math.round(Number(String(v).replace(',', '.')) * 100) / 100; if (!isFinite(v) || v < 0 || v > 100000) return bad('waarde:' + k); }
      if (type === 'int') { v = parseInt(v, 10); if (!Number.isInteger(v) || v < 1 || v > 365) return bad('waarde:' + k); }
      if (type === 'time') { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return bad('waarde:' + k); }
      if (type === 'bool') v = !!v;
      if (type === 'text') v = clean(v, 20000);
      if (type === 'units') {
        if (!Array.isArray(v) || v.length !== DEFAULT_SETTINGS.units.length) return bad('waarde:units');
        try { v = DEFAULT_SETTINGS.units.map((def, i) => {
          const x = v[i] || {};
          const num = (n, min, max) => { const r = Math.round(Number(String(n).replace(',', '.')) * 100) / 100; return isFinite(r) && r >= min && r <= max ? r : null; };
          const out = { id: def.id, nameNl: clean(x.nameNl, 60) || def.nameNl, nameFr: clean(x.nameFr, 60) || def.nameFr,
            price: num(x.price, 0, 100000), extraPerPerson: num(x.extraPerPerson, 0, 100000), baseGuests: parseInt(x.baseGuests, 10), maxGuests: parseInt(x.maxGuests, 10) };
          if (out.price === null || out.extraPerPerson === null || !(out.baseGuests >= 1 && out.baseGuests <= 20) || !(out.maxGuests >= out.baseGuests && out.maxGuests <= 30)) throw new Error('units');
          return out;
        }); } catch (e) { return bad('waarde:units'); }
      }
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO settings (key, value, updated_at, updated_by) VALUES (?,?,?,?)').bind(k, JSON.stringify(v), nowIso(), user.email));
    }
    if (stmts.length) await env.DB.batch(stmts);
    await logEvent(env, 'instellingen', user.email + ': ' + Object.keys(d).join(', '));
    return json({ ok: true, settings: await getSettings(env) });
  }

  // toegangslijst: enkel de superbeheerder (Pieter)
  if (path.startsWith('/access')) {
    if (!user.superadmin) return bad('forbidden', 403);
    if (m === 'GET') {
      const rows = (await env.DB.prepare('SELECT email, name, added_at, added_by FROM admins ORDER BY email').all()).results || [];
      return json({ ok: true, admins: rows, superadmins: superadmins(env) });
    }
    if (m === 'POST') {
      let d; try { d = await req.json(); } catch (e) { return bad('json'); }
      const email = clean(d.email, 200).toLowerCase();
      if (!validEmail(email)) return bad('email');
      await env.DB.prepare('INSERT OR REPLACE INTO admins (email, name, added_at, added_by) VALUES (?,?,?,?)').bind(email, clean(d.name, 80), nowIso(), user.email).run();
      await logEvent(env, 'toegang+', email + ' door ' + user.email);
      return json({ ok: true });
    }
    if (m === 'DELETE') {
      const email = clean(url.searchParams.get('email'), 200).toLowerCase();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM admins WHERE email = ?').bind(email),
        env.DB.prepare('DELETE FROM sessions WHERE email = ?').bind(email),
      ]);
      await logEvent(env, 'toegang-', email + ' door ' + user.email);
      return json({ ok: true });
    }
  }

  if (path === '/log' && m === 'GET' && user.superadmin) {
    const rows = (await env.DB.prepare('SELECT at, kind, detail FROM log ORDER BY id DESC LIMIT 100').all()).results || [];
    return json({ ok: true, log: rows });
  }

  if (path === '/logout' && m === 'POST') {
    const c = (req.headers.get('cookie') || '').match(/(?:^|;\s*)gh_s=([^;]+)/);
    if (c) await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(await sha256(c[1])).run();
    return json({ ok: true }, 200, { 'set-cookie': 'gh_s=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
  }

  return bad('notfound', 404);
}

/* ---------------- onderhoud (elke nacht) ---------------- */

async function maintenance(env) {
  await ensureSchema(env);
  const now = nowIso();
  const yearAgo = addDays(todayBrussels(), -365);
  await env.DB.batch([
    env.DB.prepare("UPDATE bookings SET status = 'expired' WHERE status = 'pending' AND hold_until < ?").bind(now),
    env.DB.prepare('DELETE FROM login_tokens WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    env.DB.prepare("UPDATE bookings SET name = NULL, email = NULL, phone = NULL, note = NULL, anonymised = 1 WHERE checkout < ? AND anonymised = 0").bind(yearAgo),
    env.DB.prepare("DELETE FROM bookings WHERE status = 'expired' AND created_at < ?").bind(addDays(todayBrussels(), -30) + 'T00:00:00Z'),
    env.DB.prepare('DELETE FROM forms WHERE created_at < ?').bind(yearAgo + 'T00:00:00Z'),
    env.DB.prepare('DELETE FROM rate WHERE window_start < ?').bind(addDays(todayBrussels(), -2) + 'T00:00:00Z'),
    env.DB.prepare('DELETE FROM log WHERE at < ?').bind(yearAgo + 'T00:00:00Z'),
  ]);
}

// Het gratis Cloudflare-plan laat maar 5 cron-triggers per account toe: daarom draait het onderhoud
// hooguit één keer per dag, bij de eerste API-aanvraag van die dag.
async function dailyMaintenance(env) {
  try {
    const today = todayBrussels();
    const r = await env.DB.prepare("SELECT value FROM cache WHERE key = 'maint'").first();
    if (r && JSON.parse(r.value) === today) return;
    await env.DB.prepare("INSERT OR REPLACE INTO cache (key, value, updated_at) VALUES ('maint', ?, ?)").bind(JSON.stringify(today), nowIso()).run();
    await maintenance(env);
  } catch (e) { await logEvent(env, 'onderhoud-fout', e.message); }
}

/* ---------------- router ---------------- */


export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (p === '/beheer/login') { await ensureSchema(env); return await loginWithToken(env, req, url); }
      if (!p.startsWith('/api/')) return env.ASSETS.fetch(req);
      await ensureSchema(env);
      ctx.waitUntil(dailyMaintenance(env));

      // schrijfacties alleen vanaf de eigen site (behalve de webhook van Viva)
      if (req.method !== 'GET' && p !== '/api/viva/webhook') {
        const origin = req.headers.get('origin');
        if (origin && new URL(origin).host !== url.host) return bad('origin', 403);
      }

      if (p === '/api/config') return await apiConfig(env);
      if (p === '/api/availability') return await apiAvailability(env, url);
      if (p === '/api/terms') return await apiTerms(env);
      if (p === '/api/book' && req.method === 'POST') return await apiBook(env, req, ctx);
      if (p === '/api/booking') return await apiBookingStatus(env, url);
      if (p === '/api/form' && req.method === 'POST') return await apiForm(env, req, ctx);
      if (p === '/api/viva/webhook') return await vivaWebhook(env, req);
      if (p === '/api/auth/request' && req.method === 'POST') return await apiLoginRequest(env, req);
      if (p.startsWith('/api/admin/')) {
        const user = await currentUser(env, req);
        if (!user && p === '/api/admin/me') return json({ ok: false, error: 'login' });
        if (!user) return bad('login', 401);
        return await adminApi(env, req, url, user, ctx);
      }
      return bad('notfound', 404);
    } catch (e) {
      await logEvent(env, 'fout', p + ': ' + (e.stack || e.message));
      return bad('server', 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(maintenance(env));
  },
};

