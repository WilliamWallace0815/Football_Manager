/* Fußballmanager – Spieltag-Regelkern (Regelstand Version 5), JavaScript-Port von engine.py / ki.py / ki_stark.py.
   Läuft im Browser (window.FM), im Web Worker (self.FM) und in Node (module.exports). */
(function (root) {
"use strict";

// ------------------------------------------------------------------ Zufall (identisch zu rng_mb.py)
class RNG {
  constructor(seed) { this.a = (seed >>> 0); }
  random() {
    this.a = (this.a + 0x6D2B79F5) >>> 0;
    let t = this.a;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t = (t ^ ((t + (Math.imul(t ^ (t >>> 7), t | 61) >>> 0)) >>> 0)) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  randint(a, b) { return a + Math.floor(this.random() * (b - a + 1)); }
  choice(x) { return x[Math.floor(this.random() * x.length)]; }
  shuffle(x) {
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      const h = x[i]; x[i] = x[j]; x[j] = h;
    }
  }
}

// ------------------------------------------------------------------ Daten
let DATA = null, BALLER = {}, SKILLS = {}, TAKTIKEN = {}, TAKTIK_NAMEN = [], AN = {};
function init(deck) {
  DATA = deck; BALLER = {};
  for (const b of deck.baller) BALLER[b.id] = b;
  SKILLS = deck.skills; TAKTIKEN = deck.taktiken; TAKTIK_NAMEN = Object.keys(TAKTIKEN); AN = deck.an;
  if (!Array.isArray(AN.LIZENZ_BONI[0])) AN.LIZENZ_BONI = AN.LIZENZ_BONI.map(x => PROFILE.map(p => x[p]));
}
const ROLLE_REL = ["T", "V", "M", "A", "S"];
const rel = (s, pos) => (s === 0 ? pos : 4 - pos);
const absol = rel;
const PROFILE = ["Defensiv", "Ausgewogen", "Offensiv"];

function bonus(team, rolle) {
  if (!team.lizenz || "VMA".indexOf(rolle) < 0) return 0;
  return AN.LIZENZ_BONI[team.lizenz - 1][team.profil]["VMA".indexOf(rolle)];
}
const feldwert = b => Math.max(b.V, b.M, b.A, b.S);
function argmax(arr, f) { let best = arr[0], bw = f(arr[0]); for (let i = 1; i < arr.length; i++) { const w = f(arr[i]); if (w > bw) { bw = w; best = arr[i]; } } return best; }
function argmin(arr, f) { let best = arr[0], bw = f(arr[0]); for (let i = 1; i < arr.length; i++) { const w = f(arr[i]); if (w < bw) { bw = w; best = arr[i]; } } return best; }
function sortDesc(arr, f) { return arr.map((x, i) => [f(x), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]); }
function sortAsc(arr, f) { return arr.map((x, i) => [f(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); }
function combos(arr, k) {
  const out = [];
  const rec = (start, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); } };
  rec(0, []); return out;
}
function zugGleich(a, b) {
  const ba = a.baller || [], bb = b.baller || [];
  if (ba.length !== bb.length) return false;
  for (let i = 0; i < ba.length; i++) if (ba[i] !== bb[i]) return false;
  return (a.liegen || null) === (b.liegen || null) && (a.skill || null) === (b.skill || null);
}
const zugN = z => (z.baller || []).length + (z.liegen ? 1 : 0);

// ------------------------------------------------------------------ Match
/* teams[s] = {name, lizenz 0-3, profil 0-2, taktiken [namen], skills [namen], fitness, kader [baller]}  (s=0 Heim)
   Entscheidungen laufen über einen Generator: er liefert Anfragen {art:'legen'|'taktik'|'abwerfen'|'aufnehmen', s, ...}
   und bekommt die Antwort zurück. */
class Match {
  constructor(teams, rng, aufstellung, ki, variante) {
    if (!teams) return;  // für kopie()
    // Kennervariante (Test): 2 Halbzeiten mit denselben Ballern, Skill-Moves und Taktiken nur einmal im ganzen Match
    this.halbzeiten = variante === "kenner" ? 2 : 1; this.halb = 1; this.elf = [[], []]; this.bank0 = [[], []]; this.geholt = [[], []]; this.hz_tore = null;
    this.rng = rng; this.teams = teams; this.ki = ki || [null, null];
    this.pos = 2; this.herkunft = "start"; this.tore = [0, 0]; this.sieger_letzt = 0; this.erstes = true;
    this.stapel = [[], []]; this.hand_b = [[], []]; this.hand_s = [[], []]; this.bank = [[], []]; this.letzte = [[], []];
    this.torschuetzen = [[], []]; this.letzte_liegend = [null, null]; this.letzte_liegend_n = [0, 0]; this.letzte_verloren = [false, false];
    this.taktik_genutzt = [[], []]; this.neue_sperren = [[], []];
    this.fit = [teams[0].fitness, teams[1].fitness]; this.erzwungen = {}; this.duelle = 0;
    this.protokoll = [];
    for (let s = 0; s < 2; s++) {
      const t = teams[s];
      const verf = t.kader.filter(b => !(t.gesperrt || []).includes(b.id));
      const wahl = aufstellung && aufstellung[s] ? aufstellung[s] : kiAufstellung(verf).slice(0, AN.HAND_MAX_BALLER);
      this.hand_s[s] = t.skills.slice();
      const karten = wahl.map(b => ["B", b]);
      this.rng.shuffle(karten);
      this.stapel[s] = karten;
      this.bank[s] = verf.filter(b => !wahl.includes(b));
      this.elf[s] = wahl.slice(); this.bank0[s] = this.bank[s].slice();
      while (this.hand_b[s].length < AN.HAND_GROESSE && this.stapel[s].length) this.hand_b[s].push(this.stapel[s].pop()[1]);
    }
  }
  rolle(s, pos) { return ROLLE_REL[rel(s, pos === undefined ? this.pos : pos)]; }
  gegner_pool(s) { const o = 1 - s; return this.hand_b[o].concat(this.stapel[o].filter(k => k[0] === "B").map(k => k[1])); }
  hat_baller(s) { return this.hand_b[s].length > 0; }
  _leergespielt() { return !!this.abbruch || !(this.hat_baller(0) || this.hat_baller(1)); }
  // 1. Halbzeit zu Ende, 2. Halbzeit noch nicht begonnen
  halbzeit_offen() { return this.halbzeiten === 2 && this.halb === 1 && this._leergespielt() && this.duelle < 200; }
  vorbei() { return this.duelle >= 200 || (this._leergespielt() && !this.halbzeit_offen()); }
  // Wer zur Halbzeit bereitsteht: Aufgestellte und von der Bank geholte Baller, ohne die in der 1. Halbzeit gesperrten.
  hz_pool(s) { return this.elf[s].concat(this.geholt[s].filter(b => !this.elf[s].includes(b))).filter(b => !this.neue_sperren[s].includes(b.id)); }
  // Jede Sperre kostet einen Platz: mit einem Gesperrten sind höchstens 10 Baller erlaubt
  hz_max(s) { return Math.max(0, AN.HAND_MAX_BALLER - this.neue_sperren[s].length); }
  hzkader_ok(s, w) { const p = this.hz_pool(s); return Array.isArray(w) && w.length === Math.min(this.hz_max(s), p.length) && new Set(w).size === w.length && w.every(b => p.includes(b)); }
  // Halbzeit: Baller kommen zurück, jeder reduziert auf höchstens 11 und sucht seine ersten Karten aus. Fitness, benutzte Skill-Moves und Taktiken bleiben, wie sie sind.
  *_halbzeitGen() {
    const pool = [0, 1].map(s => this.hz_pool(s)), alle = [0, 1].map(s => this.elf[s].concat(this.bank0[s]).filter(b => !this.neue_sperren[s].includes(b.id)));
    const setzen = (s, l) => { this.hand_b[s] = []; this.stapel[s] = l.map(b => ["B", b]); this.bank[s] = alle[s].filter(b => !l.includes(b)); };
    for (const s of [0, 1]) setzen(s, pool[s]);
    this.pos = 2; this.herkunft = "start"; this.kein_liegen = false; this.letzte = [[], []];
    this.letzte_liegend = [null, null]; this.letzte_liegend_n = [0, 0]; this.letzte_verloren = [false, false];
    const kader = pool.slice();
    for (const s of [0, 1]) if (pool[s].length > this.hz_max(s)) {
      kader[s] = yield { art: "hzkader", s, pool: pool[s].slice(), max: this.hz_max(s) };
      if (!this.hzkader_ok(s, kader[s])) throw new Error("ungültiger Halbzeit-Kader von Seite " + s);
    }
    for (const s of [0, 1]) { this.elf[s] = kader[s].slice(); setzen(s, kader[s]); }
    const wahl = [null, null];
    for (const s of [0, 1]) {
      if (this.elf[s].length <= AN.HAND_GROESSE) wahl[s] = this.elf[s].slice();
      else wahl[s] = yield { art: "halbzeit", s, anzahl: AN.HAND_GROESSE };
      if (!this.halbzeit_ok(s, wahl[s])) throw new Error("ungültige Halbzeit-Auswahl von Seite " + s);
    }
    this._halbzeitStart(wahl);
  }
  halbzeit_ok(s, w) { return Array.isArray(w) && w.length === Math.min(AN.HAND_GROESSE, this.elf[s].length) && new Set(w).size === w.length && w.every(b => this.elf[s].includes(b)); }
  _halbzeitStart(wahl) {
    this.hz_tore = this.tore.slice(); this.halb = 2; this.abbruch = false;
    this.erstes = true; this.sieger_letzt = 1;   // Anstoß: ein Baller je Seite, in der 2. Halbzeit sagt Gast zuerst an
    for (const s of [0, 1]) {
      this.hand_b[s] = wahl[s].slice();
      const rest = this.elf[s].filter(b => !wahl[s].includes(b)).map(b => ["B", b]);
      this.rng.shuffle(rest); this.stapel[s] = rest;
    }
  }
  _ziehen(s) {
    const h = this.hand_b[s];
    if (h.length <= AN.HAND_NACHZIEHEN_BEI)
      while (this.stapel[s].length) h.push(this.stapel[s].pop()[1]);  // Version 7: Rest des Spieltagsstapels
  }
  abzug(s, b) { return b === this.letzte_liegend[s] ? AN.FITNESS_ABZUG * (this.letzte_liegend_n[s] + 1) : AN.FITNESS_ABZUG; }
  liegen_kandidaten(s) {
    if (this.fit[s] <= 0 || this.kein_liegen) return [];
    const r = this.rolle(s);
    return this.letzte[s].filter(b => b[r] - this.abzug(s, b) > 0);   // Wert nach Abzug muss mindestens 1 sein
  }
  skills_moeglich(s) {
    const r = this.rolle(s), out = [];
    for (const x of this.hand_s[s]) {
      if (out.includes(x)) continue;
      const d = SKILLS[x];
      if (d.rolle !== r) continue;
      if (d.linie && !(this.letzte_verloren[s] && this.letzte[s].length)) continue;
      out.push(x);
    }
    return out;
  }
  kopie(rng, ki) {
    const k = new Match();
    Object.assign(k, this);
    k.rng = rng; k.ki = ki; k.protokoll = null;
    k.tore = this.tore.slice();
    for (const a of ["stapel", "hand_b", "hand_s", "bank", "letzte"]) k[a] = this[a].map(x => x.slice());
    k.letzte_liegend = this.letzte_liegend.slice(); k.letzte_liegend_n = this.letzte_liegend_n.slice();
    k.letzte_verloren = this.letzte_verloren.slice(); k.taktik_genutzt = this.taktik_genutzt.map(x => x.slice());
    k.elf = this.elf.map(x => x.slice()); k.bank0 = this.bank0.map(x => x.slice()); k.geholt = this.geholt.map(x => x.slice()); k.hz_tore = this.hz_tore ? this.hz_tore.slice() : null;
    k.neue_sperren = this.neue_sperren.map(x => x.slice()); k.fit = this.fit.slice(); k.erzwungen = {}; k.torschuetzen = this.torschuetzen.map(x => x.slice());
    return k;
  }
  determinisieren(s) {
    const o = 1 - s;
    const pool = this.hand_b[o].map(b => ["B", b]).concat(this.stapel[o]);
    this.rng.shuffle(pool);
    const n = this.hand_b[o].length;
    this.hand_b[o] = pool.slice(0, n).map(k => k[1]);
    this.stapel[o] = pool.slice(n);
    this.rng.shuffle(this.stapel[s]);
  }
  zug_ok(s, z) {
    const baller = z.baller || [], lb = z.liegen || null;
    const n = baller.length + (lb ? 1 : 0);
    if (n === 0) return !this.hat_baller(s) && !lb;
    if (baller.some(b => !this.hand_b[s].includes(b)) || new Set(baller).size !== baller.length) return false;
    if (lb && !this.liegen_kandidaten(s).includes(lb)) return false;
    const rp = rel(s, this.pos);
    if ((this.erstes || rp === 0 || rp === 4) && n !== 1) return false;
    if (z.skill && (n !== 1 || !this.skills_moeglich(s).includes(z.skill))) return false;
    if (n + (z.skill ? 1 : 0) > 2) return false;   // Version 12: höchstens 2 Karten pro Duell (liegen gelassener Baller zählt mit)
    return true;
  }
  _wert(s, z, r) {
    let w = 0;
    for (const b of z.baller || []) w += b[r];
    if (z.liegen) w += z.liegen[r] - this.abzug(s, z.liegen);
    return w + bonus(this.teams[s], r);
  }
  // Synchron (KI gegen KI, Rollouts)
  duell() {
    const g = this.duellGen();
    let r = g.next();
    while (!r.done) r = g.next(antwortKI(this, r.value));
  }
  zu_ende(max) {
    max = max || 80 * (this.halbzeiten || 1); let n = 0;
    while (!this.vorbei() && n < max) { this.duell(); n++; }
    return this.tore;
  }
  *duellGen() {
    if (this.halbzeit_offen()) yield* this._halbzeitGen();
    this.duelle++;
    const pos0 = this.pos, erster = this.erstes ? this.sieger_letzt : 1 - this.sieger_letzt, zuege = [null, null];   // Version 15: Verlierer des letzten Duells sagt zuerst an
    let info = null;
    const ev = { nr: this.duelle, pos0, erster, rollen: [this.rolle(0), this.rolle(1)] };
    if (this.halbzeiten === 2 && this.halb === 1) ev.hz1 = true;
    this.aktuell = ev;
    for (const s of [erster, 1 - erster]) {
      if (!this.hat_baller(s) && !this.liegen_kandidaten(s).length) zuege[s] = { baller: [] };
      else if (s in this.erzwungen) { zuege[s] = this.erzwungen[s]; delete this.erzwungen[s]; }
      else zuege[s] = yield { art: "legen", s, zuerst: s === erster, info };
      if (!this.zug_ok(s, zuege[s])) throw new Error("ungültiger Zug von Seite " + s);
      const z = zuege[s];
      info = { anzahl: (z.baller || []).length + (z.skill ? 1 : 0), liegen: !!z.liegen };
      if (s === erster) ev.info = info;
    }
    ev.zuege = zuege;
    for (const s of [0, 1]) {
      const z = zuege[s];
      for (const b of z.baller || []) this.hand_b[s].splice(this.hand_b[s].indexOf(b), 1);
      if (z.skill) this.hand_s[s].splice(this.hand_s[s].indexOf(z.skill), 1);
      if (z.liegen) this.fit[s] -= 1;
    }
    const leer = [0, 1].map(s => !(zuege[s].baller || []).length && !zuege[s].liegen);
    if (leer[0] && leer[1]) { ev.leer = true; if (this.protokoll) this.protokoll.push(ev); return; }
    let weitschuss_tor = false, ws_block = false, linie_baller = null, sieger;
    ev.wuerfel = [[], []];
    const werte = [0, 1].map(s => leer[s] ? 0 : this._wert(s, zuege[s], this.rolle(s)));
    ev.basis = werte.slice();
    let ws = null;
    for (const s of [0, 1]) {
      const sk = zuege[s].skill; if (!sk || leer[s]) continue;
      const d = SKILLS[sk];
      if (d.weitschuss) { ws = s; continue; }
      for (let i = 0; i < d.wuerfel; i++) { const w = this.rng.randint(1, 6); ev.wuerfel[s].push(w); werte[s] += w; }
      if (d.linie) { linie_baller = this.letzte[s].includes(zuege[s].linie) ? zuege[s].linie : argmax(this.letzte[s], b => b.V);  /* Wahl des Spielers, KI: höchster Wert */ const lv = Math.max(0, linie_baller.V - 4); werte[s] += lv; ev.linie = { s, b: linie_baller, wert: lv }; }  // Version 10: V − 4
    }
    if (leer[0] || leer[1]) ev.kampflos = true;
    ev.werte = werte;
    const plus = werte.map(w => w > 0);
    if (!plus[0] && !plus[1]) {
      // Regel Version 6: Mit Wert 0 gewinnt niemand. Hat einer keine Karten mehr -> Match aus, sonst Duell wiederholen.
      if (leer[0] || leer[1]) { this.abbruch = true; ev.abbruch = true; if (this.halbzeiten === 2 && this.halb === 1) ev.hz_aus = true; }
      else ev.wiederholung = true;
      this._merken(zuege, -1); this.kein_liegen = false;
      ev.pos = this.pos; ev.tore = this.tore.slice(); ev.sieger_end = this.sieger_letzt;
      if (this.protokoll) this.protokoll.push(ev);
      for (const s of [0, 1]) this._ziehen(s);
      return;
    }
    sieger = plus[0] && !plus[1] ? 0 : (!plus[0] && plus[1] ? 1 : (werte[0] >= werte[1] ? 0 : 1));
    if (ws !== null && sieger === ws) {
      const o = 1 - ws, zw = zuege[ws];
      const schuetze = (zw.baller && zw.baller.length) ? zw.baller[0] : zw.liegen;
      const abz = zw.liegen ? this.abzug(ws, zw.liegen) : 0;
      const w = this.rng.randint(1, 6);
      ev.wuerfel[ws].push(w);
      const schuss = schuetze.S - abz - w;
      const tws = (zuege[o].baller || []).map(b => b.T);
      if (zuege[o].liegen) tws.push(zuege[o].liegen.T - this.abzug(o, zuege[o].liegen));
      const tw = tws.length ? Math.max.apply(null, tws) : 0;
      const tor = schuss > 0 && (schuss > tw || (schuss === tw && ws === 0));
      ev.weitschuss = { s: ws, schuetze, abz, wurf: w, schuss, tw, tor };
      if (tor) weitschuss_tor = true; else ws_block = true;
    } else if (ws !== null) ev.weitschuss = { s: ws, verloren: true };
    ev.sieger = sieger;
    const verlierer = 1 - sieger;
    ev.sperren = [[], []];
    for (const s of [0, 1]) {
      const sk = zuege[s].skill;
      if (sk && SKILLS[sk].sperre && s === verlierer) {
        const ids = SKILLS[sk].linie ? [linie_baller] : (zuege[s].baller || []).concat(zuege[s].liegen ? [zuege[s].liegen] : []);
        for (const b of ids) { if (!this.neue_sperren[s].includes(b.id)) this.neue_sperren[s].push(b.id); ev.sperren[s].push(b); }
      }
    }
    const tor_vorher = this.tore.slice();
    if (ws_block) this.pos = pos0;      // Weitschuss geblockt: neues Duell im selben Feld
    else this._bewegen(sieger, pos0, weitschuss_tor);
    if (this.tore[sieger] > tor_vorher[sieger]) {   // Torschütze: Schütze beim Weitschuss, sonst der Baller, der im Strafraum gewinnt
      const zs = zuege[sieger], tb = weitschuss_tor ? ev.weitschuss.schuetze : ((zs.baller && zs.baller[0]) || zs.liegen);
      if (tb) { this.torschuetzen[sieger].push(tb.id); ev.torschuetze = tb; }
    }
    // Version 10: Spekulieren auf Abpraller – Angreifer verliert im Strafraum, Ball bleibt im Strafraum
    const abpraller = !!(zuege[verlierer].skill && SKILLS[zuege[verlierer].skill].abpraller && rel(verlierer, pos0) === 4);
    if (abpraller) { this.pos = pos0; ev.abpraller = { s: verlierer }; }
    const toedlich = zuege[sieger].skill === "Tödlicher Pass";
    if (toedlich) { this.pos = absol(sieger, 4); this.herkunft = "Tödlicher Pass"; ev.toedlich = true; }
    this._merken(zuege, verlierer);
    this.sieger_letzt = sieger; this.erstes = false;
    ev.tor_nach_duell = this.tore.slice(); ev.pos_nach_duell = this.pos;
    ev.taktiken = [];
    if (!toedlich) yield* this._taktikPhase(sieger, pos0, zuege, tor_vorher, weitschuss_tor, ev, abpraller);
    this._tor_jetzt = false;
    // Version 7: Anstoß nach Tor = nur 1 Baller je Seite; nach Überbrückung (Taktik mit Ziel oder Tödlicher Pass) darf keiner liegen lassen
    this.erstes = this.tore[0] + this.tore[1] > tor_vorher[0] + tor_vorher[1];
    // Version 10: Überbrückung zählt nicht, wenn sie per Gegenpressing aufgehoben wurde
    const tn = ev.taktiken.map(x => x.name);
    this.kein_liegen = toedlich || tn.some(n => TAKTIKEN[n].ziel);
    ev.pos = this.pos; ev.tore = this.tore.slice(); ev.sieger_end = this.sieger_letzt;
    if (this.protokoll) this.protokoll.push(ev);
    for (const s of [0, 1]) this._ziehen(s);
  }
  _merken(zuege, verlierer) {
    for (const s of [0, 1]) {
      const lb = zuege[s].liegen || null;
      this.letzte[s] = (zuege[s].baller || []).slice().concat(lb ? [lb] : []);
      this.letzte_liegend_n[s] = lb && lb === this.letzte_liegend[s] ? this.letzte_liegend_n[s] + 1 : (lb ? 1 : 0);
      this.letzte_liegend[s] = lb;
      this.letzte_verloren[s] = s === verlierer;
    }
  }
  _bewegen(s, pos0, ws_tor) {
    const r = rel(s, pos0);
    if (ws_tor || r === 4) { this.tore[s]++; this.pos = 2; this.herkunft = "start"; }
    else { this.pos = absol(s, r + 1); if (r + 1 === 4) this.herkunft = "duell"; }
  }
  taktik_optionen(s, gewonnen, pos0, ws_tor, abpraller, sieger_modul) {
    const t = this.teams[s];
    if (this.taktik_genutzt[s].length >= AN.TAKTIK_LIMIT[t.lizenz]) return [];
    const dp = rel(s, pos0), out = [];
    for (const name of TAKTIK_NAMEN) {
      if (!t.taktiken.includes(name)) continue;
      const d = TAKTIKEN[name];
      if (this.taktik_genutzt[s].includes(name) || d.lizenz > t.lizenz) continue;
      if (gewonnen && d.wann !== "sieg" && d.wann !== "beides") continue;
      if (!gewonnen && d.wann !== "niederlage" && d.wann !== "beides") continue;
      const o = d.ort;
      if (o === "eig_strafraum" && dp !== 0) continue;
      if (o === "eig_zone" && dp !== 1) continue;
      if (o === "mitte" && dp !== 2) continue;
      if (o === "nicht_strafraum" && (dp === 0 || dp === 4)) continue;
      if (d.effekt === "kein_raumverlust" && (ws_tor || (sieger_modul && TAKTIKEN[sieger_modul].ziel))) continue;   // kein Tor aufheben; Version 18: gesperrt nur, wenn das Modul des Siegers den Ball bewegt hat
      if (d.ziel && abpraller) continue;                         // Skill vor Taktik: Abpraller hält den Ball im Strafraum
      if (d.effekt === "manndeckung" && (!this.hand_b[s].length || !this.hand_b[1 - s].length)) continue;
      if (d.effekt === "aufnehmen" && !this.bank[s].length) continue;
      if (d.effekt === "zurueck" && !this.letzte[s].length) continue;
      if (d.effekt === "zurueck" && this._tor_jetzt) continue;   // Version 12: kein Positionen rotieren / Schnell hinter den Ball bei Tor oder Gegentor
      out.push(name);
    }
    return out;
  }
  *_taktikPhase(sieger, pos0, zuege, tor_vorher, weitschuss_tor, ev, abpraller) {
    // Version 10: Zuerst der Sieger, danach darf auch der Verlierer ein Modul spielen
    const verl = 1 - sieger;
    const ctx = { pos0, tor_vorher, weitschuss_tor, ws: [0, 1].map(x => zuege[x].skill === "Weitschuss") };
    this._tor_jetzt = this.tore[0] + this.tore[1] > tor_vorher[0] + tor_vorher[1];
    let opts = this.taktik_optionen(sieger, true, pos0, weitschuss_tor, abpraller);
    let wahl = opts.length ? yield { art: "taktik", s: sieger, opts, gewonnen: true, ctx } : null;
    if (wahl) { ev.taktik = { s: sieger, name: wahl }; ev.taktiken.push(ev.taktik); yield* this._taktik(sieger, wahl, ctx, ev); }
    opts = this.taktik_optionen(verl, false, pos0, weitschuss_tor, abpraller, wahl);
    wahl = opts.length ? yield { art: "taktik", s: verl, opts, gewonnen: false, ctx } : null;
    if (wahl) { const x = { s: verl, name: wahl }; if (!ev.taktik) ev.taktik = x; ev.taktiken.push(x); yield* this._taktik(verl, wahl, ctx, ev); }
  }
  *_taktik(s, name, ctx, ev) {
    this.taktik_genutzt[s].push(name);
    const d = TAKTIKEN[name], e = d.effekt;
    if (d.ziel) {
      this.pos = absol(s, { mitte: 2, geg_zone: 3, geg_strafraum: 4 }[d.ziel]);
      if (d.ziel === "geg_strafraum") this.herkunft = name;
    } else if (e === "abwerfen") {
      const x = 1 - s;
      if (this.hand_b[x].length) {
        const b = yield { art: "abwerfen", s: x };
        this.hand_b[x].splice(this.hand_b[x].indexOf(b), 1);
        if (ev) ev.abgeworfen = { s: x, b };
      }
    } else if (e === "manndeckung") {
      // eigenen Baller wählen und ablegen, beim Gegner verdeckt einen ziehen und ebenfalls ablegen
      const b = yield { art: "abwerfen", s, grund: "manndeckung" };
      this.hand_b[s].splice(this.hand_b[s].indexOf(b), 1);
      const x = 1 - s, g = this.hand_b[x][this.rng.randint(0, this.hand_b[x].length - 1)];
      this.hand_b[x].splice(this.hand_b[x].indexOf(g), 1);
      if (ev) ev.manndeckung = { s, eigen: b, geg: g };
    } else if (e === "aufnehmen") {
      const b = yield { art: "aufnehmen", s };
      this.bank[s].splice(this.bank[s].indexOf(b), 1);
      this.hand_b[s].push(b); if (this.halbzeiten === 2 && this.halb === 1) this.geholt[s].push(b);
      if (ev) ev.aufgenommen = { s, b };
    } else if (e === "zurueck") {
      // Bei mehreren gespielten Ballern wählt der Spieler, welcher zurückkommt
      const b = this.letzte[s].length > 1 ? yield { art: "zurueck", s } : this.letzte[s][0];
      this.letzte[s].splice(this.letzte[s].indexOf(b), 1);
      this.hand_b[s].push(b);
      if (ev) ev.zurueck = { s, b };
    } else if (e === "kein_raumverlust") {
      this.pos = ctx.pos0;
      this.sieger_letzt = s;   // Version 15: wer Gegenpressing spielt, gilt als Sieger des Duells
    } else if (e === "umdrehen") {
      this.tore = ctx.tor_vorher.slice();
      this._bewegen(s, ctx.pos0, false);
      if (rel(s, this.pos) === 4) this.herkunft = name;
      this.sieger_letzt = s;
      this.letzte_verloren = [false, false];
      this.letzte_verloren[1 - s] = true;
    }
  }
}

// ------------------------------------------------------------------ KI (Faustregel, wie ki.py)
function kiAufstellung(verf, max) {
  if (max === undefined) max = AN.HAND_MAX_BALLER;
  if (verf.length <= max) return verf.slice();
  const tw = sortDesc(verf, b => b.T).slice(0, 2);
  const rest = sortDesc(verf.filter(b => !tw.includes(b)), feldwert);
  return tw.concat(rest.slice(0, Math.max(0, max - 2))).slice(0, max);
}
function schaetzung(s, m, info) {
  const o = 1 - s, ro = m.rolle(o), pool = m.gegner_pool(s);
  if (!pool.length && !m.liegen_kandidaten(o).length) return null;
  let vals = pool.map(b => b[ro]).sort((a, b) => b - a);
  if (!vals.length) vals = [0];
  let n = info ? info.anzahl : 1;
  n = Math.max(1, Math.min(n, 2));
  const sum = a => a.reduce((x, y) => x + y, 0);
  const e = vals.length > n ? sum(vals.slice(1, 1 + n)) * 0.6 + sum(vals.slice(0, n)) * 0.4 : sum(vals.slice(0, n));
  return e + bonus(m.teams[o], ro);
}
function optionen(s, m) {
  const t = m.teams[s], r = m.rolle(s), hand = m.hand_b[s];
  const lk = m.liegen_kandidaten(s);
  const lb = lk.length ? argmax(lk, b => b[r]) : null;
  const skills = m.skills_moeglich(s);
  const einzeln = m.erstes || r === "T" || r === "S";
  const bon = bonus(t, r), out = [];
  const kosten = bs => bs.reduce((a, b) => a + feldwert(b) + (b.tw ? 0.7 * b.T : 0), 0);
  let gruppen = hand.map(b => [b]);
  if (!einzeln) {
    gruppen = gruppen.concat(combos(hand, 2));   // Version 12: höchstens 2 Karten
  }
  for (const g of gruppen) out.push([{ baller: g }, g.reduce((a, b) => a + b[r], 0) + bon, 0, kosten(g)]);
  if (lb) {
    const wl = lb[r] - m.abzug(s, lb) + bon;
    out.push([{ baller: [], liegen: lb }, wl, 0, 2]);
    if (!einzeln) for (const b of hand) out.push([{ baller: [b], liegen: lb }, wl + b[r], 0, 2 + kosten([b])]);
  }
  for (const sk of skills) {
    const d = SKILLS[sk];
    const skk = 2 + (d.sperre ? 3 : 0);
    const singles = hand.map(b => [{ baller: [b] }, b]);
    if (lb) singles.push([{ baller: [], liegen: lb }, lb]);
    for (const [z0, b] of singles) {
      const z = Object.assign({}, z0, { skill: sk });
      const abz = z.liegen ? m.abzug(s, b) : 0;
      if (d.weitschuss) { out.push([z, b.A - abz + bon, 0, kosten([b]) * (abz ? 0 : 1) + skk, b.S - abz]); continue; }
      let w = b[r] - abz + bon;
      if (d.linie) w += Math.max(0, Math.max.apply(null, m.letzte[s].map(x => x.V)) - 4);
      out.push([z, w, d.wuerfel, kosten([b]) * (abz ? 0 : 1) + skk]);
    }
  }
  return out;
}
function faustregel(s, m, info) {
  const r = m.rolle(s), opts = optionen(s, m), e = schaetzung(s, m, info);
  if (e === null) { const pos = opts.filter(x => x[1] > 0); return argmin(pos.length ? pos : opts, x => x[3] + 100 * (x[2] !== 0 ? 1 : 0))[0]; }
  if (r === "T" || r === "S") {
    return argmax(opts, ([z, w, wf, k, sS]) => sS !== undefined ? -99 : w + 3.5 * wf - (z.skill && SKILLS[z.skill].sperre ? 1.5 : 0) + (z.skill && SKILLS[z.skill].abpraller ? 1 : 0))[0];
  }
  const ziel = e + (s === 0 ? 0 : 1) + 1;
  const rr = s === 0 ? m.pos : 4 - m.pos;
  const wichtig = rr === 1 || rr === 3;
  const tw_geg = m.gegner_pool(s).reduce((a, b) => Math.max(a, b.T), 0);
  const kand = [];
  for (const [z, w, wf, k, sS] of opts) {
    if (sS !== undefined) { if (w >= ziel) kand.push([k + (sS - 3.5 > tw_geg - 2 ? -6 : 3), z]); continue; }
    if (w + 3.0 * wf >= ziel) kand.push([k, z]);
  }
  if (kand.length) return argmin(kand, x => x[0])[1];
  if (wichtig) {
    const best = argmax(opts, x => x[1] + 3.5 * Math.max(0, x[2]));
    if (best[1] + 3.5 * Math.max(0, best[2]) >= ziel - 3) return best[0];
  }
  const einzel = opts.filter(x => x[2] === 0 && zugN(x[0]) === 1);
  return argmin(einzel.length ? einzel : opts, x => x[3])[0];
}
function kiTaktik(s, m, opts, gewonnen, ctx) {
  if (!opts.length) return null;
  const aktuell = s === 0 ? m.pos : 4 - m.pos;
  const dp = s === 0 ? ctx.pos0 : 4 - ctx.pos0;
  // Version 8: Einsätze sind knapp -> Nebenmodule nur, wenn genug Einsätze für Raumgewinn-Module übrig bleiben
  const t = m.teams[s], rest = AN.TAKTIK_LIMIT[t.lizenz] - m.taktik_genutzt[s].length;
  const wichtig = t.taktiken.filter(n => TAKTIKEN[n] && !m.taktik_genutzt[s].includes(n) && (TAKTIKEN[n].ziel || n === "Gegenpressing")).length;
  const neben = rest > Math.min(wichtig, 2);
  if (gewonnen) {
    let best = null, gain = 0;
    for (const n of opts) {
      const d = TAKTIKEN[n];
      if (d.ziel) { const z = { mitte: 2, geg_zone: 3, geg_strafraum: 4 }[d.ziel]; if (z - aktuell > gain) { best = n; gain = z - aktuell; } }
    }
    if (best && gain >= 1) return best;
    if (neben && opts.includes("Positionen rotieren") && m.letzte[s].length && Math.max.apply(null, m.letzte[s].map(feldwert)) >= 12) return "Positionen rotieren";
    if (neben && opts.includes("Frische Kräfte") && m.bank[s].length && m.hand_b[s].length <= 3 && Math.max.apply(null, m.bank[s].map(feldwert)) >= 10) return "Frische Kräfte";
    if (neben && opts.includes("Raumdeckung") && m.hand_b[1 - s].length >= 2) return "Raumdeckung";
    if (neben && opts.includes("Manndeckung") && m.hand_b[1 - s].length >= 2 && m.hand_b[s].length >= 4) return "Manndeckung";
    return null;
  }
  if (opts.includes("Gegenpressing") && (dp === 1 || dp === 2)) return "Gegenpressing";
  if (neben && opts.includes("Schnell hinter den Ball") && m.letzte[s].length && Math.max.apply(null, m.letzte[s].map(feldwert)) >= 12) return "Schnell hinter den Ball";
  if (neben && opts.includes("Frische Kräfte") && m.bank[s].length && m.hand_b[s].length <= 3 && Math.max.apply(null, m.bank[s].map(feldwert)) >= 10) return "Frische Kräfte";
  if (neben && opts.includes("Raumdeckung") && m.hand_b[1 - s].length >= 2) return "Raumdeckung";
  if (neben && opts.includes("Manndeckung") && m.hand_b[1 - s].length >= 2 && m.hand_b[s].length >= 4) return "Manndeckung";
  return null;
}
const kiAbwerfen = (s, m) => argmin(m.hand_b[s], b => feldwert(b) + (b.tw ? 0.7 * b.T : 0));
const kiAufnehmen = (s, m) => argmax(m.bank[s], feldwert);

// Kennervariante: Startkarten der 2. Halbzeit. Für jede Aufgabe einen Baller, der Rest nach Gesamtstärke.
function kiHalbzeit(s, m) {
  const n = Math.min(AN.HAND_GROESSE, m.elf[s].length), rest = m.elf[s].slice(), wahl = [];
  for (const r of ["T", "M", "A", "S", "V", "M"]) {
    if (wahl.length >= n) break;
    const b = argmax(rest, x => x[r]); wahl.push(b); rest.splice(rest.indexOf(b), 1);
  }
  return wahl;
}
function antwortFaust(m, req) {
  if (req.art === "legen") return faustregel(req.s, m, req.info);
  if (req.art === "taktik") return kiTaktik(req.s, m, req.opts, req.gewonnen, req.ctx);
  if (req.art === "abwerfen") return kiAbwerfen(req.s, m);
  if (req.art === "aufnehmen") return kiAufnehmen(req.s, m);
  if (req.art === "halbzeit") return kiHalbzeit(req.s, m);
  if (req.art === "hzkader") return kiAufstellung(req.pool, req.max);
  if (req.art === "zurueck") return argmax(m.letzte[req.s], x => x.M + x.A + x.V + x.S + x.T);
}
// m.ki[s] = "faust" | {stark:true, rollouts} ; null → Faustregel
function antwortKI(m, req) {
  const k = m.ki[req.s];
  if (k && k.stark) {
    if (req.art === "legen") return vorausLegen(req.s, m, req.info, k).zug;
    if (req.art === "taktik") return vorausTaktik(req.s, m, req.opts, req.gewonnen, req.ctx, k).wahl;
    if (req.art === "halbzeit") return vorausHalbzeit(req.s, m, k).wahl;
  }
  return antwortFaust(m, req);
}

// ------------------------------------------------------------------ Vorausschau (wie ki_stark.py)
const FAUST = [null, null];
function bewerten(k, s) { const d = k.tore[s] - k.tore[1 - s]; return (d > 0 ? 3 : d === 0 ? 1 : 0) + 0.1 * d; }
function kandidaten(s, m, info, maxk) {
  const opts = optionen(s, m);
  if (opts.length <= maxk) return opts.map(o => o[0]);
  const wahl = [faustregel(s, m, info)];
  const nach_w = sortDesc(opts, x => x[1] + 3.5 * Math.max(0, x[2]));
  const nach_k = sortAsc(opts, x => x[3]);
  const einzel = opts.filter(o => zugN(o[0]) === 1 && !o[0].skill);
  const listen = [nach_w.slice(0, 3), nach_k.slice(0, 2), sortDesc(einzel, x => x[1]).slice(0, 2),
    opts.filter(o => o[0].skill).slice(0, 2), opts.filter(o => o[0].liegen).slice(0, 1)];
  for (const l of listen) for (const o of l) if (wahl.every(w => !zugGleich(o[0], w))) wahl.push(o[0]);
  return wahl.slice(0, maxk + 2);
}
function vorausLegen(s, m, info, cfg, alleOptionen) {
  const rollouts = cfg.rollouts || 16;
  const kand = alleOptionen ? optionen(s, m).map(o => o[0]) : kandidaten(s, m, info, cfg.max_kand || 8);
  if (kand.length === 1 && !alleOptionen) return { zug: kand[0], liste: [{ zug: kand[0], wert: null }] };
  const liste = [];
  let best = null, bw = -1e9;
  for (const c of kand) {
    let summe = 0;
    for (let i = 0; i < rollouts; i++) {
      const k = m.kopie(new RNG(Math.floor(m.rng.random() * 4294967296)), FAUST);
      k.determinisieren(s);
      k.erzwungen[s] = Object.assign({}, c);
      k.duell(); k.zu_ende();
      summe += bewerten(k, s);
    }
    liste.push({ zug: c, wert: summe / rollouts });
    if (summe > bw) { best = c; bw = summe; }
  }
  return { zug: best, liste };
}
function vorausTaktik(s, m, opts, gewonnen, ctx, cfg) {
  if (!opts.length) return { wahl: null, liste: [] };
  const rollouts = cfg.rollouts || 16;
  let best = null, bw = -1e9; const liste = [];
  for (const c of [null].concat(opts)) {
    let summe = 0;
    for (let i = 0; i < rollouts; i++) {
      const k = m.kopie(new RNG(Math.floor(m.rng.random() * 4294967296)), FAUST);
      k.determinisieren(s);
      const drive = g => { let r = g.next(); while (!r.done) r = g.next(antwortFaust(k, r.value)); };
      if (c) drive(k._taktik(s, c, ctx, null));
      // Der Verlierer darf danach antworten. Nach einem eigenen Modul zählt hier nur Gegenpressing (seit Version 18 auch dann möglich).
      if (gewonnen) {
        const o = 1 - s;
        let lo = k.taktik_optionen(o, false, ctx.pos0, ctx.weitschuss_tor, false, c);
        if (c) lo = lo.filter(x => TAKTIKEN[x].effekt === "kein_raumverlust");
        const w = lo.length ? kiTaktik(o, k, lo, false, ctx) : null;
        if (w) drive(k._taktik(o, w, ctx, null));
      }
      k._ziehen(0); k._ziehen(1);
      k.zu_ende();
      summe += bewerten(k, s);
    }
    liste.push({ wahl: c, wert: summe / rollouts });
    if (summe > bw + 0.5) { best = c; bw = summe; }
  }
  return { wahl: best, liste };
}

// Kennervariante: verschiedene Startkarten für die 2. Halbzeit im Kopf durchspielen (Gegner wählt nach Faustregel)
function vorausHalbzeit(s, m, cfg) {
  const n = Math.min(AN.HAND_GROESSE, m.elf[s].length), rollouts = 2 * (cfg.rollouts || 16), o = 1 - s;
  const kand = [], dazu = w => { if (!kand.some(k => k.every(b => w.includes(b)))) kand.push(w); };
  const nach = f => sortDesc(m.elf[s], f).slice(0, n);
  const mitTw = l => { const t = argmax(m.elf[s], b => b.T); return l.includes(t) ? l : [t].concat(l.slice(0, n - 1)); };
  dazu(kiHalbzeit(s, m)); dazu(mitTw(nach(feldwert))); dazu(mitTw(nach(b => -feldwert(b)))); dazu(mitTw(nach(b => b.M))); dazu(mitTw(nach(b => b.M + b.A))); dazu(mitTw(nach(b => b.V + b.M)));
  for (let i = 0; i < 4; i++) { const l = m.elf[s].slice(); m.rng.shuffle(l); dazu(mitTw(l.slice(0, n))); }
  let best = null, bw = -1e9; const liste = [];
  for (const w of kand) {
    let summe = 0;
    for (let i = 0; i < rollouts; i++) {
      const k = m.kopie(new RNG(Math.floor(m.rng.random() * 4294967296)), FAUST), beide = [null, null];
      beide[s] = w; beide[o] = kiHalbzeit(o, k);
      k._halbzeitStart(beide); k.zu_ende();
      summe += bewerten(k, s);
    }
    liste.push({ wahl: w, wert: summe / rollouts });
    if (summe > bw) { best = w; bw = summe; }
  }
  return { wahl: best, liste };
}

// ------------------------------------------------------------------ Serialisierung (für den Worker)
function zugZuIds(z) { return { baller: (z.baller || []).map(b => b.id), liegen: z.liegen ? z.liegen.id : null, skill: z.skill || null }; }
function zugVonIds(z) { return { baller: z.baller.map(i => BALLER[i]), liegen: z.liegen === null || z.liegen === undefined ? null : BALLER[z.liegen], skill: z.skill || null }; }
function speichern(m) {
  const ids = a => a.map(b => b.id);
  return {
    teams: m.teams.map(t => ({ name: t.name, lizenz: t.lizenz, profil: t.profil, taktiken: t.taktiken, skills: t.skills, fitness: t.fitness, kader: ids(t.kader), gesperrt: t.gesperrt || [] })),
    pos: m.pos, herkunft: m.herkunft, abbruch: !!m.abbruch, tore: m.tore, sieger_letzt: m.sieger_letzt, erstes: m.erstes, kein_liegen: !!m.kein_liegen,
    stapel: m.stapel.map(st => st.map(k => k[1].id)), hand_b: m.hand_b.map(ids), hand_s: m.hand_s, bank: m.bank.map(ids),
    letzte: m.letzte.map(ids), letzte_liegend: m.letzte_liegend.map(b => b ? b.id : null), letzte_liegend_n: m.letzte_liegend_n,
    letzte_verloren: m.letzte_verloren, taktik_genutzt: m.taktik_genutzt, neue_sperren: m.neue_sperren, fit: m.fit, duelle: m.duelle, torschuetzen: m.torschuetzen,
    halbzeiten: m.halbzeiten || 1, halb: m.halb || 1, elf: (m.elf || [[], []]).map(ids), bank0: (m.bank0 || [[], []]).map(ids), geholt: (m.geholt || [[], []]).map(ids), hz_tore: m.hz_tore || null,
    rngState: m.rng.a
  };
}
function laden(d, ki) {
  const m = new Match();
  const B = a => a.map(i => BALLER[i]);
  m.teams = d.teams.map(t => Object.assign({}, t, { kader: B(t.kader) }));
  m.ki = ki || [null, null]; m.rng = new RNG(d.rngState);
  Object.assign(m, { abbruch: !!d.abbruch, pos: d.pos, herkunft: d.herkunft, tore: d.tore.slice(), sieger_letzt: d.sieger_letzt, erstes: d.erstes, kein_liegen: !!d.kein_liegen,
    hand_s: d.hand_s.map(x => x.slice()), letzte_liegend_n: d.letzte_liegend_n.slice(), letzte_verloren: d.letzte_verloren.slice(),
    taktik_genutzt: d.taktik_genutzt.map(x => x.slice()), neue_sperren: d.neue_sperren.map(x => x.slice()), fit: d.fit.slice(), duelle: d.duelle, torschuetzen: (d.torschuetzen || [[], []]).map(x => x.slice()),
    erzwungen: {}, protokoll: [] });
  m.stapel = d.stapel.map(st => st.map(i => ["B", BALLER[i]]));
  m.hand_b = d.hand_b.map(B); m.bank = d.bank.map(B); m.letzte = d.letzte.map(B);
  m.halbzeiten = d.halbzeiten || 1; m.halb = d.halb || 1; m.elf = (d.elf || [[], []]).map(B); m.bank0 = (d.bank0 || [[], []]).map(B); m.geholt = (d.geholt || [[], []]).map(B); m.hz_tore = d.hz_tore || null;
  m.letzte_liegend = d.letzte_liegend.map(i => i === null ? null : BALLER[i]);
  return m;
}

const FM = { RNG, init, Match, PROFILE, ROLLE_REL, rel, absol, bonus, feldwert, kiAufstellung, optionen, faustregel, kiTaktik,
  kiAbwerfen, kiAufnehmen, kiHalbzeit, vorausHalbzeit, antwortFaust, antwortKI, vorausLegen, vorausTaktik, schaetzung, zugGleich, zugN, zugZuIds, zugVonIds,
  speichern, laden, sortDesc, get BALLER() { return BALLER; }, get SKILLS() { return SKILLS; }, get TAKTIKEN() { return TAKTIKEN; },
  get AN() { return AN; }, get DATA() { return DATA; } };
if (typeof module !== "undefined" && module.exports) module.exports = FM; else root.FM = FM;
})(typeof self !== "undefined" ? self : this);
