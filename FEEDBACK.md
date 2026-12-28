# Feedback

`/f` trägt hier ein, `/fu` setzt Ausgewähltes um.

## Offen

- **F1 · Startseite: Knöpfe zu Icons** (2026-12-28): Mehr Platz schaffen, indem Knöpfe zu Icons oben rechts neben dem Schild „Stammtisch“ werden. Von links nach rechts: Begriffe, Statistik, Einstellungen; Einstellungen ganz außen, weil eingekreist und mit 1 markiert (Statistik 3, Begriffe 2). Offen: Hausregeln, Design und Bedienung waren nicht markiert.
- **F2 · Scrollen deaktivieren** (2026-12-28): „Deaktiviere das Scrollen.“ Offen: welche Ansicht gemeint ist; vermutlich die Startseite, die auf dem iPhone unten übersteht (passt zu F1). Lange Blätter wie Statistik oder Einstellungen brauchen das Scrollen bisher.
- **F3 · Poker: Karten sichtbar austeilen** (2026-12-28): „Mir fehlen die Animationen beim Kartenausgeben beim Poker.“ Die Karten sollen beim Geben sichtbar zu allen Spielern fliegen, ebenso die offenen Karten in die Mitte. Bisher werden nur die eigenen und die offenen Karten kurz eingeblendet, die der Gegner sind sofort da.
- **F4 · Poker: Bots gehen öfter günstig mit** (2026-12-28): „Wenn man nur 10 oder 20 zahlen muss, um mitzugehen, kann man das schon machen, oder? Ist gefühlt immer nur ein 1 gegen 1.“ Bild: Blinds 10/20, Topf 50, zwei von drei Gegnern sind ausgestiegen, nur einer ist noch dabei. Die Bots sollen bei kleinen Beträgen vor dem Flop häufiger mitgehen, damit öfter drei oder vier Spieler den Flop sehen. Wahrscheinliche Ursache, noch nicht gemessen: Seit Version 1 wirft der Bot vor dem Flop schwächere Hände weg, auch wenn noch niemand erhöht hat (`open` in `app/poker/bot.js`).
- **F5 · Poker: mehr als drei Gegner** (2026-12-28): Die Zahl der Gegner soll einstellbar sein, auch mehr als drei. Idee: Es sind immer drei Gegner sichtbar, und sie werden durch eine Rotation durchgewechselt, „bisschen wie so ein Revolvermagazin“. **Erster Schritt, vor dem Bauen:** mehrere Animationen ins Paper stellen, wie das aussehen könnte; die Person sucht sich eine aus. Erst danach in der App umsetzen. Offen: wie viele Gegner höchstens; für mehr als drei fehlen noch Figuren.
- **F6 · Pausenmenü minimalistischer** (2026-12-28): „Das ist mir auch zu viel. Guck mal, ob du das anders hinbekommst. Minimalistischer.“ Bild: das Pausenmenü beim Poker („Kurze Pause“), nichts einzeln markiert. Es zeigt eine Zeile mit Hand, Blinds und Gegnerstufe, dann acht Knöpfe (Weiterspielen, Was schlägt was?, So geht’s, Einstellungen, Design, Handhilfe aus, Vollbild, Zur Startseite) und einen Hinweis zum Speichern; es verdeckt über die Hälfte des Bildschirms. **Erster Schritt, vor dem Bauen:** mehrere Vorschläge als Bilder ins Paper; die Person sucht sich einen aus. Hängt mit F1 zusammen. Offen: ob das Pausenmenü beim Skat gleich mitgeändert wird.
- **F7 · Lebendigere Bildschirme** (2026-12-28): „Dynamischere Screens, leichte Bewegungsanimationen, sollte sich lebendig anfühlen. Wenn man auf die Charaktere tippt, bewegen sie sich leicht usw.“ Gilt für die ganze App: Startseite, Skat und Poker. Hängt mit F3 (Karten sichtbar austeilen) zusammen.

## Umgesetzt

Noch nichts.
