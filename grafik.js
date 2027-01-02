/* Matchplan – Grafikbausteine im Look des gedruckten Prototyps:
   Wappen, Spielerkarten, Skill-Karten, Taktik-Chips, Bonus-Schienen. Liefert nur HTML-Text, keine Spiellogik. */
(function (root) {
"use strict";
const T = root.FMT, FM = root.FM, L = T.L;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------------------------------------------------------------- Vereine und Wappen
const SCHILD = '<path d="M6 6H94V58C94 92 72 106 50 116C28 106 6 92 6 58Z" fill="currentColor"/><path d="M50 6H94V58C94 92 72 106 50 116Z" fill="#000" opacity=".22"/><path d="M13 13H87V58C87 87 69 99 50 108C31 99 13 87 13 58Z" fill="none" stroke="#fff" stroke-width="3"/>';
const KREIS = '<circle cx="50" cy="60" r="48" fill="currentColor"/><path d="M50 12A48 48 0 0 1 50 108Z" fill="#000" opacity=".22"/><circle cx="50" cy="60" r="40" fill="none" stroke="#fff" stroke-width="3"/>';
const welle = y => `<path d="M22 ${y}q7 -7 14 0t14 0t14 0t14 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
const VEREINE = [
  { name: "Westmoor United", farbe: "#c62828", svg: SCHILD + '<path d="M50 22 55.3 36.7 70.9 37.2 58.6 46.8 62.9 61.8 50 53 37.1 61.8 41.4 46.8 29.1 37.2 44.7 36.7Z" fill="#fff"/><path d="M13 70H87V82H13Z" fill="#fff"/>' },
  { name: "Kelbrook Rovers", farbe: "#1f5fbf", svg: KREIS + welle(48) + welle(62) + welle(76) },
  { name: "Ashcombe Rangers", farbe: "#d99a00", svg: SCHILD + '<path d="M50 20 68 46H58L74 68H60L78 90H55V100H45V90H22L40 68H26L42 46H32Z" fill="#fff"/>' },
  { name: "Blackthorn Athletic", farbe: "#2b2b2b", svg: SCHILD + '<path d="M18 62 50 34 82 62V74L50 46 18 74Z" fill="#fff"/><path d="M24 84 50 61 76 84V94L50 72 24 94Z" fill="#fff"/>' },
  { name: "Stonebridge Wanderers", farbe: "#6a3fa0", svg: SCHILD + '<path d="M20 38h8v6h8v-6h8v6h12v-6h8v6h8v-6h8v14H20Z" fill="#fff"/><path d="M20 56H80V84H70V78A20 18 0 0 0 30 78V84H20Z" fill="#fff"/><path d="M34 95q4 -4.5 8 0t8 0t8 0t8 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' },
  { name: "Fenwick Albion", farbe: "#e0620d", svg: KREIS + '<path d="M32 34h8v7h6v-7h8v7h6v-7h8v20h-4v36H36V54h-4Z" fill="#fff"/><path d="M45 90V78a5 5 0 0 1 10 0V90Z" fill="currentColor"/>' }
];
// Wappen-Nummern für eine Liste von Vereinsnamen: eigener Name zuerst, freie Wappen der Reihe nach für alle anderen
function nummern(namen) {
  const n = namen.map(x => VEREINE.findIndex(v => v.name === x)), belegt = new Set(n.filter(x => x >= 0));
  return n.map(x => { if (x >= 0) return x; let i = 0; while (belegt.has(i) && i < 5) i++; belegt.add(i); return i; });
}
const wappenNr = (i, cls) => `<svg class="wappen ${cls || ""}" viewBox="0 0 100 120" style="color:${VEREINE[i].farbe}" aria-hidden="true">${VEREINE[i].svg}</svg>`;

// ---------------------------------------------------------------- Spielerkarten
const PREIS = { Amateur: 0, Jungprofi: 10, "Leistungsträger": 20, "Schlüsselspieler": 30, Star: 50 };
const SP = 14, ZE = 11;
const portraet = b => `<i class="kopf" style="background-position:${(b.bild % SP) / (SP - 1) * 100}% ${Math.floor(b.bild / SP) / (ZE - 1) * 100}%"></i>`;
const nameGr = (n, max, breite) => Math.min(max, breite / (0.68 * n.length)).toFixed(2);
/* opt: act, sel, r (Rolle, hervorgehoben), abzug, zusatz (Streifen), mini (ohne Klick) */
function spielerkarte(b, opt) {
  opt = opt || {};
  const r = opt.r, tag = opt.act ? "button" : "div";
  const wert = r ? b[r] - (opt.abzug || 0) : null;
  const zeilen = "SAMVT".split("").map(k => `<span class="w ${k === r ? "on" : ""}"><small>${T.kz(k)}</small><b>${b[k]}</b><i><u style="width:${b[k] * 5}%"></u></i></span>`).join("");
  return `<${tag} class="karte t-${esc(b.typ)} ${opt.sel ? "sel" : ""}" ${opt.act ? `data-act="${opt.act}" data-id="${b.id}" aria-pressed="${!!opt.sel}"` : ""} aria-label="${esc(b.name + ", " + T.typ(b.typ) + ", " + "SAMVT".split("").map(k => T.rolle(k) + " " + b[k]).join(", "))}"><span class="kfl">
    <span class="kk"><span>${esc(T.typ(b.typ))}</span><b>${PREIS[b.typ]}k</b></span>
    <span class="kw">${zeilen}</span>
    <span class="kb">${portraet(b)}${b.tw ? `<em>${L("TORWART", "KEEPER")}</em>` : ""}${r ? `<strong>${wert}${opt.abzug ? `<small>${b[r]}−${opt.abzug}</small>` : ""}</strong>` : ""}</span>
    <span class="ks"><small>${L("SUMME", "TOTAL")}</small> ${b.S + b.A + b.M + b.V}</span>
    <span class="kn"><small>${esc(b.vor)}</small><b style="font-size:${nameGr(b.nach, 10.4, 83)}cqw">${esc(b.nach)}</b></span>
    ${opt.zusatz ? `<span class="kz">${esc(opt.zusatz)}</span>` : ""}</span></${tag}>`;
}
const ruecken = n => `<span class="ruecken" aria-hidden="true">${"<i></i>".repeat(n)}</span>`;

// ---------------------------------------------------------------- Skill-Karten
const ORT = { T: ["eigener Strafraum", "own penalty area"], V: ["eigene Zone", "own zone"], M: ["Mittelkreis", "centre circle"], A: ["gegnerische Zone", "opponent's zone"], S: ["gegnerischer Strafraum", "opponent's area"] };
const GRUND = {
  "Linienklärung": ["Sperre wegen Torraubs", "Denying a goal"], "Grätsche letzter Mann": ["Rot als letzter Mann", "Red card as last man"],
  "Zidane-Doppelrolle": ["Bänderzerrung", "Ligament strain"], "SprintRakete": ["Muskelzerrung", "Muscle strain"],
  "Torriecher": ["Psychologische Pause wegen Ladehemmung", "Mental break: goal drought"]
};
/* opt: act, sel, jetzt (spielbar), aus, weg (gespielt), n (Anzahl), kurz */
function skillkarte(n, opt) {
  opt = opt || {};
  const d = FM.SKILLS[n], tag = opt.act ? "button" : "div", nm = T.skill(n), g = GRUND[n];
  const lang = Math.max(...nm.split(/[ ]/).map(x => x.length));
  return `<${tag} class="skarte ${opt.sel ? "sel" : ""} ${opt.jetzt ? "jetzt" : ""} ${opt.weg ? "weg" : ""} ${opt.kurz ? "kurz" : ""}" ${opt.act ? `data-act="${opt.act}" ${opt.daten || `data-n="${esc(n)}"`} aria-pressed="${!!opt.sel}"` : ""} ${opt.aus ? "disabled" : ""} title="${esc(opt.titel || T.skText(n))}"><span class="kfl">
    <span class="kk"><span>SKILL-MOVE</span><span class="ko"><b>${esc(T.rolle(d.rolle))}</b><small>${L(...ORT[d.rolle])}</small></span></span>
    <span class="kw"><span class="w"><small>${L("W6", "DICE")}</small><b>${d.wuerfel ? "+" + d.wuerfel : 0}</b></span><span class="w ${d.sperre ? "ja" : ""}"><small>${L("SPERRE", "BAN")}</small><b>${d.sperre ? L("JA", "YES") : L("NEIN", "NO")}</b></span></span>
    <span class="kt"><span>${esc(T.skText(n))}</span>${g ? `<span class="kg"><small>${L("SPERRGRUND", "REASON")}</small>${esc(L(...g))}</span>` : ""}</span>
    <span class="kn"><b style="font-size:${nameGr("x".repeat(lang), nm.length > 13 ? 8 : 10, 84)}cqw">${esc(nm)}</b></span>
    ${opt.n > 1 ? `<span class="anz">×${opt.n}</span>` : ""}${opt.weg ? `<span class="stempel">${L("GESPIELT", "PLAYED")}</span>` : ""}</span></${tag}>`;
}
const SKURZ = { "Tödlicher Pass": ["Sieg: Ball in den Strafraum", "Win: ball into the area"], "Weitschuss": ["Sieg: sofort Torschuss − W6", "Win: shoot at once, − 1 die"], "Linienklärung": ["+ Verteidigung", "+ defence"], "Spekulieren auf Abpraller": ["Niederlage: Ball bleibt im Strafraum", "Loss: ball stays in the area"] };
// kleine Karte für die Leiste am Spieltag
function skillzeile(n, opt) {
  opt = opt || {};
  const d = FM.SKILLS[n], tag = opt.act ? "button" : "div";
  return `<${tag} class="szeile ${opt.sel ? "sel" : ""} ${opt.jetzt ? "jetzt" : ""} ${opt.weg ? "weg" : ""}" ${opt.act ? `data-act="${opt.act}" data-n="${esc(n)}" aria-pressed="${!!opt.sel}"` : ""} title="${esc(T.skText(n))}">
    <span class="zk"><span>${esc(T.rolle(d.rolle))}</span><b>${d.wuerfel ? "+" + d.wuerfel + " " + L("W6", d.wuerfel > 1 ? "dice" : "die") : ""}</b></span>
    <span class="zt"><b>${esc(T.skill(n))}${opt.n > 1 ? ` <i>×${opt.n}</i>` : ""}</b><small>${opt.weg ? L("Gespielt", "Played") : esc(opt.knapp ? [SKURZ[n] ? L(...SKURZ[n]) : "", d.sperre ? L("Sperre bei Niederlage", "Ban if you lose") : ""].filter(Boolean).join(" · ") : T.skText(n))}</small></span></${tag}>`;
}

// ---------------------------------------------------------------- Taktik-Chips
const WANN = { sieg: ["Nach Sieg", "After a win"], niederlage: ["Nach Niederlage", "After a loss"], beides: ["Nach Sieg oder Niederlage", "After a win or loss"], liegen: ["Jederzeit, vor dem Legen", "Any time, before playing"] };
const CHIP = {
  "Räume eng machen": ["Bei der Ansage, wenn du einen Baller per Fitness-Marker liegen lässt", "Der liegende Baller verliert in diesem Duell nichts", "When announcing, if you keep a player on with a fitness token", "The player kept on loses nothing in this duel"],
  "Raumdeckung": ["Duell gewonnen oder verloren", "Der Gegner wirft einen Baller seiner Wahl von der Hand ab", "Duel won or lost", "Your opponent discards one player of their choice from their hand"],
  "Manndeckung": ["Duell gewonnen oder verloren; beide haben noch mindestens einen Baller auf der Hand", "Eigenen Baller nach Wahl ablegen und verdeckt einen aus der Hand des Gegners ziehen. Beide sind für dieses Match aus dem Spiel", "Duel won or lost; both still have at least one player in hand", "Discard one of your players and draw one face down from your opponent's hand. Both are out for this match"],
  "Mittelfeld überbrücken": ["Duell in der eigenen Zone gewonnen", "Ball direkt in die gegnerische Zone", "Duel won in your own zone", "Ball straight into the opponent's zone"],
  "Von hinten Spiel schnell machen": ["Duell im eigenen Strafraum gewonnen", "Ball direkt zum Mittelkreis", "Duel won in your own penalty area", "Ball straight to the centre circle"],
  "Flügelspiel": ["Duell am Mittelkreis gewonnen", "Ball direkt in den gegnerischen Strafraum", "Duel won in the centre circle", "Ball straight into the opponent's penalty area"],
  "Gegenpressing": ["Duell verloren, nicht im Strafraum, und der Sieger hat den Ball nicht per Modul bewegt", "Kein Raumverlust: Der Ball bleibt liegen. Du giltst als Sieger des Duells", "Duel lost outside the penalty areas and the winner did not move the ball with a tactic", "No ground lost: the ball stays where it is. You count as the winner of the duel"],
  "Bilderbuch-Konter": ["Duell in der eigenen Zone gewonnen", "Ball direkt in den gegnerischen Strafraum", "Duel won in your own zone", "Ball straight into the opponent's penalty area"],
  "Positionen rotieren": ["Duell irgendwo gewonnen", "Ein gerade gespielter Baller deiner Wahl kommt zurück auf die Hand", "Duel won anywhere", "One player of your choice from this duel returns to your hand"],
  "Schnell hinter den Ball": ["Duell irgendwo verloren", "Ein gerade gespielter Baller deiner Wahl kommt zurück auf die Hand", "Duel lost anywhere", "One player of your choice from this duel returns to your hand"]
};
const CKURZ = {
  "Räume eng machen": ["Liegen lassen ohne Abzug", "Keep a player on, no reduction"], "Raumdeckung": ["Gegner wirft 1 Baller ab", "Opponent discards 1 player"],
  "Manndeckung": ["1 eigener und 1 gezogener Gegner raus", "1 of yours and 1 drawn opponent out"], "Mittelfeld überbrücken": ["Eigene Zone → gegn. Zone", "Own zone → opp. zone"],
  "Von hinten Spiel schnell machen": ["Eigener Strafraum → Mittelkreis", "Own area → centre circle"], "Flügelspiel": ["Mittelkreis → gegn. Strafraum", "Centre circle → opp. area"],
  "Gegenpressing": ["Ball bleibt liegen", "Ball stays put"], "Bilderbuch-Konter": ["Eigene Zone → gegn. Strafraum", "Own zone → opp. area"],
  "Positionen rotieren": ["1 Baller nach Wahl zurück", "1 player of your choice back"], "Schnell hinter den Ball": ["1 Baller nach Wahl zurück", "1 player of your choice back"]
};
const abLizenz = n => FM.TAKTIKEN[n].lizenz ? L("ab " + "CBA"[FM.TAKTIKEN[n].lizenz - 1] + "-Lizenz", "from " + "CBA"[FM.TAKTIKEN[n].lizenz - 1] + " licence") : L("lizenzfrei", "no licence");
/* opt: act, weg (eingesetzt), jetzt, aus, fuss (HTML), daten */
function chip(n, opt) {
  opt = opt || {};
  const d = FM.TAKTIKEN[n], tag = opt.act ? "button" : "div", x = CHIP[n], o = T.sprache === "en" ? 2 : 0;
  const attr = `${opt.act ? `data-act="${opt.act}" ${opt.daten || `data-n="${esc(n)}"`}` : ""} ${opt.act && opt.aus ? "disabled" : ""} ${opt.titel ? `title="${esc(opt.titel)}"` : ""}`;
  if (opt.weg) return `<${tag} class="tchip l${d.lizenz} weg" ${attr}><small>${abLizenz(n)}</small><b>${L("EINGESETZT", "USED")}</b><span>${esc(T.taktik(n))}</span></${tag}>`;
  if (opt.knapp) return `<${tag} class="tchip knapp l${d.lizenz} ${opt.jetzt ? "jetzt" : ""} ${opt.aus ? "aus" : ""}" ${attr}><span class="tk"><b>${d.lizenz ? "CBA"[d.lizenz - 1] : L("Frei", "Free")}</b><span>${d.wann === "beides" ? L("Sieg/Niederlage", "Win or loss") : d.wann === "liegen" ? L("Jederzeit", "Any time") : L(...WANN[d.wann])}</span></span><span class="tn">${esc(T.taktik(n))}</span><span class="te">${L(...CKURZ[n])}</span>${opt.fuss ? `<span class="tf">${opt.fuss}</span>` : ""}</${tag}>`;
  return `<${tag} class="tchip l${d.lizenz} ${opt.jetzt ? "jetzt" : ""} ${opt.aus ? "aus" : ""}" ${attr}><span class="tk"><b>${abLizenz(n)}</b><span>${L(...WANN[d.wann])}</span></span>
    <span class="tn">${esc(T.taktik(n))}</span><span class="tb">${x[o]}</span><span class="te">${x[o + 1]}</span>${opt.fuss ? `<span class="tf">${opt.fuss}</span>` : ""}</${tag}>`;
}

// ---------------------------------------------------------------- Bonus-Schiene (über die ganze Feldlänge, 5 Abschnitte)
/* seite 0 = eigenes Tor links, 1 = eigenes Tor rechts; aktiv = Feld 0–4 von links */
function schiene(t, seite, aktiv, opt) {
  opt = opt || {};
  const lz = t.lizenz, bon = lz ? FM.AN.LIZENZ_BONI[lz - 1][t.profil] : [0, 0, 0];
  const f = [0, 1, 2, 3, 4].map(p => {
    const r = FM.ROLLE_REL[seite ? 4 - p : p], i = "VMA".indexOf(r);
    return `<span class="${p === aktiv ? "on" : ""}">${i < 0 ? `<b>${lz ? "CBA"[lz - 1] : "–"}</b>` : `<b>+${bon[i]}</b>`}<small>${opt.kurz ? (i < 0 ? (lz ? L("Lizenz", "Licence") : L("Amateur", "Amateur")) : r === "V" ? L("Verteid.", "Defence") : T.rolle(r)) : T.rolle(r)}</small></span>`;
  }).join("");
  return `<div class="schiene l${lz}" title="${esc(T.lizenz(lz) + (lz ? " " + T.profil(FM.PROFILE[t.profil]) : ""))}">${f}</div>`;
}
const fitness = (n, max) => `<span class="zyl" role="img" aria-label="${n} ${L("Fitness-Marker", "fitness tokens")}">${"<i></i>".repeat(Math.min(n, 12))}${n > 12 ? "+" + (n - 12) : ""}${max > n ? "<i class='leer'></i>".repeat(max - n) : ""}</span>`;

root.GRAFIK = { VEREINE, nummern, wappenNr, portraet, spielerkarte, ruecken, skillkarte, skillzeile, chip, schiene, fitness, abLizenz };
})(typeof self !== "undefined" ? self : globalThis);
