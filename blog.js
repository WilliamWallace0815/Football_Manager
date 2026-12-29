/* Matchplan – Blog: Beiträge.
   Neuer Beitrag: oben in BLOG.beitraege einen Eintrag ergänzen (id nur Kleinbuchstaben, Ziffern und Bindestriche).
   Text als einfaches HTML (<p>, <ul><li>, <b>). Fehlt "en", wird der deutsche Text gezeigt. */
self.BLOG = {
  beitraege: [
    {
      id: "tutorial-und-torschuetzen", datum: "2026-12-26",
      de: { titel: "Tutorial, Torschützenliste und eine neue Management-Phase", text: `
<p>Neu im Spiel:</p>
<ul>
<li><b>Tutorial:</b> Auf der Startseite erklärt es Schritt für Schritt das Match, den Ablauf einer Runde, die Management-Phase und alles, was ein Match beeinflusst. Am Ende spielt ihr ein kurzes Übungs-Duell.</li>
<li><b>Torschützenliste</b> für die laufende Saison, direkt unter der Tabelle.</li>
<li><b>Management-Phase:</b> Der Transfermarkt steht jetzt ganz oben. Jeder Kauf fliegt als Karte zum neuen Verein, und nach jeder Runde gibt es eine Übersicht aller Transfers.</li>
</ul>` },
      en: { titel: "Tutorial, top scorers and a new management phase", text: `
<p>New in the game:</p>
<ul>
<li><b>Tutorial:</b> On the start page it explains the match, the flow of a round, the management phase and everything that affects a match, step by step. It ends with a short practice duel.</li>
<li><b>Top scorers</b> for the current season, right below the table.</li>
<li><b>Management phase:</b> The transfer market is now at the top. Every purchase flies as a card to its new club, and after each round there is an overview of all transfers.</li>
</ul>` }
    },
    {
      id: "regelstand-12", datum: "2026-12-22",
      de: { titel: "Regelstand 12 ist online", text: `
<p>Die Online-Version spielt jetzt nach Regelstand 12. Die wichtigsten Änderungen:</p>
<ul>
<li><b>Sponsorakquise statt Passen:</b> Wer aussteigt, bekommt sofort 10k und danach jedes Mal 10k, wenn er an der Reihe wäre. Das Grundeinkommen sinkt auf 80k pro Runde.</li>
<li><b>Fitness aus dem Vorrat:</b> Jede Runde kommen Spieleranzahl + 1 Marker in einen gemeinsamen Vorrat (höchstens 10). Gekauft wird beliebig oft, solange etwas da ist: 1 Marker 20k, 2 Marker 30k, 3 Marker 40k.</li>
<li><b>Kein Abwerben mehr,</b> und gekündigte Baller sind aus dem Spiel.</li>
<li><b>Höchstens 2 Karten pro Duell:</b> 2 Baller oder 1 Baller und 1 Skill-Move. Ein liegender Baller zählt mit.</li>
<li>Nach einem Tor gibt es kein „Positionen rotieren“ und kein „Schnell hinter den Ball“.</li>
</ul>
<p>Die kompletten Regeln findet ihr im Spiel über den Knopf „Regeln“.</p>` },
      en: { titel: "Rules version 12 is live", text: `
<p>The online version now plays by rules version 12. The main changes:</p>
<ul>
<li><b>Sponsor acquisition instead of passing:</b> If you drop out, you get 10k right away and another 10k each time it would be your turn. Base income drops to 80k per round.</li>
<li><b>Fitness from a pool:</b> Each round, number of players + 1 tokens go into a shared pool (at most 10). You may buy as often as you like while tokens are left: 1 token 20k, 2 tokens 30k, 3 tokens 40k.</li>
<li><b>No more poaching,</b> and released players leave the game.</li>
<li><b>At most 2 cards per duel:</b> 2 players or 1 player and 1 skill move. A player kept on counts too.</li>
<li>After a goal, “Rotate Positions” and “Track Back” can no longer be played.</li>
</ul>
<p>The full rules are in the game under the “Rules” button.</p>` }
    }
  ]
};
