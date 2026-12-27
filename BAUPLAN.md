# Stammtisch: Bauplan

Skat gegen zwei Bots im Browser. Kein Server, kein Claude, kein Bauschritt: `app/` ist die ganze App.

| Datei | Aufgabe |
|---|---|
| `app/engine.js` | Skatregeln ohne Anzeige: Reizen, Bedienen, Stiche, Spielwert, Abrechnung. `viewFor` gibt jedem Spieler nur, was er wissen darf |
| `app/rules-bot.js` | Bots „Leicht“ und „Mittel“ sowie die Merksätze fürs Gegenspiel |
| `app/net.js`, `app/kernel.wasm`, `app/models/` | rechnet die SkatZero-Netze (8 Bit, als Base64-Text zusammen 23 MB) |
| `app/features.js` | Spiellage in Netz-Eingaben umwandeln |
| `app/ai.js` | Bot-Entscheidungen auf allen Stufen, Bewertung der Züge des Menschen |
| `app/notes.js` | verstecktes Notizbuch: Niveau 0 bis 100, Schwächen, Stärke von „Automatisch“ |
| `app/stats.js` | Statistik und Erfolge |
| `app/sw.js`, `app/manifest.webmanifest`, `app/icons/` | offline spielen, Symbol auf dem Startbildschirm |
| `app/worker.js` | lässt `ai.js` im Hintergrund laufen |
| `app/art.js` | Figuren, Karten, Wirtshaus |
| `app/looks.js`, `app/looks/` | umschaltbare Designs: Figuren, Karten, Räume und Bedienteile; `basis.js` und `teile.js` sind das gemeinsame Werkzeug |
| `app/main.js`, `app/index.html`, `app/style.css` | Ablauf, Anzeige, Bedienung, Speichern |

Karten heißen intern wie bei SkatZero: Farbe `C S H D` (Kreuz, Pik, Herz, Karo), Wert `7 8 9 Q K T A J`.
Plätze: 0 = Mensch, 1 = links, 2 = rechts. Gespielt wird 0, 1, 2.
Gespeichert wird in `localStorage` unter `stammtisch.v1`.

Tests: `node test/engine.test.mjs`, `node test/features.test.mjs ref.json` (Vergleichsdaten mit `tools/reference.py`), `node test/notes.test.mjs`, `node test/offline.mjs`, `node test/adapt.mjs <temp> <sek>` (Anpassung im Zeitraffer), `node test/calibrate.mjs` (Skala eichen), `node test/arena.mjs`, `node test/ui.mjs`, `node test/screens.mjs`.

Nach jeder Änderung in `app/`: `node tools/release.mjs`. Das trägt neue Versionen in `sw.js` ein.

## Designs

Gespeichert als `set.look`. `setLook` tauscht Figurennamen, Farbvariablen und die Zeichner in `art.js` aus; die Plätze `mia`, `otto`, `lena` und ihr Verhalten bleiben gleich. Kartenfarben kommen über die Klassen `sc ss sh sd`, damit „Vierfarbig“ überall wirkt. Ein neues Design braucht eine Datei in `looks/` mit denselben Exporten wie `nachtzug.js`, einen Eintrag in `looks.js` und Teile in `teile.js`. Einzelne SVG und PNG schreibt `node tools/grafik.mjs <ordner>`. Tests in einem Design: `LOOK=nachtzug node test/ui.mjs …`.

## Notizbuch (versteckt)

Kein Knopf führt hin. Zum Nachsehen fünfmal schnell auf die Figuren der Startseite tippen. Löschen unter „Über das Spiel“.

Nach jedem Spiel spielt `analyse` die Partie nach und bewertet jede Karte des Menschen nur mit dessen damaligem Wissen. Aus den verschenkten Netz-Punkten je Karte wird das Niveau: 100 verschenkt nichts, 0 legt blind. Die Bots sind auf derselben Skala geeicht (`TEMP` in `notes.js`, gemessen mit `calibrate.mjs`): `temp` bestimmt, wie locker sie zwischen den Karten wählen.

Zielstärke der Gegner = Niveau (halb gesamt, halb die eigene Rolle) + 2 + Schwung (−10 bis +10). Der Schwung sinkt nach Niederlagen und steigt nach Siegen. Höchstens 6 Punkte Änderung je Spiel, nie mitten im Spiel. Im Gegenspiel spielt der Partner 12 Punkte stärker als der Alleinspieler. Schwächen und Reizverhalten werden notiert, steuern aber nichts direkt.
