# Stammtisch: Skat und Poker

Skat gegen zwei Bots und Pokerturniere (Texas Hold’em, nur Spielchips) gegen drei Bots im Browser, fürs Handy im Hoch- und Querformat. Kein Server, keine Anmeldung, offline spielbar.

- Die App liegt vollständig in `app/` und braucht keinen Bauschritt. Lokal starten: `npx serve app`
- Aufbau und Regeln für Änderungen: [BAUPLAN.md](BAUPLAN.md)
- Nach jeder Änderung in `app/`: `node tools/release.mjs`, sonst sehen Offline-Spieler die alte Fassung
- Die Gegner auf „Schwer“ und „Automatisch“ nutzen [SkatZero](https://github.com/Jimboom7/SkatZero) (MIT), siehe `app/LICENSES.txt`
