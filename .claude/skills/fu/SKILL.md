---
name: fu
description: Gemerktes Feedback als Auswahlliste zeigen und das Ausgewählte umsetzen. Nur nutzen, wenn die Person /fu eingibt.
argument-hint: "[Nummern, optional]"
---

# Feedback umsetzen

Direkt genannte Nummern: $ARGUMENTS

1. Lies „Offen“ in `FEEDBACK.md` im Skat-Repository (Ordner mit `BAUPLAN.md`). Ist nichts offen, sag das in einem Satz und hör auf.
2. Stehen oben Nummern (oder „alle“), nimm diese ohne Rückfrage. Sonst zeig die Liste mit `AskUserQuestion`:
   - `multiSelect: true`, je Eintrag eine Antwort: Beschriftung „F7 Kurzer Titel“, darunter ein Satz, was sich ändert, samt grobem Umfang (klein, mittel, groß).
   - Höchstens vier Einträge je Frage und vier Fragen auf einmal, nach Themen gruppiert. Bei mehr als 16 Einträgen kommen die ältesten zuerst, und du sagst, wie viele noch fehlen.
   - Braucht eine Frage mehr Antworten (mindestens zwei sind nötig), ergänze „Nichts davon“.
   - Vermischen sich zwei Einträge oder widersprechen sie sich, sag es in der Beschreibung.
3. Setz nur das Ausgewählte um. Ist bei einem Eintrag etwas offen, nimm die naheliegende Lösung und nenn sie am Ende. Frag nur, wenn eine falsche Annahme viel Arbeit kosten würde.
4. Halte dich an `BAUPLAN.md`: testen, Bilder in Hoch- und Querformat selbst ansehen, `node tools/release.mjs`, einchecken, pushen, prüfen, ob die neue Fassung online ist.
5. Verschieb Fertiges in `FEEDBACK.md` nach „Umgesetzt“, mit Datum. Nicht Ausgewähltes bleibt unverändert offen.
6. Antworte: was je Nummer jetzt anders ist, was du angenommen hast, wie viele Einträge noch offen sind.
