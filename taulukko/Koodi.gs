/**
 * fribakalenteri.fi: taulukon skripti.
 * Julkinen kalenteri hakee tämän kautta botin viemät PDGA-kisat. Se ei saa varauksia eikä TD-nimiä.
 * Lomake hakee ja tallentaa varaukset tämän kautta. Varaukset viedään myös yksityiseen Google-kalenteriin.
 * Käyttöönotto: suorita kerran funktio asenna ja julkaise skripti verkkosovelluksena (ks. OHJE.md).
 */
const SIVU = 'https://fribakalenteri.fi/varaukset/';
const KISATAULUKKO = '1ROJyPW-f68KtHBUGcBgHv9d40qZqeTmGjFeTr7DXTok'; // LakeusSiteData, johon LakeusBotti vie kisat
const KISAKENTAT = ['metrix_id', 'pvm', 'loppu_pvm', 'kello', 'nimi', 'taso', 'rata', 'paikkakunta', 'maakunta', 'lat', 'lon', 'ilmo_auki', 'ilmo_alkaa', 'ilmo_paattyy'];
const KALENTERIN_NIMI = 'Pohjanmaan kisavaraukset';
const VYOHYKE = 'Europe/Helsinki';
const EKA = 2, VIIMEINEN = 201;                       // varausrivit
const ID = 15, MUOKATTU = 16, TAPAHTUMA = 17, TILANNE = 18; // piilotetut sarakkeet O–R
const TILAT = ['suunniteltu', 'haettu', 'hyväksytty', 'peruttu'];
const TYYPIT = ['PDGA C-tier', 'PDGA C-tier flex', 'PDGA B-tier', 'PDGA A-tier', 'Masters Tour', 'SM-karsinta', 'SM', 'Muu'];
const TASOT = { 'iso': 'iso', 'SM-karsinta': 'sm', 'alueellinen': 'reg' };

// ---------- Sivun rajapinta

/** Ilman avainta vain julkiset kisat. Varaukset vain oikealla avaimella. */
function doGet(e) {
  return vastaa_(function () {
    const k = e && e.parameter && e.parameter.k;
    if (k === undefined) return { pdga: julkisetKisat_() };
    tarkistaAvain_(k);
    return tiedot_();
  });
}

function julkisetKisat_() {
  const s = SpreadsheetApp.openById(KISATAULUKKO).getSheetByName('PdgaKisat');
  if (!s) throw virhe_('kisat');
  const rivit = s.getDataRange().getValues(), otsikot = rivit.shift().map(String);
  if (otsikot.indexOf('metrix_id') < 0) throw virhe_('kisat');
  return rivit.filter(function (r) { return String(r[otsikot.indexOf('metrix_id')]); }).map(function (r) {
    const o = {};
    KISAKENTAT.forEach(function (n) { const v = r[otsikot.indexOf(n)]; if (v !== '' && v !== undefined) o[n] = String(v); });
    return o;
  });
}

/** Suorita kerran, kun olet liittänyt uuden koodin: antaa luvan kisataulukkoon ja näyttää kisojen määrän lokissa. */
function kokeileJulkista() {
  console.log(julkisetKisat_().length + ' PDGA-kisaa');
}

function doPost(e) {
  return vastaa_(function () {
    let p;
    try { p = JSON.parse(e.postData.contents); } catch (x) { throw virhe_('tiedot'); }
    tarkistaAvain_(p && p.k);
    const varoitus = tallenna_(tarkista_(p.varaus));
    const t = tiedot_();
    if (varoitus) t.varoitus = varoitus;
    return t;
  });
}

function vastaa_(f) {
  let t;
  try {
    t = f();
    t.ok = true;
  } catch (x) {
    if (!x.koodi) console.error(x);
    t = { ok: false, virhe: x.koodi || 'palvelin' };
  }
  return ContentService.createTextOutput(JSON.stringify(t)).setMimeType(ContentService.MimeType.JSON);
}

function virhe_(koodi) {
  const x = new Error(koodi);
  x.koodi = koodi;
  return x;
}

function tarkistaAvain_(k) {
  const oikea = PropertiesService.getScriptProperties().getProperty('AVAIN');
  if (!oikea || typeof k !== 'string' || k !== oikea) throw virhe_('linkki');
}

