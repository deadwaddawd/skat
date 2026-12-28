# Stammtisch: Bauplan

Skat gegen zwei Bots im Browser. Kein Server, kein Claude, kein Bauschritt: `app/` ist die ganze App.

| Datei | Aufgabe |
|---|---|
| `app/engine.js` | Skatregeln ohne Anzeige: Reizen, Bedienen, Stiche, Spielwert, Abrechnung. `viewFor` gibt jedem Spieler nur, was er wissen darf |
| `app/rules-bot.js` | einfache Regel-Bots als Ersatz, solange die Skat-KI fehlt, und die Merksätze fürs Gegenspiel |
| `app/net.js`, `app/kernel.wasm`, `app/models/` | rechnet die SkatZero-Netze (8 Bit, als Base64-Text zusammen 23 MB) |
| `app/features.js` | Spiellage in Netz-Eingaben umwandeln |
| `app/ai.js` | Bot-Entscheidungen auf allen Stufen, Bewertung der Züge des Menschen |
| `app/notes.js` | verstecktes Notizbuch: Niveau 0 bis 100, Schwächen, Stärke von „Automatisch“ |
| `app/stats.js` | Statistik und Erfolge |
| `app/sw.js`, `app/manifest.webmanifest`, `app/icons/` | offline spielen, Symbol auf dem Startbildschirm |
| `app/ramsch.js` | Bot für Ramsch |
| `app/talk.js`, `app/words.js`, `app/sound.js` | Sprüche je Design, Begriffe, Töne und Vibration |
| `app/worker.js` | lässt `ai.js` im Hintergrund laufen |
| `app/art.js` | Figuren, Karten, Wirtshaus |
| `app/looks.js`, `app/looks/` | umschaltbare Designs: Figuren, Karten, Räume und Bedienteile; `basis.js` und `teile.js` sind das gemeinsame Werkzeug |
| `app/poker.js`, `app/poker/` | Poker: Anzeige und Ablauf; Regeln `engine.js`, Handwert `hand.js`, Bot `bot.js`, Stufen `stufen.js`, Texte `worte.js` |
| `app/main.js`, `app/index.html`, `app/style.css` | Ablauf, Anzeige, Bedienung, Speichern |

Karten heißen intern wie bei SkatZero: Farbe `C S H D` (Kreuz, Pik, Herz, Karo), Wert `7 8 9 Q K T A J`.
Plätze: 0 = Mensch, 1 = links, 2 = rechts. Gespielt wird 0, 1, 2.
Gespeichert wird in `localStorage` unter `stammtisch.v1`.

Tests: `node test/engine.test.mjs`, `node test/features.test.mjs ref.json` (Vergleichsdaten mit `tools/reference.py`), `node test/notes.test.mjs`, `node test/offline.mjs`, `node test/adapt.mjs <temp> <sek>` (Anpassung im Zeitraffer), `node test/calibrate.mjs` (Skala eichen), `node test/arena.mjs`, `node test/ui.mjs`, `node test/screens.mjs`.

Nach jeder Änderung in `app/`: `node tools/release.mjs`. Das trägt neue Versionen in `sw.js` ein.

## Poker

Turnier zu viert, 1.500 Chips, Blinds steigen alle 8, 12 oder 20 Hände. Eigener Speicherplatz `stammtisch.poker`. `main.js` kennt nur die Ansicht `poker` und reicht Knöpfe über `P.DO`, `P.click` und `P.input` weiter. Die drei Figuren sind nur Aussehen, alle spielen gleich (Charaktere kommen später). Bots bekommen das ganze Spielobjekt, lesen aber keine fremden Karten (`poker/test/bot.test.mjs` prüft das).

Stufen: eine Zahl `x` in `stufen.js`, 0 = volle Stärke, 0,5 Mittel, 1 Leicht. „Automatisch“ rechnet `x` aus dem Schnitt, den deine Entscheidungen verschenken (`bot.loss`), plus Schwung aus den letzten Plätzen, und ändert sich nur zwischen Turnieren. Vor dem ersten Turnier auf „Automatisch“ steht eine Einspielrunde (`t.warm`): 12 Hände, feste Blinds, Chips werden aufgefüllt, zählt nicht für die Statistik. Wer schon 25 Entscheidungen gespielt hat, gilt als bekannt (`S.known`). Nachmessen: `node poker/test/stufen.mjs <sek> <startzahl> '{"noise":0.8}' auto`. Messwerte und Bot-Vergleiche: `poker/README.md`. Im Handy: `node test/poker-ui.mjs <breite> <hoehe> <ordner> [sek]`, `TEMPO=0` spielt sofort.

## Designs

Gespeichert als `set.look`. `setLook` tauscht Figurennamen, Farbvariablen und die Zeichner in `art.js` aus; die Plätze `mia`, `otto`, `lena` und ihr Verhalten bleiben gleich. Kartenfarben kommen über die Klassen `sc ss sh sd`, damit „Vierfarbig“ überall wirkt. Ein neues Design braucht eine Datei in `looks/` mit denselben Exporten wie `nachtzug.js`, einen Eintrag in `looks.js` und Teile in `teile.js`. Einzelne SVG und PNG schreibt `node tools/grafik.mjs <ordner>`. Tests in einem Design: `LOOK=nachtzug node test/ui.mjs …`.

