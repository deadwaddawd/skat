# Poker: Machbarkeitstest

Noch nicht Teil der App (liegt bewusst außerhalb von `app/`, wird nicht veröffentlicht).

- `hand.js` Handbewertung und Gewinnchance, `engine.js` Regeln (Texas Hold'em ohne Limit, Side Pots, Ante, Turnier), `bot.js` eigener Bot
- `test/deepbot.js` Nachbau von DeepBot samt Übungsgegnern, nur zum Messen. Gewichte `*.bin` aus https://github.com/tamlhp/deepbot-poker (Apache-2.0, `DEEPBOT-LICENSE.txt`), aus den `.pkl`-Dateien in reine Float32-Zahlen umgewandelt
- `node test/regeln.test.mjs`, `node test/bot.test.mjs`
- `node test/arena.mjs <Sek> <Startzahl> <Held> <Gegner,…> | node test/zeigen.mjs`; `node test/lupe.mjs 3000 pstrat,call,deep '{}' 5` zeigt teure Hände

## Ergebnis (28.12.2026, Turniersiege, Stapel 1500, Blinds ab 10/20, alle 90 Hände höher)

| Tisch | eigener Bot | DeepBot | Zufall |
|---|---|---|---|
| allein gegen 3 vom anderen | 108 von 108 | 0 von 116 | 25 % |
| allein gegen 5 vom anderen | 42 von 42 | 0 von 54 | 17 % |
| gegen equity, candid, pstrat | 76 % ±6 | 49 % ±9 | 25 % |
| 3× call, conservative, pstrat | 77 % ±6 | 85 % ±5 | 17 % |
| 3× conservative, call, pstrat | 86 % ±6 | 89 % ±5 | 17 % |
| 3× maniac, conservative, pstrat | 43 % ±5 | 52 % ±7 | 17 % |
| 3× pstrat, call, conservative | 89 % ±6 | 76 % ±8 | 17 % |

Die unteren vier Tische sind die, an denen DeepBot trainiert wurde; an ihnen wurde auch `stake` des eigenen Bots eingestellt.

Offen: Der eigene Bot eröffnet vom Geberplatz fast jede Hand (auch 72), weil er Gegenerhöhungen nicht einrechnet. Gegen Menschen ungeprüft.