function tiedot_() {
  const ss = SpreadsheetApp.getActive(), pv = paivaksi_(ss);
  const varaukset = ss.getSheetByName('Varaukset').getRange(EKA, 1, VIIMEINEN - EKA + 1, MUOKATTU).getValues()
    .map(function (r) { return riviVaraukseksi_(r, pv); }).filter(Boolean);
  const k = ss.getSheetByName('Kisat');
  const kisat = k.getRange(2, 1, Math.max(1, k.getLastRow() - 1), 6).getValues().map(function (r) {
    const alku = pv(r[1]), taso = TASOT[String(r[3]).trim()];
    if (!r[0] || !alku || !taso) return null;
    return { name: String(r[0]), start: alku, end: pv(r[2]) || alku, level: taso, place: String(r[4]), url: /^https:\/\//.test(r[5]) ? String(r[5]) : '' };
  }).filter(Boolean);
  return { varaukset: varaukset, kisat: kisat };
}

function paivaksi_(ss) {
  const tz = ss.getSpreadsheetTimeZone();
  return function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : ''; };
}

function riviVaraukseksi_(r, pv) {
  const alku = pv(r[3]);
  if (!alku) return null;
  const loppu = pv(r[4]);
  return {
    id: String(r[ID - 1]), rev: String(r[MUOKATTU - 1]), name: String(r[0]), club: String(r[1]), place: String(r[2]),
    start: alku, end: loppu > alku ? loppu : alku, status: String(r[5]).trim(), type: String(r[6]).trim(), td: String(r[7])
  };
}

// ---------- Tallennus

