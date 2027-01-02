/* Matchplan – Sprache (Deutsch / Englisch).
   Die Spiellogik arbeitet mit den deutschen Namen als Schlüssel; hier stehen nur die Anzeigenamen. */
(function (root) {
"use strict";
let sprache = "de";
try { sprache = localStorage.getItem("fm_sprache") || ((navigator.language || "de").slice(0, 2) === "de" ? "de" : "en"); } catch (e) {}
if (sprache !== "de" && sprache !== "en") sprache = "de";

const EN = {
  typ: { Amateur: "Amateur", Jungprofi: "Young Pro", "Leistungsträger": "Mainstay", "Schlüsselspieler": "Key Player", Star: "Star" },
  rolle: { T: "Goalkeeping", V: "Defence", M: "Midfield", A: "Attack", S: "Shooting" },
  kz: { T: "G", V: "D", M: "M", A: "A", S: "S" },
  lizenz: ["Hobby Coach", "C Licence", "B Licence", "A Licence"],
  profil: { Defensiv: "Defensive", Ausgewogen: "Balanced", Offensiv: "Offensive" },
  taktik: {
    "Räume eng machen": "Close Down Space", "Raumdeckung": "Zonal Marking", "Manndeckung": "Man Marking",
    "Mittelfeld überbrücken": "Bypass Midfield", "Von hinten Spiel schnell machen": "Quick Build-up", "Flügelspiel": "Wing Play",
    "Gegenpressing": "Counter-press", "Bilderbuch-Konter": "Textbook Counter", "Positionen rotieren": "Rotate Positions",
    "Schnell hinter den Ball": "Track Back"
  },
  skill: {
    "Unhaltbarer": "Unstoppable Shot", "Linienklärung": "Goal-line Clearance", "Grätsche letzter Mann": "Last-man Tackle",
    "Sliding Tackling": "Sliding Tackle", "Zidane-Doppelrolle": "Zidane Roulette", "Tödlicher Pass": "Killer Pass",
    "SprintRakete": "Sprint Rocket", "Übersteiger": "Step-over", "Weitschuss": "Long Shot", "Strafraum-Kobra": "Box Cobra",
    "Torriecher": "Nose for Goal", "Spekulieren auf Abpraller": "Gamble on the Rebound"
  },
  strategie: { Trainer: "Coach (licences and tactics)", Ausgewogen: "Balanced", Skill: "Skill moves", Fitness: "Fitness", Transfer: "Transfer market", Zufall: "Maverick (random moves)", wahl: "Random pick" },
  fitness: ["Weight room", "Intensive days", "Training camp"]
};
const DE = {
  // Anzeigenamen wie auf den gedruckten Karten und Chips (die Spiellogik nutzt die kurzen Schlüssel)
  taktik: { "Mittelfeld überbrücken": "Mittelfeld schnell überbrücken" },
  skill: { "Linienklärung": "Verteidiger klärt auf der Linie", "Grätsche letzter Mann": "Grätsche von hinten als letzter Mann", "SprintRakete": "Sprintrakete" },
  rolle: { T: "Torwart", V: "Verteidigung", M: "Mittelfeld", A: "Angriff", S: "Torschuss" },
  lizenz: ["Hobby-Trainer", "C-Lizenz", "B-Lizenz", "A-Lizenz"],
  strategie: { Trainer: "Trainer (Lizenzen und Taktik)", Ausgewogen: "Ausgewogen", Skill: "Skill-Moves", Fitness: "Fitness", Transfer: "Transfermarkt", Zufall: "Chaot (zufällige Züge)", wahl: "Zufällig gewählt" },
  fitness: ["Kraftkammer", "Intensivtage", "Trainingslager"]
};
const TK_TEXT = {
  de: {
    "Räume eng machen": "Jederzeit, offen bei der Ansage: Lässt du einen Baller per Fitness-Marker liegen, verliert er in diesem Duell nichts. Nach dem Duell darfst du noch ein Modul spielen.",
    "Raumdeckung": "Nach Sieg oder Niederlage: Der Gegner wirft einen Baller seiner Wahl von der Hand ab.",
    "Manndeckung": "Nach Sieg oder Niederlage: Du legst einen eigenen Baller deiner Wahl ab und ziehst verdeckt einen aus der Hand des Gegners. Beide sind aus dem Spiel.",
    "Mittelfeld überbrücken": "Nach Sieg in der eigenen Zone: Ball direkt in die gegnerische Zone.",
    "Von hinten Spiel schnell machen": "Nach Sieg im eigenen Strafraum: Ball direkt zum Mittelkreis.",
    "Flügelspiel": "Nach Sieg im Mittelkreis: Ball direkt in den gegnerischen Strafraum.",
    "Gegenpressing": "Nach Niederlage außerhalb der Strafräume, wenn der Sieger den Ball nicht per Modul bewegt hat: Der Ball bleibt, wo er war. Wer es spielt, gilt als Sieger des Duells.",
    "Bilderbuch-Konter": "Nach Sieg in der eigenen Zone: Ball direkt in den gegnerischen Strafraum.",
    "Positionen rotieren": "Nach Sieg: Ein gerade gespielter Baller deiner Wahl geht zurück auf die Hand.",
    "Schnell hinter den Ball": "Nach Niederlage: Ein gerade gespielter Baller deiner Wahl geht zurück auf die Hand."
  },
  en: {
    "Räume eng machen": "Any time, openly when announcing: if you keep a player on with a fitness token, they lose nothing in this duel. You may still play another tactic after the duel.",
    "Raumdeckung": "After a win or a loss: your opponent discards one player of their choice from their hand.",
    "Manndeckung": "After a win or a loss: you discard one of your own players and draw one face down from your opponent's hand. Both are out of the game.",
    "Mittelfeld überbrücken": "After a win in your own zone: the ball goes straight into the opponent's zone.",
    "Von hinten Spiel schnell machen": "After a win in your own penalty area: the ball goes straight to the centre circle.",
    "Flügelspiel": "After a win in the centre circle: the ball goes straight into the opponent's penalty area.",
    "Gegenpressing": "After a loss outside the penalty areas, if the winner did not move the ball with a tactic: the ball stays where it was. Whoever plays it counts as the winner of the duel.",
    "Bilderbuch-Konter": "After a win in your own zone: the ball goes straight into the opponent's penalty area.",
    "Positionen rotieren": "After a win: one player of your choice from this duel goes back to your hand.",
    "Schnell hinter den Ball": "After a loss: one player of your choice from this duel goes back to your hand."
  }
};
const SK_TEXT = {
  de: {
    "Unhaltbarer": "+1 Würfel",
    "Linienklärung": "Verteidiger klärt auf der Linie: + voller Verteidigungswert eines zuletzt gespielten Ballers deiner Wahl, nur nach verlorenem Duell. Misslingt es: Sperre wegen Torraubs",
    "Grätsche letzter Mann": "+2 Würfel. Bei Niederlage Sperre: Rot als letzter Mann", "Sliding Tackling": "+1 Würfel",
    "Zidane-Doppelrolle": "+2 Würfel. Bei Niederlage fällt der Baller ein Match aus: Bänderzerrung",
    "Tödlicher Pass": "+1 Würfel, bei Sieg Ball direkt in den Strafraum, keine Taktik",
    "SprintRakete": "+2 Würfel. Bei Niederlage Ausfall: Muskelzerrung",
    "Übersteiger": "+1 Würfel", "Weitschuss": "Mit einem Baller in der gegnerischen Zone: Gewinnst du das Duell, schießt du sofort (Torschuss − 1 Würfel gegen den Torwartwert des Verteidigers). Geblockt: neues Duell in der Zone",
    "Strafraum-Kobra": "+1 Würfel", "Torriecher": "+2 Würfel. Bei Niederlage psychologische Pause: Ladehemmung",
    "Spekulieren auf Abpraller": "Mit dem Torschuss: Verlierst du das Duell, bleibt der Ball im Strafraum und es folgt sofort das nächste Duell (kein Würfel)"
  },
  en: {
    "Unhaltbarer": "+1 die",
    "Linienklärung": "Defender clears off the line: + full defence value of one player of your choice from the last duel, only after a lost duel. If it fails: suspension for denying a goal",
    "Grätsche letzter Mann": "+2 dice. If you lose: suspension, red card as last man", "Sliding Tackling": "+1 die",
    "Zidane-Doppelrolle": "+2 dice. If you lose, the player misses one match: ligament strain",
    "Tödlicher Pass": "+1 die; if you win, the ball goes straight into the penalty area, no tactics",
    "SprintRakete": "+2 dice. If you lose, the player is out: muscle strain",
    "Übersteiger": "+1 die", "Weitschuss": "With one player in the opponent's zone: if you win the duel you shoot at once (shooting − 1 die against the defender's goalkeeping value). Blocked: new duel in the zone",
    "Strafraum-Kobra": "+1 die", "Torriecher": "+2 dice. If you lose: mental break, goal drought",
    "Spekulieren auf Abpraller": "With shooting: if you lose the duel, the ball stays in the penalty area and the next duel follows at once (no die)"
  }
};

const T = {
  get sprache() { return sprache; },
  setzen(s) { sprache = s === "en" ? "en" : "de"; try { localStorage.setItem("fm_sprache", sprache); } catch (e) {} if (typeof document !== "undefined") document.documentElement.lang = sprache; },
  L: (de, en) => (sprache === "en" ? en : de),
  typ: x => (sprache === "en" ? EN.typ[x] || x : x),
  rolle: k => (sprache === "en" ? EN.rolle : DE.rolle)[k] || k,
  kz: k => (sprache === "en" ? EN.kz[k] || k : k),
  lizenz: i => (sprache === "en" ? EN.lizenz : DE.lizenz)[i],
  profil: p => (sprache === "en" ? EN.profil[p] || p : p),
  taktik: n => (n && (sprache === "en" ? EN : DE).taktik[n]) || n,
  skill: n => (n && (sprache === "en" ? EN : DE).skill[n]) || n,
  strategie: k => (sprache === "en" ? EN.strategie : DE.strategie)[k] || k,
  strategien: () => (sprache === "en" ? EN.strategie : DE.strategie),
  fitness: i => (sprache === "en" ? EN.fitness : DE.fitness)[i],
  tkText: n => TK_TEXT[sprache][n] || "",
  skText: n => SK_TEXT[sprache][n] || "",
  // für Texte, die auf dem Host entstehen und von Gästen in ihrer eigenen Sprache gelesen werden
  beide(fn) { const alt = sprache; sprache = "de"; const de = fn(); sprache = "en"; const en = fn(); sprache = alt; return { de, en }; },
  text: x => (x && typeof x === "object" ? x[sprache] || x.de : x)
};
if (typeof document !== "undefined") document.documentElement.lang = sprache;
root.FMT = T;
if (typeof module !== "undefined") module.exports = T;
})(typeof self !== "undefined" ? self : globalThis);
