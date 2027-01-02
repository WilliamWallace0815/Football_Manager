/* Matchplan – Oberfläche (Saison, freies Match, Online-Saison) – Regelstand Version 21 */
{
const FM = self.FM; FM.init(self.DECK);
const FS = self.FS, T = self.FMT, L = T.L;
const GR = self.GRAFIK;
const app = document.getElementById("app"), kopfknoepfe = document.getElementById("kopfknoepfe");
const B = FM.BALLER, SK = FM.SKILLS, TK = FM.TAKTIKEN, AN = FM.AN;
const TYPEN = ["Amateur", "Jungprofi", "Leistungsträger", "Schlüsselspieler", "Star"];
const RO = k => T.rolle(k), TY = x => T.typ(x), TN = n => T.taktik(n), SN = n => T.skill(n), KZ = k => T.kz(k);
const LIZ = i => T.lizenz(i);
const STAERKE = {
  einfach: { name: () => L("Einfach (Faustregel)", "Easy (rule of thumb)"), cfg: null },
  stark: { name: () => L("Stark (rechnet voraus)", "Strong (thinks ahead)"), cfg: { stark: true, rollouts: 16, max_kand: 8 } },
  sehr: { name: () => L("Sehr stark (rechnet gründlicher)", "Very strong (thinks harder)"), cfg: { stark: true, rollouts: 64, max_kand: 12 } }
};
const ALT_STAERKE = { "Einfach (Faustregel)": "einfach", "Stark (rechnet voraus)": "stark", "Sehr stark (rechnet gründlicher)": "sehr" };
const staerkeTxt = x => { const k = STAERKE[x] ? x : ALT_STAERKE[x]; return k ? STAERKE[k].name() : (x || ""); };
const PRESETS = {
  start: { name: () => L("Saisonstart", "Start of season"), typ: { Amateur: 11 }, lizenz: 0, nTk: 0, nSk: 1, fit: 0 },
  mitte: { name: () => L("Saisonmitte", "Mid-season"), typ: { Amateur: 6, Jungprofi: 2, "Leistungsträger": 2, "Schlüsselspieler": 1 }, lizenz: 1, nTk: 2, nSk: 2, fit: 2 },
  ende: { name: () => L("Saisonende", "End of season"), typ: { Amateur: 1, Jungprofi: 1, "Leistungsträger": 4, "Schlüsselspieler": 3, Star: 2 }, lizenz: 2, nTk: 4, nSk: 3, fit: 3 }
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = new FM.RNG((Date.now() ^ (Math.random() * 4294967296)) >>> 0);
const pick = a => a[Math.floor(rnd.random() * a.length)];
const rnd32 = () => rnd.random() * 4294967296 >>> 0;
function speichernLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function lesenLS(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
function loeschenLS(k) { try { localStorage.removeItem(k); } catch (e) {} }
const werteTxt = b => "TVMAS".split("").map(k => KZ(k) + b[k]).join(" ");
const kurzB = b => `${b.name} (${werteTxt(b)})`;
const geld = k => `${k}k`;
const plural = (n, de1, deN, en1, enN) => L(n === 1 ? de1 : deN, n === 1 ? en1 : enN);

// ---------------------------------------------------------------- Zustand
let setup = lesenLS("fm_setup") || null;
let ui = { seite: "start" }, m = null, ich = 0, log = [], aufst = null, aufstKtx = null, kontext = { modus: "frei", kiLabel: "" };
let meinVerein = null;          // Name des eigenen Vereins in der Saison
let fernSeiten = new Set();     // Match-Seiten, die ein Mitspieler über das Netz spielt (nur beim Gastgeber)
const aufstMax = () => aufstKtx ? aufstKtx.max : AN.HAND_MAX_BALLER;
const aufstKader = () => aufstKtx ? aufstKtx.kader : setup.teams[0].kader.map(id => B[id]);
function neuesTeam(name, preset, andere) {
  const t = { name, preset, kader: [], lizenz: 0, profil: 1, taktiken: [], skills: {}, fitness: 0 };
  presetAnwenden(t, preset, andere); return t;
}
function presetAnwenden(t, preset, andere) {
  const p = PRESETS[preset], belegt = new Set(andere || []);
  t.preset = preset; t.kader = [];
  for (const typ of TYPEN) {
    const pool = self.DECK.baller.filter(b => b.typ === typ && !belegt.has(b.id));
    const n = p.typ[typ] || 0;
    for (let i = 0; i < n && pool.length; i++) { const b = pool.splice(Math.floor(rnd.random() * pool.length), 1)[0]; t.kader.push(b.id); }
  }
  if (!t.kader.some(id => B[id].tw)) {  // mindestens ein Torhüter
    const tw = self.DECK.baller.filter(b => b.tw && b.typ === "Amateur" && !belegt.has(b.id));
    if (tw.length) t.kader[0] = pick(tw).id;
  }
  t.lizenz = p.lizenz; t.profil = Math.floor(rnd.random() * 3);
  const erlaubt = Object.keys(TK).filter(n => TK[n].lizenz <= t.lizenz);
  t.taktiken = []; while (t.taktiken.length < Math.min(p.nTk, erlaubt.length)) { const n = pick(erlaubt); if (!t.taktiken.includes(n)) t.taktiken.push(n); }
  t.skills = {}; for (let i = 0; i < p.nSk; i++) { const n = pick(Object.keys(SK)); t.skills[n] = Math.min(4, (t.skills[n] || 0) + 1); }
  t.fitness = p.fit;
}
if (!setup) {
  setup = { ichHeim: true, staerke: "stark", teams: [] };
  setup.teams[0] = neuesTeam("Westmoor United", "mitte");
  setup.teams[1] = neuesTeam("Kelbrook Rovers", "mitte", setup.teams[0].kader);
}

// Gespeicherte Teams aus älteren Regelständen anpassen: Kader höchstens 11, entfallenes Modul ersetzen
for (const t of setup.teams) { while (t.kader.length > FS.kaderMax()) t.kader.pop(); t.taktiken = FM.taktikNeu(t.taktiken); }

// ---------------------------------------------------------------- Karten-HTML
// Wappen: In der Saison nach der Reihenfolge der Vereine, damit es auf allen Geräten gleich ist
function vNr(name) {
  const l = kontext.modus === "frei" && m ? mNamen() : sp ? sp.teams.map(t => t.name) : ssetup ? [ssetup.name, ...ssetup.gegner.map(x => x.name)] : [];
  const i = l.indexOf(name); return i < 0 ? 0 : GR.nummern(l)[i];
}
const wappen = (name, cls) => GR.wappenNr(vNr(name), cls);
const vFarbe = name => GR.VEREINE[vNr(name)].farbe;
const mitW = (name, cls) => `<span class="mitw">${wappen(name, cls || "k")}<span>${esc(name)}</span></span>`;
const karteHTML = (b, r, opt) => GR.spielerkarte(b, Object.assign({ r }, opt));
const box = (titel, info, inhalt, cls) => `<section class="abox ${cls || ""}"><h4><span>${titel}</span><small>${info || ""}</small></h4><div class="inh">${inhalt}</div></section>`;
const gruppiert = liste => [...new Set(liste)].map(n => [n, liste.filter(x => x === n).length]);
const twTxt = b => (b.tw ? " · " + L("TW", "GK") : "");

// ---------------------------------------------------------------- Spielvariante: Standard-Match oder Kennervariante (Test)
const VARIANTEN = {
  standard: { name: () => L("Standard-Match", "Standard match"), txt: () => L("Jeder Baller spielt einmal pro Match. Kader bis 11 Baller. Es gelten die normalen Regeln.", "Every player is played once per match. Squads of up to 11 players. The normal rules apply.") },
  kenner: { name: () => L("Kennervariante (Test!)", "Expert variant (test!)"), txt: () => L("Zwei Halbzeiten mit deinen bis zu 11 Ballern. Wer in der 1. Halbzeit gesperrt wird, fehlt schon in der 2. Skill-Moves und Taktiken gelten nur einmal im ganzen Match. Zu Beginn der 2. Halbzeit wählst du deine ersten 6 Karten selbst aus.", "Two halves with your up to 11 players. Anyone suspended in the first half already misses the second. Skill moves and tactics can be used only once in the whole match. At the start of the second half you choose your first 6 cards yourself.") }
};
const varianteVon = x => (x && x.variante === "kenner" ? "kenner" : "standard");
const variantenWahl = (x, act) => `<section class="panel variante"><h3>${L("Welches Match willst du spielen?", "Which match do you want to play?")}</h3><div class="varwahl">${Object.entries(VARIANTEN).map(([k, v]) => { const an = varianteVon(x) === k; return `<button data-act="${act}" data-n="${k}" class="${an ? "sel" : ""}" aria-pressed="${an}"><b>${an ? "● " : "○ "}${v.name()}</b><span>${v.txt()}</span></button>`; }).join("")}</div></section>`;
const kennerTxt = () => L("Kennervariante", "Expert variant");
const freiMax = () => FS.kaderMax();

// ---------------------------------------------------------------- Setup (freies Match)
function teamPanel(i) {
  const t = setup.teams[i], ki = i === 1, andere = setup.teams[1 - i].kader;
  const frei = self.DECK.baller.filter(b => !t.kader.includes(b.id) && !andere.includes(b.id));
  const optg = TYPEN.map(typ => `<optgroup label="${esc(TY(typ))}">${frei.filter(b => b.typ === typ).map(b => `<option value="${b.id}">${esc(kurzB(b))}${b.tw ? " " + L("TW", "GK") : ""}</option>`).join("")}</optgroup>`).join("");
  const kader = t.kader.map(id => B[id]).sort((a, b) => TYPEN.indexOf(b.typ) - TYPEN.indexOf(a.typ) || FM.feldwert(b) - FM.feldwert(a));
  return `<section class="panel">
    <div class="zeile" style="justify-content:space-between"><h2>${ki ? L("KI-Gegner", "AI opponent") : L("Dein Team", "Your team")}</h2>
      <input id="name${i}" data-feld="name" data-t="${i}" value="${esc(t.name)}" aria-label="${L("Teamname", "Team name")}" style="max-width:200px"></div>
    ${ki ? `<div class="feld"><span class="cond">${L("Stärke der KI", "AI strength")}</span><select id="staerke" data-feld="staerke">${Object.entries(STAERKE).map(([k, v]) => `<option value="${k}" ${setup.staerke === k ? "selected" : ""}>${v.name()}</option>`).join("")}</select></div>` : ""}
    <div class="feld"><span class="cond">${L("Saisonstand", "Season stage")}</span><div class="zeile">
      <select id="preset${i}" data-feld="preset" data-t="${i}">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}" ${t.preset === k ? "selected" : ""}>${p.name()}</option>`).join("")}</select>
      <button data-act="neuziehen" data-t="${i}">${L("Neu ziehen", "Redraw")}</button></div>
      <div class="mute klein-t">${L("Zieht Kader, Lizenz, Taktiken, Skills und Fitness passend zum Saisonstand neu. Danach kannst du alles ändern.", "Redraws squad, licence, tactics, skills and fitness to fit the season stage. You can change everything afterwards.")}</div></div>
    <div class="feld"><span class="cond">${L("Kader", "Squad")} (${t.kader.length}/${freiMax()})</span>
      <div class="kader">${kader.map(b => miniHTML(b, `<button class="klein" data-act="raus" data-t="${i}" data-id="${b.id}" aria-label="${esc(b.name)} ${L("entfernen", "remove")}">×</button>`)).join("")}</div>
      <div class="zeile" style="margin-top:8px"><select id="neu${i}" aria-label="${L("Baller aus dem Deck", "Player from the deck")}" style="flex:1">${optg}</select><button data-act="rein" data-t="${i}" ${t.kader.length >= freiMax() ? "disabled" : ""}>${L("Hinzufügen", "Add")}</button></div></div>
    <div class="feld"><span class="cond">${L("Lizenz", "Licence")}</span><div class="zeile">
      <select id="liz${i}" data-feld="lizenz" data-t="${i}">${[0, 1, 2, 3].map(k => `<option value="${k}" ${t.lizenz === k ? "selected" : ""}>${LIZ(k)}</option>`).join("")}</select>
      <select id="prof${i}" data-feld="profil" data-t="${i}" ${t.lizenz ? "" : "disabled"}>${FM.PROFILE.map((n, k) => `<option value="${k}" ${t.profil === k ? "selected" : ""}>${T.profil(n)}${t.lizenz ? " (" + AN.LIZENZ_BONI[t.lizenz - 1][k].join("-") + ")" : ""}</option>`).join("")}</select></div>
      <div class="mute klein-t">${L("Bonus auf Verteidigung-Mittelfeld-Angriff, einmal pro Duell. Taktiken pro Match:", "Bonus to defence-midfield-attack, once per duel. Tactics per match:")} ${AN.TAKTIK_LIMIT[t.lizenz]}.</div></div>
    <div class="feld"><span class="cond">${L("Taktikmodule", "Tactics")}</span>${Object.keys(TK).map(n => `<label class="cb"><input type="checkbox" id="tk${i}_${n.replace(/\W/g, "")}" data-act="taktik" data-t="${i}" data-n="${esc(n)}" ${t.taktiken.includes(n) ? "checked" : ""} ${TK[n].lizenz > t.lizenz ? "disabled" : ""}><span><b>${esc(TN(n))}</b> <span class="mute">(${abLizenz(n)})</span><br><span class="mute">${T.tkText(n)}</span></span></label>`).join("")}</div>
    <div class="feld"><span class="cond">${L("Skill-Moves", "Skill moves")}</span><div class="zaehler">${Object.keys(SK).map(n => `<span><b style="width:auto">${esc(SN(n))}</b> <span class="mute">${RO(SK[n].rolle)}: ${T.skText(n)}</span></span><span class="zeile"><button class="klein" data-act="sk-" data-t="${i}" data-n="${esc(n)}" aria-label="${L("weniger", "fewer")}">−</button><b>${t.skills[n] || 0}</b><button class="klein" data-act="sk+" data-t="${i}" data-n="${esc(n)}" aria-label="${L("mehr", "more")}">+</button></span>`).join("")}</div></div>
    <div class="feld"><span class="cond">${L("Fitness-Marker", "Fitness tokens")}</span><div class="zeile"><button class="klein" data-act="fit-" data-t="${i}">−</button><b style="font-size:20px;width:30px;text-align:center">${t.fitness}</b><button class="klein" data-act="fit+" data-t="${i}">+</button>
      <span class="mute klein-t">${L("Ein Marker lässt einen gerade gespielten Baller liegen", "One token keeps a player you just played on the pitch")} (−${AN.FITNESS_ABZUG}).</span></div></div>
  </section>`;
}
const abLizenz = n => TK[n].lizenz ? L("ab ", "from ") + "CBA"[TK[n].lizenz - 1] : L("lizenzfrei", "no licence needed");
function zeigeSetup() {
  const lauf = lesenLS("fm_match");
  app.innerHTML = `<div class="band"><div class="wrap">
    ${lauf ? `<div class="hinweis zeile" style="justify-content:space-between"><span>${L("Ein Match ist noch offen", "A match is still open")} (${esc(lauf.setup.teams[0].name)} – ${esc(lauf.setup.teams[1].name)}, ${L("Stand", "score")} ${lauf.state.tore.join(":")}).</span><button class="haupt" data-act="fortsetzen">${L("Match fortsetzen", "Resume match")}</button></div>` : ""}
    ${variantenWahl(setup, "variante")}
    <div class="zeile" style="justify-content:space-between;margin-bottom:14px"><h2>${L("Teams einstellen", "Set up teams")}</h2>
      <div class="zeile"><label for="heim" class="mute">${L("Heimrecht", "Home side")}</label><select id="heim" data-feld="heim"><option value="1" ${setup.ichHeim ? "selected" : ""}>${L("Du spielst Heim", "You play at home")}</option><option value="0" ${setup.ichHeim ? "" : "selected"}>${L("Die KI spielt Heim", "The AI plays at home")}</option></select>
      <button class="haupt" data-act="zurAufstellung">${L("Weiter zur Aufstellung", "Continue to line-up")}</button></div></div>
    <div class="grid2">${teamPanel(0)}${teamPanel(1)}</div>
    <p class="mute klein-t">${L("Heim gewinnt bei Gleichstand. Freies Match mit frei eingestellten Teams, ohne Saison.", "The home side wins ties. A free match with teams set up as you like, no season.")}</p>
  </div></div>`;
}

// ---------------------------------------------------------------- Aufstellung
function zeigeAufstellung() {
  const kader = aufstKader();
  if (!aufst) aufst = FM.kiAufstellung(kader, aufstMax()).map(b => b.id);
  const sort = kader.slice().sort((a, b) => (b.tw - a.tw) || FM.feldwert(b) - FM.feldwert(a));
  const fertig = aufstKtx && !ui.sAntwort;
  const planT = aufstKtx ? ichT() : teamsFuerMatch()[setup.ichHeim ? 0 : 1];
  app.innerHTML = `<div class="mlay"><div class="mlinks"><section class="panel oben">
    <div class="zeile" style="justify-content:space-between;margin-bottom:12px"><div style="flex:1 1 420px"><h2>${L("Aufstellung", "Line-up")}: ${aufst.length} ${L("von höchstens", "of at most")} ${aufstMax()}</h2>
      <div class="mute">${L("Tippe Baller an, um sie in den Spieltagskader zu nehmen oder herauszunehmen. Wer nicht dabei ist, spielt in diesem Match nicht mit.", "Tap players to put them in or take them out of the matchday squad. Anyone left out does not play in this match.")}${(aufstKtx ? varianteVon(sp) : varianteVon(setup)) === "kenner" ? ` <b>${L("Kennervariante: Diese Baller spielen beide Halbzeiten, außer jemand wird gesperrt.", "Expert variant: these players play both halves, unless someone is suspended.")}</b>` : ""}</div></div>
      ${aufstKtx ? `<div class="hinweis">${L("Gegner", "Opponent")}: <b>${esc(aufstKtx.gegner.name)}</b> · ${aufstKtx.heim ? L("du spielst Heim", "you play at home") : L("du spielst auswärts", "you play away")}${aufstKtx.gesperrt.length ? " · " + L("gesperrt", "suspended") + ": " + esc(aufstKtx.gesperrt.map(b => b.name).join(", ")) : ""}${aufstMax() < AN.HAND_MAX_BALLER ? `<br>${L(`Wegen Sperren aus dem letzten Match darfst du höchstens <b>${aufstMax()} Baller</b> aufstellen.`, `Because of suspensions from the last match you may field at most <b>${aufstMax()} players</b>.`)}` : ""}</div>` : ""}
      <div class="zeile">${aufstKtx ? "" : `<button data-act="zurSetup">${L("Zurück", "Back")}</button>`}<button data-act="vorschlag">${L("KI-Vorschlag", "AI suggestion")}</button><button class="haupt" data-act="${aufstKtx ? "s-anpfiff" : "anpfiff"}" ${aufst.length && !fertig ? "" : "disabled"}>${fertig ? L("Warte auf den Gegner …", "Waiting for your opponent …") : L("Anpfiff", "Kick-off")}</button></div></div>
    <div class="hand">${sort.map(b => karteHTML(b, null, { act: "aufst", sel: aufst.includes(b.id) })).join("")}</div>
  </section></div>${planHTML(planT, false)}</div>`;
}

// ---------------------------------------------------------------- Match
function teamsFuerMatch() {
  const [mein, ki] = setup.teams;
  const conv = t => ({ name: t.name, lizenz: t.lizenz, profil: t.profil, taktiken: t.taktiken.filter(n => TK[n].lizenz <= t.lizenz),
    skills: Object.keys(SK).flatMap(n => Array(t.skills[n] || 0).fill(n)), fitness: t.fitness, kader: t.kader.map(id => B[id]), gesperrt: [] });
  return setup.ichHeim ? [conv(mein), conv(ki)] : [conv(ki), conv(mein)];
}
function kiCfg() { return STAERKE[setup.staerke].cfg; }
function starteMatch() {
  ich = setup.ichHeim ? 0 : 1;
  const teams = teamsFuerMatch();
  const auf = [null, null]; auf[ich] = aufst.map(id => B[id]);
  const kiArr = [null, null]; kiArr[1 - ich] = kiCfg();
  m = new FM.Match(teams, new FM.RNG(rnd32()), auf, kiArr, varianteVon(setup));
  log = []; ui = { seite: "match", letztes: null, tipp: null, grund: null };
  kontext = { modus: "frei", kiLabel: setup.staerke }; fernSeiten = new Set();
  speichernMatch(); schleife();
}
function speichernMatch() {
  if (!m || kontext.modus !== "frei") return;
  if (m.vorbei()) { loeschenLS("fm_match"); return; }
  speichernLS("fm_match", { setup, ich, state: FM.speichern(m), log: ser(log) });
}
function fortsetzen() {
  const d = lesenLS("fm_match"); if (!d) return;
  setup = d.setup; ich = d.ich; log = (d.log || []).map(x => (typeof x === "string" ? x : deser(x)));
  const kiArr = [null, null]; kiArr[1 - ich] = kiCfg();
  m = FM.laden(d.state, kiArr);
  ui = { seite: "match", letztes: null, tipp: null, grund: null };
  kontext = { modus: "frei", kiLabel: setup.staerke }; fernSeiten = new Set();
  schleife();
}
const mNamen = () => m.teams.map(t => t.name);
const ort = (p, nm) => { nm = nm || mNamen(); return [L("Strafraum ", "Penalty area ") + nm[0], L("Zone ", "Zone ") + nm[0], L("Mittelkreis", "Centre circle"), L("Zone ", "Zone ") + nm[1], L("Strafraum ", "Penalty area ") + nm[1]][p]; };
function zugText(z, s, r) {
  if (!z || (!(z.baller || []).length && !z.liegen)) return L("nichts (keine Baller mehr)", "nothing (no players left)");
  const teile = (z.baller || []).map(b => `${b.name} (${b[r]})`);
  if (z.liegen) teile.push(`${z.liegen.name} ${L("liegend", "kept on")} (${z.liegen[r]}${z.eng ? ` ${L("ohne Abzug", "no reduction")}, ${TN(FM.ENG)}` : ` − ${L("Fitness", "fitness")}`})`);
  return teile.join(" + ") + (z.skill ? ` ${L("mit", "with")} ${SN(z.skill)}` : "");
}
// Text für den Spielverlauf. nm = Vereinsnamen [Heim, Gast]
function evText(ev, nm) {
  if (typeof ev === "string") return ev;
  nm = nm || mNamen();
  const N = s => nm[s];
  if (ev.hz) return L(`Halbzeit: ${ev.hz.join(":")}. Die Baller kommen zurück, Gesperrte fehlen. Jeder wählt seine ersten Karten.`, `Half-time: ${ev.hz.join(":")}. The players return, except those suspended. Each side chooses its first cards.`);
  if (ev.leer) return L(`Duell ${ev.nr}: Beide ohne Baller.`, `Duel ${ev.nr}: neither side has players.`);
  let t = `${L("Duell", "Duel")} ${ev.nr} (${ort(ev.pos0, nm)}): ${N(0)} ${zugText(ev.zuege[0], 0, ev.rollen[0])}`;
  t += ` ${L("gegen", "vs")} ${N(1)} ${zugText(ev.zuege[1], 1, ev.rollen[1])}.`;
  if (ev.werte) t += ` ${ev.werte[0]}:${ev.werte[1]}`;
  if (ev.wiederholung) return t + L(" Beide Wert 0: Das Duell wird wiederholt.", " Both 0: the duel is replayed.");
  if (ev.hz_aus) return t + L(" Wert 0 gegen keine Karten: Die 1. Halbzeit ist aus.", " 0 against no cards: the first half is over.");
  if (ev.abbruch) return t + L(" Wert 0 gegen keine Karten: Das Match ist aus.", " 0 against no cards: the match is over.");
  t += L(` – ${N(ev.sieger)} gewinnt.`, ` – ${N(ev.sieger)} wins.`);
  const ws = ev.weitschuss;
  if (ws && !ws.verloren) t += ws.tor ? L(` Weitschuss ${ws.schuss} gegen Torwart ${ws.tw}: Tor!`, ` Long shot ${ws.schuss} vs keeper ${ws.tw}: goal!`) : L(` Weitschuss ${ws.schuss} gegen Torwart ${ws.tw}: geblockt.`, ` Long shot ${ws.schuss} vs keeper ${ws.tw}: blocked.`);
  if (ev.toedlich) t += L(" Tödlicher Pass: Ball in den Strafraum.", " Killer pass: ball into the penalty area.");
  for (const x of (ev.taktiken || (ev.taktik ? [ev.taktik] : []))) t += ` ${L("Taktik", "Tactic")} ${N(x.s)}: ${TN(x.name)}.`;
  if (ev.abpraller) t += L(" Abpraller: Der Ball bleibt im Strafraum.", " Rebound: the ball stays in the penalty area.");
  if (ev.manndeckung) t += L(` Manndeckung: ${N(ev.manndeckung.s)} legt ${ev.manndeckung.eigen.name} ab, ${N(1 - ev.manndeckung.s)} verliert ${ev.manndeckung.geg.name}.`, ` Man marking: ${N(ev.manndeckung.s)} discards ${ev.manndeckung.eigen.name}, ${N(1 - ev.manndeckung.s)} loses ${ev.manndeckung.geg.name}.`);
  if (ev.abgeworfen) t += L(` ${N(ev.abgeworfen.s)} wirft ${ev.abgeworfen.b.name} ab.`, ` ${N(ev.abgeworfen.s)} discards ${ev.abgeworfen.b.name}.`);
  if (ev.zurueck) t += L(` ${ev.zurueck.b.name} zurück auf die Hand.`, ` ${ev.zurueck.b.name} back to the hand.`);
  for (const s of [0, 1]) if (ev.sperren && ev.sperren[s].length) t += ev.hz1 ? L(` Gesperrt für die 2. Halbzeit und das nächste Match: ${ev.sperren[s].map(b => b.name).join(", ")}.`, ` Suspended for the second half and the next match: ${ev.sperren[s].map(b => b.name).join(", ")}.`) : L(` Gesperrt fürs nächste Match: ${ev.sperren[s].map(b => b.name).join(", ")}.`, ` Suspended for the next match: ${ev.sperren[s].map(b => b.name).join(", ")}.`);
  if (ev.tore) t += ` ${L("Stand", "Score")} ${ev.tore.join(":")}, ${L("Ball", "ball")}: ${ort(ev.pos, nm)}.`;
  return t;
}

// Wer ist der Gegner? (KI oder Mitspieler)
const gegnerMensch = () => !!kontext.gegnerMensch;
const gegnerName = () => gegnerMensch() ? m.teams[1 - ich].name : L("KI", "AI");
const DerGegner = () => gegnerMensch() ? m.teams[1 - ich].name : L("Die KI", "The AI");
const Wer = s => s === ich ? L("Du", "You") : gegnerName();
// Verbform passend zu „Du“ / Name
const V = (s, duDe, erDe, duEn, erEn) => s === ich ? L(duDe, duEn) : L(erDe, erEn);

async function schleife() {
  const lokal = ich >= 0;
  while (!m.vorbei()) {
    const g = m.duellGen();
    ui.vorDuell = { tore: m.tore.slice() };
    let r = g.next();
    while (!r.done) {
      const req = r.value;
      let ans;
      if (req.s === ich) { NET.matchWarten(req); ans = await mensch(req); }
      else if (fernSeiten.has(req.s)) ans = await NET.matchFrage(req, lokal);
      else { NET.matchWarten(req); ans = await kiAntwort(req, lokal); }
      r = g.next(ans);
    }
    const ev = m.aktuell;
    ev.tore = ev.tore || m.tore.slice(); ev.pos = ev.pos === undefined ? m.pos : ev.pos;
    log.unshift(ev);
    if (m.halbzeit_offen()) log.unshift({ hz: m.tore.slice() });
    ui.letztes = ev; ui.phase = "ergebnis"; ui.tipp = null;
    speichernMatch();
    if (lokal) render(); else zeigeZuschauen();
    NET.matchErgebnis(m.vorbei());
    if (m.vorbei()) break;
    await Promise.all([lokal ? warteWeiter() : null, NET.matchWeiter()]);
  }
  ui.phase = "ende"; ui.tipp = null;
  const fertigP = kontext.modus === "saison" && lokal ? new Promise(res => { kontext.fertig = res; }) : null;
  if (lokal) render(); else zeigeZuschauen();
  if (kontext.modus === "saison") await Promise.all([fertigP, NET.matchWeiter()]);
}
function warteWeiter() { return new Promise(res => { ui.resolve = () => { ui.resolve = null; res(); }; }); }
function mensch(req) {
  return new Promise(res => {
    ui.req = req; ui.phase = req.art; ui.sel = { baller: [], liegen: null, skill: null, eng: false }; ui.fehler = ""; ui.tipp = null;
    ui.antwort = a => { ui.req = null; ui.antwort = null; res(a); };
    render();
  });
}
async function kiAntwort(req, lokal) {
  if (lokal) { ui.phase = "kidenkt"; ui.kiReq = req; render(); await sleep(req.art === "legen" ? 350 : 250); }
  const s = req.s, cfg = m.ki[s];
  let ans;
  if (req.art === "legen") {
    if (cfg) { const r = FM.vorausLegen(s, m, req.info, cfg); ans = r.zug; ui.grund = { art: "legen", stark: true, liste: r.liste, zug: ans }; }
    else { ans = FM.faustregel(s, m, req.info); ui.grund = { art: "legen", stark: false, schaetzung: FM.schaetzung(s, m, req.info), zug: ans, rolle: m.rolle(s) }; }
  } else if (req.art === "taktik") {
    if (cfg) { const r = FM.vorausTaktik(s, m, req.opts, req.gewonnen, req.ctx, cfg); ans = r.wahl; ui.grundTaktik = { liste: r.liste, wahl: ans }; }
    else { ans = FM.kiTaktik(s, m, req.opts, req.gewonnen, req.ctx); ui.grundTaktik = { liste: null, wahl: ans }; }
  } else if (req.art === "halbzeit" && cfg) ans = FM.vorausHalbzeit(s, m, cfg).wahl;
  else ans = FM.antwortFaust(m, req);
  return ans;
}

// ---------------------------------------------------------------- Tipp
function tippRechnen() {
  const req = ui.req; if (!req) return;
  ui.tipp = { laeuft: true }; render();
  setTimeout(() => {
    const k = m.kopie(new FM.RNG(rnd32()), [null, null]);
    if (req.art === "legen") {
      const r = FM.vorausLegen(ich, k, req.info, { rollouts: 40 }, true);
      ui.tipp = { art: "legen", liste: r.liste.slice().sort((a, b) => b.wert - a.wert).slice(0, 6) };
    } else if (req.art === "taktik") {
      const r = FM.vorausTaktik(ich, k, req.opts, req.gewonnen, req.ctx, { rollouts: 80 });
      ui.tipp = { art: "taktik", liste: r.liste.slice().sort((a, b) => b.wert - a.wert) };
    }
    render();
  }, 30);
}
function tippHTML() {
  const t = ui.tipp; if (!t) return "";
  if (t.laeuft) return `<div class="hinweis">${L("Die KI spielt deine Möglichkeiten ein paar Dutzend Mal im Kopf zu Ende …", "The AI plays out your options a few dozen times in its head …")}</div>`;
  const r = m.rolle(ich);
  const max = Math.max(...t.liste.map(x => x.wert), 0.01);
  const zeilen = t.liste.map((x, i) => `<tr><td>${i + 1}.</td><td>${esc(t.art === "legen" ? zugText(x.zug, ich, r) : (x.wahl ? TN(x.wahl) : L("Kein Modul", "No tactic")))}</td><td class="n">${x.wert.toFixed(2)}</td><td style="width:25%"><div class="balken" style="width:${Math.max(3, 100 * x.wert / max)}%"></div></td></tr>`).join("");
  return `<div class="tipp panel" style="margin-top:10px"><h3>${L("Tipp der KI", "AI tip")}</h3><p class="mute klein-t">${L("Erwartete Punkte aus diesem Match (3 Sieg, 1 Remis, 0 Niederlage, plus 0,1 je Tor Differenz), geschätzt aus Probeläufen ohne Blick in die Karten des Gegners.", "Expected points from this match (3 win, 1 draw, 0 loss, plus 0.1 per goal of difference), estimated from trial runs without looking at the opponent's cards.")}</p>
    <div class="scroll"><table>${zeilen}</table></div>${t.art === "legen" ? `<button class="klein" data-act="tippUebernehmen" style="margin-top:8px">${L("Besten Zug auswählen", "Select the best move")}</button>` : ""}</div>`;
}
function grundHTML() {
  const g = ui.grund; if (!g || !ui.letztes || gegnerMensch()) return "";
  const ki = 1 - ich;
  let inhalt;
  if (g.stark) {
    const l = g.liste.slice().sort((a, b) => (b.wert ?? 0) - (a.wert ?? 0)).slice(0, 5);
    inhalt = l[0].wert === null ? `<p>${L("Die KI hatte nur eine sinnvolle Möglichkeit.", "The AI had only one sensible option.")}</p>` :
      `<p>${L(`Die KI hat ${g.liste.length} Möglichkeiten je ${m.ki[ki].rollouts}-mal durchgespielt und die mit den meisten erwarteten Punkten genommen:`, `The AI played out ${g.liste.length} options ${m.ki[ki].rollouts} times each and took the one with the most expected points:`)}</p><div class="scroll"><table>${l.map(x => `<tr><td>${esc(zugText(x.zug, ki, ui.letztes.rollen[ki]))}</td><td class="n">${x.wert.toFixed(2)}</td></tr>`).join("")}</table></div>`;
  } else {
    inhalt = g.schaetzung === null ? `<p>${L("Du hattest keine Baller mehr, also hat die KI ihren billigsten Baller gespielt.", "You had no players left, so the AI played its cheapest player.")}</p>` :
      `<p>${L(`Die KI hat deinen Wert in diesem Duell auf etwa ${g.schaetzung.toFixed(1)} geschätzt (aus deinen noch nicht gespielten Ballern).`, `The AI estimated your value in this duel at about ${g.schaetzung.toFixed(1)} (from your players not yet played).`)} ${g.rolle === "T" || g.rolle === "S" ? L("Im Strafraum spielt sie immer das Stärkste.", "In the penalty area it always plays its strongest.") : L("Sie nimmt den billigsten Zug, der das knapp übertrifft. Reicht keiner, opfert sie einen schwachen Baller, außer in den Zonen, wo sie bei knappen Duellen ihr Bestes bringt.", "It takes the cheapest move that just beats that. If none does, it sacrifices a weak player, except in the zones, where it brings its best in close duels.")}</p>`;
  }
  let tk = "";
  if (ui.grundTaktik && ui.letztes.taktik && ui.letztes.taktik.s === ki) {
    const l = ui.grundTaktik.liste;
    tk = l ? `<p>${L("Taktik", "Tactic")}: ${l.map(x => `${esc(x.wahl ? TN(x.wahl) : L("kein Modul", "no tactic"))} ${x.wert.toFixed(2)}`).join(" · ")}</p>` : "";
  }
  return `<details class="tipp"><summary>${L("Warum hat die KI so gespielt?", "Why did the AI play that?")}</summary>${inhalt}${tk}</details>`;
}

// ---------------------------------------------------------------- Match-HTML
let ballPos = null;
function brettHTML(pos, teams, seite) {   // teams = beide Vereine (für die Bonus-Schienen) oder null; seite = eigene Seite
  const neu = ballPos !== pos; ballPos = pos;
  const z = [0, 1, 2, 3, 4].map(p => `<div class="zone ${p === 0 ? "box l" : p === 4 ? "box r" : p === 2 ? "mitte" : ""} ${p === pos ? "aktiv" : ""}">${p === pos ? `<span class="ball ${neu ? "neu" : ""}" role="img" aria-label="${L("Ball", "Ball")}: ${esc(ort(p, teams ? teams.map(t => t.name) : ["", ""]))}"></span>` : ""}</div>`).join("");
  const reihe = s => teams ? `<div class="eck">${wappen(teams[s].name, "k")}</div>${GR.schiene(teams[s], s, pos)}<div class="eck"></div>` : "";
  return `<div class="brett">${reihe(1 - seite)}<div class="rand links"><span>${L("HEIM", "HOME")}</span></div><div class="platz">${z}</div><div class="rand rechts"><span>${L("GAST", "AWAY")}</span></div>${reihe(seite)}</div>`;
}
function scoreHTML(namen, tore, info) {
  const tn = s => `<div class="tn ${s ? "r" : ""}"><span class="wbox">${wappen(namen[s])}</span><span>${esc(namen[s])}<small>${info[s]}</small></span></div>`;
  return `<div class="score">${tn(0)}<div class="tafel" aria-label="${L("Spielstand", "Score")}">${tore[0]}:${tore[1]}</div>${tn(1)}</div>`;
}
function platzHTML() {
  const Tm = s => m.teams[s];
  const info = s => `${s ? L("Gast", "Away") : L("Heim", "Home")} · ${s === ich ? L("Du", "You") : gegnerMensch() ? L("Mitspieler", "Friend") : L("KI", "AI")} · ${L("Hand", "Hand")} ${m.hand_b[s].length} · ${L("Stapel", "Deck")} ${m.stapel[s].length} · ${L("Fitness", "Fitness")} ${m.fit[s]} · ${L("Taktik", "Tactics")} ${m.taktik_genutzt[s].length}/${AN.TAKTIK_LIMIT[Tm(s).lizenz]}`;
  return `<div class="stadion oben">${scoreHTML(mNamen(), m.tore, [info(0), info(1)])}${brettHTML(m.pos, m.teams, ich)}
    <div class="statusleiste">${m.halbzeiten === 2 ? `<span><b>${halbTxt(m.halb)}</b></span>` : ""}<span>${L("Duell", "Duel")} <b>${m.duelle}</b></span><span>${L("Ball", "Ball")}: <b>${esc(ort(m.pos))}</b></span><span>${L("Untere Schiene", "Lower rail")}: <b>${L("du", "you")}</b></span><span>${L("Heim gewinnt bei Gleichstand", "Home wins ties")}</span>${gegnerMensch() ? "" : `<span>${L("KI", "AI")}: <b>${esc(staerkeTxt(kontext.kiLabel))}</b></span>`}</div>
  </div>`;
}
const halbTxt = h => h === 2 ? L("2. Halbzeit", "Second half") : L("1. Halbzeit", "First half");
// Dein Matchplan: eigene Taktiken, Skill-Moves und Fitness, am Spieltag immer sichtbar
let planLang = null;   // null = automatisch: ausführlich, solange alles auf den Bildschirm passt
function planHTML(t, live) {
  const lang = planLang === null ? innerWidth > 1080 && t.taktiken.length + new Set(t.skills).size <= 5 : planLang;
  const lim = AN.TAKTIK_LIMIT[t.lizenz], weg = live ? m.taktik_genutzt[ich] : [], rest = lim - weg.length;
  const ph = live ? ui.phase : "", req = live ? ui.req : null, rp = live ? FM.rel(ich, m.pos) : 0;
  const passt = n => {
    const d = TK[n]; if (ph !== "legen" || rest <= 0 || weg.includes(n)) return "";
    if (d.effekt === "eng") return m.eng_moeglich(ich) ? `<b style="color:var(--blau)">● ${ui.sel.eng ? L("gewählt", "selected") : L("jetzt möglich", "possible now")}</b>` : "";
    if ((d.ort === "eig_strafraum" && rp !== 0) || (d.ort === "eig_zone" && rp !== 1) || (d.ort === "mitte" && rp !== 2) || (d.ort === "nicht_strafraum" && (rp === 0 || rp === 4))) return "";
    return `<b style="color:var(--blau)">● ${d.wann === "sieg" ? L("hier möglich bei Sieg", "possible here if you win") : d.wann === "niederlage" ? L("hier möglich bei Niederlage", "possible here if you lose") : L("hier möglich", "possible here")}</b>`;
  };
  const engDa = n => TK[n].effekt === "eng" && ph === "legen" && !!ui.antwort && m.eng_moeglich(ich);
  const wahl = n => ph === "taktik" && req && ui.antwort && req.opts.includes(n);
  const tks = Object.keys(TK).filter(n => t.taktiken.includes(n)).sort((a, b) => weg.includes(a) - weg.includes(b) || wahl(b) - wahl(a) || !!passt(b) - !!passt(a));
  const chips = tks.map(n => GR.chip(n, { knapp: !lang, titel: T.tkText(n), weg: weg.includes(n), jetzt: wahl(n) || engDa(n), act: wahl(n) ? "tkwahl" : engDa(n) ? "eng" : "", aus: live && !weg.includes(n) && (rest <= 0 || TK[n].lizenz > t.lizenz), fuss: wahl(n) ? `<b style="color:var(--blau)">${L("Jetzt spielen", "Play now")}</b>` : passt(n) })).join("");
  const da = live ? m.hand_s[ich] : t.skills, sk = ph === "legen" && req ? m.skills_moeglich(ich) : [];
  const gespielt = t.skills.slice(); for (const x of da) { const i = gespielt.indexOf(x); if (i >= 0) gespielt.splice(i, 1); }
  const skills = gruppiert(da).sort((a, b) => sk.includes(b[0]) - sk.includes(a[0])).map(([n, k]) => GR.skillzeile(n, { knapp: !lang, n: k, jetzt: sk.includes(n), act: sk.includes(n) ? "skill" : "", sel: !!req && ph === "legen" && ui.sel.skill === n })).join("")
    + (live ? gruppiert(gespielt).map(([n, k]) => GR.skillzeile(n, { knapp: !lang, n: k, weg: true })).join("") : "");
  const fit = live ? m.fit[ich] : t.fitness;
  const leer = txt => `<div class="platzhalter" style="grid-column:1/-1">${txt}</div>`;
  return `<aside class="mrechts" aria-label="${L("Dein Matchplan", "Your match plan")}"><div class="kopfband" style="background:${vFarbe(t.name)}"><span class="wbox">${wappen(t.name)}</span><span>${L("Dein Matchplan", "Your match plan")}<small>${LIZ(t.lizenz)}${t.lizenz ? " " + T.profil(FM.PROFILE[t.profil]) : ""}</small></span><button class="klein" data-act="planart" data-n="${lang ? 0 : 1}">${lang ? L("Kompakt", "Compact") : L("Mit Text", "Full text")}</button></div>
    <div class="blk"><h4>${L("Taktik-Module", "Tactics")}<small>${L("noch", "left:")} ${rest} ${L("von", "of")} ${lim} <span class="punkte">${"<i></i>".repeat(Math.max(0, rest))}${'<i class="x"></i>'.repeat(lim - Math.max(0, rest))}</span></small></h4><div class="duo">${chips || leer(L("Du besitzt kein Taktik-Modul.", "You own no tactics."))}</div></div>
    <div class="blk"><h4>Skill-Moves<small>${da.length} ${L("auf der Hand", "in hand")}</small></h4><div class="duo">${skills || leer(L("Du hast keinen Skill-Move.", "You have no skill moves."))}</div></div>
    <div class="blk"><h4>${L("Fitness", "Fitness")}<small>${GR.fitness(fit, live ? t.fitness : 0)} ${fit}</small></h4><span class="mute klein-t">${L("1 Marker: Ein Baller aus dem letzten Duell bleibt liegen", "1 token: a player from the last duel stays on")} (−${AN.FITNESS_ABZUG}).</span></div>
  </aside>`;
}
function ankuendigung(req) {
  const rk = req.info ? GR.ruecken(req.info.anzahl) : "";
  if (req.zuerst) return L("Du nennst zuerst, wie viele Karten du legst.", "You announce first how many cards you play.");
  const i = req.info;
  return L(`${esc(DerGegner())} hat zuerst gelegt: ${rk}<b>${i.anzahl} Karte${i.anzahl === 1 ? "" : "n"}</b> aus der Hand${i.liegen ? " und <b>einen liegenden Baller</b> (Fitness)" : ""}${i.eng ? `, mit <b>${TN(FM.ENG)}</b>: kein Abzug` : ""}.`,
    `${esc(DerGegner())} played first: ${rk}<b>${i.anzahl} card${i.anzahl === 1 ? "" : "s"}</b> from the hand${i.liegen ? " and <b>one player kept on</b> (fitness)" : ""}${i.eng ? `, with <b>${TN(FM.ENG)}</b>: no reduction` : ""}.`);
}
function legenHTML() {
  const req = ui.req, s = ich, r = m.rolle(s), t = m.teams[s];
  const bon = FM.bonus(t, r), sel = ui.sel;
  const engGeht = m.eng_moeglich(s), lk = m.liegen_kandidaten(s, engGeht), sk = m.skills_moeglich(s);
  const z = selZug();
  const n = FM.zugN(z);
  const klaert = !!(z.skill && SK[z.skill].linie), klFehlt = klaert && !z.linie;
  const wert = n ? m._wert(s, z, r) + (z.linie ? z.linie.V : 0) : 0;
  const einzeln = m.erstes || r === "T" || r === "S";
  const hand = m.hand_b[s].map(b => karteHTML(b, r, { act: "wahl", sel: sel.baller.includes(b.id) })).join("");
  const liegen = lk.length ? box(L("Liegen lassen", "Keep on the pitch"), `${L("1 Fitness-Marker, noch", "1 fitness token, left:")} ${m.fit[s]}`, `${engGeht ? `<div class="zeile" style="margin-bottom:8px"><button data-act="eng" class="${sel.eng ? "sel haupt" : ""}" aria-pressed="${!!sel.eng}">${sel.eng ? "✓ " : ""}${TN(FM.ENG)}</button><span class="mute klein-t">${L("Taktik-Modul: Der liegende Baller verliert in diesem Duell nichts. Der Gegner erfährt es bei der Ansage.", "Tactic: the player kept on loses nothing in this duel. Your opponent is told when you announce.")}</span></div>` : ""}<div class="hand">${lk.map(b => karteHTML(b, r, { act: "liegen", sel: sel.liegen === b.id, abzug: m.abzug(s, b, sel.eng), zusatz: L("liegt", "kept on") })).join("")}</div>`) : (m.kein_liegen && m.fit[s] > 0 && m.letzte[s].length ? box(L("Liegen lassen", "Keep on the pitch"), L("nicht erlaubt", "not allowed"), `<span class="mute">${L("Im letzten Duell wurde ein Feld überbrückt. Darum darf diesmal kein Baller liegen bleiben.", "A field was skipped in the last duel, so no player may be kept on this time.")}</span>`, "aus") : "");
  const skills = sk.length ? box(L("Skill-Move dazulegen", "Add a skill move"), L("nur mit genau einem Baller", "only with exactly one player"), `<div class="hand">${sk.map(x => GR.skillkarte(x, { act: "skill", sel: sel.skill === x, n: m.hand_s[s].filter(y => y === x).length })).join("")}</div>`, "skill") : "";
  const klaerer = klaert && m.letzte[s].length > 1 ? box(L("Wer klärt auf der Linie?", "Who clears off the line?"), L("Baller aus dem verlorenen Duell, zählt mit seiner vollen Verteidigung. Misslingt es, ist er gesperrt.", "Player from the lost duel, counts their full defence. If it fails, they are suspended."), `<div class="hand">${m.letzte[s].map(b => karteHTML(b, "V", { act: "linie", sel: z.linie === b })).join("")}</div>`, "skill") : "";
  const vorschau = klFehlt ? `<b>${L("Wähle oben, wer auf der Linie klärt.", "Choose above who clears off the line.")}</b>` : n ? `${L("Dein Wert", "Your value")}: <b>${Math.max(0, wert)}</b>${z.skill === "Weitschuss" ? L(" (bei Sieg Weitschuss)", " (long shot if you win)") : ""}${wert <= 0 ? L(" (mit 0 gewinnst du nicht)", " (you cannot win with 0)") : ""}${bon ? ` (${L("inkl. Lizenzbonus", "incl. licence bonus")} +${bon})` : ""}${z.skill && SK[z.skill].wuerfel ? ` + ${SK[z.skill].wuerfel} ${plural(SK[z.skill].wuerfel, "Würfel", "Würfel", "die", "dice")}` : ""}${z.linie ? `<br>${L("Linienklärung", "Goal-line clearance")}: <b>${esc(z.linie.name)}</b> ${L("klärt mit V", "clears with D")} <b>+${z.linie.V}</b>` : ""}` : L("Noch nichts gewählt.", "Nothing selected yet.");
  return `<div class="aufgabe">${L("Du spielst", "You play")} ${RO(r)}${bon ? ` · ${L("Lizenzbonus", "licence bonus")} +${bon}` : ""}</div>
    <div class="hinweis">${ankuendigung(req)} ${einzeln ? L("Hier darf nur <b>ein</b> Baller gelegt werden.", "Only <b>one</b> player may be played here.") : L("Du darfst höchstens <b>2 Karten</b> legen: 2 Baller oder 1 Baller und 1 Skill-Move. Ein liegender Baller zählt mit.", "You may play at most <b>2 cards</b>: 2 players or 1 player and 1 skill move. A player kept on counts too.")}</div>
    ${klaerer}${box(L("Deine Hand", "Your hand"), einzeln ? L("genau ein Baller", "exactly one player") : L("ein oder zwei Baller", "one or two players"), `<div class="hand">${hand || `<span class="mute">${L("Keine Baller auf der Hand.", "No players in your hand.")}</span>`}</div>`, "hand-b")}
    ${liegen}${skills}
    <div class="fehler" role="status">${esc(ui.fehler || "")}</div>${tippHTML()}
    <div class="legeleiste"><span>${vorschau}</span>
      <span class="zeile"><button data-act="tipp">${L("Tipp", "Tip")}</button><button class="haupt" data-act="legen" ${(n || !m.hat_baller(s)) && !klFehlt ? "" : "disabled"}>${L("Legen", "Play")}</button></span></div>`;
}
function selZug() {
  const s = ui.sel;
  const z = { baller: s.baller.map(id => B[id]).filter(b => m.hand_b[ich].includes(b)), liegen: s.liegen === null ? null : B[s.liegen], skill: s.skill, eng: !!s.eng && s.liegen !== null };
  if (s.skill && SK[s.skill].linie) { const l = m.letzte[ich]; z.linie = l.length === 1 ? l[0] : l.find(b => b.id === s.linie) || null; }
  return z;
}
function zugFehler(z) {
  const s = ich, n = FM.zugN(z), rp = FM.rel(s, m.pos);
  if (!n) return m.hat_baller(s) ? L("Wähle mindestens einen Baller.", "Choose at least one player.") : "";
  if ((m.erstes || rp === 0 || rp === 4) && n !== 1) return m.erstes ? L("Beim Anstoß legt jeder genau einen Baller.", "At kick-off each side plays exactly one player.") : L("Im Strafraum wird genau ein Baller gelegt.", "In the penalty area exactly one player is played.");
  if (z.skill && n !== 1) return L("Ein Skill-Move geht nur mit genau einem Baller.", "A skill move only works with exactly one player.");
  if (z.skill && SK[z.skill].linie && !z.linie) return L("Wähle, wer auf der Linie klärt.", "Choose who clears off the line.");
  if (n + (z.skill ? 1 : 0) > 2) return L("Höchstens 2 Karten pro Duell (ein liegender Baller zählt mit).", "At most 2 cards per duel (a player kept on counts too).");
  if (z.liegen && !z.eng && !m.liegen_kandidaten(s).includes(z.liegen)) return L(`Mit dem Abzug bleibt kein Wert über 0. Das geht nur mit „${TN(FM.ENG)}“.`, `The reduction leaves no value above 0. This only works with “${TN(FM.ENG)}”.`);
  if (!m.zug_ok(s, z)) return L("Dieser Zug ist nicht erlaubt.", "This move is not allowed.");
  return "";
}
function ergebnisHTML() {
  const ev = ui.letztes; if (!ev) return "";
  if (ev.leer) return `<div class="erg">${L(`Duell ${ev.nr}: Beide hatten keine Baller mehr.`, `Duel ${ev.nr}: neither side had players left.`)}</div>`;
  const seite = s => {
    const z = ev.zuege[s], r = ev.rollen[s];
    const bon = FM.bonus(m.teams[s], r);
    const wf = ev.wuerfel ? ev.wuerfel[s] : [];
    const karten = [...(z.baller || []).map(b => karteHTML(b, r)), ...(z.liegen ? [karteHTML(z.liegen, null, { zusatz: L("liegt", "kept on") })] : []), ...(z.skill ? [GR.skillkarte(z.skill)] : [])].join("");
    return `<div class="${s ? "r" : ""}"><div class="cond" style="font-size:18px">${esc(Wer(s))} · ${RO(r)}</div><div class="gelegt">${karten}</div><div class="klein-t" style="margin-top:6px">${esc(zugText(z, s, r))}${bon && FM.zugN(z) ? ` · ${L("Bonus", "bonus")} +${bon}` : ""}</div>
      ${wf.length ? `<div>${L("Würfel", "Dice")} ${wf.map(w => `<span class="wurf">${w}</span>`).join("")}</div>` : ""}${ev.linie && ev.linie.s === s ? `<div class="klein-t">${SN("Linienklärung")}: +${ev.linie.wert !== undefined ? ev.linie.wert : ev.linie.b.V} (${esc(ev.linie.b.name)}, ${L("Verteidigung", "defence")})</div>` : ""}</div>`;
  };
  const w = ev.werte || ["–", "–"];
  const vor = ui.vorDuell || { tore: [0, 0] };
  const tor = ev.tore && ev.tore[0] + ev.tore[1] > vor.tore[0] + vor.tore[1];
  const W = s => esc(Wer(s));
  let txt = ev.wiederholung ? L("Beide haben den Wert 0. Mit 0 gewinnt niemand: Das Duell wird mit neuen Karten wiederholt.", "Both have value 0. Nobody wins with 0: the duel is replayed with new cards.") :
    ev.hz_aus ? L("Mit Wert 0 gewinnt niemand, und einer hat keine Karten mehr: Die 1. Halbzeit ist aus.", "Nobody wins with 0, and one side has no cards left: the first half is over.") :
    ev.abbruch ? L("Mit Wert 0 gewinnt niemand, und einer hat keine Karten mehr: Das Match ist aus.", "Nobody wins with 0, and one side has no cards left: the match is over.") :
    ev.kampflos ? `${Wer(ev.sieger)} ${V(ev.sieger, "gewinnst kampflos", "gewinnt kampflos", "win without a fight", "wins without a fight")}.` : `${Wer(ev.sieger)} ${V(ev.sieger, "gewinnst das Duell", "gewinnt das Duell", "win the duel", "wins the duel")}.`;
  const wsx = ev.weitschuss;
  if (wsx && wsx.verloren) txt += L(" Der Weitschuss ist verbraucht.", " The long shot is used up.");
  else if (wsx) txt += L(` Weitschuss: Torschuss ${wsx.schuetze.S}${wsx.abz ? " − " + wsx.abz : ""} − Würfel ${wsx.wurf} = ${wsx.schuss} gegen Torwartwert ${wsx.tw}. ${wsx.tor ? "Tor!" : "Geblockt, neues Duell in der Zone."}`,
    ` Long shot: shooting ${wsx.schuetze.S}${wsx.abz ? " − " + wsx.abz : ""} − die ${wsx.wurf} = ${wsx.schuss} vs goalkeeping ${wsx.tw}. ${wsx.tor ? "Goal!" : "Blocked, new duel in the zone."}`);
  if (ev.toedlich) txt += L(" Tödlicher Pass: Ball direkt in den Strafraum, keine Taktik.", " Killer pass: ball straight into the penalty area, no tactics.");
  if (ev.abpraller) txt += L(" Spekulieren auf Abpraller: Der Ball bleibt im Strafraum, gleich folgt das nächste Duell.", " Gamble on the rebound: the ball stays in the penalty area, the next duel follows at once.");
  for (const x of (ev.taktiken || (ev.taktik ? [ev.taktik] : []))) txt += ` ${Wer(x.s)} ${V(x.s, "spielst", "spielt", "play", "plays")} ${TN(x.name)}.`;
  if (ev.manndeckung) { const md = ev.manndeckung; txt += L(` Manndeckung: ${Wer(md.s)} ${V(md.s, "legst", "legt", "", "")} ${md.eigen.name} ab und ${V(md.s, "ziehst", "zieht", "", "")} ${md.geg.name} aus der Hand von ${Wer(1 - md.s) === "Du" ? "dir" : Wer(1 - md.s)}. Beide sind aus dem Spiel.`, ` Man marking: ${Wer(md.s)} ${V(md.s, "", "", "discard", "discards")} ${md.eigen.name} and ${V(md.s, "", "", "draw", "draws")} ${md.geg.name} from ${md.s === ich ? gegnerName() + "'s" : "your"} hand. Both are out of the game.`); }
  if (ev.abgeworfen) txt += ` ${Wer(ev.abgeworfen.s)} ${V(ev.abgeworfen.s, "wirfst", "wirft", "discard", "discards")} ${ev.abgeworfen.b.name}${L(" ab", "")}.`;
  if (ev.zurueck) txt += L(` ${ev.zurueck.b.name} geht zurück auf die Hand.`, ` ${ev.zurueck.b.name} goes back to the hand.`);
  for (const s of [0, 1]) if (ev.sperren && ev.sperren[s].length) txt += L(` ${Wer(s)}: ${ev.sperren[s].map(b => b.name).join(", ")} ${ev.hz1 ? "für die 2. Halbzeit und das nächste Match" : "fürs nächste Match"} gesperrt.`, ` ${Wer(s)}: ${ev.sperren[s].map(b => b.name).join(", ")} suspended for ${ev.hz1 ? "the second half and the next match" : "the next match"}.`);
  if (ev.pos !== undefined) txt += ` ${L("Ball jetzt", "Ball now")}: ${ort(ev.pos)}.`;
  void W;
  return `<div class="erg"><div class="mute klein-t">${L("Duell", "Duel")} ${ev.nr} · ${esc(ort(ev.pos0))}</div>
    <div class="seiten">${seite(0)}<div class="zahl"><span class="${ev.sieger === 0 ? "win" : ""}">${w[0]}</span><span class="${ev.sieger === 1 ? "win" : ""}">${w[1]}</span></div>${seite(1)}</div>
    ${tor && ev.tore ? `<div class="torflash">${L("TOR!", "GOAL!")} ${ev.tore[0]}:${ev.tore[1]}</div>` : ""}<p style="margin:8px 0 4px">${esc(txt)}</p>${ev.taktik !== undefined || ui.phase !== "taktik" ? grundHTML() : ""}</div>`;
}
function taktikHTML() {
  const req = ui.req;
  return `<div class="aufgabe">${req.gewonnen ? L("Gewonnen! Taktik spielen?", "Won! Play a tactic?") : L("Verloren. Mit einer Taktik reagieren?", "Lost. Respond with a tactic?")}</div>
    <div class="chipfeld">${req.opts.map(n => GR.chip(n, { act: "tkwahl", jetzt: true })).join("")}</div>
    <div class="mute klein-t" style="margin-top:8px">${L("Noch", "Tactics left in this match:")} ${AN.TAKTIK_LIMIT[m.teams[ich].lizenz] - m.taktik_genutzt[ich].length}${L(" Taktik(en) in diesem Match.", ".")}</div>
    <div class="zeile" style="margin-top:8px"><button data-act="tkwahl" data-n="">${L("Keine Taktik spielen", "Play no tactic")}</button><button data-act="tipp">${L("Tipp", "Tip")}</button></div>${tippHTML()}`;
}
function auswahlHTML(art) {
  const liste = art === "abwerfen" ? m.hand_b[ich] : m.letzte[ich];
  const md = ui.req && ui.req.grund === "manndeckung";
  return `<div class="aufgabe">${art === "zurueck" ? L("Welcher gespielte Baller kommt zurück auf deine Hand?", "Which player you just played returns to your hand?") : md ? L(`Manndeckung: Wähle einen eigenen Baller zum Ablegen. Danach wird verdeckt einer aus der Hand von ${esc(gegnerMensch() ? gegnerName() : "der KI")} gezogen und ebenfalls abgelegt.`, `Man marking: choose one of your players to discard. Then one is drawn face down from ${esc(gegnerMensch() ? gegnerName() + "'s" : "the AI's")} hand and discarded too.`)
    : art === "abwerfen" ? L(`Raumdeckung von ${esc(gegnerMensch() ? gegnerName() : "der KI")}: Wähle einen Baller zum Abwerfen.`, `Zonal marking by ${esc(gegnerMensch() ? gegnerName() : "the AI")}: choose a player to discard.`) : ""}</div>
    <div class="hand">${liste.map(b => karteHTML(b, null, { act: art })).join("")}</div>`;
}
// Kennervariante: die Startkarten für die 2. Halbzeit aussuchen (art "halbzeit")
const hzWahl = () => ui.sel.baller.map(id => B[id]);
const hzListe = () => m.elf[ich];
const hzSoll = () => ui.req.anzahl;
const hzOk = () => m.halbzeit_ok(ich, hzWahl());
function hzSperrenHTML() {
  return [ich, 1 - ich].filter(s => m.neue_sperren[s].length).map(s => {
    const l = m.neue_sperren[s], namen = esc(l.map(i => B[i].name).join(", ")), max = m.hz_pool(s).length;
    return `<div class="hinweis"><b>${L("Gesperrt", "Suspended")} (${s === ich ? L("dein Verein", "your club") : esc(m.teams[s].name)}): ${namen}.</b> ${s === ich ? L(`Du spielst die 2. Halbzeit mit ${max} Ballern. Auch im nächsten Match ${l.length === 1 ? "fehlt er" : "fehlen sie"}.`, `You play the second half with ${max} players. ${l.length === 1 ? "He is" : "They are"} also out for the next match.`) : L(`Der Gegner spielt mit ${max} Ballern weiter.`, `Your opponent continues with ${max} players.`)}</div>`;
  }).join("");
}
function halbzeitHTML() {
  const n = hzSoll(), sel = ui.sel.baller;
  const liste = hzListe().slice().sort((a, b) => (b.tw - a.tw) || FM.feldwert(b) - FM.feldwert(a));
  return `<div class="torflash">${L("Halbzeit", "Half-time")} ${m.tore[0]}:${m.tore[1]}</div>
    <div class="aufgabe" style="margin-top:12px">${L(`Wähle deine ersten ${n} Karten für die 2. Halbzeit`, `Choose your first ${n} cards for the second half`)}</div>
    ${hzSperrenHTML()}
    <div class="hinweis">${L("Deine Baller sind wieder dabei, außer den gesperrten. Wen du hier nicht wählst, der kommt gemischt auf den Nachziehstapel und wie gewohnt auf die Hand, sobald du nur noch höchstens 1 Baller hast. Benutzte Skill-Moves, Taktiken und Fitness-Marker kommen nicht zurück. Es geht am Mittelkreis weiter, mit genau einem Baller je Seite, Gast sagt zuerst an.", "Your players are available again, except those suspended. Anyone you do not choose here is shuffled into the draw pile and comes to your hand as usual once you have at most 1 player left. Used skill moves, tactics and fitness tokens do not return. Play resumes in the centre circle with exactly one player per side; the away side announces first.")}</div>
    ${box(L("Deine Baller", "Your players"), `${sel.length} ${L("von", "of")} ${n} ${L("gewählt", "chosen")}`, `<div class="hand">${liste.map(b => karteHTML(b, null, { act: "hzwahl", sel: sel.includes(b.id) })).join("")}</div>`, "hand-b")}
    <div class="legeleiste"><span>${sel.length < n ? L(`Noch ${n - sel.length} wählen.`, `Choose ${n - sel.length} more.`) : L("Bereit für die 2. Halbzeit.", "Ready for the second half.")}</span>
      <span class="zeile"><button data-act="hzvorschlag">${L("KI-Vorschlag", "AI suggestion")}</button><button class="haupt" data-act="hzfertig" ${hzOk() ? "" : "disabled"}>${L("2. Halbzeit anpfeifen", "Start second half")}</button></span></div>`;
}
function seitenHTML() {
  const ki = 1 - ich, tk = m.teams[ki];
  const pool = m.gegner_pool(ich).slice().sort((a, b) => FM.feldwert(b) - FM.feldwert(a));
  const meinPool = m.stapel[ich].map(x => x[1]);
  return `<div class="grid2"><section class="panel"><h3>${L("Gegner (öffentlich)", "Opponent (public)")}</h3>
    <p class="klein-t">${LIZ(tk.lizenz)}${tk.lizenz ? " " + T.profil(FM.PROFILE[tk.profil]) + " (" + AN.LIZENZ_BONI[tk.lizenz - 1][tk.profil].join("-") + ")" : ""} · ${L("Fitness", "Fitness")} ${m.fit[ki]}<br>
    ${L("Taktiken", "Tactics")}: ${tk.taktiken.length ? tk.taktiken.map(n => esc(TN(n)) + (m.taktik_genutzt[ki].includes(n) ? L(" (gespielt)", " (played)") : "")).join(", ") : L("keine", "none")}<br>
    ${L("Skills", "Skills")}: ${m.hand_s[ki].length ? esc(m.hand_s[ki].map(SN).join(", ")) : L("keine", "none")}</p>
    <details><summary>${L("Noch nicht gespielte Baller des Gegners", "Opponent's players not yet played")} (${pool.length})</summary><div class="klein-t">${pool.map(b => esc(kurzB(b)) + (b.tw ? " " + L("TW", "GK") : "")).join("<br>")}</div></details>
    <details><summary>${L("Dein Nachziehstapel", "Your draw pile")} (${meinPool.length})</summary><div class="klein-t">${meinPool.map(b => esc(kurzB(b))).join("<br>")}</div></details>
    </section><section class="panel"><h3>${L("Spielverlauf", "Match log")}</h3><div class="log">${log.map(l => `<div>${esc(evText(l))}</div>`).join("") || `<div class="mute">${L("Noch kein Duell.", "No duel yet.")}</div>`}</div></section></div>`;
}
function zeigeMatch() {
  let haupt = "";
  const ph = ui.phase;
  if (ph === "legen") haupt = legenHTML();
  else if (ph === "taktik") haupt = ergebnisVorTaktik() + taktikHTML();
  else if (ph === "abwerfen" || ph === "zurueck") haupt = auswahlHTML(ph);
  else if (ph === "halbzeit") haupt = halbzeitHTML();
  else if (ph === "kidenkt") {
    const kr = ui.kiReq || {};
    const wer = gegnerMensch() ? gegnerName() : L("Die KI", "The AI");
    const was = kr.art === "gesendet" ? L("Dein Zug ist abgeschickt.", "Your move has been sent.") : kr.art === "legen" ? (kr.zuerst ? L(`${wer} legt zuerst.`, `${wer} plays first.`) : L(`${wer} antwortet auf deinen Zug.`, `${wer} responds to your move.`)) : kr.art === "taktik" ? L(`${wer} entscheidet über eine Taktik.`, `${wer} is deciding on a tactic.`) : kr.art === "halbzeit" ? L(`${wer} wählt die ersten Karten für die 2. Halbzeit.`, `${wer} is choosing the first cards for the second half.`) : kr.art === "weiter" ? L(`${wer} schaut sich das Ergebnis noch an.`, `${wer} is still looking at the result.`) : L(`${wer} wählt einen Baller.`, `${wer} is choosing a player.`);
    haupt = `<div class="aufgabe">${esc(wer)} ${L("überlegt …", gegnerMensch() ? "is thinking …" : "is thinking …")}</div><div class="mute">${esc(was)}</div>${ui.letztes && kr.art !== "legen" && kr.art !== "halbzeit" && kr.art !== "weiter" && m.aktuell && m.aktuell.zuege ? ergebnisVorTaktik() : ""}`;
    if (gegnerMensch()) haupt += NET.hostWartenHTML({ wer: gegnerName() });
    if (kr.art === "weiter") haupt = `<div class="aufgabe">${L("Warte auf", "Waiting for")} ${esc(wer)} …</div><div class="mute">${esc(was)}</div>` + ergebnisHTML();
  }
  else if (ph === "ergebnis") haupt = ergebnisHTML() + (m.halbzeit_offen() ? `<div class="torflash" style="margin-top:12px">${L("Halbzeit", "Half-time")} ${m.tore[0]}:${m.tore[1]}</div>` : "") + `<div class="zeile" style="margin-top:12px"><button class="haupt" data-act="weiter" id="weiter">${m.halbzeit_offen() ? L("Weiter zur 2. Halbzeit", "On to the second half") : L("Nächstes Duell", "Next duel")}</button></div>`;
  else if (ph === "ende") {
    const d = m.tore[ich] - m.tore[1 - ich];
    const zurueck = kontext.fertig ? `<button class="haupt" data-act="s-matchFertig">${L("Zurück zur Saison", "Back to the season")}</button>` : `<span class="mute">${L("Warte auf die anderen …", "Waiting for the others …")}</span>`;
    haupt = ergebnisHTML() + `<div class="torflash" style="margin-top:12px">${L("Abpfiff", "Full time")} ${m.tore[0]}:${m.tore[1]} · ${d > 0 ? L("Sieg!", "Win!") : d === 0 ? L("Unentschieden", "Draw") : L("Niederlage", "Defeat")}</div>
      ${m.abbruch ? `<p>${L("Das Match endete vorzeitig: Wert 0 gegen einen Gegner ohne Karten.", "The match ended early: value 0 against an opponent with no cards.")}</p>` : ""}<p>${m.neue_sperren[ich].length ? L("Für dein nächstes Match gesperrt: ", "Suspended for your next match: ") + esc(m.neue_sperren[ich].map(i => B[i].name).join(", ")) + ". " : ""}${L("Übrige Fitness-Marker", "Fitness tokens left")}: ${m.fit[ich]}.</p>
      <div class="zeile">${kontext.modus === "saison" ? zurueck : `<button class="haupt" data-act="revanche">${L("Revanche (gleiche Teams)", "Rematch (same teams)")}</button><button data-act="zurSetup">${L("Teams ändern", "Change teams")}</button>`}</div>`;
  }
  app.innerHTML = `<div class="mlay"><div class="mlinks">${platzHTML()}<section class="panel">${haupt}</section>${seitenHTML()}</div>${planHTML(m.teams[ich], true)}</div>`;
}
function ergebnisVorTaktik() {
  const ev = m.aktuell; if (!ev || !ev.zuege) return "";
  ui.letztes = ev; const hatte = ev.tore !== undefined; if (!hatte) { ev.tore = m.tore.slice(); ev.pos = m.pos; }
  const h = ergebnisHTML(); if (!hatte) { delete ev.tore; delete ev.pos; }
  return h + "<div style='height:12px'></div>";
}

// ================================================================ Saison
const VEREINE = GR.VEREINE.map(v => v.name);
const ALT_VEREINE = ["Borussia Dortmund", "Bayer 04 Leverkusen", "RB Leipzig", "VfB Stuttgart", "Eintracht Frankfurt"];
// Alte Vorgabenamen aus früheren Versionen durch die Vereine des Brettspiels ersetzen, eigene Namen bleiben
function vereineUmstellen(x) {
  if (x.name === "Mein Verein") x.name = VEREINE.find(v => !x.gegner.some(g => g.name === v));
  for (const g of x.gegner) if (ALT_VEREINE.includes(g.name)) g.name = VEREINE.find(v => v !== x.name && !x.gegner.some(h => h.name === v)) || g.name;
  return x;
}
// Verein aus den sechs Wappen wählen; spielt ihn gerade die KI, tauscht sie den Namen
function vereinWaehlen(x, neu) {
  const g = x.gegner.find(y => y.name === neu), alt = x.name; x.name = neu;
  if (g) g.name = VEREINE.includes(alt) ? alt : VEREINE.find(v => v !== neu && !x.gegner.some(h => h.name === v)) || alt;
}
const wappenWahl = (name, act) => `<div class="wahlwappen">${GR.VEREINE.map((v, i) => `<button data-act="${act}" data-n="${esc(v.name)}" class="${v.name === name ? "sel" : ""}" aria-pressed="${v.name === name}">${GR.wappenNr(i)}<span>${esc(v.name.split(" ")[0])}</span></button>`).join("")}</div>`;
const STRAT_KEYS = ["Trainer", "Ausgewogen", "Skill", "Fitness", "Transfer", "Zufall", "wahl"];
let ssetup = lesenLS("fm_ssetup") || { name: VEREINE[0], sitz: "zufall", gegner: VEREINE.slice(1, 4).map(n => ({ name: n, strategie: "wahl", staerke: "stark" })) };
for (const g of ssetup.gegner) if (!STAERKE[g.staerke]) g.staerke = ALT_STAERKE[g.staerke] || "stark";
vereineUmstellen(ssetup);
let sp = null, gesehen = 0;
const sSave = () => speichernLS("fm_ssetup", ssetup);
const ichT = () => sp.teams.find(t => t.name === meinVerein) || sp.teams.find(t => t.mensch);
const evTxt = e => (T.sprache === "en" && e.en ? e.en : e.txt);

function zeigeStart() {
  const sav = lesenLS("fm_saison"), lauf = lesenLS("fm_match"), osav = lesenLS("fm_online");
  // Schaufenster: jeden Tag andere Stars aus dem Deck
  const tag = Math.floor(Date.now() / 864e5), von = (typ, k) => { const l = self.DECK.baller.filter(b => b.typ === typ); return l[(tag * 5 + k * 3) % l.length]; };
  const faecher = [karteHTML(von("Jungprofi", 0)), karteHTML(von("Leistungsträger", 1)), karteHTML(von("Star", 0)), karteHTML(von("Star", 1)), GR.skillkarte(["Zidane-Doppelrolle", "Strafraum-Kobra", "SprintRakete"][tag % 3])];
  app.innerHTML = `<div class="buehne"><div class="wrap"><div><h2 class="titel-gross">MATCHPLAN</h2><p class="unterzeile">${L("Transfers, Training, Kraftkammer, Trainerfortbildung – doch die Wahrheit liegt auf dem Platz.", "Transfers, training, weight room, coaching courses – but the truth lies on the pitch.")}</p><p>${L("Das Fussballmanager-Brettspiel für 2 bis 6 Vereine, jetzt am Bildschirm.", "The football manager board game for 2 to 6 clubs, now on screen.")}</p><div class="zeile">${GR.VEREINE.map((v, i) => `<span class="wbox" title="${esc(v.name)}">${GR.wappenNr(i)}</span>`).join("")}</div></div><div class="faecher" aria-hidden="true">${faecher.map(k => `<div>${k}</div>`).join("")}</div></div></div><div class="band"><div class="wrap">
    <section class="startteil"><h2>${L("Spielen", "Play")}</h2><div class="grid3">
      <section class="panel startbox"><h3>${L("Saison", "Season")}</h3><p>${L("Du führst deinen Verein gegen 1 bis 5 KI-Vereine durch eine ganze Saison: Management-Phase mit Transfermarkt, Trainerkurs, Trainingseinheit und Fitness, dann der Spieltag. Wer am Ende oben steht, ist Meister.", "Lead your club through a whole season against 1 to 5 AI clubs: management phase with transfer market, coaching course, training session and fitness, then matchday. Whoever finishes top is champion.")}</p>
        ${sav ? `<p class="mute klein-t">${L("Gespeichert wird nach jeder Runde.", "The game is saved after every round.")}</p>` : ""}
        <div class="zeile">${sav ? `<button class="haupt" data-act="s-fortsetzen">${L("Saison fortsetzen (nach Runde ", "Resume season (after round ")}${sav.state.runde})</button>` : ""}<button class="${sav ? "" : "haupt"}" data-act="s-setup">${L("Neue Saison", "New season")}</button></div></section>
      <section class="panel startbox"><h3>${L("Online mit Freunden", "Online with friends")}</h3><p>${L("Eine Saison mit Mitspielern an anderen Geräten, dazu nach Wunsch KI-Vereine. Du eröffnest das Spiel und schickst den Link, deine Mitspieler brauchen kein Konto. Alle müssen gleichzeitig online sein.", "A season with friends on other devices, plus AI clubs if you like. You host the game and send the link; your friends need no account. Everyone has to be online at the same time.")}</p>
        ${osav ? `<p class="mute klein-t">${L("Beim Fortsetzen gilt wieder derselbe Link. Deine Mitspieler öffnen ihn einfach erneut.", "When you resume, the same link works again. Your friends simply open it again.")}</p>` : ""}
        <div class="zeile">${osav ? `<button class="haupt" data-act="o-fortsetzen">${L("Online-Saison fortsetzen (nach Runde ", "Resume online season (after round ")}${osav.state.runde})</button>` : ""}<button class="${osav ? "" : "haupt"}" data-act="o-neu">${L("Online-Spiel eröffnen", "Host an online game")}</button></div></section>
      <section class="panel startbox"><h3>${L("Freies Match", "Free match")}</h3><p>${L("Ein einzelner Spieltag gegen die KI. Beide Teams stellst du selbst ein.", "A single matchday against the AI. You set up both teams yourself.")}</p>
        <div class="zeile">${lauf ? `<button class="haupt" data-act="fortsetzen">${L("Offenes Match fortsetzen", "Resume open match")}</button>` : ""}<button class="${lauf ? "" : "haupt"}" data-act="frei">${L("Freies Match einstellen", "Set up a free match")}</button></div></section>
    </div></section>
    <section class="startteil"><h2>${L("Rund ums Spiel", "About the game")}</h2>
      <section class="panel mobox"><img src="making-of-klein.jpg" width="900" height="467" alt=""><div><h3>The Making of MATCHPLAN</h3><p>${L("Die kurze Story: von der Idee in einer langen Winterwoche zum Prototyp auf dem Tisch, mit Fotos.", "The short story: from an idea in one long winter week to a prototype on the table, with photos.")}</p><a class="knopf" href="making-of.html">${L("Die kurze Story", "The short story")}</a></div></section>
      <div class="grid3">
      <section class="panel startbox"><h3>${L("Regeln", "Rules")}</h3><p>${L("Die kompletten Spielregeln zum Nachlesen.", "The full rules of the game to read.")}</p><div class="zeile"><button data-act="regeln">${L("Spielregeln öffnen", "Open the rules")}</button></div></section>
      <section class="panel startbox"><h3>Tutorial</h3><p>${L("Neu hier? Schritt für Schritt durch Match, Runde und Management-Phase, am Ende spielst du ein Übungs-Duell.", "New here? Step by step through the match, a round and the management phase, ending with a practice duel.")}</p><div class="zeile"><button data-act="tutorial">${L("Tutorial starten", "Start tutorial")}</button></div></section>
      <section class="panel startbox"><h3>Game-Engine Updates</h3><p>${L("Alle Versionen der Spielregeln und was sich am Spiel geändert hat.", "Every version of the rules and what changed in the game.")}</p><div class="zeile"><a class="knopf" href="blog.html">${L("Updates ansehen", "See the updates")}</a></div></section>
      </div></section>
    </div></div>`;
}
function kiZeilenHTML(g, pre) {
  return g.map((x, i) => `<div class="feld" style="border-top:1px solid var(--line);padding-top:10px"><div class="zeile">
    <input id="${pre}gname${i}" data-sfeld="${pre}gname" data-i="${i}" value="${esc(x.name)}" aria-label="${L("Name KI-Verein", "AI club name")} ${i + 1}" style="flex:1 1 180px">
    <select id="${pre}gstr${i}" data-sfeld="${pre}gstr" data-i="${i}" aria-label="${L("Strategie", "Strategy")}">${STRAT_KEYS.map(k => `<option value="${k}" ${x.strategie === k ? "selected" : ""}>${T.strategie(k)}</option>`).join("")}</select>
    <select id="${pre}gst${i}" data-sfeld="${pre}gst" data-i="${i}" aria-label="${L("Spielstärke im Match", "Match strength")}">${Object.entries(STAERKE).map(([k, v]) => `<option value="${k}" ${x.staerke === k ? "selected" : ""}>${v.name()}</option>`).join("")}</select></div></div>`).join("");
}
function zeigeSaisonSetup() {
  const g = ssetup.gegner, n = g.length + 1;
  app.innerHTML = `<div class="band"><div class="wrap">
    <div class="zeile" style="justify-content:space-between;margin-bottom:12px"><h2>${L("Neue Saison", "New season")}</h2><button class="haupt" data-act="s-start">${L("Saison starten", "Start season")}</button></div>
    ${variantenWahl(ssetup, "s-variante")}
    <div class="grid2">
      <section class="panel"><h3>${L("Dein Verein", "Your club")}</h3>
        <div class="feld"><label class="cond" for="sname">${L("Name", "Name")}</label><input id="sname" data-sfeld="name" maxlength="30" value="${esc(ssetup.name)}">${wappenWahl(ssetup.name, "s-wappen")}<div class="mute klein-t" style="margin-top:4px">${L("Wähle einen Verein aus dem Brettspiel oder tippe einen eigenen Namen ein.", "Pick a club from the board game or type your own name.")}</div></div>
        <div class="feld"><label class="cond" for="ssitz">${L("Sitzplatz (Reihenfolge in Runde 1)", "Seat (turn order in round 1)")}</label><select id="ssitz" data-sfeld="sitz">
          <option value="zufall" ${ssetup.sitz === "zufall" ? "selected" : ""}>${L("Zufällig", "Random")}</option>${Array.from({ length: n }, (_, i) => `<option value="${i}" ${ssetup.sitz === String(i) ? "selected" : ""}>${L("Platz", "Seat")} ${i + 1}</option>`).join("")}</select></div>
        <p class="mute klein-t">${saisonInfo(n)}</p></section>
      <section class="panel"><div class="zeile" style="justify-content:space-between"><h3>${L("KI-Vereine", "AI clubs")} (${g.length})</h3>
        <span class="zeile"><button class="klein" data-act="s-weniger" ${g.length <= 1 ? "disabled" : ""}>− ${L("Verein", "club")}</button><button class="klein" data-act="s-mehr" ${g.length >= 5 ? "disabled" : ""}>+ ${L("Verein", "club")}</button></span></div>
        ${kiZeilenHTML(g, "")}
        <p class="mute klein-t">${L("Die Strategie bestimmt, wofür die KI ihr Geld ausgibt. Die Spielstärke gilt im Match.", "The strategy decides what the AI spends its money on. The strength applies in matches.")}</p></section>
    </div></div></div>`;
}
const saisonInfo = n => L(`${n} Vereine: ${FS.R.RUNDEN[n]} Runden. ${n === 3 || n === 5 ? "Pro Runde hat ein Verein spielfrei." : ""} Jeder startet mit 11 zufälligen Amateuren. Jeder bekommt in Runde 1 100k, danach 80k pro Runde.`,
  `${n} clubs: ${FS.R.RUNDEN[n]} rounds. ${n === 3 || n === 5 ? "One club has a bye each round." : ""} Everyone starts with 11 random amateurs. Everyone gets 100k in round 1, then 80k per round.`);
function kiCfgListe(gegner) {
  const strat = STRAT_KEYS.filter(k => k !== "wahl" && k !== "Zufall");
  return gegner.map(x => ({ name: x.name, strategie: x.strategie === "wahl" ? pick(strat) : x.strategie, sponsor: "fix", matchki: STAERKE[x.staerke].cfg, staerkeName: x.staerke }));
}
function starteSaison() {
  const namen = new Set([ssetup.name]);   // doppelte Vereinsnamen vermeiden
  for (const g of ssetup.gegner) { let x = g.name, k = 2; while (namen.has(x)) x = g.name + " " + k++; g.name = x; namen.add(x); }
  const kis = kiCfgListe(ssetup.gegner);
  const pos = ssetup.sitz === "zufall" ? Math.floor(rnd.random() * (kis.length + 1)) : Math.min(+ssetup.sitz, kis.length);
  const cfg = kis.slice(); cfg.splice(pos, 0, { name: ssetup.name, mensch: true });
  sp = new FS.Saison(cfg, new FM.RNG(rnd32()), null, varianteVon(ssetup));
  sp.teams.forEach((t, i) => { if (!t.mensch) t.staerkeName = cfg[i].staerkeName; });
  meinVerein = ssetup.name; gesehen = 0; NET.aus();
  speichernLS("fm_saison", { state: FS.speichern(sp) });
  saisonSchleife();
}
function saisonFortsetzen() {
  const d = lesenLS("fm_saison"); if (!d) return;
  sp = FS.laden(d.state); meinVerein = (sp.teams.find(t => t.mensch) || {}).name; gesehen = sp.ereignisse.length; NET.aus(); saisonSchleife();
}
// Eine Frage an den eigenen Verein auf dem Bildschirm zeigen. fertig(antwort) wird beim Antworten aufgerufen.
function frageZeigen(q, fertig) {
  const alt = ui.seite;
  if (q.art === "sponsor") ui = { seite: "sSponsor", q, sAntwort: fertig };
  else if (q.art === "aktion" || q.art === "sofort" || q.art === "matchen" || q.art === "voll") ui = { seite: "sGeld", q, sAntwort: fertig, kFrage: ui.kFrage };
  else if (q.art === "aufstellung") {
    aufstKtx = { kader: q.t.kader.filter(b => !q.t.gesperrt.includes(b.id)), gesperrt: q.t.kader.filter(b => q.t.gesperrt.includes(b.id)), gegner: q.gegner, heim: q.heim, max: FM.aufMax(q.t) };
    aufst = FM.kiAufstellung(aufstKtx.kader, aufstKtx.max).map(b => b.id);
    ui = { seite: "aufst", sAntwort: a => { ui.sAntwort = null; fertig(a); } };
  } else if (q.art === "rundenende") ui = { seite: "sRunde", q, sAntwort: fertig };
  ui.scrollTop = ui.seite !== alt;
  render();
}
function sFrage(q) { return new Promise(res => frageZeigen(q, a => { ui.sAntwort = null; res(a); })); }
async function saisonSchleife() {
  const gen = sp.saisonGen();
  let r = gen.next();
  while (!r.done) {
    const q = r.value; let ans;
    if (q.art === "match") await matchAblauf(q);
    else if (q.art === "rundenende") {
      if (sp.runde < sp.plan.length) { if (NET.host()) NET.speichern(); else speichernLS("fm_saison", { state: FS.speichern(sp) }); }
      ans = await NET.alleBestaetigen(q);
    } else if (NET.fern(q.t)) { ui = { seite: "sWarten", w: { wer: q.t.name, was: q.art }, scrollTop: ui.seite !== "sWarten" && ui.seite !== "sGeld" }; render(); ans = await NET.saisonFrage(q); }
    else { NET.alleWarten(q.t ? q.t.name : null, q.art); ans = await sFrage(q); }
    r = gen.next(ans);
  }
  if (NET.host()) { loeschenLS("fm_online"); NET.saisonEnde(); } else loeschenLS("fm_saison");
  ui = { seite: "sEnde", scrollTop: true }; render();
}
async function matchAblauf(q) {
  m = q.m; log = [];
  const menschen = q.menschen || [q.ich];
  const lokal = menschen.find(s => !NET.fern(m.teams[s]));
  fernSeiten = new Set(menschen.filter(s => NET.fern(m.teams[s])));
  ich = lokal === undefined ? -1 : lokal;
  const gegnerMenschLokal = ich >= 0 && m.teams[1 - ich].mensch;
  kontext = { modus: "saison", kiLabel: ich >= 0 ? m.teams[1 - ich].staerkeName || "" : "", gegnerMensch: gegnerMenschLokal };
  ui = { seite: ich >= 0 ? "match" : "sZuschauen", letztes: null, tipp: null, grund: null, scrollTop: true };
  NET.matchStart();
  if (ich < 0) zeigeZuschauen();
  await schleife();
  kontext = { modus: "frei", kiLabel: "" }; m = null; fernSeiten = new Set();
}

// ---------------------------------------------------------------- Saison-HTML
function tabelleHTML() {
  const tab = sp.tabelle(true), mein = ichT();
  const stat = t => { let s = 0, u = 0, n = 0; for (const [, h, g, a, b] of sp.ergebnisse) { if (h === t.name) a > b ? s++ : a === b ? u++ : n++; if (g === t.name) b > a ? s++ : a === b ? u++ : n++; } return [s, u, n]; };
  return `<div class="scroll"><table class="tab"><thead><tr><th>#</th><th>${L("Verein", "Club")}</th><th>${L("Sp", "P")}</th><th>${L("S-U-N", "W-D-L")}</th><th>${L("Tore", "Goals")}</th><th>${L("Diff", "GD")}</th><th>${L("Pkt", "Pts")}</th></tr></thead><tbody>
    ${tab.map((t, i) => { const [s, u, n] = stat(t); return `<tr class="${t === mein ? "ich" : ""}"><td>${i + 1}</td><td><span class="mitw">${wappen(t.name)}<span>${esc(t.name)}<br><small class="mute">${vereinArt(t)}</small></span></span></td><td>${s + u + n}</td><td>${s}-${u}-${n}</td><td>${t.tore}:${t.gegentore}</td><td>${t.tore - t.gegentore}</td><td><b>${t.punkte}</b></td></tr>`; }).join("")}</tbody></table></div>`;
}
// Punkte- und Tordifferenz-Leiste wie oben auf dem Hauptspielbrett
function leistenHTML() {
  const L19 = Array.from({ length: 19 }, (_, i) => i);
  const reihe = (titel, wert, txt) => `<div class="leiste"><b>${titel}</b>${L19.map(i => `<span class="${i % 3 === 0 ? "f" : ""}">${txt(i)}<div>${sp.teams.filter(t => wert(t) === i).map(t => wappen(t.name, "k")).join("")}</div></span>`).join("")}</div>`;
  return `<div class="scroll" style="margin-bottom:14px">${reihe(L("Punkte", "Points"), t => Math.min(18, t.punkte), i => i)}${reihe(L("Tordiff.", "Goal diff"), t => Math.max(0, Math.min(18, t.tore - t.gegentore + 9)), i => (i === 9 ? "±0" : i > 9 ? "+" + (i - 9) : "−" + (9 - i)))}</div>`;
}
const vereinArt = t => t === ichT() ? L("du", "you") : t.mensch ? L("Mitspieler", "friend") : esc(T.strategie(t.ki.name)) + " · " + esc(staerkeTxt(t.staerkeName));
function miniHTML(b, extra) {
  return `<div class="mini t-${esc(b.typ)}" title="${esc(kurzB(b) + ", " + TY(b.typ))}"><span class="mk">${GR.portraet(b)}</span><span class="mt"><b>${esc(b.name)}${b.tw ? `<em>${L("TW", "GK")}</em>` : ""}</b><small>${werteTxt(b)}</small></span>${extra || ""}</div>`;
}
function teamInfo(t) {
  return `${LIZ(t.lizenz)}${t.lizenz ? " " + T.profil(FS.PROFILE[t.profil]) + " (" + AN.LIZENZ_BONI[t.lizenz - 1][t.profil].join("-") + ")" : ""} · ${L("Fitness", "Fitness")} ${t.fitness}<br>
    ${L("Taktiken", "Tactics")}: ${t.taktiken.length ? esc(t.taktiken.map(TN).join(", ")) : L("keine", "none")}<br>${L("Skills", "Skills")}: ${t.skills.length ? esc(t.skills.map(SN).join(", ")) : L("keine", "none")}`;
}
function kopfSaison(titel) {
  const ordn = sp.reihenfolge || sp.teams, q = ui.q;
  const amZug = q && q.art === "aktion" ? q.t : ui.w && ui.w.was === "aktion" ? sp.teams.find(t => t.name === ui.w.wer) : null;
  return `<div class="stadion"><div class="wrap">
    <div class="zeile" style="justify-content:space-between"><div class="score" style="grid-template-columns:auto 1fr;margin:0"><span class="wbox">${wappen(ichT().name)}</span><div><div class="cond" style="font-size:26px;text-transform:uppercase">${esc(titel)}</div><div style="color:#cfcdca">${L("Runde", "Round")} ${Math.max(1, sp.runde)} ${L("von", "of")} ${sp.plan.length}${varianteVon(sp) === "kenner" ? " · " + kennerTxt() : ""}${NET.aktiv() ? " · " + esc(ichT().name) : ""}</div></div></div>
      <div class="tafel" style="font-size:36px">${geld(ichT().geld)}</div></div>
    ${sp.phase === "geld" || ui.seite === "sRunde" ? `<div class="chips" style="margin-top:10px">${ordn.map(t => `<span class="chip" data-team="${esc(t.name)}" style="background:#fff;color:var(--ink);${t === amZug ? "background:var(--gelb)" : (sp.phase === "geld" && sp.gepasst.has(t.name)) ? "opacity:.5" : ""}">${wappen(t.name, "k")}${esc(t.name)} · ${geld(t.geld)} · ${L("Kader", "Squad")} ${t.kader.length}${t === amZug ? " · " + L("am Zug", "to play") : ""}${(sp.phase === "geld" && sp.gepasst.has(t.name)) ? " · " + L("Sponsorakquise", "Sponsor acquisition") + (t.akquise ? ` +${geld(t.akquise)}` : "") : ""}</span>`).join("")}</div>` : ""}
  </div></div>`;
}
function ereignisHTML(nurRunde) {
  const ev = sp.ereignisse.map((e, i) => [e, i]).filter(([e]) => !nurRunde || e.runde === sp.runde).reverse();
  return `<div class="log">${ev.map(([e, i]) => `<div style="${i >= gesehen ? "font-weight:600" : ""}">${esc(evTxt(e))}</div>`).join("") || `<div class="mute">${L("Noch nichts passiert.", "Nothing has happened yet.")}</div>`}</div>`;
}
function dialogHTML(q) {
  const t = ichT();
  if (q.art === "voll") return `<section class="panel" style="border:0;padding:0"><div class="aufgabe">${L(`Kader voll: Du hast ${esc(q.b.name)} gekauft`, `Squad full: you bought ${esc(q.b.name)}`)}</div>
    <p>${L(`Dein Kader hat jetzt ${q.t.kader.length} Baller, erlaubt sind ${sp.kader_max()}. Wähle einen Baller, den du kündigst. Er ist dann aus dem Spiel. Das kostet keine Aktion.`, `Your squad now has ${q.t.kader.length} players, the limit is ${sp.kader_max()}. Choose a player to release. He leaves the game. This costs no action.`)}</p>
    <div class="zeile" style="flex-wrap:wrap;gap:6px">${q.t.kader.map(b => `<button class="klein" data-act="s-voll" data-id="${b.id}">${esc(b.name)} <span class="mute">${esc(T.typ(b.typ))} · ${b.V + b.M + b.A + b.S}</span></button>`).join("")}</div></section>`;
  if (q.art === "matchen") return `<section class="panel" style="border:0;padding:0"><div class="aufgabe">${L(`${esc(q.bieter.name)} will ${esc(q.b.name)} abwerben`, `${esc(q.bieter.name)} wants to poach ${esc(q.b.name)}`)}</div>
    <div style="width:190px;margin:12px 0">${karteHTML(q.b)}</div><p>${L(`Angebot: <b>${geld(q.preis)}</b> (Marktwert ${geld(FS.mindest(q.b))}). Matchst du, zahlst du die Differenz von ${geld(q.diff)} an die Bank, ${esc(q.bieter.name)} zahlt ebenfalls ${geld(q.diff)}, und der Baller bleibt bei dir. Sonst bekommst du ${geld(q.preis)} und er wechselt.`,
      `Offer: <b>${geld(q.preis)}</b> (market value ${geld(FS.mindest(q.b))}). If you match, you pay the difference of ${geld(q.diff)} to the bank, ${esc(q.bieter.name)} also pays ${geld(q.diff)}, and the player stays with you. Otherwise you receive ${geld(q.preis)} and he moves.`)}</p>
    <div class="zeile"><button class="haupt" data-act="s-matchen" data-n="1" ${t.geld >= q.diff ? "" : "disabled"}>${L("Matchen", "Match")} (${geld(q.diff)} ${L("zahlen", "pay")})</button><button data-act="s-matchen" data-n="0">${L("Abgeben", "Let him go")} (${geld(q.preis)} ${L("bekommen", "receive")})</button></div></section>`;
  const min = q.preis + 10;
  const text = q.kuendiger ? L("Die Bank versteigert ihn sofort ab 0k. Willst du bieten?", "The bank auctions him at once, starting at 0k. Do you want to bid?")
    : q.letzte ? L(`Du hast zuerst geboten. Höchstgebot jetzt ${geld(q.preis)} von ${esc(q.fuehrer.name)}. Das ist deine letzte Chance, nachzulegen.`, `You bid first. Highest bid now ${geld(q.preis)} from ${esc(q.fuehrer.name)}. This is your last chance to raise.`)
    : L(`${esc(q.erster.name)} hat zuerst geboten. Höchstgebot ${geld(q.preis)} von ${esc(q.fuehrer.name)}. Du darfst einmal überbieten, um mindestens 10k.`, `${esc(q.erster.name)} bid first. Highest bid ${geld(q.preis)} from ${esc(q.fuehrer.name)}. You may outbid once, by at least 10k.`);
  return `<section class="panel" style="border:0;padding:0"><div class="aufgabe">${q.kuendiger ? L(`${esc(q.kuendiger.name)} kündigt ${esc(q.b.name)}`, `${esc(q.kuendiger.name)} releases ${esc(q.b.name)}`) : L(`Auktion um ${esc(q.b.name)}`, `Auction for ${esc(q.b.name)}`)}</div>
    <div style="width:190px;margin:12px 0">${karteHTML(q.b)}</div><p>${text} ${L("Das kostet keine Aktion. Du hast", "This costs no action. You have")} ${geld(t.geld)}.</p>
    <div class="zeile"><input type="number" id="sofort" min="${min}" step="10" value="${min}" style="width:120px" aria-label="${L("Gebot in k", "Bid in k")}"><button class="haupt" data-act="s-sofort">${L("Bieten", "Bid")}</button><button data-act="s-sofort-nein">${L("Aussteigen", "Drop out")}</button></div></section>`;
}
function aktionenHTML(q) {
  const t = q.t, z = q.z, P = a => sp.pruefen(t, a, z);
  const btn = (a, txt, cls) => { const g = P(a); return `<button class="${cls || "klein"}" data-act="s-akt" data-a='${esc(JSON.stringify(a.map(x => x && x.id !== undefined ? { id: x.id } : x)))}' ${g ? `disabled title="${esc(g)}"` : ""}>${txt}</button>`; };
  const picks = sp.picks_erlaubt(t, z);
  const daten = a => `data-a='${esc(JSON.stringify(a))}'`;
  const liz = t.lizenz < 3 ? `<div class="schienen">${FS.PROFILE.map((p, i) => btn(["lizenz", i], `<span class="kap"><span>${LIZ(t.lizenz + 1)} ${T.profil(p)}</span><span>${geld(FS.R.LIZENZ_PREIS[t.lizenz])}</span></span>${GR.schiene({ lizenz: t.lizenz + 1, profil: i }, 0, -1, { kurz: true })}`, "ls")).join("")}</div>` : `<p class="mute">${L("Du hast die A-Lizenz.", "You have the A licence.")}</p>`;
  const tkChip = n => {
    if (t.taktiken.includes(n)) return GR.chip(n, { aus: true, fuss: `<b>${L("In deinem Besitz", "You own this")}</b>` });
    const g = P(["taktik", n]);
    return GR.chip(n, { act: "s-akt", daten: daten(["taktik", n]), aus: !!g, titel: g, fuss: `${L("Vorrat", "Supply")} ${sp.taktik_vorrat[n]}${g ? "" : ` · <b style="color:var(--blau)">${L("nehmen", "take")}</b>`}` });
  };
  const tk = [0, 1, 2, 3].map(l => { const ns = Object.keys(TK).filter(n => TK[n].lizenz === l), zu = l > t.lizenz;
    return `<div class="lizband l${l} ${zu ? "zu" : ""}"><span>${l ? LIZ(l) : L("Lizenzfrei", "No licence needed")}${zu ? ": " + esc(ns.map(TN).join(", ")) : ""}</span>${zu ? "" : `<small>${L("besitzen", "own")} ${2 * AN.TAKTIK_LIMIT[l]} · ${L("einsetzen", "use")} ${AN.TAKTIK_LIMIT[l]}</small>`}</div>${zu ? "" : `<div class="chipfeld">${ns.map(tkChip).join("")}</div>`}`; }).join("");
  const sk = sp.skill_auslage.map(n => { const g = P(["skill", n]); return GR.skillkarte(n, { act: "s-akt", daten: daten(["skill", n]), aus: !!g, titel: g || "" }); }).join("");
  const fit = FS.R.FITNESS_PAKETE.map(([n, p], i) => btn(["fitness", i], `<span>${T.fitness(i)}</span>${GR.fitness(n)}<b>${geld(p)}</b>`, "fw")).join("");
  const marktZeile = b => {
    const au = sp.auktionen.get(b);
    if (!au) return `<div class="zeile" style="margin-top:4px"><input type="number" id="g_${b.id}" min="${FS.mindest(b)}" step="10" value="${FS.mindest(b)}" style="width:100px" aria-label="${L("Gebot für", "Bid for")} ${esc(b.name)}"><button class="klein" data-act="s-gebot" data-art="bieten" data-id="${b.id}">${L("Bieten", "Bid")}</button></div>`;
    const info = `<div class="klein-t"><b>${L("Auktion", "Auction")}:</b> ${geld(au.preis)} ${L("von", "from")} ${esc(au.hoechst.name)}${au.erst !== au.hoechst ? ` (${L("eröffnet von", "opened by")} ${esc(au.erst.name)})` : ""}</div>`;
    if (!sp.darf_ueberbieten(t, b)) return info + `<div class="mute klein-t">${au.erst === t ? L("Du hast eröffnet. Wenn du wieder dran bist, wird entschieden.", "You opened it. It is decided when it is your turn again.") : au.hoechst === t ? L("Du führst.", "You are leading.") : L("Du hattest deine Chance.", "You had your chance.")}</div>`;
    const min = au.preis + 10;
    return info + `<div class="zeile" style="margin-top:4px"><input type="number" id="g_${b.id}" min="${min}" step="10" value="${min}" style="width:100px" aria-label="${L("Gebot für", "Bid for")} ${esc(b.name)}"><button class="klein haupt" data-act="s-gebot" data-art="ueberbieten" data-id="${b.id}">${L("Überbieten", "Outbid")}</button></div>`;
  };
  const markt = [...sp.auslage.keys()].sort((a, b) => (sp.auktionen.has(b) - sp.auktionen.has(a)) || FS.mindest(b) - FS.mindest(a) || FM.feldwert(b) - FM.feldwert(a)).map(b => `<div data-markt="${b.id}" class="${sp.auktionen.has(b) ? "auktion" : ""}">${karteHTML(b)}${marktZeile(b)}</div>`).join("");
  const nTk = 2 * AN.TAKTIK_LIMIT[t.lizenz];
  return `<div class="aufgabe">${L("Du bist am Zug: eine Aktion oder Sponsorakquise", "Your turn: one action or sponsor acquisition")}</div>
    ${q.fehler ? `<div class="fehler">${esc(T.text(q.fehler))}</div>` : ""}
    <div class="zeile" style="margin:6px 0 4px"><button data-act="s-passen">${L("Sponsorakquise", "Sponsor acquisition")}</button><span class="mute klein-t">${L(`Du bist für den Rest der Management-Phase raus und bekommst sofort ${geld(FS.R.AKQUISE)}, danach jedes Mal ${geld(FS.R.AKQUISE)}, wenn du an der Reihe wärst, bis alle fertig sind.`, `You are out for the rest of the management phase and get ${geld(FS.R.AKQUISE)} right away, then ${geld(FS.R.AKQUISE)} each time it would be your turn, until everyone is done.`)}</span></div>
    ${box(L("Transfermarkt", "Transfer market"), `${sp.auslage.size} ${L("Baller", "players")} · ${L("Gebot = 1 Aktion", "bid = 1 action")}`, `<p class="mute klein-t" style="margin-top:0">${L("Nach deinem Gebot geht es reihum weiter: Jeder andere darf in seinem Zug einmal überbieten, das ist dann seine Aktion. Bist du wieder dran, darfst du als Einziger noch einmal überbieten (ohne Aktion), dann ist die Auktion entschieden. Gebotenes Geld ist bis dahin gebunden.", "After your bid, play continues in turn: everyone else may outbid once on their turn, which is then their action. When it is your turn again, you alone may raise once more (no action), then the auction is decided. Money bid stays tied up until then.")}</p><div class="kader markt">${markt || `<span class="mute">${L("leer", "empty")}</span>`}</div>`, "markt" + (sp.auslage.size ? "" : " aus"))}
    ${box(L("Trainerkurs", "Coaching course"), z.lizenz ? L("diese Runde schon gemacht", "already done this round") : t.lizenz < 3 ? `${L("nächste Stufe", "next level")}: ${LIZ(t.lizenz + 1)}` : L("A-Lizenz erreicht", "A licence reached"), liz, z.lizenz || t.lizenz >= 3 ? "aus" : "")}
    ${box(L("Trainingseinheit: Skill-Moves", "Training session: skill moves"), `${L("noch", "left:")} ${picks} ${plural(picks, "Auswahl", "Auswahlen", "pick", "picks")}`, `<div class="auslage">${sk || `<span class="mute">${L("leer", "empty")}</span>`}</div>`, "skill" + (picks <= 0 ? " aus" : ""))}
    ${box(L("Trainingseinheit: Taktik-Module", "Training session: tactics"), `${L("noch", "left:")} ${picks} ${plural(picks, "Auswahl", "Auswahlen", "pick", "picks")} · ${L("Module", "tactics")} ${t.taktiken.length}/${nTk}, ${L("Einsatz", "use")} ${AN.TAKTIK_LIMIT[t.lizenz]} ${L("pro Match", "per match")}`, tk, picks <= 0 ? "aus" : "")}
    ${box(L("Fitnesstraining", "Fitness training"), `${L("Vorrat", "Pool")} ${sp.fit_vorrat} · ${L("du hast", "you have")} ${t.fitness} ${plural(t.fitness, "Marker", "Marker", "token", "tokens")}`, `<p class="mute klein-t" style="margin-top:0">${L(`Jede Runde kommen ${sp.n} Marker in den Vorrat, einer pro Verein. Du darfst beliebig oft kaufen, jeder Kauf ist eine Aktion.`, `Each round ${sp.n} tokens are added to the pool, one per club. You may buy as often as you like; each purchase is one action.`)}</p><div class="fitwahl">${fit}</div>`, sp.fit_vorrat <= 0 ? "aus" : "")}`;
}
function vereinHTML() {
  const t = ichT(), meinZug = ui.q && ui.q.art === "aktion" && ui.sAntwort;
  const lim = AN.TAKTIK_LIMIT[t.lizenz], plaetze = Math.max(0, 2 * lim - t.taktiken.length);
  return `<section class="tafelp"><div class="kopfband" style="background:${vFarbe(t.name)}"><span class="wbox">${wappen(t.name)}</span><span>${esc(t.name)}<small>${LIZ(t.lizenz)}${t.lizenz ? " " + T.profil(FS.PROFILE[t.profil]) : ""}</small></span></div>
    ${GR.schiene(t, 0, -1, { kurz: true })}
    <div class="blk"><div class="lizband l${t.lizenz}" style="margin-top:0"><span>${L("Taktik-Module", "Tactics")}</span><small>${L("besitzen", "own")} ${2 * lim} · ${L("einsetzen", "use")} ${lim}</small></div>
      <div class="duo">${t.taktiken.map(n => `<div class="besitz" title="${esc(T.tkText(n))}" style="border-left:6px solid var(--l${TK[n].lizenz})">${esc(TN(n))}</div>`).join("")}${`<div class="platzhalter">${L("frei", "free")}</div>`.repeat(plaetze)}</div>
      <div class="lizband" style="background:var(--gelb)"><span>Skill-Moves</span><small>${t.skills.length}</small></div>
      <div class="duo">${gruppiert(t.skills).map(([n, k]) => `<div class="besitz" title="${esc(T.skText(n))}" style="border-left:6px solid var(--gelb)"><span>${esc(SN(n))}</span>${k > 1 ? `<span>×${k}</span>` : ""}</div>`).join("") || `<div class="platzhalter" style="grid-column:1/-1">${L("noch keiner", "none yet")}</div>`}</div>
      <div class="zeile" style="justify-content:space-between;margin-top:12px"><b>${L("Fitness-Marker", "Fitness tokens")}</b><span>${t.fitness ? GR.fitness(t.fitness) + " " : ""}${t.fitness}</span></div></div>
    <div class="blk"><div class="cond" style="font-size:15px;margin-bottom:8px">${L("Kader", "Squad")} ${t.kader.length}/${sp.kader_max()} · ${L("Amateure", "Amateurs")} ${FS.amateure(t)}/${FS.R.AMATEURE_MAX}</div>
    <div class="kader">${t.kader.slice().sort((a, b) => FS.mindest(b) - FS.mindest(a) || FM.feldwert(b) - FM.feldwert(a)).map(b => miniHTML(b, meinZug ? (ui.kFrage === b.id ?
      `<span class="zeile" style="gap:2px"><button class="klein" data-act="s-kuendigen" data-id="${b.id}">${L("Ja", "Yes")}</button><button class="klein" data-act="s-kfrage" data-id="-1">${L("Nein", "No")}</button></span>` :
      `<button class="klein" data-act="s-kfrage" data-id="${b.id}" title="${L("Kündigen", "Release")}">✕</button>`) : "")).join("")}</div>
    ${meinZug ? `<p class="mute klein-t">${L("✕ kündigt einen Baller (keine Aktion). Gekündigte Baller sind aus dem Spiel, du bekommst kein Geld.", "✕ releases a player (no action). Released players leave the game; you get no money.")}</p>` : ""}
    ${t.gesperrt.length ? `<p class="klein-t">${L("Gesperrt fürs nächste Match", "Suspended for the next match")}: ${esc(t.gesperrt.map(i => B[i].name).join(", "))}</p>` : ""}</div></section>`;
}
function wartenText(w) {
  const wer = esc(w.wer || "");
  switch (w.was) {
    case "aktion": return L(`${wer} ist am Zug.`, `${wer} is taking a turn.`);
    case "sofort": return L(`${wer} entscheidet über ein Gebot.`, `${wer} is deciding on a bid.`);
    case "matchen": return L(`${wer} entscheidet, ob gematcht wird.`, `${wer} is deciding whether to match.`);
    case "voll": return L(`${wer} wählt, wen er kündigt.`, `${wer} is choosing whom to release.`);
    case "aufstellung": return L(`${wer} stellt die Aufstellung auf.`, `${wer} is picking the line-up.`);
    case "sponsor": return L(`${wer} wählt den Sponsor.`, `${wer} is choosing a sponsor.`);
    case "rundenende": return L(`Warte auf: ${wer}`, `Waiting for: ${wer}`);
    case "start": return L("Das Spiel beginnt gleich …", "The game is about to start …");
    default: return L("Bitte warten …", "Please wait …");
  }
}
function gegnerPanel() {
  return `<section class="panel"><h3>${L("Gegner", "Opponents")}</h3>${sp.teams.filter(t => t !== ichT()).map(t => `<details><summary>${mitW(t.name)} · ${geld(t.geld)} · ${t.punkte} ${L("Pkt", "pts")}</summary><p class="klein-t">${vereinArt(t)} · ${teamInfo(t)}</p><div class="kader">${t.kader.map(b => miniHTML(b)).join("")}</div></details>`).join("")}</section>`;
}
function zeigeSaison() {
  const s = ui.seite;
  if (s === "sSetup") return zeigeSaisonSetup();
  if (s === "sSponsor") {
    app.innerHTML = kopfSaison(L("Sponsorwahl", "Sponsor choice")) + `<div class="band"><div class="wrap"><section class="panel"><h2>${L("Wähle deinen Sponsor für die ganze Saison", "Choose your sponsor for the whole season")}</h2>
      <div class="grid2" style="margin-top:12px"><button class="haupt" data-act="s-sponsor" data-n="fix" style="min-height:90px">${L("Fixum<br>80k pro Runde", "Fixed<br>80k per round")}</button><button data-act="s-sponsor" data-n="praemie" style="min-height:90px">${L("Punkteprämie<br>70k + 10k pro bisher erreichtem Punkt", "Points bonus<br>70k + 10k per point so far")}</button></div></section></div></div>`;
    return;
  }
  if (s === "sGeld" || (s === "sWarten" && sp.phase === "geld")) {
    const q = ui.q;
    const haupt = s === "sWarten" ? `<div class="aufgabe">${wartenText(ui.w)}</div><p class="mute">${L("Sobald du dran bist, erscheinen hier deine Möglichkeiten.", "Your options appear here as soon as it is your turn.")}</p>${NET.hostWartenHTML(ui.w)}${marktAnsichtHTML()}` : q.art === "aktion" ? aktionenHTML(q) : dialogHTML(q);
    const alt = marktRects();
    app.innerHTML = kopfSaison(L("Management-Phase", "Management phase")) + `<div class="band"><div class="wrap spiel"><section class="panel">${haupt}</section>
      <div style="display:grid;gap:18px">${vereinHTML()}<section class="panel"><h3>${L("Was passiert ist", "What happened")}</h3>${ereignisHTML(true)}</section>
      ${gegnerPanel()}</div></div></div>`;
    wechselAnimieren(alt);
    gesehen = sp.ereignisse.length;
    return;
  }
  if (s === "sWarten") {
    app.innerHTML = kopfSaison(L("Spieltag", "Matchday")) + `<div class="band"><div class="wrap spiel"><section class="panel"><div class="aufgabe">${wartenText(ui.w)}</div>${NET.hostWartenHTML(ui.w)}<h3 style="margin-top:14px">${L("Tabelle", "Table")}</h3>${tabelleHTML()}${torschuetzenHTML()}</section>
      <div style="display:grid;gap:18px">${vereinHTML()}<section class="panel"><h3>${L("Was passiert ist", "What happened")}</h3>${ereignisHTML(true)}</section></div></div></div>`;
    wechselAnimieren({});
    gesehen = sp.ereignisse.length;
    return;
  }
  if (s === "sZuschauen") return zeigeZuschauen();
  if (s === "sRunde" || s === "sEnde") {
    const ende = s === "sEnde";
    const runde = ende ? sp.plan.length : ui.q.runde;
    const erg = sp.ergebnisse.filter(e => e[0] === runde);
    const tab = sp.tabelle(true), meister = tab[0];
    const spielfrei = sp.teams.filter(t => !erg.some(e => e[1] === t.name || e[2] === t.name));
    const knopf = ende ? `<button class="haupt" data-act="${NET.aktiv() ? "menue" : "s-setup"}">${NET.aktiv() ? L("Hauptmenü", "Main menu") : L("Neue Saison", "New season")}</button>${NET.aktiv() ? "" : `<button data-act="menue">${L("Hauptmenü", "Main menu")}</button>`}`
      : ui.sAntwort ? `<button class="haupt" data-act="s-weiter">${runde < sp.plan.length ? L(`Weiter zu Runde ${runde + 1}`, `On to round ${runde + 1}`) : L("Zur Abschlusstabelle", "To the final table")}</button>`
      : `<span class="mute">${ui.wartenAuf && ui.wartenAuf.length ? L("Warte auf: ", "Waiting for: ") + esc(ui.wartenAuf.join(", ")) : L("Warte auf die anderen …", "Waiting for the others …")}</span>`;
    app.innerHTML = kopfSaison(ende ? L("Saisonende", "End of season") : L(`Runde ${runde} beendet`, `Round ${runde} finished`)) + `<div class="band"><div class="wrap spiel">
      <section class="panel">${ende ? `<div class="torflash">${meister === ichT() ? L("Du bist Meister!", "You are champion!") : esc(meister.name) + L(" ist Meister", " are champions")}</div>` : ""}
        <h3>${L(`Ergebnisse Runde ${runde}`, `Results round ${runde}`)}</h3>${erg.map(([, h, g, a, b]) => `<div class="begegnung">${mitW(h)}<b>${a}:${b}</b>${mitW(g)}</div>`).join("")}
        ${spielfrei.length ? `<p class="mute klein-t">${L("Spielfrei", "Bye")}: ${esc(spielfrei.map(t => t.name).join(", "))}</p>` : ""}
        <h3 style="margin-top:18px">${L("Tabelle", "Table")}</h3>${leistenHTML()}${tabelleHTML()}${torschuetzenHTML()}
        ${ende ? "" : transfersHTML(runde)}
        <div class="zeile" style="margin-top:12px">${knopf}</div></section>
      <div style="display:grid;gap:18px">${vereinHTML()}<section class="panel"><h3>${L(`Runde ${runde} im Überblick`, `Round ${runde} at a glance`)}</h3>${ereignisHTML(true)}</section></div></div></div>`;
    wechselAnimieren({});
    gesehen = sp.ereignisse.length;
  }
}
// Zuschauen: ein Match, an dem man selbst nicht beteiligt ist
let zuschauDaten = null;   // beim Gast: {namen, tore, pos, duelle, log}
function zeigeZuschauen() {
  if (ui.seite !== "sZuschauen") return;
  const d = m && ich < 0 ? { namen: mNamen(), tore: m.tore, pos: m.pos, duelle: m.duelle, halb: m.halbzeiten === 2 ? m.halb : 0, log, ende: m.vorbei() } : zuschauDaten;
  if (!d) return;
  const vt = sp && d.namen.map(n => sp.teams.find(t => t.name === n));
  app.innerHTML = `<div class="stadion"><div class="wrap">${scoreHTML(d.namen, d.tore, [L("Heim", "Home"), L("Gast", "Away")])}
    ${brettHTML(d.pos, vt && vt[0] && vt[1] ? vt : null, 0)}<div class="statusleiste">${d.halb ? `<span><b>${halbTxt(d.halb)}</b></span>` : ""}<span>${L("Duell", "Duel")} <b>${d.duelle}</b></span><span>${d.ende ? L("Abpfiff", "Full time") : L("Du schaust zu.", "You are watching.")}</span></div></div></div>
    <div class="band"><div class="wrap spiel"><section class="panel"><h3>${L("Spielverlauf", "Match log")}</h3><div class="log">${d.log.map(l => `<div>${esc(evText(l, d.namen))}</div>`).join("") || `<div class="mute">${L("Noch kein Duell.", "No duel yet.")}</div>`}</div></section>
    <div style="display:grid;gap:18px">${d.namen.map(n => NET.hostWartenHTML({ wer: n })).join("")}${sp ? `<section class="panel"><h3>${L("Tabelle", "Table")}</h3>${tabelleHTML()}${torschuetzenHTML()}</section>` : ""}</div></div></div>`;
}

// ---------------------------------------------------------------- Hintergrundmusik: beim Laden immer aus, die Datei wird erst beim ersten Einschalten geholt.
// Der Knopf nennt, was ein Klick bewirkt (Wunsch vom 31.12.): bei Stille „Musik an“, bei laufender Musik „Musik aus“.
let musik = null, musikAn = false;
const musikHTML = () => `<span class="musik"><button class="klein" data-act="musik">${musikAn ? "🔇 " + L("Musik aus", "Music off") : "🔊 " + L("Musik an", "Music on")}</button><small lang="en">Tribute to Baggio and Manchester United the Double, 1995 by Krisalis Software</small></span>`;
function musikSchalten() {
  if (musikAn) { musikAn = false; musik.pause(); return render(); }
  if (!musik) { musik = new Audio("musik.mp3?v=19"); musik.loop = true; musik.volume = 0.5; }
  musikAn = true; render();
  const p = musik.play();
  if (p) p.catch(e => { if (!musikAn) return; console.warn("musik", e); musikAn = false; render(); alertBox(L("Die Musik konnte nicht abgespielt werden.", "The music could not be played.")); });
}
function render() {
  const s = ui.seite;
  const knopf = (act, txt) => `<button class="klein" data-act="${act}">${txt}</button>`;
  const sprachKnopf = `<button class="klein" data-act="sprache" aria-label="${L("Sprache: Deutsch. Auf Englisch umschalten", "Language: English. Switch to German")}">${T.sprache === "en" ? "🇩🇪 Deutsch" : "🇬🇧 English"}</button>`;
  kopfknoepfe.innerHTML = musikHTML() + sprachKnopf + `<button class="klein" data-act="regeln">${L("Regeln", "Rules")}</button>` + (s === "start" ? "" : NET.aktiv() ? NET.kopfHTML() : s === "match" && kontext.modus === "frei" ? knopf("abbrechen", L("Match beenden", "End match")) : knopf("menue", L("Hauptmenü", "Main menu")));
  copyrightZeigen();
  planzeileZeigen(s);
  document.getElementById("untertitel").textContent = L("Regelstand Version 21", "Rules version 21") + " · Online-Stand 24";
  document.title = L("Matchplan – der Fussballmanager", "Matchplan – The Football Manager"); document.getElementById("titel").innerHTML = `Matchplan <span>${L("der Fussballmanager", "The Football Manager")}</span>`;
  const leiste = document.querySelector(".mrechts"), rollte = leiste ? leiste.scrollTop : 0;
  if (s === "start") zeigeStart(); else if (s === "setup") zeigeSetup(); else if (s === "aufst") zeigeAufstellung();
  else if (s === "match") zeigeMatch(); else if (s[0] === "o" || s[0] === "g") NET.zeige(); else zeigeSaison();
  const neu = document.querySelector(".mrechts"); if (neu) neu.scrollTop = rollte;
  if (ui.scrollTop) { window.scrollTo(0, 0); ui.scrollTop = false; }
}

// ---------------------------------------------------------------- Eingaben
document.addEventListener("change", e => {
  const el = e.target, f = el.dataset.feld; if (!f) return;
  const t = setup.teams[+el.dataset.t];
  if (f === "name") t.name = el.value.trim() || t.name;
  else if (f === "staerke") setup.staerke = el.value;
  else if (f === "heim") setup.ichHeim = el.value === "1";
  else if (f === "preset") { presetAnwenden(t, el.value, setup.teams[1 - el.dataset.t].kader); aufst = null; }
  else if (f === "lizenz") { t.lizenz = +el.value; t.taktiken = t.taktiken.filter(n => TK[n].lizenz <= t.lizenz); }
  else if (f === "profil") t.profil = +el.value;
  speichernLS("fm_setup", setup); setTimeout(render);
});
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
  const a = el.dataset.act, i = +el.dataset.t, t = setup.teams[i], n = el.dataset.n, id = el.dataset.id === undefined ? null : +el.dataset.id;
  const sav = () => { speichernLS("fm_setup", setup); render(); };
  switch (a) {
    case "sprache": T.setzen(T.sprache === "en" ? "de" : "en"); render(); if (regelnOffen()) regelnZeigen(T.sprache); return;
    case "musik": return musikSchalten();
    case "variante": setup.variante = n; return sav();
    case "hzwahl": { if (!ui.sel || !ui.req) return; const l = ui.sel.baller; if (l.includes(id)) ui.sel.baller = l.filter(x => x !== id); else if (l.length < hzSoll()) l.push(id); return render(); }
    case "hzvorschlag": if (ui.req) ui.sel.baller = FM.antwortFaust(m, ui.req).map(b => b.id); return render();
    case "hzfertig": return ui.antwort && hzOk() ? ui.antwort(hzWahl()) : undefined;
    case "regeln": return regelnZeigen(T.sprache);
    case "spielplan": return spielplanZeigen();
    case "tutorial": return self.TUTORIAL && TUTORIAL.oeffnen(T.sprache);
    case "regeln-sp": return regelnZeigen(n);
    case "regeln-zu": return regelnZu();
    case "planart": planLang = n === "1"; return render();
    case "neuziehen": presetAnwenden(t, t.preset, setup.teams[1 - i].kader); if (i === 0) aufst = null; return sav();
    case "raus": t.kader = t.kader.filter(x => x !== id); if (i === 0) aufst = null; return sav();
    case "rein": { const v = +document.getElementById("neu" + i).value; if (!isNaN(v) && t.kader.length < freiMax()) t.kader.push(v); if (i === 0) aufst = null; return sav(); }
    case "taktik": if (el.checked) { if (!t.taktiken.includes(n)) t.taktiken.push(n); } else t.taktiken = t.taktiken.filter(x => x !== n); return sav();
    case "sk+": t.skills[n] = Math.min(4, (t.skills[n] || 0) + 1); return sav();
    case "sk-": t.skills[n] = Math.max(0, (t.skills[n] || 0) - 1); return sav();
    case "fit+": t.fitness = Math.min(12, t.fitness + 1); return sav();
    case "fit-": t.fitness = Math.max(0, t.fitness - 1); return sav();
    case "zurAufstellung":
      if (!setup.teams[0].kader.length || !setup.teams[1].kader.length) { alertBox(L("Beide Teams brauchen mindestens einen Baller.", "Both teams need at least one player.")); return; }
      ui = { seite: "aufst" }; return render();
    case "zurSetup": loeschenLS("fm_match"); m = null; ui = { seite: "setup" }; return render();
    case "vorschlag": aufst = FM.kiAufstellung(aufstKader(), aufstMax()).map(b => b.id); return render();
    case "aufst": if (aufst.includes(id)) aufst = aufst.filter(x => x !== id); else if (aufst.length < aufstMax()) aufst.push(id); return render();
    case "anpfiff": aufstKtx = null; return starteMatch();
    case "frei": aufstKtx = null; ui = { seite: "setup" }; return render();
    case "menue": NET.aus(); m = null; ui = { seite: "start" }; return render();
    case "fortsetzen": return fortsetzen();
    case "revanche": aufst = aufst || FM.kiAufstellung(setup.teams[0].kader.map(x => B[x])).map(b => b.id); return starteMatch();
    case "abbrechen": loeschenLS("fm_match"); m = null; ui = { seite: "start" }; return render();
    case "weiter": if (ui.resolve) { ui.grund = null; ui.grundTaktik = null; ui.resolve(); } return;
    case "wahl": {
      if (!ui.sel) return;
      const s = ui.sel, r = m.rolle(ich), einzeln = m.erstes || r === "T" || r === "S";
      if (s.baller.includes(id)) s.baller = s.baller.filter(x => x !== id);
      else { if (einzeln || s.skill) { s.baller = [id]; s.liegen = null; } else s.baller.push(id); }
      ui.fehler = zugFehler(selZug()); return render();
    }
    case "eng": {   // Räume eng machen an/aus; ohne das Modul fallen Baller weg, die den Abzug nicht verkraften
      const s = ui.sel; if (!s || ui.phase !== "legen") return; s.eng = !s.eng;
      const lk = m.liegen_kandidaten(ich, s.eng);
      if (s.eng && s.liegen === null && lk.length === 1) { s.liegen = lk[0].id; if (m.erstes || ["T", "S"].includes(m.rolle(ich)) || s.skill) s.baller = []; }
      if (!s.eng && s.liegen !== null && !lk.some(b => b.id === s.liegen)) s.liegen = null;
      ui.fehler = zugFehler(selZug()); return render();
    }
    case "linie": ui.sel.linie = id; ui.fehler = zugFehler(selZug()); return render();
    case "liegen": { const s = ui.sel; s.liegen = s.liegen === id ? null : id; if (s.liegen === null) s.eng = false; else if (!m.liegen_kandidaten(ich).some(b => b.id === id)) s.eng = true; if (s.liegen !== null && (m.erstes || ["T", "S"].includes(m.rolle(ich)) || s.skill)) s.baller = []; ui.fehler = zugFehler(selZug()); return render(); }
    case "skill": { const s = ui.sel; s.skill = s.skill === n ? null : n; if (s.skill && FM.zugN(selZug()) > 1) { s.baller = s.baller.slice(0, 1); if (s.baller.length) s.liegen = null; } ui.fehler = zugFehler(selZug()); return render(); }
    case "legen": {
      if (!ui.antwort) return;
      const z = selZug(); const f = zugFehler(z);
      if (f) { ui.fehler = f; return render(); }
      return ui.antwort(FM.zugN(z) ? z : { baller: [] });
    }
    case "tipp": return tippRechnen();
    case "tippUebernehmen": {
      const best = ui.tipp && ui.tipp.liste[0]; if (!best) return;
      ui.sel = { baller: best.zug.baller.map(b => b.id), liegen: best.zug.liegen ? best.zug.liegen.id : null, skill: best.zug.skill || null, eng: !!best.zug.eng };
      if (ui.sel.skill && SK[ui.sel.skill].linie) ui.sel.linie = m.letzte[ich].slice().sort((a, b) => b.V - a.V)[0].id;
      ui.fehler = zugFehler(selZug()); return render();
    }
    case "tkwahl": return ui.antwort && ui.antwort(n || null);
    case "abwerfen": case "zurueck": return ui.antwort && ui.antwort(B[id]);
  }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && ui.phase === "ergebnis" && ui.resolve && !(e.target.closest && e.target.closest("input,select"))) { e.preventDefault(); ui.grund = null; ui.grundTaktik = null; ui.resolve(); } });
function alertBox(txt) { const d = document.createElement("div"); d.className = "hinweis"; d.textContent = txt; app.prepend(d); setTimeout(() => d.remove(), 4000); }

// ---------------------------------------------------------------- Saison-Eingaben
document.addEventListener("change", e => {
  const el = e.target, f = el.dataset.sfeld; if (!f) return;
  const i = +el.dataset.i;
  if (f === "name") ssetup.name = el.value.trim() || ssetup.name;
  else if (f === "sitz") ssetup.sitz = el.value;
  else if (f === "gname") ssetup.gegner[i].name = el.value.trim() || ssetup.gegner[i].name;
  else if (f === "gstr") ssetup.gegner[i].strategie = el.value;
  else if (f === "gst") ssetup.gegner[i].staerke = el.value;
  else return NET.feld(f, i, el.value);
  sSave(); setTimeout(render);
});
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (a.slice(0, 2) === "o-" || a.slice(0, 2) === "g-") return NET.klick(a, el);
  if (a.slice(0, 2) !== "s-") return;
  const id = el.dataset.id === undefined ? null : +el.dataset.id, n = el.dataset.n;
  const antw = x => ui.sAntwort && ui.sAntwort(x);
  switch (a) {
    case "s-setup": ui = { seite: "sSetup" }; return render();
    case "s-mehr": if (ssetup.gegner.length < 5) { const frei = VEREINE.filter(v => v !== ssetup.name && !ssetup.gegner.some(g => g.name === v)); ssetup.gegner.push({ name: frei[0] || "KI-Verein", strategie: "wahl", staerke: "stark" }); } sSave(); return render();
    case "s-weniger": if (ssetup.gegner.length > 1) ssetup.gegner.pop(); sSave(); return render();
    case "s-variante": ssetup.variante = n; sSave(); return render();
    case "s-start": return starteSaison();
    case "s-wappen": vereinWaehlen(ssetup, n); sSave(); return render();
    case "s-fortsetzen": return saisonFortsetzen();
    case "s-sponsor": return antw(n);
    case "s-passen": return antw(null);
    case "s-akt": {
      const raw = JSON.parse(el.dataset.a);
      return antw(raw.map(x => x && typeof x === "object" && "id" in x ? B[x.id] : x));
    }
    case "s-gebot": {
      const inp = document.getElementById("g_" + id); const v = Math.round(+inp.value);
      if (!(v >= 0)) return;
      return antw([el.dataset.art, B[id], v]);
    }
    case "s-kfrage": ui.kFrage = id; return render();
    case "s-kuendigen": ui.kFrage = null; return antw({ kuendigen: B[id] });
    case "s-voll": return antw(B[id]);
    case "s-matchen": return antw(n === "1");
    case "s-sofort": { const v = Math.round(+document.getElementById("sofort").value); return antw(v >= 0 ? v : null); }
    case "s-sofort-nein": return antw(null);
    case "s-anpfiff": return antw(aufst.map(x => B[x]));
    case "s-matchFertig": if (kontext.fertig) { const f = kontext.fertig; kontext.fertig = null; f(); render(); } return;
    case "s-weiter": return antw(true);
  }
});

// ---------------------------------------------------------------- Serialisierung (Netz)
// Baller werden zu {$b:id}, Vereine der Saison zu {$t:index}; alles andere wird kopiert.
function ser(x, teams) {
  if (x === null || x === undefined || typeof x !== "object") return x;
  if (Array.isArray(x)) return x.map(y => ser(y, teams));
  if (typeof x.id === "number" && B[x.id] === x) return { $b: x.id };
  if (teams) { const i = teams.indexOf(x); if (i >= 0) return { $t: i }; }
  if (x instanceof FM.Match || x instanceof Map) return null;
  if (x instanceof Set) return [...x].map(y => ser(y, teams));
  const o = {}; for (const k of Object.keys(x)) o[k] = ser(x[k], teams); return o;
}
function deser(x, teams) {
  if (x === null || x === undefined || typeof x !== "object") return x;
  if (Array.isArray(x)) return x.map(y => deser(y, teams));
  if ("$b" in x) return B[x.$b];
  if ("$t" in x) return teams ? teams[x.$t] : null;
  const o = {}; for (const k of Object.keys(x)) o[k] = deser(x[k], teams); return o;
}

// ================================================================ Online (PeerJS)
const NET = self.FM_ONLINE({
  FM, FS, T, L, esc, rnd32, speichernLS, lesenLS, loeschenLS, ser, deser, STAERKE, STRAT_KEYS, VEREINE, kiCfgListe, kiZeilenHTML, vereineUmstellen, vereinWaehlen, wappenWahl, saisonInfo, variantenWahl, varianteVon, VARIANTEN,
  get: () => ({ sp, m, ich, ui, log, kontext, meinVerein, fernSeiten }),
  set: o => { if ("sp" in o) sp = o.sp; if ("m" in o) m = o.m; if ("ich" in o) ich = o.ich; if ("ui" in o) ui = o.ui; if ("log" in o) log = o.log; if ("kontext" in o) kontext = o.kontext; if ("meinVerein" in o) meinVerein = o.meinVerein; if ("gesehen" in o) gesehen = o.gesehen; if ("zuschauDaten" in o) zuschauDaten = o.zuschauDaten; },
  render, frageZeigen, sFrage, saisonSchleife, kiAntwort, zeigeZuschauen, app
});

// ---------------------------------------------------------------- Kopfzeile: Copyright und Kontakt (Adresse wird erst hier zusammengesetzt, gegen Spam-Bots)
function copyrightZeigen() {
  const el = document.getElementById("copyright"); if (!el) return;
  const adr = ["WWallinger", "gmx.at"].join("@");
  el.innerHTML = `© 2026 Wilhelm Wallinger · ${L("Dein Feedback direkt an", "Your feedback directly to")} <a href="mailto:${adr}">${adr}</a>`;
  const th = document.getElementById("testhinweis");
  if (th) th.innerHTML = L(`<b>Testversion</b> · Alle Rechte vorbehalten · Weitergabe nicht erlaubt · <a href="rechtliches.html">Rechtliches</a>`, `<b>Test version</b> · All rights reserved · Please do not share · <a href="rechtliches.html">Legal notice</a>`);
}

// ---------------------------------------------------------------- Torschützenliste (nur laufende Saison)
function torschuetzenHTML() {
  const l = Object.entries(sp.torschuetzen || {}).map(([id, e]) => ({ b: B[+id], n: e.n, team: e.team })).filter(x => x.b)
    .sort((a, b) => b.n - a.n || a.b.nach.localeCompare(b.b.nach)).slice(0, 10);
  const mein = ichT() && ichT().name;
  let rang = 0, vorher = null;
  const zeilen = l.map((x, i) => { if (x.n !== vorher) { rang = i + 1; vorher = x.n; } return `<tr class="${x.team === mein ? "ich" : ""}"><td>${rang}</td><td><b>${esc(x.b.name)}</b><br><small class="mute">${esc(T.typ(x.b.typ))}</small></td><td>${mitW(x.team)}</td><td style="text-align:center"><b>${x.n}</b></td></tr>`; }).join("");
  return `<h3 style="margin-top:18px">${L("Torschützenliste", "Top scorers")}</h3>${l.length ? `<div class="scroll"><table class="tab torsch"><thead><tr><th>#</th><th>${L("Spieler", "Player")}</th><th>${L("Verein", "Club")}</th><th>${L("Tore", "Goals")}</th></tr></thead><tbody>${zeilen}</tbody></table></div>` : `<p class="mute">${L("Noch keine Tore in dieser Saison.", "No goals yet this season.")}</p>`}`;
}

// ---------------------------------------------------------------- Transfers: Übersicht der Runde und Wechsel-Animation
function transfersHTML(runde) {
  const ev = sp.ereignisse.filter(e => e.runde === runde && e.b !== undefined && B[e.b]);
  if (!ev.length) return "";
  return `<h3 style="margin-top:18px">${L("Transfers dieser Runde", "Transfers this round")}</h3><div class="transfers">${ev.map(e => {
    const b = B[e.b];
    return e.weg ? `<div class="transfer weg"><span><b>${esc(b.name)}</b> <small class="mute">${esc(T.typ(b.typ))}</small></span><span>${mitW(e.von)} → ${L("aus dem Spiel", "out of the game")}</span></div>`
      : `<div class="transfer"><span><b>${esc(b.name)}</b> <small class="mute">${esc(T.typ(b.typ))}</small></span><span>→ ${mitW(e.an)}</span><b>${geld(e.preis)}</b></div>`; }).join("")}</div>`;
}
function marktAnsichtHTML() {
  if (!sp || !sp.auslage || !sp.auslage.size) return "";
  const karten = [...sp.auslage.keys()].sort((a, b) => (sp.auktionen.has(b) - sp.auktionen.has(a)) || FS.mindest(b) - FS.mindest(a) || FM.feldwert(b) - FM.feldwert(a)).map(b => {
    const au = sp.auktionen.get(b);
    return `<div data-markt="${b.id}" class="${au ? "auktion" : ""}">${karteHTML(b)}${au ? `<div class="klein-t"><b>${L("Auktion", "Auction")}:</b> ${geld(au.preis)} ${L("von", "from")} ${esc(au.hoechst.name)}</div>` : `<div class="mute klein-t">${L("ab", "from")} ${geld(FS.mindest(b))}</div>`}</div>`;
  }).join("");
  return `<div style="margin-top:14px">${box(L("Transfermarkt", "Transfer market"), `${sp.auslage.size} ${L("Baller", "players")}`, `<div class="kader markt">${karten}</div>`, "markt")}</div>`;
}
function marktRects() {
  const r = {};
  document.querySelectorAll("[data-markt]").forEach(el => { const k = el.querySelector(".karte") || el; r[el.dataset.markt] = k.getBoundingClientRect(); });
  return r;
}
function wechselAnimieren(alt) {
  if (!sp || gesehen >= sp.ereignisse.length) return;
  const neu = sp.ereignisse.slice(gesehen).filter(e => e.b !== undefined && e.an && B[e.b]);
  if (!neu.length) return;
  const ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  neu.forEach((e, i) => {
    const ziel = [...document.querySelectorAll("[data-team]")].find(el => el.dataset.team === e.an);
    if (!ziel) return;
    const zr = ziel.getBoundingClientRect();
    const pulsen = () => { ziel.classList.remove("zugang"); void ziel.offsetWidth; ziel.classList.add("zugang"); setTimeout(() => ziel.classList.remove("zugang"), 1600); };
    if (ruhig || !document.body.animate) return setTimeout(pulsen, i * 300);
    const q = alt[e.b] || { left: window.innerWidth / 2 - 80, top: window.innerHeight / 2 - 120, width: 160, height: 240 };
    const fl = document.createElement("div");
    fl.className = "wechselflug"; fl.setAttribute("aria-hidden", "true");
    fl.style.cssText = `left:${q.left}px;top:${q.top}px;width:${q.width}px`;
    fl.innerHTML = karteHTML(B[e.b]) + `<span class="wechselschild">→ ${esc(e.an)} · ${geld(e.preis)}</span>`;
    document.body.appendChild(fl);
    const dx = zr.left + zr.width / 2 - (q.left + q.width / 2), dy = zr.top + zr.height / 2 - (q.top + q.height / 2);
    const a = fl.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: "translate(0,-14px) scale(1.06)", opacity: 1, offset: 0.25 },
      { transform: `translate(${dx}px,${dy}px) scale(0.18)`, opacity: 0.3 }
    ], { duration: 1300, delay: i * 450, easing: "cubic-bezier(.5,0,.3,1)", fill: "both" });
    a.onfinish = () => { fl.remove(); pulsen(); };
  });
}

// ---------------------------------------------------------------- Spielplan im Kopf: nächstes Match oder spielfrei, Klick öffnet den ganzen Spielplan
function planInfo() {
  if (!sp || !sp.plan || !sp.teams) return null;
  const me = ichT(), mi = me ? sp.teams.indexOf(me) : -1, N = sp.plan.length;
  const gespielt = (r, h, g) => sp.ergebnisse.find(e => e[0] === r + 1 && e[1] === sp.teams[h].name && e[2] === sp.teams[g].name);
  let naechstes = null;
  if (mi >= 0) for (let r = Math.max(0, sp.runde - 1); r < N && !naechstes; r++) {
    const p = sp.plan[r].find(([h, g]) => h === mi || g === mi);
    if (!p) naechstes = { r, frei: true };
    else if (!gespielt(r, p[0], p[1])) naechstes = { r, h: p[0], g: p[1] };
  }
  return { me, mi, N, runde: Math.max(1, sp.runde), naechstes, gespielt };
}
function planzeileZeigen(s) {
  const el = document.getElementById("planzeile"); if (!el) return;
  const pi = (s !== "start" && s !== "setup" && s !== "aufst" && !(s === "match" && kontext.modus === "frei")) ? planInfo() : null;
  if (!pi) { el.hidden = true; el.innerHTML = ""; return; }
  const n = pi.naechstes, name = i => esc(sp.teams[i].name);
  let txt;
  if (sp.fertig || !n) txt = L("Saison beendet", "Season finished");
  else if (n.frei) txt = `${L(`Runde ${n.r + 1}`, `Round ${n.r + 1}`)}: <b>${L("Du hast spielfrei", "You have a bye")}</b>`;
  else txt = `${L(`Runde ${n.r + 1}`, `Round ${n.r + 1}`)}: <b>${name(n.h)}</b> <span class="mute2">${L("(Heim)", "(home)")}</span> ${L("gegen", "vs")} <b>${name(n.g)}</b>${n.h === pi.mi ? ` · ${L("du spielst zu Hause", "you play at home")}` : ` · ${L("du spielst auswärts", "you play away")}`}`;
  el.innerHTML = `<button class="planknopf" data-act="spielplan" aria-label="${L("Ganzen Spielplan zeigen", "Show the full fixture list")}">
    <span class="plan-runde">${L(`Runde ${pi.runde}/${pi.N}`, `Round ${pi.runde}/${pi.N}`)}</span><span class="plan-text">${pi.mi >= 0 ? `${L("Nächstes Match", "Next match")} · ${txt}` : ""}</span><span class="plan-mehr">${L("Spielplan ▾", "Fixtures ▾")}</span></button>`;
  el.hidden = false;
}
function spielplanZeigen() {
  const pi = planInfo(); if (!pi) return;
  let box = document.getElementById("planBox");
  if (!box) {
    box = document.createElement("div"); box.id = "planBox"; box.className = "regeln-hg";
    box.addEventListener("click", e => { if (e.target === box || e.target.closest("[data-act=plan-zu]")) box.hidden = true; });
    document.body.appendChild(box);
  }
  const name = i => (i === pi.mi ? `<b>${esc(sp.teams[i].name)}</b>` : esc(sp.teams[i].name));
  const zeilen = sp.plan.map((paare, r) => {
    const frei = sp.teams.map((_, i) => i).filter(i => !paare.some(p => p.includes(i)));
    const spiele = paare.map(([h, g]) => { const e = pi.gespielt(r, h, g); return `<div class="plan-spiel${h === pi.mi || g === pi.mi ? " mein" : ""}">${name(h)} – ${name(g)} <span class="plan-erg">${e ? `${e[3]}:${e[4]}` : "–:–"}</span></div>`; }).join("");
    const fr = frei.length ? `<div class="plan-spiel${frei.includes(pi.mi) ? " mein" : ""}">${L("Spielfrei", "Bye")}: ${frei.map(name).join(", ")}</div>` : "";
    return `<tr class="${r + 1 === pi.runde && !sp.fertig ? "jetzt" : ""}"><th>${L("Runde", "Round")} ${r + 1}</th><td>${spiele}${fr}</td></tr>`;
  }).join("");
  box.innerHTML = `<div class="regeln-fenster plan-fenster" role="dialog" aria-modal="true" aria-labelledby="planTitel">
    <div class="regeln-kopf"><h2 id="planTitel">${L("Spielplan", "Fixtures")}</h2><button class="klein" data-act="plan-zu" aria-label="${L("Schließen", "Close")}">✕</button></div>
    <div class="regeln-text"><table class="plan-tab"><tbody>${zeilen}</tbody></table><p class="mute">${L("Heim steht jeweils zuerst.", "The home team is listed first.")}</p></div></div>`;
  box.hidden = false; box.querySelector("[data-act=plan-zu]").focus();
}
document.addEventListener("keydown", e => { const b = document.getElementById("planBox"); if (e.key === "Escape" && b && !b.hidden) b.hidden = true; });
const start = new URLSearchParams(location.search).get("raum");
if (start) NET.beitretenSeite(start); else render();
}

// ---------------------------------------------------------------- Spielregeln (Version 18) zum Nachlesen, Deutsch und Englisch
function regelnOffen() { const b = document.getElementById("regelnBox"); return !!(b && !b.hidden); }
function regelnZeigen(spr) {
  let box = document.getElementById("regelnBox");
  if (!box) {
    box = document.createElement("div"); box.id = "regelnBox"; box.className = "regeln-hg";
    box.addEventListener("click", e => {
      if (e.target === box) return regelnZu();
      const a = e.target.closest && e.target.closest("a[href^='#']");
      if (a) { e.preventDefault(); const z = box.querySelector(".regeln-text [id='" + decodeURIComponent(a.getAttribute("href").slice(1)) + "']"); if (z) z.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    document.body.appendChild(box);
  }
  const en = spr === "en";
  box.innerHTML = `<div class="regeln-fenster" role="dialog" aria-modal="true" aria-labelledby="regelnTitel">
    <div class="regeln-kopf"><h2 id="regelnTitel">${en ? "Rules" : "Anleitung"}</h2><span class="zeile">
      <button class="klein ${en ? "" : "an"}" data-act="regeln-sp" data-n="de">Deutsch</button><button class="klein ${en ? "an" : ""}" data-act="regeln-sp" data-n="en">English</button>
      <button class="klein" data-act="regeln-zu" aria-label="${en ? "Close" : "Schließen"}">✕</button></span></div>
    <div class="regeln-text">${(self.REGELN || {})[en ? "en" : "de"] || ""}</div></div>`;
  box.hidden = false;
  box.querySelector("[data-act=regeln-zu]").focus();
}
function regelnZu() { const b = document.getElementById("regelnBox"); if (b) b.hidden = true; }
document.addEventListener("keydown", e => { if (e.key === "Escape" && regelnOffen()) regelnZu(); });

