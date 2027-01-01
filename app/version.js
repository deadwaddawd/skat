// Fassungen der App, neueste zuerst: Nummer, Datum, was neu ist. Jede Veroeffentlichung bekommt eine neue Nummer (tools/release.mjs prueft das)
export const VERSIONS = [
  [23, '1.1.2027', ['Analyse: jeder Fehler auf Wunsch genauer erklärt, dazu Fragen zum Antippen und wie das Spiel lief', 'Gezielt üben: Thema oder Spiel selbst aussuchen, bei Skat und Poker', 'Nach dem Üben stehen deine Fehler noch einmal zusammen', 'Mit einem eigenen Gemini-Key kannst du Fragen zu Spielen und Regeln stellen, unter Einstellungen', 'Lernen mit Ruth: mehr Aufgaben zum Gegenspiel bei Null']],
  [22, '30.12.2026', ['Skat: Lernen mit Ruth, sieben Kapitel mit Prüfungen und Fragen aus deinen eigenen Spielen', 'Tipps am Tisch, die Partie zählt dann nicht für die Wertung', 'Wertung wie bei Elo', 'Spielanalyse Stich für Stich', 'Neue Spielarten: Bierlachs und Ramschrunde', 'Tempo der Gegner und Rückblick nach einer Pause, unter Einstellungen, Spieltisch']],
  [21, '29.12.2026', ['Poker: Tempo der Gegner, Plus und Minus am Regler und Chips in Big Blinds, unter Einstellungen, Spieltisch', 'Rückblick, wenn du nach einer Pause weiterspielst', 'Hände merken und ab einem Fehler noch einmal spielen', 'Stand als Datei sichern und wieder laden', 'Schließen sitzt jetzt neben der Überschrift und bleibt dort stehen']],
  [20, '28.12.2026', ['Poker: Lernen mit vier Lehrern, sieben Kapiteln und Prüfungen', 'Fragen aus deinen eigenen Händen, falsche kommen wieder', 'Auf Wunsch Tipps am Tisch, das Turnier zählt dann nicht für die Wertung', 'Fenster schließen jetzt oben rechts, auch mitten in langen Listen']],
  [19, '28.12.2026', ['Poker: fünf neue Spielarten, von Duell bis Kopfgeld', 'Abbrechen kostet keine Wertung mehr', 'Der Tisch auf der Startseite zeigt sofort, wie viele mitspielen']],
  [18, '28.12.2026', ['Poker: Wertung wie bei Elo und Notizbuch', 'Analyse genauer: günstiges Mitgehen, Chancen am River, Zahlen zum Antippen', 'Neues Symbol und neuer Name, Platz für die Uhr']],
  [17, '28.12.2026', ['Ruhigerer Start, weniger Akkuverbrauch', 'Symbol und Name der App wählbar', 'Poker: „Automatisch“ passt sich schon im Turnier an']],
  [16, '28.12.2026', ['Tisch und Karten nutzen den Platz oben', 'Poker: Stärke der Gegner im Turnier umstellen', 'Der Streifen hinter der Uhr nimmt die gewählte Farbe an']],
  [15, '28.12.2026', ['Neues, ruhiges Aussehen in drei Farben', 'Helle oder dunkle Karten', 'Poker: alle Gegner auf einmal am Tisch', 'Skat: Karten liegen bei der Person, die sie gespielt hat']],
  [14, '28.12.2026', ['Poker: Analyse nach jeder Hand', 'Poker: Verlauf mit allen Turnieren und deinen häufigsten Fehlern', 'Poker: Züge vormerken, während die anderen dran sind', 'Poker: Blitzturnier gegen zwei Gegner', 'Poker: mehr Statistik und Erfolge', 'Die Versionsnummer steht jetzt in der App']],
  [13, '28.12.2026', ['Startseite mit Umschalter: immer nur Skat oder Poker']],
  [12, '28.12.2026', ['Kanzlerrunde: neue Figuren und wechselnde Räume']],
  [11, '28.12.2026', ['Poker mit bis zu sechs Gegnern']],
  [10, '28.12.2026', ['Pausenmenü als kleine Klappliste']],
  [9, '28.12.2026', ['Startseite ohne Scrollen', 'Mehr Bewegung, Karten werden sichtbar ausgeteilt', 'Poker: Gegner gehen öfter günstig mit']],
  [8, '28.12.2026', ['Poker: Einspielrunde vor dem ersten Turnier']],
  [7, '28.12.2026', ['Poker ist da']],
  [6, '28.12.2026', ['Skat: „Leicht“ und „Mittel“ spielen natürlicher']],
  [5, '28.12.2026', ['Neues Design Kanzlerrunde']],
  [4, '28.12.2026', ['Skat: Gegner passen sich genauer an, sanfterer Einstieg']],
  [3, '27.12.2026', ['Skat: Stammtischregeln und Reizberatung']],
  [2, '27.12.2026', ['Drei neue Designs']],
  [1, '27.12.2026', ['Skat fürs Handy, auch offline']]
]
export const VERSION = VERSIONS[0][0]