„Kanzlerrunde“ ist Satire: `looks/kanzlerfiguren.js` enthält eigene Karikaturen (402 x 540, kein Foto), `looks/kanzlerrunde.js` Raum, Tisch und Karten. Regeln für neue Sprüche: frei erfunden, nie als echtes Zitat, gegen alle drei gleich frech, bei Käpt’n Olaf nur Gedächtnislücken und keine Behauptung einer Straftat. Der Hinweis „Satire“ steht im Designmenü und unter „Über das Spiel“. Der Adler ist ein eigenes Maskottchen, kein amtliches Wappen.

## Feste Stufen

„Leicht“ und „Mittel“ sind die Skat-KI mit fester Bremse (`FIXED` in `notes.js`, Werte für „du allein“/„du im Gegenspiel“), „Schwer“ ist ungebremst. Keine Anpassung an den Spieler. Gemessener Anteil gewonnener 12er-Partien bei Niveau 10/30/50/70/90, je rund 1000 Spiele: Leicht 27/56/74/79/81 %, Mittel 10/29/47/53/58 %, Schwer 2/11/25/34/35 %. Nachmessen: `node test/ziele.mjs messen <sekunden> <startzahl> <datei> 50:leicht 50:mittel 50:schwer`, dann `zeigen`.

## Notizbuch (versteckt)

Kein Knopf führt hin. Zum Nachsehen fünfmal schnell auf die Figuren der Startseite tippen. Löschen unter „Über das Spiel“.

Nach jedem Spiel spielt `analyse` die Partie nach und bewertet jede Karte des Menschen nur mit dessen damaligem Wissen. Aus den verschenkten Netz-Punkten je Karte wird das Niveau: 100 verschenkt nichts, 0 legt blind. Die Bots sind auf derselben Skala geeicht (`TEMP` in `notes.js`, gemessen mit `calibrate.mjs`): `temp` bestimmt, wie locker sie zwischen den Karten wählen.

Zielstärke der Gegner = Kurve `AIM` in `notes.js` über das Niveau (halb gesamt, halb die eigene Rolle) + Schwung (−14 bis +14, je Rolle). Der Schwung ruht bei 8 von 10 gewonnenen Alleinspielen und 3 von 10 gewonnenen Gegenspielen. Start bei 36/18, in den ersten zehn Spielen bis 14 runter oder 10 rauf, danach höchstens 6 je Spiel, nie mitten im Spiel. Unter 50 reizen die Gegner mutiger, unter 28 machen sie auch größere Fehler, aber nie einen, der wie ein Defekt aussieht (`fatal`, `gift`).

Zielwerte: 40 bis 45 % der 12er-Partien, 75 bis 85 % der Alleinspiele, 25 bis 35 % der Gegenspiele, in 28 bis 35 % der Spiele selbst Alleinspieler. Abnahme mit `test/ziele.mjs lauf` (Niveau 10 bis 100, je 2016 Spiele ab dem 13. Spiel): Niveau 40 bis 100 bei 43 bis 47 / 81 bis 86 / 25 bis 34 / 28 bis 31 %. Niveau 30: 47 / 75 / 41 / 25, 20: 39 / 72 / 38 / 24, 10: 29 / 65 / 35 / 24. Nach Änderungen an Bots oder Anpassung wiederholen.

## Stammtischregeln

Kontra und Re, Bock und Ramsch stehen in `engine.js`, einschaltbar in den Hausregeln, je Partie fest in `match.rules`. Bock (drei Spiele doppelt) nach 60 zu 60, gewonnenem Grand Hand oder verlorenem Spiel mit Kontra. Ramsch hat kein Netz, `ramsch.js` denkt mögliche Verteilungen durch. Schwellen für Kontra und Re: `test/kontra.mjs`. Im Handy: `test/regeln.mjs`.

## Letzte Spiele und Reizberatung

Bis zu 100 Spiele unter `stammtisch.log`. `ui.past` ist ein geöffnetes altes Spiel, die Blätter lesen über `V()`. `coach` in `ai.js` rechnet die Gewinnchancen je Spiel.

## Testmodus

„Über das Spiel“, dreimal auf eine freie Fläche tippen, Code GIG. Tipps und Autopilot auf wählbarem Niveau, Tempo bis „Sofort“ (`pace`), Gegner auf Wunsch fest. Solche Spiele zählen nur mit, wenn „Spiele zählen mit“ an ist. Testlauf (`testlauf.js`, `sim.js`): bis zu vier Worker spielen eine oder drei Minuten ohne Anzeige, das Ergebnis ist ein Zahlencode mit allen Spielen. Lesen: `node tools/testlauf.mjs <code oder datei> [spielnummer]`. Ändert sich am Aufbau etwas, `VERSION` erhöhen. Der Code zum Öffnen steht im Quelltext und ist kein Schutz. Test: `test/dev.mjs`.

## Gemerkt, noch nicht umsetzen

- Startseite: mehr Platz schaffen, indem Knöpfe zu Icons oben rechts neben dem Schild werden. Reihenfolge von links: Begriffe, Statistik, Einstellungen (Einstellungen ganz außen, am wichtigsten). Hausregeln, Design und Bedienung sind dabei nicht erwähnt.