function tarkista_(v) {
  if (!v || typeof v !== 'object') throw virhe_('tiedot');
  // Alun = + - @ ' poistetaan, jotta teksti ei muutu taulukossa kaavaksi.
  const teksti = function (x, pituus) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().replace(/^[=+\-@'\s]+/, '').slice(0, pituus); };
  const paiva = function (x) {
    const m = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(String(x || ''));
    if (!m) return '';
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toISOString().slice(0, 10) === x ? x : '';
  };
  const o = {
    id: String(v.id || ''), rev: String(v.rev || ''), name: teksti(v.name, 100), club: teksti(v.club, 80), place: teksti(v.place, 60), td: teksti(v.td, 80),
    start: paiva(v.start), end: v.end ? paiva(v.end) : paiva(v.start), status: String(v.status || ''), type: String(v.type || '')
  };
  const paivia = (Date.parse(o.end) - Date.parse(o.start)) / 864e5;
  if (!/^[\w-]{8,40}$/.test(o.id) || !o.name || !o.place || !o.start || !o.end || !(paivia >= 0 && paivia <= 31) ||
    TILAT.indexOf(o.status) < 0 || TYYPIT.indexOf(o.type) < 0) throw virhe_('tiedot');
  return o;
}

function tallenna_(o) {
  const lukko = LockService.getScriptLock();
  if (!lukko.tryLock(20000)) throw virhe_('varattu');
  try {
    const ss = SpreadsheetApp.getActive(), s = ss.getSheetByName('Varaukset');
    const pv = paivaksi_(ss), rivit = s.getRange(EKA, 1, VIIMEINEN - EKA + 1, TILANNE).getValues();
    let i = rivit.findIndex(function (r) { return String(r[ID - 1]) === o.id; });
    const uusi = i < 0;
    if (uusi) {
      if (o.rev) throw virhe_('muuttunut'); // varaus on poistettu taulukosta
      i = rivit.findIndex(function (r) { return !r.slice(0, 8).join('') && !r[9] && !r[ID - 1] && !r[TAPAHTUMA - 1]; });
      if (i < 0) throw virhe_('taynna');
    } else {
      const nyt = riviVaraukseksi_(rivit[i], pv);
      // Sama tallennus voi tulla kahdesti, jos vastaus katosi matkalla.
      if (nyt && ['name', 'club', 'place', 'td', 'start', 'end', 'status', 'type'].every(function (k) { return nyt[k] === o[k]; })) return '';
      if (o.rev && (!nyt || nyt.rev !== o.rev)) throw virhe_('muuttunut');
    }
    const rivi = EKA + i, tz = ss.getSpreadsheetTimeZone();
    const pvm = function (x) { return Utilities.parseDate(x, tz, 'yyyy-MM-dd'); };
    // Tunniste ensin: jos kirjoitus katkeaa, uusi yritys jatkaa samalta riviltä.
    s.getRange(rivi, ID).setNumberFormat('@').setValue(o.id);
    // Päättyy tyhjennetään ensin, jotta taulukon sääntö "päättyy >= alkaa" ei estä päivän siirtoa.
    s.getRange(rivi, 5).setValue('');
    s.getRange(rivi, 4).setValue(pvm(o.start));
    if (o.end !== o.start) s.getRange(rivi, 5).setValue(pvm(o.end));
    s.getRange(rivi, 6, 1, 2).setValues([[o.status, o.type]]);
    s.getRange(rivi, 1, 1, 3).setNumberFormat('@').setValues([[o.name, o.club, o.place]]);
    s.getRange(rivi, 8).setNumberFormat('@').setValue(o.td);
    s.getRange(rivi, MUOKATTU).setNumberFormat('@').setValue(leima_());
    kirjaa_(ss, 'Lomake', uusi ? 'uusi' : 'muutos', o);
    SpreadsheetApp.flush();
    try {
      vieKalenteriin_(ss, s, rivi);
    } catch (x) {
      console.error(x);                      // varaus on tallessa, tunnin välein ajettava päivitys yrittää uudelleen
      return 'kalenteri';
    }
    return '';
  } finally {
    SpreadsheetApp.flush();
    lukko.releaseLock();
  }
}

function leima_() {
  return String(Date.now()) + '-' + Utilities.getUuid().slice(0, 4);
}

function kirjaa_(ss, mista, mita, o) {
  const s = ss.getSheetByName('Muutokset');
  if (s) s.appendRow([new Date(), mista, mita, o.name, o.start + (o.end !== o.start ? ' – ' + o.end : ''), o.status]);
}

// ---------- Kalenteri. TD-nimeä ei viedä kalenteriin.

function kalenteri_() {
  const id = PropertiesService.getScriptProperties().getProperty('KALENTERI');
  const k = id && CalendarApp.getCalendarById(id);
  if (!k) throw new Error('Varauskalenteria ei löydy. Suorita asenna.');
  return k;
}

/** Palauttaa true, jos kalenteria muutettiin. puuttuu = tapahtuma on poistettu käsin kalenterista. */
function vieKalenteriin_(ss, s, rivi, kal, puuttuu) {
  const r = s.getRange(rivi, 1, 1, TILANNE).getValues()[0], o = riviVaraukseksi_(r, paivaksi_(ss));
  const vanha = String(r[TAPAHTUMA - 1]), nakyy = o && o.name && o.status !== 'peruttu';
  const sisalto = nakyy ? {
    nimi: (o.status ? o.status.charAt(0).toUpperCase() + o.status.slice(1) + ': ' : '') + o.name,
    paikka: o.place, kuvaus: [o.type, o.club].filter(Boolean).join('\n'), alku: o.start, loppu: o.end
  } : null;
  // Viimeisin sisältö säilyy myös perutulla ja keskeneräisellä rivillä, jotta poisto voidaan kirjata nimellä.
  const tilanne = sisalto ? JSON.stringify(sisalto)
    : o && o.name ? JSON.stringify({ nimi: 'Peruttu: ' + o.name, alku: o.start, loppu: o.end })
    : r.slice(0, 8).join('') ? String(r[TILANNE - 1]) : '';
  if (!puuttuu && tilanne === String(r[TILANNE - 1]) && !!vanha === !!sisalto) return false;
  kal = kal || kalenteri_();
  let t = vanha && !puuttuu ? kal.getEventById(vanha) : null;
  if (!sisalto) {
    if (t) poista_(t);
    s.getRange(rivi, TAPAHTUMA, 1, 2).setNumberFormat('@').setValues([['', tilanne]]);
    return true;
  }
  const pvm = function (x, lisaa) { const p = x.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] + lisaa); };
  const alku = pvm(sisalto.alku, 0), loppu = pvm(sisalto.loppu, 1); // kalenterin loppupäivä ei kuulu tapahtumaan
  if (t) t.setTitle(sisalto.nimi).setLocation(sisalto.paikka).setDescription(sisalto.kuvaus).setAllDayDates(alku, loppu);
  else t = kal.createAllDayEvent(sisalto.nimi, alku, loppu, { location: sisalto.paikka, description: sisalto.kuvaus });
  t.setTag('varaus', o.id);
  s.getRange(rivi, TAPAHTUMA, 1, 2).setNumberFormat('@').setValues([[t.getId(), tilanne]]);
  return true;
}

