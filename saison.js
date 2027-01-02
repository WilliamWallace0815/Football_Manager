/* Fußballmanager – Saison und Management-Phase (Regelstand Version 21), JavaScript-Port von engine.py (Spiel) und ki.py (Strategien).
   Braucht engine.js (FM). Entscheidungen von Menschen laufen über Generatoren wie im Match. */
(function (root) {
"use strict";
const FM = root.FM || (typeof require !== "undefined" ? require("./engine.js") : null);

const FMT = root.FMT || { L: de => de, typ: x => x, taktik: x => x, skill: x => x, profil: x => x, beide: fn => { const x = fn(); return { de: x, en: x }; } };
const L = (de, en) => FMT.L(de, en);
const R = {
  EINKOMMEN: 80, EINKOMMEN_START: 100, AKQUISE: 10, LIZENZ_PREIS: [30, 60, 90], SKILL_AUSLAGE: 3, ABWERB_AUFSCHLAG: 20,
  FITNESS_PAKETE: [[1, 20], [2, 30], [3, 40]], MIN_ERHOEHUNG: 10, KADER_MAX: 11, AMATEURE_MAX: 11, MARKT_FAKTOR: 2,
  MARKT_MAX_RUNDEN_OHNE_GEBOT: 2, SKILL_KOPIEN: 4, TAKTIK_VORRAT: { 2: 2, 3: 2, 4: 4, 5: 4, 6: 4 }, RUNDEN: { 2: 6, 3: 6, 4: 6, 5: 5, 6: 5 },
  MINDESTPREIS: { Amateur: 0, Jungprofi: 10, "Leistungsträger": 20, "Schlüsselspieler": 30, Star: 50 }
};
const PROFILE = ["Defensiv", "Ausgewogen", "Offensiv"];
const feldwert = b => Math.max(b.V, b.M, b.A, b.S);
const sum = a => a.reduce((x, y) => x + y, 0);
function argmin(arr, f) { let best = arr[0], bw = f(arr[0]); for (let i = 1; i < arr.length; i++) { const w = f(arr[i]); if (w < bw) { bw = w; best = arr[i]; } } return best; }
function argmax(arr, f) { let best = arr[0], bw = f(arr[0]); for (let i = 1; i < arr.length; i++) { const w = f(arr[i]); if (w > bw) { bw = w; best = arr[i]; } } return best; }
function sortDesc(arr, f) { return arr.map((x, i) => [f(x), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]); }
const kaderMax = () => R.KADER_MAX;   // Version 21: 11 Baller, auch in der Kennervariante
const mindest = b => R.MINDESTPREIS[b.typ];
const amateure = t => t.kader.filter(b => b.typ === "Amateur").length;

function staerke(kader) {
  if (!kader.length) return 0.0;
  const tw = sortDesc(kader, b => b.T);
  const w = 1.5 * tw[0].T + (tw.length > 1 ? 0.5 * tw[1].T : 0);
  const feld = kader.filter(b => b !== tw[0]).map(feldwert).sort((a, b) => b - a);
  return w + sum(feld.slice(0, 9)) + 0.3 * sum(feld.slice(9, 13));
}

// ------------------------------------------------------------------ KI-Strategien (wie ki.py)
let TAKTIK_PRIO = null;
const SKILL_PRIO = ["Strafraum-Kobra", "Unhaltbarer", "Torriecher", "Übersteiger", "Sliding Tackling", "Tödlicher Pass", "Zidane-Doppelrolle",
  "SprintRakete", "Grätsche letzter Mann", "Weitschuss", "Spekulieren auf Abpraller", "Linienklärung"];
function taktikPrio() {
  if (!TAKTIK_PRIO) TAKTIK_PRIO = ["Flügelspiel", "Bilderbuch-Konter", "Gegenpressing", "Positionen rotieren", "Schnell hinter den Ball",
    "Mittelfeld überbrücken", "Von hinten Spiel schnell machen", "Räume eng machen", "Raumdeckung", "Manndeckung"].filter(n => n in FM.TAKTIKEN);
  return TAKTIK_PRIO;
}
const STRATEGIEN = {
  Transfer: { lizenz_plan: [null, null, null], pick_vorliebe: "taktik", fitness_paket: null, kpp: 8.0 },
  Trainer: { lizenz_plan: [1, 2, 3], pick_vorliebe: "taktik", fitness_paket: null, kpp: 5.0 },
  Skill: { lizenz_plan: [1, 2, 3], pick_vorliebe: "skill", fitness_paket: null, kpp: 5.0 },
  Ausgewogen: { lizenz_plan: [1, 3, null], pick_vorliebe: "taktik", fitness_paket: 0, kpp: 6.0 },
  Fitness: { lizenz_plan: [1, 3, null], pick_vorliebe: "taktik", fitness_paket: 1, kpp: 6.0 },
  Zufall: { lizenz_plan: [1, 2, 3], pick_vorliebe: "taktik", fitness_paket: null, kpp: 6.0, zufall: true }
};
class KI {
  constructor(strategie, sponsor, rng) {
    Object.assign(this, STRATEGIEN[strategie]);
    this.name = strategie; this._sponsor = sponsor; this.rng = rng; this.abwerben = false;
    this.profil = this.rng.choice([0, 1, 2]);
  }
  faktor(t, sp) {
    if (!sp) return 1.0;
    const Rn = sp.plan.length;
    const fort = (sp.runde - 1) / Math.max(1, Rn - 1);
    return 1.0 + 0.8 * fort + Math.max(0, t.geld - 80) / 100;
  }
  wert_fuer(t, b, sp) {
    let kader = t.kader.slice();
    if (sp && sp.auktionen && sp.auktionen.size) kader = kader.concat(sp.fuehrungen(t).filter(x => x !== b));
    if (kader.includes(b)) return 0;
    let basis;
    if (kader.length >= (sp ? sp.kader_max() : R.KADER_MAX)) {
      const st = staerke(kader);
      const schwach = argmin(kader, x => st - staerke(kader.filter(y => y !== x)));
      basis = kader.filter(y => y !== schwach);
    } else basis = kader;
    const g = staerke(basis.concat([b])) - staerke(kader);
    return Math.max(0, Math.trunc(Math.floor(g * this.kpp * this.faktor(t, sp) / 10) * 10));
  }
  _ueberbiet_kandidaten(t, sp) {
    const out = [];
    if (!sp.auktionen) return out;
    for (const [b, au] of sp.auktionen) {
      if (!sp.darf_ueberbieten(t, b)) continue;
      const v = this.wert_fuer(t, b, sp);
      const neu = au.preis + R.MIN_ERHOEHUNG;
      if (neu > Math.min(v, t.geld)) continue;
      const g = neu + Math.floor(Math.floor((Math.min(v, t.geld) - neu) / 2) / 10) * 10;
      out.push([v - g, true, ["ueberbieten", b, g]]);
    }
    return out;
  }
  // gibt zurück: null (passt) oder {a, kuendigen}
  _platz(t, sp, b) {
    if (!sp.platz_fuer(t, b) && b.typ !== "Amateur") {
      if (this.wert_fuer(t, b, sp) > 0) {
        const st = staerke(t.kader);
        return { ok: true, kuendigen: argmin(t.kader, x => st - staerke(t.kader.filter(y => y !== x))) };
      }
    }
    return { ok: sp.platz_fuer(t, b), kuendigen: null };
  }
  aktion(t, sp, z) {
    const ub = this._ueberbiet_kandidaten(t, sp);
    if (ub.length && (!this.zufall || this.rng.random() < 0.3)) {
      const best = argmax(ub, x => x[0]);
      const p = this._platz(t, sp, best[2][1]);
      if (p.ok) return { a: best[2], kuendigen: p.kuendigen };
    }
    if (this.zufall) return this._zufallAktion(t, sp, z);
    const r = sp.runde;
    if (!z.lizenz && t.lizenz < 3) {
      const plan = this.lizenz_plan[t.lizenz];
      if (plan !== null && r >= plan && t.geld >= R.LIZENZ_PREIS[t.lizenz]) return { a: ["lizenz", t.profil === null ? this.profil : t.profil] };
    }
    if (sp.picks_erlaubt(t, z) > 0) { const a = this._pick(t, sp); if (a) return { a }; }
    if (this.fitness_paket !== null) {   // Version 12: Kauf aus dem gemeinsamen Vorrat, beliebig oft
      const ziel = this.fitness_paket === 1 ? 6 : 3;
      for (let i = this.fitness_paket === 1 ? 2 : 0; i >= 0; i--) {
        const [n, p] = R.FITNESS_PAKETE[i];
        if (t.fitness < ziel && t.geld >= p + 20 && sp.fit_vorrat >= n) return { a: ["fitness", i] };
      }
    }
    const neu = this._markt(t, sp);
    if (!neu) return null;
    const a = neu[1];
    const p = this._platz(t, sp, a[1]);
    if (!p.ok) return null;
    return { a, kuendigen: p.kuendigen };
  }
  _pick(t, sp, vorliebe) {
    vorliebe = vorliebe || this.pick_vorliebe;
    const TP = taktikPrio();
    const taktik_frei = t.taktiken.length < 2 * FM.AN.TAKTIK_LIMIT[t.lizenz];  // Version 11: Besitz = doppelter Einsatz
    const verf_t = TP.filter(m => (m !== FM.ENG || t.fitness > 0) && !t.taktiken.includes(m) && sp.taktik_vorrat[m] > 0 && FM.TAKTIKEN[m].lizenz <= t.lizenz);
    const sk = SKILL_PRIO.filter(s => sp.skill_auslage.includes(s));
    const reihen = (vorliebe === "skill" && t.skills.length >= 6) ? ["taktik", "skill"] : [vorliebe, vorliebe === "taktik" ? "skill" : "taktik"];
    for (const art of reihen) {
      if (art === "taktik" && verf_t.length) {
        if (taktik_frei) return ["taktik", verf_t[0]];
        continue;
      }
      if (art === "skill" && sk.length) return ["skill", sk[0]];
    }
    return null;
  }
  _markt(t, sp) {
    let best = null, best_g = 0;
    const laufend = sp.auktionen || new Map();
    for (const b of sp.auslage.keys()) {
      if (laufend.has(b)) continue;
      if (b.typ === "Amateur" && amateure(t) >= R.AMATEURE_MAX) continue;
      const v = this.wert_fuer(t, b, sp), p = mindest(b);
      if (p <= t.geld && v >= p && v - p + 1 > best_g) { best = ["bieten", b, p]; best_g = v - p + 1; }
    }
    if (this.abwerben) {
      for (const o of sp.teams) {
        if (o === t) continue;
        for (const b of o.kader) {
          if (sp.ziel_runde.has(o.name) || sp.gekauft.has(b.id) || b.typ === "Amateur") continue;
          const v = this.wert_fuer(t, b, sp);
          const p = Math.max(mindest(b) + R.ABWERB_AUFSCHLAG, Math.floor(Math.trunc(v * 0.8) / 10) * 10);
          if (p <= t.geld && v >= p && v - p > best_g + 10 && o.geld < p - mindest(b)) { best = ["abwerben", b, p]; best_g = v - p; }
        }
      }
    }
    return best ? [best_g, best] : null;
  }
  ueberbieten(t, b, preis, sp) {
    if (this.zufall) {
      const neu = preis + R.MIN_ERHOEHUNG;
      if (this.rng.random() < 0.3 && neu <= t.geld && !(b.typ === "Amateur" && amateure(t) >= R.AMATEURE_MAX)) return neu;
      return null;
    }
    const neu = preis + R.MIN_ERHOEHUNG;
    if (b.typ === "Amateur" && amateure(t) >= R.AMATEURE_MAX) return null;
    if (neu <= Math.min(this.wert_fuer(t, b, sp), t.geld)) return neu;
    return null;
  }
  matchen(t, b, preis) { return preis - mindest(b) <= (staerke(t.kader) - staerke(t.kader.filter(x => x !== b))) * this.kpp; }
  _zufallAktion(t, sp, z) {
    const moeg = [];
    if (!z.lizenz && t.lizenz < 3 && t.geld >= R.LIZENZ_PREIS[t.lizenz]) moeg.push(["lizenz", this.profil]);
    if (sp.picks_erlaubt(t, z) > 0) { const p = this._pick(t, sp, "taktik"); if (p) moeg.push(p); }
    R.FITNESS_PAKETE.forEach(([n, p], i) => { if (t.geld >= p && sp.fit_vorrat >= n && t.fitness < 6) moeg.push(["fitness", i]); });
    for (const b of sp.auslage.keys()) if (mindest(b) <= t.geld && !(b.typ === "Amateur" && amateure(t) >= R.AMATEURE_MAX)) moeg.push(["bieten", b, mindest(b)]);
    if (!moeg.length || this.rng.random() < 0.25) return null;
    return { a: this.rng.choice(moeg) };
  }
}

// ------------------------------------------------------------------ Spielplan
function erstelle_spielplan(n) {
  if (n === 2) return Array.from({ length: 6 }, (_, r) => r % 2 === 0 ? [[0, 1]] : [[1, 0]]);
  let ids = [...Array(n).keys()].concat(n % 2 ? [null] : []);
  const m = ids.length, hin = [];
  for (let r = 0; r < m - 1; r++) {
    const paar = [];
    for (let i = 0; i < m / 2; i++) {
      const a = ids[i], b = ids[m - 1 - i];
      if (a !== null && b !== null) paar.push((r + i) % 2 === 0 ? [a, b] : [b, a]);
    }
    hin.push(paar);
    ids = [ids[0], ids[ids.length - 1]].concat(ids.slice(1, -1));
  }
  const plan = hin.concat(hin.map(p => p.map(([a, b]) => [b, a])));
  return plan.slice(0, R.RUNDEN[n]);
}

// ------------------------------------------------------------------ Saison
/* cfg: [{name, mensch, strategie, sponsor, matchki}] ; deck: Liste der Baller-Objekte (FM.DATA.baller) */
class Saison {
  constructor(cfg, rng, kiRngs, variante) {
    this.variante = variante === "kenner" ? "kenner" : "standard";
    if (!cfg) return;
    this.rng = rng; this.n = cfg.length;
    this.teams = cfg.map((c, i) => ({
      name: c.name, mensch: !!c.mensch, ki: c.mensch ? null : new KI(c.strategie, c.sponsor || "fix", kiRngs ? kiRngs[i] : new FM.RNG(Math.floor(rng.random() * 4294967296))),
      matchki: c.matchki || null, geld: 0, kader: [], sperrplaetze: 0, lizenz: 0, profil: null, taktiken: [], skills: [], fitness: 0,
      punkte: 0, tore: 0, gegentore: 0, gesperrt: [], sponsor: c.sponsor || "fix", nr: i
    }));
    const deck = FM.DATA.baller.map(b => FM.BALLER[b.id]);
    const am = deck.filter(b => b.typ === "Amateur");
    this.stapel = deck.filter(b => b.typ !== "Amateur");
    this.rng.shuffle(am); this.rng.shuffle(this.stapel);
    for (const t of this.teams) t.kader = Array.from({ length: R.AMATEURE_MAX }, () => am.pop());
    this.ablage = []; this.auslage = new Map();
    this.skill_stapel = [];
    for (const s of Object.keys(FM.SKILLS)) for (let k = 0; k < R.SKILL_KOPIEN; k++) this.skill_stapel.push(s);
    this.rng.shuffle(this.skill_stapel);
    this.skill_auslage = []; this._skills_auffuellen();
    this.taktik_vorrat = {}; for (const k of Object.keys(FM.TAKTIKEN)) this.taktik_vorrat[k] = this.n - 1;  // Version 8: Spieleranzahl - 1
    this.fit_vorrat = 0;   // Version 12: gemeinsamer Fitness-Vorrat
    this.plan = erstelle_spielplan(this.n);
    this.runde = 0; this.ergebnisse = []; this.reihenfolge = this.teams.slice();
    this.auktionen = new Map(); this.gepasst = new Set(); this.ziel_runde = new Set(); this.gekauft = new Set(); this.aktiv = [];
    this.ereignisse = []; this.torschuetzen = {};   // Baller-id -> { n: Tore, team: Vereinsname } (nur laufende Saison)
    this._markt_auffuellen();
  }
  ev(fn, art, extra) { const x = typeof fn === "function" ? FMT.beide(fn) : { de: fn, en: fn }; this.ereignisse.push(Object.assign({ runde: this.runde, txt: x.de, en: x.en, art: art || "info" }, extra || {})); }
  _markt_auffuellen() {
    while (this.auslage.size < R.MARKT_FAKTOR * this.n) {
      if (!this.stapel.length) {
        if (!this.ablage.length) break;
        this.stapel = this.ablage; this.ablage = []; this.rng.shuffle(this.stapel);
      }
      this.auslage.set(this.stapel.pop(), 0);
    }
  }
  _skills_auffuellen() { while (this.skill_auslage.length < R.SKILL_AUSLAGE && this.skill_stapel.length) this.skill_auslage.push(this.skill_stapel.pop()); }
  besitzer(b) { return this.teams.find(t => t.kader.includes(b)) || null; }
  kader_max() { return kaderMax(this.variante); }
  einkommen() { return this.runde === 1 ? R.EINKOMMEN_START : R.EINKOMMEN; }   // Version 13: Runde 1 100k, danach 80k

  *saisonGen() {
    for (let r = this.runde; r < this.plan.length; r++) yield* this.rundeGen(r);
    this.fertig = true;
  }
  *rundeGen(r) {
    const paarungen = this.plan[r];
    this.runde = r + 1;
    for (const t of this.teams) { t.geld += this.einkommen(t); t.akquise = 0; }
    this.reihenfolge = r === 0 ? this.teams.slice() : this.tabelle().reverse();
    this.phase = "geld";
    yield* this.geldphase();
    this.phase = "spieltag";
    for (const [h, g] of paarungen) yield* this.matchGen(this.teams[h], this.teams[g]);
    this._markt_auffuellen();   // Version 10: Markt wird nicht geleert, nur aufgefüllt
    yield { art: "rundenende", runde: this.runde };
  }

  // ---------------------------------------------------------------- Management-Phase
  *geldphase() {
    const rs = new Map(this.teams.map(t => [t, { lizenz: false, fitness: false, picks: 0, aktionen: 0 }]));
    this.rs = rs;
    this.ziel_runde = new Set(); this.gekauft = new Set(); this.auktionen = new Map();
    this.fit_vorrat = (this.fit_vorrat || 0) + this.n;   // Version 20: jede Runde Spieleranzahl, ohne Höchstgrenze
    const aktiv = this.reihenfolge.slice(); this.aktiv = aktiv; this.gepasst = new Set();
    while (aktiv.length) {
      for (const t of this.reihenfolge) {
        if (!aktiv.length) break;
        if (!aktiv.includes(t)) {   // Version 12: Sponsorakquise bringt 10k, jedes Mal wenn man an der Reihe wäre
          if (this.gepasst.has(t.name)) { t.geld += R.AKQUISE; t.akquise = (t.akquise || 0) + R.AKQUISE; }
          continue;
        }
        const z = rs.get(t);
        // Version 10: Auktionen, die dieser Spieler eröffnet hat, werden jetzt entschieden (er darf vorher noch einmal überbieten)
        for (const au of [...this.auktionen.values()]) if (au.erst === t) yield* this._auktion_entscheiden(au, true);
        const offen = [...this.auktionen.values()];
        let ok;
        if (t.mensch) ok = yield* this._menschZug(t, z);
        else {
          const plan = z.aktionen < 40 ? t.ki.aktion(t, this, z) : null;
          if (plan && plan.kuendigen) yield* this.kuendigen(t, plan.kuendigen);
          ok = plan && !this.pruefen(t, plan.a, z) ? yield* this._ausfuehren(t, plan.a, z) : false;
        }
        for (const au of offen) au.gefragt.add(t.name);   // wer an der Reihe war, hatte seine eine Chance
        if (!ok) { aktiv.splice(aktiv.indexOf(t), 1); this.gepasst.add(t.name); t.geld += R.AKQUISE; t.akquise = (t.akquise || 0) + R.AKQUISE; this.ev(() => L(`${t.name} geht in die Sponsorakquise (+${R.AKQUISE}k).`, `${t.name} goes into sponsor acquisition (+${R.AKQUISE}k).`), "pass"); }
        else z.aktionen++;
      }
      // Erstbieter hat gepasst: Auktion entscheiden, sobald alle anderen ihre Chance hatten
      for (const au of [...this.auktionen.values()])
        if (!aktiv.includes(au.erst) && aktiv.every(o => o === au.hoechst || au.gefragt.has(o.name))) yield* this._auktion_entscheiden(au, false);
    }
    for (const au of [...this.auktionen.values()]) yield* this._auktion_entscheiden(au, false);
  }
  *_auktion_entscheiden(au, nachlegen) {
    const { b, erst } = au;
    if (nachlegen && au.hoechst !== erst && erst.geld >= au.preis + R.MIN_ERHOEHUNG) {
      const g = erst.mensch ? yield { art: "sofort", t: erst, b, preis: au.preis, fuehrer: au.hoechst, erster: erst, letzte: true } : erst.ki.ueberbieten(erst, b, au.preis, this);
      if (g !== null && g !== undefined && g >= au.preis + R.MIN_ERHOEHUNG && g <= erst.geld) {
        au.hoechst.geld += au.preis; erst.geld -= g; au.hoechst = erst; au.preis = g;
        this.ev(() => L(`${erst.name} legt nach: ${g}k auf ${b.name}.`, `${erst.name} raises once more: ${g}k on ${b.name}.`), "aktion");
      }
    }
    this.auktionen.delete(b);
    const s = au.hoechst;
    s.kader.push(b); this.auslage.delete(b); this.gekauft.add(b.id);
    this.ev(() => L(`${s.name} kauft ${b.name} (${b.typ}) für ${au.preis}k.`, `${s.name} buys ${b.name} (${FMT.typ(b.typ)}) for ${au.preis}k.`), "kauf", { b: b.id, an: s.name, preis: au.preis });
    // Version 16: Kader voll -> sofort einen Baller kündigen (Mensch wählt, KI kündigt den schwächsten)
    while (s.kader.length > this.kader_max()) {
      let w = s.mensch ? yield { art: "voll", t: s, b } : null;
      if (!w || !s.kader.includes(w)) { const st = staerke(s.kader); w = argmin(s.kader, x => st - staerke(s.kader.filter(y => y !== x))); }
      yield* this.kuendigen(s, w);
    }
  }
  *_menschZug(t, z) {
    let fehler = null;
    for (;;) {
      const ans = yield { art: "aktion", t, z, fehler };
      if (ans === null || ans === undefined) return false;
      if (ans.kuendigen) { yield* this.kuendigen(t, ans.kuendigen); fehler = null; continue; }
      const grund = this.pruefen(t, ans, z);
      if (grund) { fehler = FMT.beide(() => this.pruefen(t, ans, z)); continue; }
      yield* this._ausfuehren(t, ans, z);
      return true;
    }
  }
  fuehrungen(t) { return [...this.auktionen.values()].filter(au => au.hoechst === t).map(au => au.b); }
  darf_ueberbieten(t, b) {
    const au = this.auktionen.get(b);
    return !!au && au.erst !== t && au.hoechst !== t && !au.gefragt.has(t.name) && !this.gepasst.has(t.name);
  }
  auswahlen() { return this.runde <= (this.plan.length === 5 ? 4 : 3) ? 2 : 1; }   // 2 Auswahlen bis Runde 3 (bei 5 Runden bis Runde 4), dann 1: immer 9 insgesamt
  picks_erlaubt(t, z) { return this.auswahlen() - z.picks; }
  platz_fuer(t, b) {
    const f = this.auktionen ? this.fuehrungen(t).filter(x => x !== b) : [];
    // Version 16: Bieten geht auch mit vollem Kader; wer gewinnt, kündigt danach sofort (siehe _auktion_entscheiden)
    if (b.typ === "Amateur" && amateure(t) + f.filter(x => x.typ === "Amateur").length >= R.AMATEURE_MAX) return false;
    return true;
  }
  // Grund, warum eine Aktion nicht geht (für die Oberfläche), sonst ""
  pruefen(t, a, z) {
    const art = a[0];
    if (art === "lizenz") {
      if (z.lizenz) return L("Pro Runde nur eine Lizenz.", "Only one licence per round.");
      if (t.lizenz >= 3) return L("Du hast schon die A-Lizenz.", "You already have the A licence.");
      if (t.geld < R.LIZENZ_PREIS[t.lizenz]) return L("Nicht genug Geld.", "Not enough money.");
      return "";
    }
    if (art === "fitness") { if (this.fit_vorrat < R.FITNESS_PAKETE[a[1]][0]) return L(`Im Vorrat sind nur noch ${this.fit_vorrat} Marker.`, `Only ${this.fit_vorrat} tokens left in the pool.`); if (t.geld < R.FITNESS_PAKETE[a[1]][1]) return L("Nicht genug Geld.", "Not enough money."); return ""; }
    if (art === "taktik") {
      const m = a[1];
      if (this.picks_erlaubt(t, z) <= 0) return L("Keine Trainingseinheit mehr in dieser Runde.", "No training session left this round.");
      if (t.taktiken.includes(m)) return L("Dieses Modul hast du schon.", "You already have this tactic.");
      if (t.taktiken.length >= 2 * FM.AN.TAKTIK_LIMIT[t.lizenz]) return L(`Mit deiner Lizenz darfst du höchstens ${2 * FM.AN.TAKTIK_LIMIT[t.lizenz]} Module besitzen.`, `With your licence you may own at most ${2 * FM.AN.TAKTIK_LIMIT[t.lizenz]} tactics.`);
      if (this.taktik_vorrat[m] <= 0) return L("Vorrat leer.", "None left in the supply.");
      if (FM.TAKTIKEN[m].lizenz > t.lizenz) return L("Dafür brauchst du eine höhere Lizenz.", "You need a higher licence for this.");
      return "";
    }
    if (art === "taktik_abgeben") return t.taktiken.includes(a[1]) ? "" : L("Modul nicht im Besitz.", "You do not own this tactic.");
    if (art === "skill") { if (this.picks_erlaubt(t, z) <= 0) return L("Keine Trainingseinheit mehr in dieser Runde.", "No training session left this round."); if (!this.skill_auslage.includes(a[1])) return L("Nicht in der Auslage.", "Not on display."); return ""; }
    if (art === "bieten") {
      const [, b, betrag] = a;
      if (!this.auslage.has(b)) return L("Nicht in der Auslage.", "Not on display.");
      if (this.auktionen.has(b)) return L("Auf diesen Baller läuft schon eine Auktion.", "There is already an auction for this player.");
      if (betrag < mindest(b)) return `Mindestgebot ${mindest(b)}k.`;
      if (t.geld < betrag) return L("Nicht genug Geld.", "Not enough money.");
      if (!this.platz_fuer(t, b)) return L(`Kein Platz im Kader (${this.kader_max()} Baller bzw. ${R.AMATEURE_MAX} Amateure).`, `No room in the squad (${this.kader_max()} players or ${R.AMATEURE_MAX} amateurs).`);
      return "";
    }
    if (art === "ueberbieten") {
      const [, b, betrag] = a, au = this.auktionen.get(b);
      if (!au) return L("Keine laufende Auktion.", "No auction running.");
      if (!this.darf_ueberbieten(t, b)) return L("Du kannst in dieser Auktion nicht mehr bieten.", "You cannot bid in this auction any more.");
      if (betrag < au.preis + R.MIN_ERHOEHUNG) return `Mindestens ${au.preis + R.MIN_ERHOEHUNG}k.`;
      if (t.geld < betrag) return L("Nicht genug Geld.", "Not enough money.");
      if (!this.platz_fuer(t, b)) return L(`Kein Platz im Kader (${this.kader_max()} Baller bzw. ${R.AMATEURE_MAX} Amateure).`, `No room in the squad (${this.kader_max()} players or ${R.AMATEURE_MAX} amateurs).`);
      return "";
    }
    if (art === "abwerben") return L("Abwerben gibt es seit Version 12 nicht mehr.", "Poaching no longer exists since version 12.");
    return L("Unbekannte Aktion.", "Unknown action.");
  }
  *_ausfuehren(t, a, z) {
    if (this.pruefen(t, a, z)) return false;
    const art = a[0];
    const fertig = () => { this.ev(() => this._aktionText(t, a), "aktion"); return true; };
    if (art === "lizenz") { t.geld -= R.LIZENZ_PREIS[t.lizenz]; t.lizenz++; t.profil = a[1]; z.lizenz = true; return fertig(); }
    if (art === "fitness") { const [n, p] = R.FITNESS_PAKETE[a[1]]; t.geld -= p; t.fitness += n; this.fit_vorrat -= n; return fertig(); }
    if (art === "taktik") { this.taktik_vorrat[a[1]]--; t.taktiken.push(a[1]); z.picks++; return fertig(); }
    if (art === "taktik_abgeben") { t.taktiken.splice(t.taktiken.indexOf(a[1]), 1); this.taktik_vorrat[a[1]]++; return fertig(); }
    if (art === "skill") { this.skill_auslage.splice(this.skill_auslage.indexOf(a[1]), 1); t.skills.push(a[1]); this._skills_auffuellen(); z.picks++; return fertig(); }
    if (art === "bieten") {
      const b = a[1];
      this.ev(() => L(`${t.name} bietet ${a[2]}k auf ${b.name} (${b.typ}).`, `${t.name} bids ${a[2]}k on ${b.name} (${FMT.typ(b.typ)}).`), "aktion");
      t.geld -= a[2];   // Geld ist gebunden, bis die Auktion entschieden ist
      this.auktionen.set(b, { b, erst: t, hoechst: t, preis: a[2], gefragt: new Set() });
      return true;
    }
    if (art === "ueberbieten") {
      const [, b, g] = a, au = this.auktionen.get(b);
      au.hoechst.geld += au.preis; t.geld -= g; au.hoechst = t; au.preis = g;
      return fertig();
    }
    if (art === "abwerben") {
      const [, b, betrag] = a, bes = this.besitzer(b), diff = betrag - mindest(b);
      this.ziel_runde.add(bes.name);
      this.ev(() => L(`${t.name} will ${b.name} von ${bes.name} abwerben: ${betrag}k.`, `${t.name} wants to poach ${b.name} from ${bes.name}: ${betrag}k.`), "aktion");
      let matcht = false;
      if (bes.geld >= diff) matcht = bes.mensch ? !!(yield { art: "matchen", t: bes, b, preis: betrag, diff, bieter: t }) : bes.ki.matchen(bes, b, betrag, this);
      if (matcht) {
        bes.geld -= diff; t.geld -= diff;
        this.ev(() => L(`${bes.name} matcht und behält ${b.name}. Beide zahlen ${diff}k an die Bank.`, `${bes.name} matches and keeps ${b.name}. Both pay ${diff}k to the bank.`), "kauf");
      } else {
        t.geld -= betrag; bes.geld += betrag;
        bes.kader.splice(bes.kader.indexOf(b), 1); bes.gesperrt = bes.gesperrt.filter(x => x !== b.id); t.kader.push(b);
        this.ev(() => L(`${t.name} wirbt ${b.name} von ${bes.name} ab. ${bes.name} bekommt ${betrag}k.`, `${t.name} poaches ${b.name} from ${bes.name}. ${bes.name} receives ${betrag}k.`), "kauf");
      }
      return true;
    }
    return false;
  }
  _aktionText(t, a) {
    const art = a[0];
    if (art === "lizenz") return L(`${t.name} macht den Trainerkurs: ${"CBA"[t.lizenz - 1]}-Lizenz (${PROFILE[a[1]]}).`, `${t.name} takes the coaching course: ${"CBA"[t.lizenz - 1]} licence (${FMT.profil(PROFILE[a[1]])}).`);
    if (art === "fitness") return L(`${t.name} kauft Fitnesstraining (${R.FITNESS_PAKETE[a[1]][0]} Marker).`, `${t.name} buys fitness training (${R.FITNESS_PAKETE[a[1]][0]} tokens).`);
    if (art === "taktik") return L(`${t.name} nimmt das Taktikmodul ${a[1]}.`, `${t.name} takes the tactic ${FMT.taktik(a[1])}.`);
    if (art === "taktik_abgeben") return L(`${t.name} gibt das Modul ${a[1]} ab.`, `${t.name} returns the tactic ${FMT.taktik(a[1])}.`);
    if (art === "skill") return L(`${t.name} nimmt den Skill-Move ${a[1]}.`, `${t.name} takes the skill move ${FMT.skill(a[1])}.`);
    if (art === "ueberbieten") return L(`${t.name} überbietet auf ${a[1].name}: ${a[2]}k.`, `${t.name} outbids on ${a[1].name}: ${a[2]}k.`);
    if (art === "bieten") return L(`${t.name} bietet ${a[2]}k auf ${a[1].name} (${a[1].typ}).`, `${t.name} bids ${a[2]}k on ${a[1].name} (${FMT.typ(a[1].typ)}).`);
    if (art === "abwerben") return L(`${t.name} will ${a[1].name} von ${this.besitzer(a[1]).name} abwerben: ${a[2]}k.`, `${t.name} wants to poach ${a[1].name} from ${this.besitzer(a[1]).name}: ${a[2]}k.`);
    return "";
  }
  // Sofort-Auktion (Version 6): jeder andere darf reihum einmal überbieten, danach legt der Erstbieter ein letztes Mal nach.
  *_sofortAuktion(b, erster, betrag, ausgeschlossen) {
    const ordn = this.reihenfolge;
    const i = ordn.includes(erster) ? ordn.indexOf(erster) : 0;
    const reihe = []; for (let k = 1; k < ordn.length; k++) reihe.push(ordn[(i + k) % ordn.length]);
    let fuehrer = erster, preis = betrag;
    const frag = function* (sp, t, letzte) {
      if (t.mensch) return yield { art: "sofort", t, b, preis, fuehrer, erster, letzte };
      return t.ki.ueberbieten(t, b, preis, sp);
    };
    const gueltig = (t, g) => g !== null && g !== undefined && g >= preis + R.MIN_ERHOEHUNG && g <= t.geld;
    for (const t of reihe) {
      if (t === ausgeschlossen || t === erster || this.gepasst.has(t.name)) continue;
      if (t.geld < preis + R.MIN_ERHOEHUNG || !this.platz_fuer(t, b)) continue;
      const g = yield* frag(this, t, false);
      if (gueltig(t, g)) { fuehrer = t; preis = g; this.ev(() => L(`${t.name} überbietet auf ${b.name}: ${g}k.`, `${t.name} outbids on ${b.name}: ${g}k.`), "aktion"); }
    }
    if (fuehrer !== erster && erster.geld >= preis + R.MIN_ERHOEHUNG && this.platz_fuer(erster, b)) {
      const g = yield* frag(this, erster, true);
      if (gueltig(erster, g)) { fuehrer = erster; preis = g; this.ev(() => L(`${erster.name} legt nach: ${g}k.`, `${erster.name} raises once more: ${g}k.`), "aktion"); }
    }
    return [fuehrer, preis];
  }
  *kuendigen(t, b) {
    t.kader.splice(t.kader.indexOf(b), 1);
    t.gesperrt = t.gesperrt.filter(x => x !== b.id);
    this.ev(() => L(`${t.name} kündigt ${b.name}. Er ist aus dem Spiel.`, `${t.name} releases ${b.name}. He is out of the game.`), "kauf", { b: b.id, von: t.name, weg: true });   // Version 12: gekündigte Baller kommen weg
  }

  // ---------------------------------------------------------------- Spieltag
  *matchGen(heim, gast) {
    const menschen = [heim, gast].map((t, s) => (t.mensch ? s : -1)).filter(s => s >= 0);
    const mensch = menschen.length ? menschen[0] : -1;
    let auf = [null, null];
    for (const s of menschen) {
      const t = s === 0 ? heim : gast;
      auf[s] = yield { art: "aufstellung", t, gegner: s === 0 ? gast : heim, heim: s === 0 };
    }
    const m = new FM.Match([heim, gast], this.rng, auf, [heim.matchki, gast.matchki], this.variante);
    if (mensch >= 0) yield { art: "match", m, ich: mensch, menschen };
    else while (!m.vorbei()) m.duell();
    for (const [s, t] of [heim, gast].entries()) {
      t.gesperrt = m.neue_sperren[s]; t.sperrplaetze = m.neue_sperren[s].length; t.fitness = m.fit[s];
      for (const id of m.torschuetzen[s]) { const e = this.torschuetzen[id] || (this.torschuetzen[id] = { n: 0, team: t.name }); e.n++; e.team = t.name; }
    }
    const [th, tg] = m.tore;
    for (const [t, f, a] of [[heim, th, tg], [gast, tg, th]]) { t.tore += f; t.gegentore += a; t.punkte += f > a ? 3 : f === a ? 1 : 0; }
    this.ergebnisse.push([this.runde, heim.name, gast.name, th, tg]);
    this.ev(() => L(`Ergebnis: ${heim.name} ${th}:${tg} ${gast.name}`, `Result: ${heim.name} ${th}:${tg} ${gast.name}`), "ergebnis");
  }
  tabelle(ohneLos) {
    const direkt = t => {
      let p = 0;
      const namen = new Set(this.teams.filter(o => o !== t && o.punkte === t.punkte && o.tore - o.gegentore === t.tore - t.gegentore).map(o => o.name));
      for (const [, h, g, a, b] of this.ergebnisse) {
        if (h === t.name && namen.has(g)) p += a > b ? 3 : a === b ? 1 : 0;
        if (g === t.name && namen.has(h)) p += b > a ? 3 : a === b ? 1 : 0;
      }
      return p;
    };
    const los = new Map(this.teams.map(t => [t.name, ohneLos ? -t.nr : this.rng.random()]));
    const key = t => [t.punkte, t.tore - t.gegentore, direkt(t), t.tore, los.get(t.name)];
    return this.teams.map((t, i) => [key(t), i, t]).sort((x, y) => {
      for (let k = 0; k < 5; k++) if (x[0][k] !== y[0][k]) return y[0][k] - x[0][k];
      return x[1] - y[1];
    }).map(x => x[2]);
  }
}

// Generator ohne Menschen zu Ende treiben
function treiben(gen) { let r = gen.next(); while (!r.done) r = gen.next(undefined); return r.value; }

// ------------------------------------------------------------------ Speichern / Laden (zwischen Schritten)
function speichern(sp) {
  const ids = a => a.map(b => b.id);
  return {
    variante: sp.variante, n: sp.n, runde: sp.runde, plan: sp.plan, rngState: sp.rng.a, fertig: !!sp.fertig,
    teams: sp.teams.map(t => ({ name: t.name, mensch: t.mensch, strategie: t.ki ? t.ki.name : null, kiProfil: t.ki ? t.ki.profil : null,
      kiRng: t.ki ? t.ki.rng.a : null, matchki: t.matchki, geld: t.geld, kader: ids(t.kader), lizenz: t.lizenz, profil: t.profil,
      taktiken: t.taktiken, skills: t.skills, fitness: t.fitness, punkte: t.punkte, tore: t.tore, gegentore: t.gegentore,
      gesperrt: t.gesperrt, sperrplaetze: t.sperrplaetze || 0, sponsor: t.sponsor, sponsorGewaehlt: !!t.sponsorGewaehlt, nr: t.nr, akquise: t.akquise || 0, staerke: t.staerkeName || null })),
    stapel: ids(sp.stapel), ablage: ids(sp.ablage), auslage: [...sp.auslage].map(([b, n]) => [b.id, n]),
    skill_stapel: sp.skill_stapel, skill_auslage: sp.skill_auslage, taktik_vorrat: sp.taktik_vorrat, fit_vorrat: sp.fit_vorrat, torschuetzen: sp.torschuetzen, ergebnisse: sp.ergebnisse,
    ereignisse: sp.ereignisse.slice(-400)
  };
}
function laden(d) {
  const sp = new Saison();
  const B = a => a.map(i => FM.BALLER[i]);
  sp.variante = d.variante === "kenner" ? "kenner" : "standard";
  sp.n = d.n; sp.runde = d.runde; sp.plan = d.plan; sp.rng = new FM.RNG(d.rngState); sp.fertig = d.fertig;
  sp.teams = d.teams.map(t => {
    let ki = null;
    if (!t.mensch) { ki = Object.create(KI.prototype); Object.assign(ki, STRATEGIEN[t.strategie]); ki.name = t.strategie; ki.profil = t.kiProfil; ki.rng = new FM.RNG(t.kiRng); ki.abwerben = false; ki._sponsor = t.sponsor; }
    return Object.assign({}, t, { ki, kader: B(t.kader), taktiken: FM.taktikNeu(t.taktiken), sperrplaetze: t.sperrplaetze === undefined ? t.gesperrt.length : t.sperrplaetze, skills: t.skills.slice(), gesperrt: t.gesperrt.slice(), staerkeName: t.staerke });
  });
  sp.stapel = B(d.stapel); sp.ablage = B(d.ablage); sp.auslage = new Map(d.auslage.map(([i, n]) => [FM.BALLER[i], n]));
  sp.skill_stapel = d.skill_stapel.slice(); sp.skill_auslage = d.skill_auslage.slice(); sp.taktik_vorrat = {}; for (const k of Object.keys(d.taktik_vorrat)) sp.taktik_vorrat[FM.taktikNeu([k])[0]] = d.taktik_vorrat[k]; sp.fit_vorrat = d.fit_vorrat || 0; sp.torschuetzen = Object.assign({}, d.torschuetzen || {});
  sp.ergebnisse = d.ergebnisse.map(x => x.slice()); sp.ereignisse = d.ereignisse || [];
  sp.reihenfolge = sp.teams.slice(); sp.auktionen = new Map(); sp.gepasst = new Set(sp.teams.map(t => t.name)); sp.ziel_runde = new Set(); sp.gekauft = new Set(); sp.aktiv = [];
  return sp;
}

function lageSpeichern(sp) {
  const d = speichern(sp);
  const ti = t => sp.teams.indexOf(t);
  d.phase = sp.phase || null;
  d.reihenfolge = (sp.reihenfolge || sp.teams).map(ti);
  d.auktionen = [...(sp.auktionen || new Map()).values()].map(au => ({ b: au.b.id, erst: ti(au.erst), hoechst: ti(au.hoechst), preis: au.preis, gefragt: [...au.gefragt] }));
  d.gepasst = [...(sp.gepasst || [])]; d.ziel_runde = [...(sp.ziel_runde || [])]; d.gekauft = [...(sp.gekauft || [])];
  d.aktiv = (sp.aktiv || []).map(ti);
  d.rs = sp.rs ? sp.teams.map(t => sp.rs.get(t) || null) : null;
  d.ereignisse = sp.ereignisse.slice(-250);
  return d;
}
function lageLaden(d) {
  const sp = laden(d);
  const T = i => sp.teams[i];
  sp.phase = d.phase; sp.reihenfolge = d.reihenfolge.map(T);
  sp.auktionen = new Map(d.auktionen.map(au => [FM.BALLER[au.b], { b: FM.BALLER[au.b], erst: T(au.erst), hoechst: T(au.hoechst), preis: au.preis, gefragt: new Set(au.gefragt) }]));
  sp.gepasst = new Set(d.gepasst); sp.ziel_runde = new Set(d.ziel_runde); sp.gekauft = new Set(d.gekauft); sp.aktiv = d.aktiv.map(T);
  sp.rs = d.rs ? new Map(sp.teams.map((t, i) => [t, d.rs[i]])) : null;
  return sp;
}

const FS = { kaderMax, lageSpeichern, lageLaden, R, PROFILE, STRATEGIEN, KI, Saison, erstelle_spielplan, staerke, treiben, speichern, laden, mindest, amateure };
if (typeof module !== "undefined" && module.exports) module.exports = FS; else root.FS = FS;
})(typeof self !== "undefined" ? self : this);
