/* Fußballmanager – Tutorial zum Durchklicken (Deutsch/Englisch) mit Übungs-Duell am Ende.
   Eigenständig: braucht keine anderen Skripte. Aufruf: TUTORIAL.oeffnen("de" | "en").
   Inhalte stehen in TUTORIAL.TEXTE und können in anderen Oberflächen (z. B. Online-Version) mit eigenem Design genutzt werden.
   Regelstand: Version 23. Online-Version: Karten im Spiel-Design (grafik.js), sonst einfache Karten. */
(function (root) {
"use strict";

// ------------------------------------------------------------ Bild-Bausteine (sprachneutral)
// feld: { ball: 0..4, labels: [5 Texte] | null, heimLinks: true }
// duell: { links: {titel, karten:[{n,w}], wert}, rechts: {...}, sieger: "links"|"rechts" }
// karte: { n, typ, T, V, M, A, S }
const BEISPIEL_KARTEN = [
  { n: "Lukas Berger", typ: "star", T: 2, V: 6, M: 18, A: 15, S: 16 },
  { n: "Tim Hofer", typ: "lt", T: 3, V: 12, M: 9, A: 4, S: 5 },
  { n: "Jonas Maier", typ: "jp", T: 1, V: 3, M: 7, A: 9, S: 10 },
  { n: "Felix Gruber", typ: "tw", T: 15, V: 4, M: 2, A: 1, S: 2 }
];

const TEXTE = {
  de: {
    titel: "Tutorial", weiter: "Weiter", zurueck: "Zurück", fertig: "Fertig", schliessen: "Schließen", schritt: "Schritt",
    typen: { star: "Star", ss: "Schlüsselspieler", lt: "Leistungsträger", jp: "Jungprofi", am: "Amateur", tw: "Torhüter" },
    felder: ["Strafraum Heim", "Zone Heim", "Mittelkreis", "Zone Gast", "Strafraum Gast"],
    kapitel: ["Das Match", "Der Ablauf", "Die Management-Phase", "Was das Match beeinflusst", "Übung"],
    schritte: [
      { k: 0, t: "Worum es geht", x: ["Du führst einen Fußballverein durch eine Saison. In jeder Runde gibst du Geld aus und trittst dann in einem Match gegen einen anderen Verein an.", "Ein Match besteht aus vielen kurzen **Duellen** um den Ball. Wer die meisten Tore schießt, gewinnt. Am Saisonende ist Meister, wer die meisten Punkte hat.", "Wir starten mit dem Match, denn das ist der Kern des Spiels."], bild: { feld: { ball: 2 } } },
      { k: 0, t: "Das Spielfeld", x: ["Das Feld hat **5 Bereiche**: zwei Strafräume, zwei Zonen und den Mittelkreis.", "Der Ball liegt zu Beginn am **Mittelkreis**. Heim spielt nach rechts auf den Strafraum Gast, Gast nach links.", "Wer ein Duell gewinnt, bringt den Ball **ein Feld** weiter Richtung gegnerisches Tor."], bild: { feld: { ball: 2, pfeil: true } } },
      { k: 0, t: "Welche Werte zählen", x: ["Jeder Baller hat fünf Werte: **Torwart (T), Verteidigung (V), Mittelfeld (M), Angriff (A), Torschuss (S)**.", "Welcher Wert zählt, hängt davon ab, wo der Ball liegt:", "• **Mittelkreis:** Mittelfeld gegen Mittelfeld", "• **Zone:** Angriff des Angreifers gegen Verteidigung des Verteidigers", "• **Strafraum:** Torschuss gegen Torwart"], bild: { feld: { ball: 3, labels: ["S gegen T", "A gegen V", "M gegen M", "A gegen V", "S gegen T"] } } },
      { k: 0, t: "Ein Duell", x: ["Beide legen gleichzeitig verdeckt **bis zu 2 Karten**: zwei Baller oder einen Baller und einen Skill-Move. Dann wird aufgedeckt.", "Die zählenden Werte werden addiert. **Der höhere Wert gewinnt.**", "Bei **Gleichstand gewinnt immer Heim**. Mit dem Wert 0 gewinnt man nie.", "Wer das letzte Duell verloren hat, sagt beim nächsten zuerst an, wie viele Karten er legt. Der Sieger legt also mit diesem Wissen."], bild: { duell: { ort: "Mittelkreis: Mittelfeld zählt", links: { titel: "Heim", karten: [["Lukas Berger", "M 18"]], wert: 18 }, rechts: { titel: "Gast", karten: [["Tim Hofer", "M 9"], ["Jonas Maier", "M 7"]], wert: 16 }, sieger: "links" } } },
      { k: 0, t: "Tore", x: ["Gewinnt der Angreifer im gegnerischen **Strafraum** (Torschuss gegen Torwart), ist es ein **Tor**.", "Im Strafraum legt jeder **genau einen Baller**.", "Nach einem Tor geht der Ball zurück zum Mittelkreis. Beim **Anstoß** legt jeder ebenfalls nur einen Baller.", "Gewinnt der Torwart, geht der Ball in seine eigene Zone."], bild: { duell: { ort: "Strafraum Gast: Torschuss gegen Torwart", links: { titel: "Heim greift an", karten: [["Lukas Berger", "S 16"]], wert: 16 }, rechts: { titel: "Gast verteidigt", karten: [["Felix Gruber", "T 15"]], wert: 15 }, sieger: "links", tor: true } } },
      { k: 0, t: "Hand und Spieltagsstapel", x: ["Vor dem Match wählst du **bis zu 11 Baller** aus deinem Kader und mischst sie. Davon ziehst du **6 auf die Hand**.", "Gespielte Baller sind für dieses Match weg. Hast du nach einem Duell nur noch 1 Baller (oder keinen) auf der Hand, ziehst du den **ganzen Rest** des Stapels. Mit 2 Ballern auf der Hand wird also noch nicht nachgezogen.", "Wer keine Baller mehr hat, verliert jedes Duell. Das Match endet, wenn beide keine Baller mehr haben."], bild: { karten: [0, 1, 2, 3] } },
      { k: 1, t: "Eine Runde", x: ["Eine Saison hat 5 oder 6 Runden. Jede Runde läuft gleich ab:", "1. **Geld erhalten:** 100k in Runde 1, danach 80k für jeden", "2. **Fitness-Vorrat auffüllen**", "3. **Management-Phase:** Baller kaufen, trainieren, Taktik lernen", "4. **Spieltag:** die Matches laut Spielplan", "5. **Transfermarkt auffüllen**", "Ein Sieg bringt 3 Punkte, ein Unentschieden 1. Bei Punktgleichheit zählt die Tordifferenz."], bild: { ablauf: ["80k", "Fitness", "Management-Phase", "Spieltag", "Markt"] } },
      { k: 2, t: "Wer ist am Zug?", x: ["In der Management-Phase sind alle reihum am Zug. Der **Tabellenletzte beginnt**, in Runde 1 gilt die Sitzreihenfolge.", "Wer am Zug ist, macht **eine Aktion**: eine Auktion eröffnen, Trainerkurs, Trainingseinheit oder Fitness kaufen.", "Oder er geht in die **Sponsorakquise**. Dann ist er für diese Runde raus, bekommt aber Geld dazu (mehr dazu gleich).", "Die Management-Phase endet, wenn alle in der Sponsorakquise sind."], bild: { ablauf: ["Letzter", "…", "Erster", "↻"] } },
      { k: 2, t: "Transfermarkt und Bieten", x: ["Am Markt liegen doppelt so viele Baller, wie Vereine mitspielen. Jeder Typ hat ein **Mindestgebot**: Jungprofi 10k, Leistungsträger 20k, Schlüsselspieler 30k, Star 50k, Amateur 0k.", "Mit deiner Aktion eröffnest du eine Auktion, und der Baller wird **sofort versteigert**: Jeder andere darf reihum **genau einmal überbieten**, mindestens 20k über dem Höchstgebot.", "Dann bekommt ihn der Höchstbietende. Als Erstbieter darfst du **nicht nachlegen**, und dein Zug ist auch dann vorbei, wenn du überboten wirst. Mitbieten bei anderen kostet dich keinen Zug.", "Ein Kader hat höchstens **11 Baller**, und mit so vielen startest du. Bieten darfst du trotzdem: Gewinnst du, kündigst du sofort einen Baller. Gekündigte Baller kommen aus dem Spiel."], bild: { karten: [0, 1] } },
      { k: 2, t: "Trainerkurs und Trainingseinheit", x: ["Der **Trainerkurs** bringt eine Lizenz: C für 30k, B für 60k, A für 90k, höchstens eine pro Runde. Jede Lizenz gibt einen Bonus auf Verteidigung, Mittelfeld und Angriff.", "In der **Trainingseinheit** nimmst du kostenlos ein Taktik-Modul oder einen Skill-Move. In den ersten Runden hast du 2 Auswahlen, später 1.", "Die Lizenz bestimmt, wie viele Taktik-Module du besitzen und pro Match einsetzen darfst."], bild: { tabelle: [["", "Einsatz", "Besitz"], ["Hobby-Trainer", "1", "2"], ["C", "2", "4"], ["B", "3", "6"], ["A", "4", "8"]] } },
      { k: 2, t: "Fitness und Sponsorakquise", x: ["**Fitness:** Es gibt einen gemeinsamen Vorrat. Jede Runde kommen so viele Marker dazu, wie Vereine mitspielen. Kraftkammer 1 Marker für 10k, Intensivtage 2 für 20k, Trainingslager 3 für 30k. Du darfst beliebig oft kaufen.", "**Sponsorakquise:** Wer aussteigt, bekommt sofort 10k und danach jedes Mal 10k, wenn er an der Reihe wäre, bis alle fertig sind.", "Wer weniger Aktionen macht, verdient also Geld dazu."], bild: { ablauf: ["+10k", "+10k", "+10k", "…"] } },
      { k: 3, t: "Die Baller", x: ["Es gibt fünf Typen: **Amateur, Jungprofi, Leistungsträger, Schlüsselspieler, Star**. Je besser der Typ, desto höher die Werte und das Mindestgebot.", "Ein Zehntel jedes Typs sind **Torhüter** mit hohem Torwartwert.", "Legst du zwei Baller zusammen, werden ihre Werte addiert. So schlagen zwei mittlere Baller auch einen Star."], bild: { karten: [0, 1, 2, 3] } },
      { k: 3, t: "Lizenzbonus", x: ["Mit einer Lizenz bekommst du in jedem Duell einen Bonus, je nach Profil: **Defensiv-Apostel, Ausgewogen oder Offensiv-Feuerwerk**.", "Der Bonus gilt für Verteidigung, Mittelfeld und Angriff, einmal pro Duell. Für Torwart und Torschuss gibt es keinen Bonus.", "Beispiel A-Lizenz Offensiv: V +1, M +2, A +4."], bild: { tabelle: [["", "Defensiv", "Ausgewogen", "Offensiv"], ["C", "2-1-0", "1-1-1", "0-1-2"], ["B", "3-1-0", "2-0-2", "0-1-3"], ["A", "4-2-1", "3-1-3", "1-2-4"]] } },
      { k: 3, t: "Fitness: Baller liegen lassen", x: ["Mit einem Fitness-Marker darf ein Baller aus dem letzten Duell **liegen bleiben** und noch einmal mitspielen. Dabei verliert er **4 Punkte** auf allen Werten. Der benötigte Wert muss danach noch mindestens 1 sein.", "Er zählt als eine deiner 2 Karten.", "Das geht auch nach einem Pass über ein oder zwei Felder (z. B. Flügelspiel)."], bild: { duell: { ort: "Liegen lassen kostet 4 Punkte", links: { titel: "Liegt", karten: [["Lukas Berger", "M 18 − 4"]], wert: 14 }, rechts: { titel: "Gast", karten: [["Tim Hofer", "M 9"]], wert: 9 }, sieger: "links" } } },
      { k: 3, t: "Taktik-Module", x: ["Fast alle Taktik-Module spielt man **nach** einem Duell. Zuerst darf der Sieger eines spielen, danach auch der Verlierer.", "Beispiele: **Flügelspiel** bringt den Ball vom Mittelkreis direkt in den gegnerischen Strafraum. **Gegenpressing** verhindert nach einer Niederlage den Raumverlust, außer der Sieger hat den Ball per Modul weiterbewegt. **Räume eng machen** spielst du als einziges schon bei der Ansage: Dein liegen gelassener Baller verliert in diesem Duell nichts.", "Jedes Modul einmal pro Match. Wie viele du einsetzen darfst, bestimmt deine Lizenz."], bild: { feld: { ball: 4, pfeil: true, labels: ["", "", "Flügelspiel", "", "→ Strafraum"] } } },
      { k: 3, t: "Skill-Moves", x: ["Einen Skill-Move legst du **zu genau einem Baller** dazu. Er wird vor den Taktiken gewertet.", "Viele bringen **Würfel**: +1 W6 oder +2 W6. Die starken haben ein Risiko: Geht das Duell verloren, ist der Baller im nächsten Match gesperrt und du trittst mit einem Baller weniger an.", "Jeder Skill-Move passt nur in einen Bereich, z. B. Strafraum-Kobra in den gegnerischen Strafraum oder Sliding Tackling in die eigene Zone.", "Jede Karte einmal pro Match."], bild: { duell: { ort: "Strafraum: Torschuss + Skill-Move", links: { titel: "Angreifer", karten: [["Jonas Maier", "S 10"], ["Strafraum-Kobra", "+1 W6"]], wert: "10 + 🎲" }, rechts: { titel: "Torwart", karten: [["Felix Gruber", "T 15"]], wert: 15 } } } },
      { k: 4, t: "Übungs-Duell", uebung: true, x: ["Jetzt bist du dran. Drei kurze Duelle, du spielst **Heim** (Gleichstand gewinnst du)."] }
    ],
    ueb: {
      start: "Übung starten", nochmal: "Übung neu starten", legen: "Karten legen", weiterUeb: "Nächstes Duell",
      gewaehlt: "Dein Wert", gegner: "Der Gegner legt", gewonnen: "Gewonnen!", verloren: "Verloren.", ende: "Übung geschafft! Du kennst jetzt die Grundlagen. Viel Spaß im Spiel.",
      max2: "Höchstens 2 Karten.", nur1: "Hier nur 1 Baller.", wuerfel: "Würfel",
      d: [
        { ort: "Mittelkreis: Mittelfeld (M) zählt. Wähle bis zu 2 Karten.", wert: "M", gw: "M", max: 2, gegner: [["Gegner", 14]], tipp: "Tipp: Zwei Baller werden addiert." },
        { ort: "Zone Gast: Du greifst an, dein Angriff (A) gegen seine Verteidigung (V). Bis zu 2 Karten.", wert: "A", gw: "V", max: 2, gegner: [["Gegner", 12], ["Gegner", 7]], tipp: "Tipp: Der Gegner legt zwei Verteidiger, zusammen 19." },
        { ort: "Strafraum Gast: Torschuss (S) gegen Torwart (T). Nur 1 Baller, dazu darfst du die Strafraum-Kobra (+1 W6) legen.", wert: "S", gw: "T", max: 1, skill: true, gegner: [["Torwart", 15]], tipp: "Tipp: Mit Würfel wird es spannend." }
      ]
    }
  },
  en: {
    titel: "Tutorial", weiter: "Next", zurueck: "Back", fertig: "Done", schliessen: "Close", schritt: "Step",
    typen: { star: "Star", ss: "Key Player", lt: "Mainstay", jp: "Young Pro", am: "Amateur", tw: "Goalkeeper" },
    felder: ["Home penalty area", "Home zone", "Centre circle", "Away zone", "Away penalty area"],
    kapitel: ["The match", "The flow of play", "The management phase", "What affects a match", "Practice"],
    schritte: [
      { k: 0, t: "What it is about", x: ["You run a football club through one season. Every round you spend money and then play a match against another club.", "A match consists of many short **duels** for the ball. Whoever scores more goals wins. At the end of the season, the club with the most points is champion.", "We start with the match, because it is the heart of the game."], bild: { feld: { ball: 2 } } },
      { k: 0, t: "The pitch", x: ["The pitch has **5 areas**: two penalty areas, two zones and the centre circle.", "The ball starts in the **centre circle**. Home plays to the right towards the away penalty area, Away plays to the left.", "Whoever wins a duel moves the ball **one area** towards the opponent's goal."], bild: { feld: { ball: 2, pfeil: true } } },
      { k: 0, t: "Which values count", x: ["Every player has five values: **Goalkeeping (G), Defence (D), Midfield (M), Attack (A), Shooting (S)**.", "Which value counts depends on where the ball is:", "• **Centre circle:** Midfield against Midfield", "• **Zone:** the attacker's Attack against the defender's Defence", "• **Penalty area:** Shooting against Goalkeeping"], bild: { feld: { ball: 3, labels: ["S vs G", "A vs D", "M vs M", "A vs D", "S vs G"] } } },
      { k: 0, t: "A duel", x: ["Both managers play **up to 2 cards** face down at the same time: two players, or one player and one skill move. Then they reveal.", "The values that count are added up. **The higher value wins.**", "**Home always wins a tie.** A value of 0 never wins.", "Whoever lost the last duel announces first how many cards they will play. So the winner plays knowing this."], bild: { duell: { ort: "Centre circle: Midfield counts", links: { titel: "Home", karten: [["Lukas Berger", "M 18"]], wert: 18 }, rechts: { titel: "Away", karten: [["Tim Hofer", "M 9"], ["Jonas Maier", "M 7"]], wert: 16 }, sieger: "links" } } },
      { k: 0, t: "Goals", x: ["If the attacker wins in the opponent's **penalty area** (Shooting against Goalkeeping), it is a **goal**.", "In the penalty area each manager plays **exactly one player**.", "After a goal the ball goes back to the centre circle. At the **kick-off** each manager also plays only one player.", "If the goalkeeper wins, the ball goes to their own zone."], bild: { duell: { ort: "Away penalty area: Shooting vs Goalkeeping", links: { titel: "Home attacks", karten: [["Lukas Berger", "S 16"]], wert: 16 }, rechts: { titel: "Away defends", karten: [["Felix Gruber", "G 15"]], wert: 15 }, sieger: "links", tor: true } } },
      { k: 0, t: "Hand and matchday deck", x: ["Before the match you pick **up to 11 players** from your squad and shuffle them. You draw **6 into your hand**.", "Players you have played are gone for this match. If you have only 1 player (or none) left in your hand after a duel, you draw the **whole rest** of the deck. With 2 players in your hand you do not draw yet.", "If you have no players left, you lose every duel. The match ends when neither side has any players left."], bild: { karten: [0, 1, 2, 3] } },
      { k: 1, t: "A round", x: ["A season has 5 or 6 rounds. Every round works the same way:", "1. **Receive money:** 100k in round 1, then 80k each", "2. **Refill the fitness supply**", "3. **Management phase:** buy players, train, learn tactics", "4. **Matchday:** the matches on the fixture list", "5. **Refill the transfer market**", "A win is worth 3 points, a draw 1. If points are level, goal difference decides."], bild: { ablauf: ["80k", "Fitness", "Management phase", "Matchday", "Market"] } },
      { k: 2, t: "Whose turn is it?", x: ["In the management phase everyone takes turns. The club **at the bottom of the table starts**; in round 1, seating order applies.", "On your turn you take **one action**: open an auction, coaching course, training session or buy fitness.", "Or you go into **sponsor acquisition**. Then you are out for this round, but you earn extra money (more on that soon).", "The management phase ends when everyone is in sponsor acquisition."], bild: { ablauf: ["Last", "…", "First", "↻"] } },
      { k: 2, t: "Transfer market and bidding", x: ["The market shows twice as many players as there are clubs. Each type has a **minimum bid**: Young Pro 10k, Mainstay 20k, Key Player 30k, Star 50k, Amateur 0k.", "You use your action to open an auction, and the player is **auctioned at once**: everyone else may **outbid exactly once** in turn order, by at least 20k over the highest bid.", "Then the highest bidder gets the player. As the opening bidder you **may not raise**, and your turn is over even if you are outbid. Bidding in other managers' auctions does not cost you a turn.", "A squad has at most **11 players**, and that is how many you start with. You may still bid: if you win, you release a player at once. Released players are removed from the game."], bild: { karten: [0, 1] } },
      { k: 2, t: "Coaching course and training session", x: ["The **coaching course** gives you a licence: C for 30k, B for 60k, A for 90k, at most one per round. Each licence gives a bonus to Defence, Midfield and Attack.", "In a **training session** you take a tactic or a skill move for free. In the first rounds you get 2 picks, later 1.", "Your licence decides how many tactics you may own and use per match."], bild: { tabelle: [["", "Use", "Own"], ["Hobby Coach", "1", "2"], ["C", "2", "4"], ["B", "3", "6"], ["A", "4", "8"]] } },
      { k: 2, t: "Fitness and sponsor acquisition", x: ["**Fitness:** There is a shared supply. Every round, as many tokens are added as there are clubs. Weight room 1 token for 10k, Intensive days 2 for 20k, Training camp 3 for 30k. You may buy as often as you like.", "**Sponsor acquisition:** Whoever drops out receives 10k at once and then 10k every time it would be their turn, until everyone is done.", "So taking fewer actions earns you money."], bild: { ablauf: ["+10k", "+10k", "+10k", "…"] } },
      { k: 3, t: "The players", x: ["There are five types: **Amateur, Young Pro, Mainstay, Key Player, Star**. The better the type, the higher the values and the minimum bid.", "One tenth of each type are **goalkeepers** with a high Goalkeeping value.", "If you play two players together, their values are added. That way two average players can beat a Star."], bild: { karten: [0, 1, 2, 3] } },
      { k: 3, t: "Licence bonus", x: ["With a licence you get a bonus in every duel, depending on your profile: **Defensive, Balanced or Offensive**.", "The bonus applies to Defence, Midfield and Attack, once per duel. There is no bonus for Goalkeeping and Shooting.", "Example A licence Offensive: D +1, M +2, A +4."], bild: { tabelle: [["", "Defensive", "Balanced", "Offensive"], ["C", "2-1-0", "1-1-1", "0-1-2"], ["B", "3-1-0", "2-0-2", "0-1-3"], ["A", "4-2-1", "3-1-3", "1-2-4"]] } },
      { k: 3, t: "Fitness: keeping a player on the pitch", x: ["With a fitness token, a player from the last duel may **stay on the pitch** and play again. They lose **4 points** on all values. The value needed must still be at least 1 afterwards.", "They count as one of your 2 cards.", "This also works after a pass over one or two areas (e.g. Wing Play)."], bild: { duell: { ort: "Keeping a player costs 4 points", links: { titel: "Kept", karten: [["Lukas Berger", "M 18 − 4"]], wert: 14 }, rechts: { titel: "Away", karten: [["Tim Hofer", "M 9"]], wert: 9 }, sieger: "links" } } },
      { k: 3, t: "Tactics", x: ["Almost all tactics are played **after** a duel. The winner may play one first, then the loser.", "Examples: **Wing Play** moves the ball from the centre circle straight into the opponent's penalty area. **Counter-press** prevents losing ground after a lost duel, unless the winner moved the ball on with a tactic. **Close Down Space** is the only one you play when announcing: the player you keep on loses nothing in this duel.", "Each tactic once per match. Your licence decides how many you may use."], bild: { feld: { ball: 4, pfeil: true, labels: ["", "", "Wing Play", "", "→ Penalty area"] } } },
      { k: 3, t: "Skill moves", x: ["You add a skill move to **exactly one player**. It counts before tactics.", "Many add **dice**: +1 D6 or +2 D6. The strong ones carry a risk: if the duel is lost, the player is suspended for the next match and you line up with one player fewer.", "Each skill move only works in one area, e.g. Box Cobra in the opponent's penalty area or Sliding Tackle in your own zone.", "Each card once per match."], bild: { duell: { ort: "Penalty area: Shooting + skill move", links: { titel: "Attacker", karten: [["Jonas Maier", "S 10"], ["Box Cobra", "+1 D6"]], wert: "10 + 🎲" }, rechts: { titel: "Goalkeeper", karten: [["Felix Gruber", "G 15"]], wert: 15 } } } },
      { k: 4, t: "Practice duel", uebung: true, x: ["Your turn. Three short duels; you play **Home** (you win ties)."] }
    ],
    ueb: {
      start: "Start practice", nochmal: "Restart practice", legen: "Play cards", weiterUeb: "Next duel",
      gewaehlt: "Your value", gegner: "Your opponent plays", gewonnen: "You won!", verloren: "You lost.", ende: "Practice complete! You know the basics now. Enjoy the game.",
      max2: "At most 2 cards.", nur1: "Only 1 player here.", wuerfel: "Die",
      d: [
        { ort: "Centre circle: Midfield (M) counts. Pick up to 2 cards.", wert: "M", gw: "M", max: 2, gegner: [["Opponent", 14]], tipp: "Tip: two players are added together." },
        { ort: "Away zone: you attack, your Attack (A) against their Defence (D). Up to 2 cards.", wert: "A", gw: "V", max: 2, gegner: [["Opponent", 12], ["Opponent", 7]], tipp: "Tip: the opponent plays two defenders, 19 in total." },
        { ort: "Away penalty area: Shooting (S) against Goalkeeping (G). Only 1 player, and you may add the Box Cobra (+1 D6).", wert: "S", gw: "T", max: 1, skill: true, gegner: [["Goalkeeper", 15]], tipp: "Tip: the die makes it exciting." }
      ]
    }
  }
};
const WERT_EN = { T: "G", V: "D", M: "M", A: "A", S: "S" };

// ------------------------------------------------------------ Darstellung
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
let sprache = "de", nr = 0, ueb = null, box = null;

const CSS = `
.tut-hg{position:fixed;inset:0;background:rgba(20,20,22,.6);z-index:70;display:flex;align-items:center;justify-content:center;padding:14px}
.tut-hg[hidden]{display:none}
.tut-f{background:var(--papier,#f8f4ed);color:var(--ink,#343436);max-width:980px;width:100%;max-height:94vh;display:flex;flex-direction:column;border:1.5px solid var(--dunkel,#343436);box-shadow:0 18px 50px rgba(0,0,0,.4)}
.tut-kopf{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 16px;background:var(--dunkel,#343436);color:#fff;border-bottom:4px solid var(--gelb,#ffcc02)}
.tut-kopf h2{margin:0;font:600 24px "Chakra Petch",Arial,sans-serif;text-transform:uppercase;letter-spacing:.02em}.tut-kopf .tut-kap{font-size:13px;color:var(--gelb,#ffcc02)}
.tut-kopf button{background:transparent;color:#fff;border-color:#8a898b}.tut-kopf button:hover{background:#4a4a4d}
.tut-kopf button.an{background:var(--gelb,#ffcc02);color:var(--dunkel,#343436);border-color:var(--gelb,#ffcc02)}
.tut-inh{overflow:auto;padding:16px 20px;display:grid;grid-template-columns:1fr 1.15fr;gap:22px;align-items:start}
@media(max-width:760px){.tut-inh{grid-template-columns:1fr}}
.tut-inh h3{margin:0 0 10px;font:600 24px "Chakra Petch",Arial,sans-serif;text-transform:uppercase;color:var(--dunkel,#343436);border-bottom:3px solid var(--gelb,#ffcc02);padding-bottom:4px}
.tut-inh p{margin:0 0 9px;line-height:1.5}
.tut-fuss{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 16px;border-top:1.5px solid var(--dunkel,#343436);background:#fff}
.tut-punkte{display:flex;gap:4px;flex-wrap:wrap}.tut-punkte i{width:10px;height:10px;background:var(--l0,#e4e4e6);display:block}.tut-punkte i.an{background:var(--gelb,#ffcc02);outline:1.5px solid var(--dunkel,#343436)}
.tut-feld{display:grid;grid-template-columns:1fr 1.2fr 1fr 1.2fr 1fr;border:3px solid var(--kreide,#f4fbf4);outline:3px solid var(--dunkel,#343436);background:repeating-linear-gradient(90deg,var(--gras,#2f8946) 0 10%,var(--gras2,#28793d) 10% 20%);min-height:170px}
.tut-feld>div{border-right:2px solid var(--kreide,#f4fbf4);color:#fff;font:600 12px "Chakra Petch",Arial,sans-serif;padding:6px 4px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;position:relative;text-transform:uppercase}
.tut-feld>div:last-child{border-right:0}.tut-feld .tut-lab{background:var(--dunkel,#343436);color:var(--gelb,#ffcc02);padding:2px 6px}
.tut-ball{width:26px;height:26px;border-radius:50%;background:#fff radial-gradient(circle at 50% 50%,#222 0 22%,transparent 23%);border:2px solid #222;box-shadow:0 3px 6px rgba(0,0,0,.45)}
.tut-pfeil{font-size:22px;color:var(--gelb,#ffcc02);font-weight:700}
.tut-karten{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px}
.tut-kw{cursor:default;border:0;background:none;padding:0;text-align:left}.tut-kw.wahl{cursor:pointer}
.tut-kw.sel .karte{outline:4px solid var(--gelb,#ffcc02);outline-offset:3px}
.tut-k{border:1.5px solid var(--dunkel,#343436);padding:6px 8px;background:#fff;font-size:13px;border-top:6px solid var(--blau,#0554a1)}
.tut-k b{display:block;font-size:14px}.tut-k .w{display:grid;grid-template-columns:repeat(5,1fr);text-align:center;margin-top:4px}.tut-k .w span small{display:block;opacity:.6;font-size:10px}
.tut-k.wahl{cursor:pointer}.tut-k.sel{outline:4px solid var(--gelb,#ffcc02)}
.tut-duell{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center}.tut-duell>b{font:600 22px "Chakra Petch",Arial,sans-serif}
.tut-seite{border:1.5px solid var(--dunkel,#343436);background:#fff;padding:10px;text-align:center}.tut-seite.sieg{background:var(--gelbh,#fff6d1);border-width:3px;border-color:var(--gelb,#ffcc02)}
.tut-seite .tut-kk{display:flex;flex-direction:column;gap:4px;margin:6px 0}.tut-seite .tut-kk span{border-left:4px solid var(--blau,#0554a1);padding:3px 6px;font-size:13px;background:var(--blauh,#edf2f9);text-align:left}
.tut-seite .tut-wert{font:600 34px "Chakra Petch",Arial,sans-serif}
.tut-ort{grid-column:1/-1;text-align:center;font:600 15px "Chakra Petch",Arial,sans-serif;text-transform:uppercase;background:var(--dunkel,#343436);color:var(--gelb,#ffcc02);padding:4px}
.tut-ablauf{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.tut-ablauf span{background:var(--dunkel,#343436);color:#fff;border-left:5px solid var(--gelb,#ffcc02);padding:7px 12px;font:600 14px "Chakra Petch",Arial,sans-serif}.tut-ablauf em{font-style:normal;opacity:.6}
.tut-tab{border-collapse:collapse;width:100%;background:#fff}.tut-tab td,.tut-tab th{border:1px solid var(--l1,#b5b3b5);padding:6px 8px;text-align:center}.tut-tab th{background:var(--dunkel,#343436);color:#fff}
.tut-erg{margin-top:12px;padding:12px;font-weight:700;border-left:6px solid}.tut-erg.ja{background:var(--gelbh,#fff6d1);border-color:var(--gelb,#ffcc02)}.tut-erg.nein{background:#fde8e5;color:#a12b1a;border-color:#a12b1a}
.tut-erg button{margin-top:8px;display:block}
.tut-wurf{display:inline-block;width:28px;height:28px;line-height:26px;text-align:center;border:2px solid currentColor;margin:0 4px;background:#fff}
.tut-ueb{grid-column:1/-1}
.tut-skill{display:flex;gap:12px;align-items:center;margin-top:10px}.tut-skill .skarte{width:112px}
`;

const TYP_DE = { star: "Star", ss: "Schlüsselspieler", lt: "Leistungsträger", jp: "Jungprofi", am: "Amateur", tw: "Leistungsträger" };
const BILD = [101, 104, 107, 110, 113, 116];   // neutrale Porträts aus dem Kartendeck
function karteHTML(k, opt) {
  if (root.GRAFIK) {   // Online-Version: dieselben Karten wie im Spiel
    const i = BEISPIEL_KARTEN.indexOf(k), [vor, ...rest] = k.n.split(" ");
    const b = { id: -1 - i, name: k.n, vor, nach: rest.join(" "), typ: TYP_DE[k.typ], tw: k.typ === "tw", T: k.T, V: k.V, M: k.M, A: k.A, S: k.S, bild: BILD[i % BILD.length] };
    const karte = root.GRAFIK.spielerkarte(b, { r: opt && opt.r });
    return opt && opt.wahl ? `<div class="tut-kw wahl ${opt.sel ? "sel" : ""}" role="button" tabindex="0" aria-pressed="${!!opt.sel}" data-tutk="${opt.i}">${karte}</div>` : `<div class="tut-kw ${opt && opt.sel ? "sel" : ""}">${karte}</div>`;
  }
  const L = TEXTE[sprache], wl = sprache === "en" ? WERT_EN : { T: "T", V: "V", M: "M", A: "A", S: "S" };
  return `<div class="tut-k tut-${k.typ} ${opt && opt.wahl ? "wahl" : ""} ${opt && opt.sel ? "sel" : ""}" ${opt && opt.wahl ? `role="button" tabindex="0" data-tutk="${opt.i}"` : ""}><b>${esc(k.n)}</b><small>${esc(L.typen[k.typ])}</small>
    <div class="w">${["T", "V", "M", "A", "S"].map(x => `<span><small>${wl[x]}</small>${k[x]}</span>`).join("")}</div></div>`;
}
function bildHTML(b) {
  const L = TEXTE[sprache];
  if (!b) return "";
  if (b.feld) {
    const f = b.feld;
    return `<div class="tut-feld">${L.felder.map((n, i) => `<div><span>${esc(n)}</span>${i === f.ball ? '<span class="tut-ball" aria-label="Ball"></span>' : f.pfeil && i === f.ball - 1 ? '<span class="tut-pfeil">→</span>' : "<span></span>"}<span class="tut-lab" ${f.labels && f.labels[i] ? "" : 'style="visibility:hidden"'}>${esc((f.labels && f.labels[i]) || "-")}</span></div>`).join("")}</div>`;
  }
  if (b.karten) return `<div class="tut-karten">${b.karten.map(i => karteHTML(BEISPIEL_KARTEN[i])).join("")}</div>`;
  if (b.duell) {
    const d = b.duell, seite = (x, w) => `<div class="tut-seite ${d.sieger === w ? "sieg" : ""}"><b>${esc(x.titel)}</b><div class="tut-kk">${x.karten.map(([n, v]) => `<span>${esc(n)} · <b>${esc(v)}</b></span>`).join("")}</div><div class="tut-wert">${esc(x.wert)}</div></div>`;
    return `<div class="tut-duell"><div class="tut-ort">${esc(d.ort)}</div>${seite(d.links, "links")}<b>vs</b>${seite(d.rechts, "rechts")}${d.tor ? `<div class="tut-ort" style="font-size:22px">⚽ ${sprache === "en" ? "GOAL!" : "TOR!"}</div>` : ""}</div>`;
  }
  if (b.ablauf) return `<div class="tut-ablauf">${b.ablauf.map(x => x === "…" || x === "↻" ? `<em>${x}</em>` : `<span>${esc(x)}</span>`).join("")}</div>`;
  if (b.tabelle) return `<table class="tut-tab"><thead><tr>${b.tabelle[0].map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${b.tabelle.slice(1).map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  return "";
}

// ------------------------------------------------------------ Übungs-Duell
function uebungHTML() {
  const U = TEXTE[sprache].ueb;
  if (!ueb) return `<button class="haupt" data-tut="ueb-start">${esc(U.start)}</button>`;
  if (ueb.i >= U.d.length) return `<div class="tut-erg ja">${esc(U.ende)}</div><button data-tut="ueb-start">${esc(U.nochmal)}</button>`;
  const d = U.d[ueb.i], wl = sprache === "en" ? WERT_EN[d.gw] : d.gw;
  const summe = ueb.sel.reduce((a, i) => a + BEISPIEL_KARTEN[i][d.wert], 0);
  const gg = d.gegner.reduce((a, x) => a + x[1], 0);
  let erg = "";
  if (ueb.erg) {
    const e = ueb.erg;
    erg = `<div class="tut-erg ${e.sieg ? "ja" : "nein"}">${esc(U.gegner)}: ${d.gegner.map(x => `${esc(x[0])} ${wl} ${x[1]}`).join(" + ")} = ${gg}.<br>${esc(U.gewaehlt)}: ${e.basis}${e.wurf ? ` + ${esc(U.wuerfel)} <span class="tut-wurf">${e.wurf}</span>` : ""} = ${e.wert}. ${e.sieg ? esc(U.gewonnen) : esc(U.verloren)}${e.wert === gg ? (sprache === "en" ? " (tie: Home wins)" : " (Gleichstand: Heim gewinnt)") : ""}</div>
      <button class="haupt" data-tut="ueb-weiter">${esc(U.weiterUeb)}</button>`;
  }
  return `<p><b>${ueb.i + 1}/3 · ${esc(d.ort)}</b></p><p class="tut-tipp" style="opacity:.75">${esc(d.tipp)}</p>
    <div class="tut-karten">${BEISPIEL_KARTEN.map((k, i) => karteHTML(k, { wahl: !ueb.erg, sel: ueb.sel.includes(i), i, r: d.wert })).join("")}</div>
    ${d.skill ? `${root.GRAFIK && root.FM ? `<div class="tut-skill">${root.GRAFIK.skillkarte("Strafraum-Kobra", { kurz: true })}</div>` : ""}<label style="display:block;margin-top:8px"><input type="checkbox" data-tut="ueb-skill" ${ueb.skill ? "checked" : ""} ${ueb.erg ? "disabled" : ""}> ${sprache === "en" ? "Add Box Cobra (+1 D6)" : "Strafraum-Kobra dazulegen (+1 W6)"}</label>` : ""}
    <p style="margin-top:8px">${esc(U.gewaehlt)}: <b>${summe}</b>${d.skill && ueb.skill ? " + 🎲" : ""} <span style="opacity:.7">${esc(ueb.fehler || "")}</span></p>
    ${ueb.erg ? erg : `<button class="haupt" data-tut="ueb-legen" ${ueb.sel.length ? "" : "disabled"}>${esc(U.legen)}</button>`}`;
}
function uebungKlick(a, i) {
  const U = TEXTE[sprache].ueb;
  if (a === "ueb-start") { ueb = { i: 0, sel: [], skill: false, erg: null, fehler: "" }; return; }
  const d = U.d[ueb.i];
  if (a === "karte" && !ueb.erg) {
    ueb.fehler = "";
    if (ueb.sel.includes(i)) ueb.sel = ueb.sel.filter(x => x !== i);
    else if (d.max === 1) ueb.sel = [i];
    else if (ueb.sel.length + (ueb.skill ? 1 : 0) >= d.max) { ueb.sel = ueb.sel.slice(1).concat([i]); ueb.fehler = U.max2; }
    else ueb.sel.push(i);
  }
  if (a === "ueb-skill") ueb.skill = !ueb.skill;
  if (a === "ueb-legen" && ueb.sel.length) {
    const basis = ueb.sel.reduce((s, k) => s + BEISPIEL_KARTEN[k][d.wert], 0);
    const wurf = d.skill && ueb.skill ? 1 + Math.floor(Math.random() * 6) : 0;
    const wert = basis + wurf, gg = d.gegner.reduce((s, x) => s + x[1], 0);
    ueb.erg = { basis, wurf, wert, sieg: wert > 0 && wert >= gg };
  }
  if (a === "ueb-weiter") ueb = { i: ueb.i + 1, sel: [], skill: false, erg: null, fehler: "" };
}

// ------------------------------------------------------------ Fenster
function zeichnen() {
  const L = TEXTE[sprache], st = L.schritte[nr];
  box.querySelector(".tut-titel").textContent = L.titel;
  box.querySelector(".tut-kap").textContent = `${L.kapitel[st.k]} · ${L.schritt} ${nr + 1}/${L.schritte.length}`;
  box.querySelectorAll("[data-tutsp]").forEach(b => b.classList.toggle("an", b.dataset.tutsp === sprache));
  box.querySelector(".tut-zu").setAttribute("aria-label", L.schliessen);
  box.querySelector(".tut-inh").innerHTML = `<div><h3>${esc(st.t)}</h3>${st.x.map(p => `<p>${md(p)}</p>`).join("")}</div>
    <div class="${st.uebung ? "tut-ueb" : ""}">${st.uebung ? uebungHTML() : bildHTML(st.bild)}</div>`;
  box.querySelector(".tut-punkte").innerHTML = L.schritte.map((_, i) => `<i class="${i === nr ? "an" : ""}"></i>`).join("");
  const z = box.querySelector("[data-tut=zurueck]"), w = box.querySelector("[data-tut=weiter]");
  z.textContent = L.zurueck; z.disabled = nr === 0;
  w.textContent = nr === L.schritte.length - 1 ? L.fertig : L.weiter;
}
function aufbauen() {
  if (box) return;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  box = document.createElement("div"); box.className = "tut-hg"; box.hidden = true;
  box.innerHTML = `<div class="tut-f" role="dialog" aria-modal="true" aria-labelledby="tutTitel">
    <div class="tut-kopf"><div><h2 class="tut-titel" id="tutTitel"></h2><div class="tut-kap"></div></div>
      <span style="display:flex;gap:6px"><button class="klein" type="button" data-tutsp="de">Deutsch</button><button class="klein" type="button" data-tutsp="en">English</button><button class="klein tut-zu" type="button" data-tut="zu">✕</button></span></div>
    <div class="tut-inh"></div>
    <div class="tut-fuss"><button type="button" data-tut="zurueck"></button><div class="tut-punkte"></div><button type="button" class="haupt" data-tut="weiter"></button></div></div>`;
  document.body.appendChild(box);
  box.addEventListener("click", e => {
    if (e.target === box) return schliessen();
    const sp = e.target.closest("[data-tutsp]"); if (sp) { sprache = sp.dataset.tutsp; return zeichnen(); }
    const k = e.target.closest("[data-tutk]"); if (k) { uebungKlick("karte", +k.dataset.tutk); return zeichnen(); }
    const el = e.target.closest("[data-tut]"); if (!el || el.disabled) return;
    const a = el.dataset.tut;
    if (a === "zu") return schliessen();
    if (a === "weiter") { if (nr >= TEXTE[sprache].schritte.length - 1) return schliessen(); nr++; return zeichnen(); }
    if (a === "zurueck") { if (nr > 0) nr--; return zeichnen(); }
    if (a === "ueb-skill") return;   // wird über "change" behandelt
    uebungKlick(a); zeichnen();
  });
  box.addEventListener("change", e => { if (e.target.dataset && e.target.dataset.tut === "ueb-skill") { uebungKlick("ueb-skill"); zeichnen(); } });
  box.addEventListener("keydown", e => {
    if (e.key === "Escape") schliessen();
    const k = e.target.closest && e.target.closest("[data-tutk]"); if (k && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); uebungKlick("karte", +k.dataset.tutk); zeichnen(); }
  });
}
function schliessen() { if (box) box.hidden = true; }
function oeffnen(sp) {
  aufbauen();
  if (sp) sprache = sp; else if (root.FMT) sprache = root.FMT.sprache;
  nr = 0; ueb = null; zeichnen(); box.hidden = false;
  box.querySelector("[data-tut=weiter]").focus();
}
root.TUTORIAL = { oeffnen, schliessen, TEXTE, BEISPIEL_KARTEN };
})(typeof self !== "undefined" ? self : this);
