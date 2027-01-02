# Matchplan – der Fussballmanager, Online-Version (Regelstand Version 23, Online-Stand 26)

Browser-Version des Brettspiels: Saison gegen KI-Vereine, freies Match und **Online-Saison mit Freunden**.
Oberfläche auf Deutsch oder Englisch (Knopf oben rechts). Die Spielregeln (Version 23) lassen sich über „Regeln“
auf Deutsch und Englisch lesen (`regeln.js`). `blog.html` zeigt die „Game-Engine Updates“ (alle Regelversionen); neue Einträge kommen in `blog.js`.
`making-of.html` erzählt die Entstehung des Spiels (DE/EN), die Fotos dazu heißen `making-of-*.jpg` und müssen mit hochgeladen werden. `tutorial.js` ist das Tutorial zum Durchklicken (Texte aus dem Browserspiel,
Karten im Online-Look). Neu in Stand 9: Transfermarkt oben in der Geldphase mit Wechsel-Animation, Torschützenliste der
laufenden Saison, Copyright und Kontakt in der Kopfzeile.

## Spielen

Die Seite ist rein statisch (HTML + JavaScript), es gibt keinen eigenen Server.

- **Online mit Freunden:** „Online-Spiel eröffnen“ klicken, den Einladungslink schicken. Mitspieler öffnen ihn im Browser,
  geben ihren Vereinsnamen ein und sind dabei (kein Konto nötig). Optional kommen KI-Vereine dazu, höchstens 6 Vereine.
- Das Spiel läuft im Browser des Gastgebers. Sein Fenster muss offen bleiben. Gespeichert wird nach jeder Runde;
  „Online-Saison fortsetzen“ öffnet denselben Link wieder.
- Fällt ein Mitspieler aus, kann er den Link einfach erneut öffnen. Kommt er nicht zurück, kann der Gastgeber die KI
  seinen Verein übernehmen lassen.

## Technik

- Verbindung per WebRTC mit [PeerJS](https://peerjs.com) (Datei `peerjs.min.js`, Version 1.5.5). Zum Verbindungsaufbau
  wird der kostenlose öffentliche PeerJS-Server genutzt; danach laufen die Daten direkt zwischen den Browsern.
- Klappt die direkte Verbindung nicht (z. B. WLAN mit abgeschirmten Geräten), laufen die Nachrichten nach 15 Sekunden über einen
  kostenlosen öffentlichen MQTT-Server (HiveMQ, ersatzweise EMQX oder Mosquitto; Datei `mqtt.min.js`, Version 5.18.0).
- Der Gastgeber rechnet das ganze Spiel. Mitspieler bekommen nur ihre eigenen Fragen und den öffentlichen Stand.
  Die verdeckten Karten des Gegners werden vor dem Senden neu gemischt, der Zufallsgenerator wird nicht verschickt.
- Dateien: `index.html` (Seite), `stil.css` (Design), `schrift.css` (Schrift Chakra Petch, SIL Open Font License),
  `grafik.js` (Karten, Chips, Wappen, Schienen), `portraits.png` und `ruecken.png` (Bilder), `app.js` (Oberfläche), `online.js` (Netz), `sprache.js` (Deutsch/Englisch),
  `engine.js` (Match), `saison.js` (Saison und Geldphase), `deck.js` (Kartendeck wie auf den gedruckten Spielerkarten).
- Test mit eigenem PeerJS-Server: `index.html?peerhost=127.0.0.1&peerport=9000`.

## GitHub Pages

Settings → Pages → „Deploy from a branch“, Branch `main`, Ordner `/ (root)`. Bei einem privaten Repository braucht
GitHub Pages ein bezahltes Konto (GitHub Pro). Die veröffentlichte Seite ist für jeden mit dem Link erreichbar.

---

# Matchplan – Online (rules version 11)

Browser version of the football manager board game: a season against AI clubs, a free match and an **online season with
friends**. The interface is available in German or English (button at the top right). Host a game, send the invite link,
and your friends join from their browser without an account. The host's browser runs the game and must stay open.


## Rechtliches
Testversion, © 2026 Wilhelm Wallinger, alle Rechte vorbehalten. Details: rechtliches.html. Lizenzen der fremden Bausteine (PeerJS, MQTT.js, Schrift Chakra Petch): LIZENZEN.txt. Beide Dateien bitte mit hochladen.

Neu in Stand 18: Anleitung (Knopf „Regeln“) neu gegliedert, mit Inhaltsübersicht: Aufbau, Rundenablauf (Management-Phase und Match), Investitionsmöglichkeiten, Match. Quelle: anleitung/Anleitung_Web_DE.md und _EN.md. Begriffe „Trainingseinheit“ und „Management-Phase“. Startseite: MATCHPLAN groß mit neuem Untertitel. Making-of überarbeitet (8 Fotos).

Neu in Stand 19: Regelstand 18 (Gegenpressing ist nur noch gesperrt, wenn das Modul des Siegers den Ball bewegt). Beim Start eines neuen Spiels wählt man Standard-Match oder Kennervariante (Test): zwei Halbzeiten, Kader bis 13, Skill-Moves und Taktiken nur einmal pro Match, in der 2. Halbzeit wählt man die ersten 6 Karten. Hintergrundmusik (`musik.mp3`, bitte mit hochladen) mit Ton-Knopf in der Kopfzeile, beim Laden immer aus.

Neu in Stand 20 (nur Kennervariante): Sperren aus der 1. Halbzeit gelten schon in der 2. Halbzeit, der Platz bleibt leer. Wer durch Frische Kräfte mehr als 11 Baller hat, reduziert zur Halbzeit selbst auf 11.

Neu in Stand 21: Regelstand 19 (B- und A-Lizenz geben im Mittelfeld einen Punkt weniger Bonus). Der Blog heißt jetzt „Game-Engine Updates“ und listet alle Regelversionen; die Dateinamen `blog.html` und `blog.js` bleiben gleich. Der Ton-Knopf nennt, was ein Klick bewirkt. Kopfzeile mit Feedback-Adresse und neuem Musik-Hinweis.

Neu in Stand 22: Regelstand 20. Pro Runde kommen so viele Fitness-Marker in den Vorrat, wie Vereine mitspielen (vorher einer mehr). Die Höchstgrenze von 10 Markern im Vorrat entfällt.

Neu in Stand 24 (ersetzt Stand 23): Regelstand 21. Kader höchstens 11 Baller (auch in der Kennervariante), jede Sperre kostet im nächsten Match einen Platz. Das Modul „Räume eng machen“ ersetzt „Frische Kräfte“. Bei „Verteidiger klärt auf der Linie“ zählt der volle Verteidigungswert (vorher minus 4). Gespeicherte Spiele aus Stand 22 laufen weiter; das alte Modul wird dabei durch das neue ersetzt.

Neu in Stand 25: Regelstand 22. Auktionen werden sofort entschieden: Jeder andere darf genau einmal überbieten (mindestens 20k mehr), der Erstbieter legt nicht nach und verbraucht seinen Zug in jedem Fall, Mitbieten kostet keinen Zug. Liegen lassen ist auch nach einer Überbrückung erlaubt.

Neu in Stand 26: Regelstand 23. Fitness-Marker kosten 10k / 20k / 30k für 1 / 2 / 3 Marker (vorher 20k / 30k / 40k). Enthält auch alle Änderungen aus Stand 25.
