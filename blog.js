/* Matchplan – Game-Engine Updates: alle Versionen der Spielregeln.
   Hier stehen nur Änderungen, die das Spiel selbst betreffen (Regeln, Werte, Karten), nichts rein Optisches und nichts zur Webseite.
   Neue Version: oben in BLOG.beitraege einen Eintrag ergänzen (id nur Kleinbuchstaben, Ziffern und Bindestriche, stand = Online-Stand
   oder weglassen). Text als einfaches HTML (<p>, <ul><li>, <b>). Fehlt "en", wird der deutsche Text gezeigt. */
self.BLOG = {
  beitraege: [
    {
      id: "version-23", datum: "2027-01-02", stand: 26,
      de: { titel: "Version 23: Günstigere Fitness-Marker", text: `
<ul>
<li><b>Fitness-Marker:</b> 1 Marker kostet 10k statt 20k, 2 Marker kosten 20k statt 30k und 3 Marker 30k statt 40k. Das gilt im Standard-Match und in der Kennervariante. Die Wirkung der Marker bleibt gleich.</li>
</ul>` },
      en: { titel: "Version 23: Cheaper fitness tokens", text: `
<ul>
<li><b>Fitness tokens:</b> 1 token costs 10k instead of 20k, 2 tokens cost 20k instead of 30k and 3 tokens 30k instead of 40k. This applies to the standard match and the expert variant. What the tokens do stays the same.</li>
</ul>` }
    },
    {
      id: "version-22", datum: "2027-01-02", stand: 25,
      de: { titel: "Version 22: Sofort-Auktion und freies Liegenlassen", text: `
<ul>
<li><b>Sofort-Auktion:</b> Ein Baller wird versteigert, sobald jemand das erste Gebot macht. Jeder andere darf reihum genau einmal überbieten, dann ist entschieden. Der Erstbieter darf zum Schluss nicht mehr nachlegen.</li>
<li><b>Gebote:</b> Jedes weitere Gebot liegt mindestens 20k über dem aktuellen Höchstgebot, vorher waren es 10k.</li>
<li><b>Zug:</b> Wer eine Auktion eröffnet, verbraucht damit seinen Zug, auch wenn er überboten wird. Mitbieten kostet keinen Zug mehr, auch wenn man gewinnt.</li>
<li><b>Liegen lassen:</b> Ein Baller darf jetzt auch dann per Fitness-Marker liegen bleiben, wenn eine Taktik oder ein Skill-Move im letzten Duell Felder übersprungen hat. Das gilt für beide Seiten.</li>
</ul>` },
      en: { titel: "Version 22: Instant auctions and keeping players on more freely", text: `
<ul>
<li><b>Instant auction:</b> A player is auctioned as soon as someone makes the first bid. Everyone else may outbid exactly once in turn order, then it is decided. The opening bidder can no longer raise at the end.</li>
<li><b>Bids:</b> Every further bid must be at least 20k above the current highest bid; before, it was 10k.</li>
<li><b>Turn:</b> Opening an auction uses up your turn, even if you are outbid. Joining the bidding no longer costs a turn, even if you win.</li>
<li><b>Keeping a player on:</b> A player may now also be kept on with a fitness token when a tactic or skill move skipped areas in the last duel. This applies to both sides.</li>
</ul>` }
    },
    {
      id: "version-21", datum: "2027-01-02", stand: 24,
      de: { titel: "Version 21: Kader 11 und Räume eng machen", text: `
<ul>
<li><b>Kader:</b> höchstens 11 statt 12 Baller, auch in der Kennervariante (vorher 13). Jeder startet mit 11, also kündigt man bei jedem Kauf einen Baller.</li>
<li><b>Sperren:</b> Jede Sperre kostet im nächsten Match einen Platz. Man spielt dann mit höchstens 10 Ballern, auch wenn man den Gesperrten kündigt und einen neuen kauft.</li>
<li><b>Räume eng machen</b> ersetzt das Modul Frische Kräfte und ist ebenfalls lizenzfrei. Lässt man einen Baller per Fitness-Marker liegen, verliert er in diesem Duell nichts von seinem Wert. Man spielt es offen bei der Ansage und darf nach dem Duell noch ein weiteres Modul einsetzen. Bleibt derselbe Baller danach noch einmal liegen, gilt der normale Abzug von 8.</li>
<li><b>Verteidiger klärt auf der Linie:</b> Der volle Verteidigungswert zählt zum Torwartwert dazu. Der Abzug von 4 entfällt.</li>
</ul>` },
      en: { titel: "Version 21: Squads of 11 and Close Down Space", text: `
<ul>
<li><b>Squad:</b> at most 11 instead of 12 players, also in the expert variant (before: 13). Everyone starts with 11, so you release one player with every purchase.</li>
<li><b>Suspensions:</b> Every suspension costs a place in the next match. You then play with at most 10 players, even if you release the suspended player and buy a new one.</li>
<li><b>Close Down Space</b> replaces the Fresh Legs tactic and is licence-free too. If you keep a player on with a fitness token, they lose none of their value in this duel. You play it openly when announcing and may still use another tactic after the duel. If the same player stays on again afterwards, the normal reduction of 8 applies.</li>
<li><b>Goal-line Clearance:</b> The full defence value is added to the goalkeeping value. The reduction of 4 is gone.</li>
</ul>` }
    },
    {
      id: "version-20", datum: "2026-12-31", stand: 22,
      de: { titel: "Version 20: Fitness-Marker nach Spieleranzahl", text: `
<ul>
<li><b>Nachschub:</b> Pro Runde kommen genau so viele Fitness-Marker in den gemeinsamen Vorrat, wie Spieler teilnehmen. Vorher war es einer mehr.</li>
<li><b>Keine Höchstgrenze:</b> Im Vorrat dürfen beliebig viele Marker liegen, vorher höchstens 10.</li>
</ul>` },
      en: { titel: "Version 20: Fitness tokens by number of managers", text: `
<ul>
<li><b>Refill:</b> Each round, exactly as many fitness tokens go into the shared supply as there are managers. Before, it was one more.</li>
<li><b>No upper limit:</b> Any number of tokens may lie in the supply, before it was at most 10.</li>
</ul>` }
    },
    {
      id: "version-19", datum: "2026-12-31", stand: 21,
      de: { titel: "Version 19: Neue Boni der Trainerlizenzen", text: `
<ul>
<li><b>B-Lizenz:</b> im Mittelfeld ein Punkt weniger. Defensiv 3-1-0 (vorher 3-2-0), Ausgewogen 2-0-2 (vorher 2-1-2), Offensiv 0-1-3 (vorher 0-2-3), jeweils Verteidigung-Mittelfeld-Angriff.</li>
<li><b>A-Lizenz:</b> im Mittelfeld ein Punkt weniger. Defensiv 4-2-1 (vorher 4-3-1), Ausgewogen 3-1-3 (vorher 3-2-3), Offensiv 1-2-4 (vorher 1-3-4).</li>
<li>Die C-Lizenz bleibt gleich. Die neuen Werte gelten im Standard-Match und in der Kennervariante.</li>
</ul>` },
      en: { titel: "Version 19: New coaching licence bonuses", text: `
<ul>
<li><b>B licence:</b> one point less in midfield. Defensive 3-1-0 (was 3-2-0), Balanced 2-0-2 (was 2-1-2), Offensive 0-1-3 (was 0-2-3), each as defence-midfield-attack.</li>
<li><b>A licence:</b> one point less in midfield. Defensive 4-2-1 (was 4-3-1), Balanced 3-1-3 (was 3-2-3), Offensive 1-2-4 (was 1-3-4).</li>
<li>The C licence stays the same. The new values apply to the standard match and the expert variant.</li>
</ul>` }
    },
    {
      id: "version-18", datum: "2026-12-30", stand: 19,
      de: { titel: "Version 18: Kennervariante und gelockertes Gegenpressing", text: `
<ul>
<li><b>Gegenpressing</b> ist nur noch gesperrt, wenn der Sieger den Ball mit einem Modul bewegt hat. Nach Frische Kräfte, Raumdeckung, Manndeckung oder Positionen rotieren ist es erlaubt.</li>
<li><b>Kennervariante (Test):</b> Zu Beginn eines neuen Spiels wählt man Standard-Match oder Kennervariante. In der Kennervariante spielt man zwei Halbzeiten mit dem ganzen Kartensatz, der Kader fasst 13 Baller, Skill-Moves und Taktik-Module gelten nur einmal pro Match, und in der 2. Halbzeit sucht man sich die ersten 6 Karten aus.</li>
<li><b>Nachtrag am selben Tag (Online-Stand 20), nur Kennervariante:</b> Sperren gelten schon in der 2. Halbzeit. Wer zur Pause mehr als 11 Baller hat, reduziert selbst wieder auf 11.</li>
</ul>` },
      en: { titel: "Version 18: Expert variant and looser Counter-press", text: `
<ul>
<li><b>Counter-press</b> is only blocked if the winner moved the ball with a tactic. After Fresh Legs, Zonal Marking, Man Marking or Rotate Positions it is allowed.</li>
<li><b>Expert variant (test):</b> At the start of a new game you choose the standard match or the expert variant. In the expert variant you play two halves with your full set of cards, the squad holds 13 players, skill moves and tactics can be used only once per match, and in the second half you choose your first 6 cards.</li>
<li><b>Added the same day (online build 20), expert variant only:</b> Suspensions already apply in the second half. Anyone with more than 11 players at half-time reduces to 11 again, choosing who plays on.</li>
</ul>` }
    },
    {
      id: "version-17", datum: "2026-12-28", stand: 14,
      de: { titel: "Version 17: Späteres Nachziehen", text: `
<ul>
<li><b>Nachziehen:</b> Erst wenn nach einem Duell nur noch 1 Baller oder keiner auf der Hand ist, zieht man den Rest des Spieltagsstapels (vorher bei 2 oder weniger).</li>
<li>Mit 2 Ballern auf der Hand darf man beide legen, zieht aber nicht dazwischen nach.</li>
<li><b>Nachtrag am 29. Dezember (Online-Stand 18):</b> Ein Baller darf nur liegen bleiben, wenn sein benötigter Wert nach dem Abzug noch mindestens 1 ist. Vorher war auch 0 erlaubt.</li>
</ul>` },
      en: { titel: "Version 17: Drawing later", text: `
<ul>
<li><b>Drawing:</b> You draw the rest of the matchday deck only when you have 1 player or none left in your hand after a duel (before: 2 or fewer).</li>
<li>With 2 players in your hand you may play both, but you do not draw in between.</li>
<li><b>Added on 29 December (online build 18):</b> A player may only be kept on the pitch if the value needed is still at least 1 after the reduction. Before, 0 was allowed too.</li>
</ul>` }
    },
    {
      id: "version-16", datum: "2026-12-27", stand: 13,
      de: { titel: "Version 16: Kleinerer Kader", text: `
<ul>
<li><b>Kader:</b> höchstens 12 statt 16 Baller, weiterhin höchstens 11 Amateure.</li>
<li><b>Bieten mit vollem Kader</b> ist erlaubt. Wer gewinnt und dann mehr als 12 Baller hat, kündigt sofort einen davon.</li>
</ul>` },
      en: { titel: "Version 16: Smaller squad", text: `
<ul>
<li><b>Squad:</b> at most 12 instead of 16 players, still at most 11 Amateurs.</li>
<li><b>Bidding with a full squad</b> is allowed. Whoever wins and then has more than 12 players releases one at once.</li>
</ul>` }
    },
    {
      id: "version-15", datum: "2026-12-27", stand: 12,
      de: { titel: "Version 15: Der Verlierer sagt zuerst an", text: `
<ul>
<li><b>Ansagen:</b> Nicht mehr der Sieger, sondern der Verlierer des letzten Duells sagt zuerst, wie viele Karten er spielt und ob ein Baller liegen bleibt.</li>
<li><b>Gegenpressing:</b> Wer es spielt, gilt als Sieger des Duells.</li>
</ul>` },
      en: { titel: "Version 15: The loser announces first", text: `
<ul>
<li><b>Announcing:</b> The loser of the last duel, no longer the winner, announces first how many cards they play and whether a player is kept on the pitch.</li>
<li><b>Counter-press:</b> Whoever plays it counts as the winner of the duel.</li>
</ul>` }
    },
    {
      id: "version-14", datum: "2026-12-27", stand: 11,
      de: { titel: "Version 14: Start mit 11 Amateuren", text: `
<ul>
<li><b>Start:</b> Jeder Verein beginnt mit 11 statt 9 zufälligen Amateuren.</li>
<li><b>Kader:</b> höchstens 16 statt 14 Baller, davon höchstens 11 statt 9 Amateure.</li>
<li><b>Karten:</b> 12 neue Amateure, insgesamt 66 Amateure und 166 Baller.</li>
</ul>` },
      en: { titel: "Version 14: Starting with 11 Amateurs", text: `
<ul>
<li><b>Start:</b> Every club begins with 11 instead of 9 random Amateurs.</li>
<li><b>Squad:</b> at most 16 instead of 14 players, of which at most 11 instead of 9 Amateurs.</li>
<li><b>Cards:</b> 12 new Amateurs, 66 Amateurs and 166 players in total.</li>
</ul>` }
    },
    {
      id: "version-13", datum: "2026-12-26", stand: 10,
      de: { titel: "Version 13: Mehr Geld zum Start", text: `
<ul>
<li><b>Einkommen:</b> In Runde 1 bekommt jeder 100k. Ab Runde 2 bleibt es bei 80k.</li>
</ul>` },
      en: { titel: "Version 13: More money at the start", text: `
<ul>
<li><b>Income:</b> Everyone gets 100k in round 1. From round 2 it stays at 80k.</li>
</ul>` }
    },
    {
      id: "version-12", datum: "2026-12-22", stand: 8,
      de: { titel: "Version 12: Sponsorakquise und Fitness-Vorrat", text: `
<ul>
<li><b>Sponsorakquise statt Passen:</b> Wer aussteigt, bekommt sofort 10k und danach jedes Mal 10k, wenn er an der Reihe wäre. Das Einkommen sinkt von 90k auf 80k pro Runde.</li>
<li><b>Fitness aus dem Vorrat:</b> Jede Runde kommen Spieleranzahl + 1 Marker in einen gemeinsamen Vorrat (höchstens 10). Gekauft wird beliebig oft, solange etwas da ist. Neue Preise für 1, 2 und 3 Marker: 20k, 30k und 40k.</li>
<li><b>Höchstens 2 Karten pro Duell:</b> 2 Baller oder 1 Baller und 1 Skill-Move. Ein liegender Baller zählt mit.</li>
<li><b>Kein Abwerben mehr.</b> Gekündigte Baller kommen aus dem Spiel und werden nicht mehr versteigert.</li>
<li><b>Positionen rotieren</b> und <b>Schnell hinter den Ball</b> sind nach einem Tor oder Gegentor nicht mehr erlaubt.</li>
</ul>` },
      en: { titel: "Version 12: Sponsor acquisition and fitness supply", text: `
<ul>
<li><b>Sponsor acquisition instead of passing:</b> If you drop out, you get 10k at once and another 10k each time it would be your turn. Income drops from 90k to 80k per round.</li>
<li><b>Fitness from a supply:</b> Each round, number of managers + 1 tokens go into a shared supply (at most 10). You may buy as often as you like while tokens are left. New prices for 1, 2 and 3 tokens: 20k, 30k and 40k.</li>
<li><b>At most 2 cards per duel:</b> 2 players, or 1 player and 1 skill move. A player kept on the pitch counts too.</li>
<li><b>No more poaching.</b> Released players leave the game and are no longer auctioned.</li>
<li><b>Rotate Positions</b> and <b>Track Back</b> are no longer allowed after a goal for or against.</li>
</ul>` }
    },
    {
      id: "version-11", datum: "2026-12-19", stand: 4,
      de: { titel: "Version 11: Grenze für Taktik-Module", text: `
<ul>
<li><b>Taktik-Besitz:</b> Man darf doppelt so viele Module besitzen, wie man pro Match einsetzen darf: Hobby-Trainer 2, C 4, B 6, A 8.</li>
<li><b>Nachtrag am 21. Dezember:</b> Bei Positionen rotieren, Schnell hinter den Ball und Verteidiger klärt auf der Linie wählt man selbst, welcher Baller gemeint ist.</li>
</ul>` },
      en: { titel: "Version 11: Limit on tactics", text: `
<ul>
<li><b>Owning tactics:</b> You may own twice as many tactics as you may use per match: Hobby Coach 2, C 4, B 6, A 8.</li>
<li><b>Added on 21 December:</b> With Rotate Positions, Track Back and Goal-line Clearance you choose yourself which player is used.</li>
</ul>` }
    },
    {
      id: "version-10", datum: "2026-12-15",
      de: { titel: "Version 10: Taktik für beide Seiten und neue Auktionen", text: `
<ul>
<li><b>Taktik beider Seiten:</b> Zuerst spielt der Sieger des Duells sein Modul, danach darf auch der Verlierer eines spielen. Gegenpressing geht nur, wenn der Sieger kein Modul gespielt hat.</li>
<li><b>Module:</b> Manndeckung ist neu und lizenzfrei. Neue Namen: Frische Kräfte, Raumdeckung, Positionen rotieren und Schnell hinter den Ball.</li>
<li><b>Skill-Moves:</b> neu ist Spekulieren auf Abpraller. Beim Klären auf der Linie zählt der Verteidigungswert minus 4. Nach einem Tödlichen Pass darf keine Seite ein Modul spielen.</li>
<li><b>Bieten reihum:</b> Überbieten ist eine Aktion. Der Erstbieter entscheidet, wenn er wieder an der Reihe ist, und darf dann einmal nachlegen.</li>
<li><b>Transfermarkt:</b> Er wird nicht mehr geleert, nur aufgefüllt. Taktik-Module kann man nicht mehr abgeben.</li>
<li><b>Werte und Preise:</b> Alle Baller bekommen 2 Punkte mehr Torschuss. 3 Fitness-Marker kosten 50k statt 60k.</li>
</ul>` },
      en: { titel: "Version 10: Tactics for both sides and new auctions", text: `
<ul>
<li><b>Tactics for both sides:</b> The winner of the duel plays their tactic first, then the loser may play one too. Counter-press only works if the winner played no tactic.</li>
<li><b>Tactics:</b> Man Marking is new and licence-free. New names: Fresh Legs, Zonal Marking, Rotate Positions and Track Back.</li>
<li><b>Skill moves:</b> Gamble on the Rebound is new. Goal-line Clearance counts the defence value minus 4. After a Killer Pass neither side may play a tactic.</li>
<li><b>Bidding in turn order:</b> Outbidding is an action. The opening bidder decides when it is their turn again and may then raise once.</li>
<li><b>Transfer market:</b> It is no longer cleared, only refilled. Tactics can no longer be handed back.</li>
<li><b>Values and prices:</b> Every player gets 2 more points in shooting. 3 fitness tokens cost 50k instead of 60k.</li>
</ul>` }
    },
    {
      id: "version-9", datum: "2026-12-14",
      de: { titel: "Version 9: Konter ab B-Lizenz", text: `
<ul>
<li><b>Bilderbuch-Konter</b> gibt es schon ab der B-Lizenz statt ab A.</li>
<li><b>Fallen lassen</b> ist neu ab der A-Lizenz: Nach einer Niederlage kommt der unterlegene Baller zurück auf die Hand (heute Schnell hinter den Ball).</li>
</ul>` },
      en: { titel: "Version 9: Counter from the B licence", text: `
<ul>
<li><b>Textbook Counter</b> is available from the B licence instead of A.</li>
<li><b>Drop Back</b> is new with the A licence: After a lost duel the beaten player returns to your hand (now called Track Back).</li>
</ul>` }
    },
    {
      id: "version-8", datum: "2026-12-14",
      de: { titel: "Version 8: Hobby-Trainer und neue Taktik-Module", text: `
<ul>
<li><b>Hobby-Trainer:</b> Jeder startet ohne Lizenz und ohne Werte-Bonus, darf aber schon lizenzfreie Module nehmen.</li>
<li><b>Einsatz pro Match:</b> Hobby-Trainer 1, C 2, B 3, A 4 Module. Der Besitz ist unbegrenzt, jedes Modul nur einmal.</li>
<li><b>Neu:</b> Von hinten Spiel schnell machen (ab C). <b>Gestrichen:</b> Das Glück Erzwingen.</li>
<li><b>Umbenannt und neu eingestuft:</b> Steilpass wird Flügelspiel (ab B), Spielverlagerung wird Bilderbuch-Konter (ab A). Belebendes Element und Gegner aus dem Spiel nehmen sind lizenzfrei.</li>
<li><b>Vorrat:</b> Jedes Modul gibt es so oft, wie Spieler teilnehmen, minus 1.</li>
</ul>` },
      en: { titel: "Version 8: Hobby Coach and new tactics", text: `
<ul>
<li><b>Hobby Coach:</b> Everyone starts without a licence and without a value bonus, but may already take licence-free tactics.</li>
<li><b>Use per match:</b> Hobby Coach 1, C 2, B 3, A 4 tactics. There is no limit on owning them, but each only once.</li>
<li><b>New:</b> Quick Build-up (from C). <b>Removed:</b> Force Your Luck.</li>
<li><b>Renamed and regraded:</b> Through Ball becomes Wing Play (from B), Switch of Play becomes Textbook Counter (from A). Spark from the Bench and Take an Opponent Out are licence-free.</li>
<li><b>Supply:</b> Each tactic is available as many times as there are managers, minus 1.</li>
</ul>` }
    },
    {
      id: "version-7", datum: "2026-12-14",
      de: { titel: "Version 7: Anstoß und Nachziehen", text: `
<ul>
<li><b>Anstoß:</b> Auch nach einem Tor setzt jeder nur einen Baller ein.</li>
<li><b>Nachziehen:</b> Bei 2 oder weniger Ballern auf der Hand zieht man den ganzen Rest des Spieltagsstapels, statt auf 6 aufzufüllen.</li>
<li><b>Liegen lassen:</b> Hat eine Taktik oder ein Skill-Move Felder übersprungen, darf im nächsten Duell keiner einen Baller liegen lassen.</li>
</ul>` },
      en: { titel: "Version 7: Kick-off and drawing", text: `
<ul>
<li><b>Kick-off:</b> After a goal, too, each side uses only one player.</li>
<li><b>Drawing:</b> With 2 or fewer players in your hand you draw the entire rest of the matchday deck instead of refilling to 6.</li>
<li><b>Keeping a player on the pitch:</b> If a tactic or skill move skipped areas, nobody may keep a player on in the next duel.</li>
</ul>` }
    },
    {
      id: "version-6", datum: "2026-12-13",
      de: { titel: "Version 6: Änderungen nach dem ersten Testspiel", text: `
<ul>
<li><b>Geld:</b> Die Sponsorwahl entfällt, jeder bekommt 90k pro Runde.</li>
<li><b>Lizenzbonus</b> (Verteidigung-Mittelfeld-Angriff): C 2-1-0 / 1-1-1 / 0-1-2, B 3-2-0 / 2-1-2 / 0-2-3, A 4-3-1 / 3-2-3 / 1-3-4.</li>
<li><b>Training:</b> 2 Auswahlen in Runde 1 bis 3, danach 1, unabhängig von der Lizenz. Es liegen immer 3 Skill-Moves aus.</li>
<li><b>Wert 0:</b> Mit Wert 0 gewinnt man kein Duell mehr, auch nicht mit Heimvorteil.</li>
<li><b>Weitschuss:</b> Erst das Duell in der gegnerischen Zone gewinnen, dann sofort schießen.</li>
<li><b>Fitness:</b> Ein liegender Baller verliert 4 statt 5 Punkte.</li>
<li><b>Transfermarkt:</b> doppelt statt dreimal so viele Baller wie Spieler, jede Runde neu. Auktionen laufen wieder sofort ab, jeder darf einmal überbieten. Abwerben geht nur noch mit einem festen Angebot.</li>
<li><b>Kader:</b> höchstens 14 statt 16 Baller.</li>
</ul>` },
      en: { titel: "Version 6: Changes after the first test game", text: `
<ul>
<li><b>Money:</b> The sponsor choice is gone, everyone gets 90k per round.</li>
<li><b>Licence bonus</b> (defence-midfield-attack): C 2-1-0 / 1-1-1 / 0-1-2, B 3-2-0 / 2-1-2 / 0-2-3, A 4-3-1 / 3-2-3 / 1-3-4.</li>
<li><b>Training:</b> 2 picks in rounds 1 to 3, then 1, regardless of the licence. There are always 3 skill moves on display.</li>
<li><b>Value 0:</b> You can no longer win a duel with a value of 0, not even with home advantage.</li>
<li><b>Long Shot:</b> First win the duel in the opponent's zone, then shoot at once.</li>
<li><b>Fitness:</b> A player kept on the pitch loses 4 instead of 5 points.</li>
<li><b>Transfer market:</b> twice instead of three times as many players as managers, renewed every round. Auctions are settled at once again, and everyone may outbid once. Poaching now works only with a fixed offer.</li>
<li><b>Squad:</b> at most 14 instead of 16 players.</li>
</ul>` }
    },
    {
      id: "version-5", datum: "2026-12-09",
      de: { titel: "Version 5: Offene Auktionen", text: `
<ul>
<li><b>Bieten und Überbieten</b> kosten je eine Aktion. Mehrere Auktionen können gleichzeitig laufen.</li>
<li><b>Auktionsende:</b> nach einer kompletten Runde ohne neues Gebot, spätestens am Ende der Management-Phase.</li>
<li><b>Geld:</b> Ein Gebot wird sofort abgezogen. Wer überboten wird, bekommt es zurück.</li>
</ul>` },
      en: { titel: "Version 5: Open auctions", text: `
<ul>
<li><b>Bidding and outbidding</b> each cost an action. Several auctions can run at the same time.</li>
<li><b>End of an auction:</b> after a full round of turns without a new bid, at the latest when the management phase ends.</li>
<li><b>Money:</b> A bid is deducted at once. If you are outbid, you get it back.</li>
</ul>` }
    },
    {
      id: "version-4", datum: "2026-12-09",
      de: { titel: "Version 4: Stärkeres Kartendeck", text: `
<ul>
<li><b>Karten:</b> 20 Jungprofis, 44 Leistungsträger, 23 Schlüsselspieler und 13 Stars (vorher 30, 40, 20 und 10). Jeder zehnte Baller ist Torhüter, vorher jeder achte.</li>
<li><b>Training:</b> Auch ohne Lizenz darf man 1 Skill-Move pro Runde nehmen.</li>
<li><b>Taktik:</b> Bei Spiel verlangsamen wirft nur noch der Gegner einen Baller ab. Das Glück Erzwingen gilt nicht nach einem Weitschuss-Tor.</li>
</ul>` },
      en: { titel: "Version 4: Stronger card deck", text: `
<ul>
<li><b>Cards:</b> 20 Young Pros, 44 Mainstays, 23 Key Players and 13 Stars (before: 30, 40, 20 and 10). One player in ten is a goalkeeper, before it was one in eight.</li>
<li><b>Training:</b> Even without a licence you may take 1 skill move per round.</li>
<li><b>Tactics:</b> With Slow the Game Down only the opponent discards a player. Force Your Luck does not work after a Long Shot goal.</li>
</ul>` }
    },
    {
      id: "version-3", datum: "2026-12-08",
      de: { titel: "Version 3: Neufassung der Regeln", text: `
<ul>
<li><b>Spieltagsstapel:</b> Man zieht 6 Baller auf die Hand und füllt später nach, statt alle 11 von Anfang an zu halten. Wechsel während des Matches gibt es nicht mehr.</li>
<li><b>Training statt Kauf:</b> Taktik-Module und Skill-Moves kosten kein Geld mehr. Die Lizenz bestimmt, wie viele man pro Runde nehmen darf.</li>
<li><b>Lizenzen:</b> neue Preise 30k, 60k und 90k, dazu deutlich kleinere Boni.</li>
<li><b>Skill-Moves</b> liegen offen neben der Hand und dürfen nur zu einem einzelnen Baller gespielt werden. Im ersten Duell setzt jeder nur einen Baller ein.</li>
<li><b>Weitere Werte:</b> Kader höchstens 16 statt 18, Sponsorgeld 80k statt 100k, Fitness-Pakete mit 1, 2 und 3 statt 1, 3 und 5 Markern. Das Deck hat 100 statt 140 Profis.</li>
</ul>` },
      en: { titel: "Version 3: Rules rewritten", text: `
<ul>
<li><b>Matchday deck:</b> You draw 6 players into your hand and refill later instead of holding all 11 from the start. There are no more substitutions during the match.</li>
<li><b>Training instead of buying:</b> Tactics and skill moves no longer cost money. The licence decides how many you may take per round.</li>
<li><b>Licences:</b> new prices of 30k, 60k and 90k, with much smaller bonuses.</li>
<li><b>Skill moves</b> lie face up beside your hand and may only be played with a single player. In the first duel each side uses only one player.</li>
<li><b>Other values:</b> squad of at most 16 instead of 18, sponsor money 80k instead of 100k, fitness packages of 1, 2 and 3 instead of 1, 3 and 5 tokens. The deck has 100 instead of 140 pros.</li>
</ul>` }
    },
    {
      id: "erstfassung", datum: "2026-12-06",
      de: { titel: "Erstfassung: Das Grundspiel", text: `
<ul>
<li><b>Saison:</b> 2 bis 6 Vereine, jede Runde Geld, Investitionen und ein Spieltag. Wer am Ende die meisten Punkte hat, ist Meister.</li>
<li><b>Match:</b> Duelle auf 5 Feldern vom eigenen bis zum gegnerischen Strafraum. Bei Gleichstand gewinnt Heim.</li>
<li><b>Investieren:</b> Transfermarkt mit Abwerben, Trainerlizenzen C, B und A, Taktik-Module, Skill-Moves und Fitness-Marker.</li>
</ul>` },
      en: { titel: "First edition: The core game", text: `
<ul>
<li><b>Season:</b> 2 to 6 clubs, every round brings money, investments and a matchday. Whoever has the most points at the end is champion.</li>
<li><b>Match:</b> Duels on 5 areas from your own to the opponent's penalty area. Home wins ties.</li>
<li><b>Investing:</b> transfer market with poaching, coaching licences C, B and A, tactics, skill moves and fitness tokens.</li>
</ul>` }
    }
  ]
};