function poista_(t) {
  try { t.deleteEvent(); } catch (x) { console.warn(x); } // oli jo poistettu kalenterista
}

/** Käy läpi kaikki varaukset. Ajetaan tunnin välein. */
function paivitaKalenteri() {
  const lukko = LockService.getScriptLock();
  if (!lukko.tryLock(20000)) return;
  try {
    const ss = SpreadsheetApp.getActive(), s = ss.getSheetByName('Varaukset'), kal = kalenteri_();
    taydenna_(s, EKA, VIIMEINEN);
    const nyt = new Date().getFullYear(), alku = new Date(nyt - 1, 0, 1), loppu = new Date(nyt + 3, 0, 1);
    const kalenterissa = {}, ids = {};
    const tapahtumat = kal.getEvents(alku, loppu);
    tapahtumat.forEach(function (t) { kalenterissa[t.getTag('varaus')] = true; });
    s.getRange(EKA, 1, VIIMEINEN - EKA + 1, TILANNE).getValues().forEach(function (r, i) {
      if (!r[3] && !r[TAPAHTUMA - 1]) return;
      const id = String(r[ID - 1]);
      if (r[3]) ids[id] = true;
      try {                                  // yksi viallinen rivi ei saa pysäyttää muita
        const puuttuu = !!r[TAPAHTUMA - 1] && r[3] >= alku && r[3] < loppu && !kalenterissa[id];
        if (vieKalenteriin_(ss, s, EKA + i, kal, puuttuu) && r[3]) s.getRange(EKA + i, MUOKATTU).setNumberFormat('@').setValue(leima_());
      } catch (x) {
        console.error('Rivi ' + (EKA + i), x);
      }
    });
    // Kokonaan poistettujen rivien tapahtumat ja saman varauksen ylimääräiset tapahtumat
    const oikeat = {}, loytyi = {};
    s.getRange(EKA, ID, VIIMEINEN - EKA + 1, 3).getValues().forEach(function (r) { if (r[0]) oikeat[r[0]] = String(r[2]); });
    tapahtumat.forEach(function (t) { const id = t.getTag('varaus'); if (id && oikeat[id] === t.getId()) loytyi[id] = true; });
    tapahtumat.forEach(function (t) {
      const id = t.getTag('varaus');
      if (id && (!ids[id] || (loytyi[id] && oikeat[id] !== t.getId()))) poista_(t);
    });
  } finally {
    SpreadsheetApp.flush();
    lukko.releaseLock();
  }
}

/** Antaa tunnisteen riveille, jotka on kirjoitettu suoraan taulukkoon, ja poistaa sen tyhjennetyiltä. */
function taydenna_(s, eka, vika) {
  const arvot = s.getRange(EKA, 1, VIIMEINEN - EKA + 1, MUOKATTU).getValues(), nahty = {};
  const alueella = function (i) { return EKA + i >= eka && EKA + i <= vika; };
  arvot.forEach(function (r, i) { if (!alueella(i) && r[ID - 1]) nahty[String(r[ID - 1])] = true; });
  arvot.forEach(function (r, i) {
    if (!alueella(i)) return;
    const id = String(r[ID - 1]);
    if (!r[3]) {
      if (id && !r.slice(0, 8).join('')) s.getRange(EKA + i, ID, 1, 2).setValues([['', '']]);
    } else if (!id || nahty[id]) {
      // Kopioitu rivi ei saa jakaa alkuperäisen tunnistetta eikä kalenteritapahtumaa.
      s.getRange(EKA + i, ID, 1, 4).setNumberFormat('@').setValues([[Utilities.getUuid(), leima_(), '', '']]);
    } else {
      nahty[id] = true;
    }
  });
}

/** Suoraan taulukkoon tehty muutos (asennettu käynnistin). */
function taulukkoaMuokattu(e) {
  const s = e.range.getSheet();
  if (s.getName() !== 'Varaukset' || e.range.getColumn() > 8) return;
  const eka = Math.max(EKA, e.range.getRow()), vika = Math.min(VIIMEINEN, e.range.getLastRow());
  if (vika < eka) return;
  const lukko = LockService.getScriptLock();
  if (!lukko.tryLock(20000)) return;
  try {
    const ss = SpreadsheetApp.getActive(), pv = paivaksi_(ss);
    // Tyhjennetyn rivin nimi löytyy enää kalenteriin viedystä tilanteesta.
    s.getRange(eka, 1, vika - eka + 1, TILANNE).getValues().forEach(function (r) {
      if (r.slice(0, 8).join('') || !r[TILANNE - 1]) return;
      const v = JSON.parse(r[TILANNE - 1]);
      kirjaa_(ss, 'Taulukko', 'poisto', { name: v.nimi, start: v.alku, end: v.loppu, status: '' });
    });
    taydenna_(s, eka, vika);
    for (let r = eka; r <= vika; r++) {
      const o = riviVaraukseksi_(s.getRange(r, 1, 1, MUOKATTU).getValues()[0], pv);
      if (o) {
        s.getRange(r, MUOKATTU).setNumberFormat('@').setValue(leima_());
        kirjaa_(ss, 'Taulukko', 'muutos', o);
      }
      try { vieKalenteriin_(ss, s, r); } catch (x) { console.error('Rivi ' + r, x); }
    }
  } finally {
    SpreadsheetApp.flush();
    lukko.releaseLock();
  }
}

// ---------- Asennus ja ylläpito

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kisavaraukset')
    .addItem('Päivitä kalenteri', 'paivitaKalenteri')
    .addItem('Vaihda lomakkeen linkki', 'vaihdaLinkki')
    .addToUi();
}

/** Suorita kerran. Uusi ajo ei haittaa: linkki ja kalenteri pysyvät samoina. Jos kalenteri on poistettu, tehdään uusi. */
function asenna() {
  if (Session.getScriptTimeZone() !== VYOHYKE) throw new Error('Vaihda skriptin aikavyöhykkeeksi Helsinki: Projektin asetukset > Aikavyöhyke. Suorita asenna sitten uudelleen.');
  const ss = SpreadsheetApp.getActive(), p = PropertiesService.getScriptProperties();
  ['Lomake', 'Kausi', 'Varaukset', 'Kisat', 'Muutokset'].forEach(function (n) {
    if (!ss.getSheetByName(n)) throw new Error('Välilehti puuttuu: ' + n);
  });
  ss.setSpreadsheetTimeZone(VYOHYKE);
  ss.setSpreadsheetLocale('fi_FI');
  if (!p.getProperty('AVAIN')) p.setProperty('AVAIN', uusiAvain_());
  const kalId = p.getProperty('KALENTERI');
  if (!kalId || !CalendarApp.getCalendarById(kalId)) {
    p.setProperty('KALENTERI', CalendarApp.createCalendar(KALENTERIN_NIMI, { timeZone: VYOHYKE }).getId());
    // Uuteen kalenteriin viedään kaikki varaukset.
    ss.getSheetByName('Varaukset').getRange(EKA, TAPAHTUMA, VIIMEINEN - EKA + 1, 2).clearContent();
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('taulukkoaMuokattu').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('paivitaKalenteri').timeBased().everyHours(1).create();
  ['Kausi', 'Muutokset'].forEach(function (n) {
    const s = ss.getSheetByName(n);
    if (!s.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) s.protect().setDescription('Päivittyy itsestään').setWarningOnly(true);
  });
  kirjoitaLinkki_();
  paivitaKalenteri();
}

/** Vanha linkki lakkaa toimimasta heti. */
function vaihdaLinkki() {
  PropertiesService.getScriptProperties().setProperty('AVAIN', uusiAvain_());
  kirjoitaLinkki_();
}

function uusiAvain_() {
  return Utilities.getUuid().replace(/-/g, '');
}

function kirjoitaLinkki_() {
  SpreadsheetApp.getActive().getSheetByName('Lomake').getRange('A3')
    .setValue(SIVU + '#k=' + PropertiesService.getScriptProperties().getProperty('AVAIN'));
}
