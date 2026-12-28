# Poker: Messungen und Tests

Das Spiel selbst liegt in `app/poker.js` und `app/poker/`. Hier liegen nur Tests und Vergleichsgegner.

- `test/deepbot.js` Nachbau von DeepBot samt Übungsgegnern, nur zum Messen. Gewichte `*.bin` aus https://github.com/tamlhp/deepbot-poker (Apache-2.0, `DEEPBOT-LICENSE.txt`), aus den `.pkl`-Dateien in reine Float32-Zahlen umgewandelt
- `node poker/test/regeln.test.mjs`, `bot.test.mjs`, `worte.test.mjs`; Varianten vergleichen: `duell.mjs`, Stufen: `stufen.mjs`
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

## Seit der ersten Version

- Der Bot eröffnet vor dem Flop nur noch die besten Hände (`open`: 80 % im Duell der Blinds, 50 % vom Geberplatz, 32 % davor). Je rund 600 Turniere einer gegen drei: neu gegen alt 28,8 % ±2,6, alt gegen neu 26,5 % ±2,4 (Zufall 25 %). Die Tabelle oben stammt von davor.
- „Automatisch“, je 380 bis 430 Turniere mit simulierten Menschen: stark 31 % ±5, mittel 31 % ±4, schwach 31 % ±5, sehr schwach 24 % ±4.
- Feste Stufen, je 160 bis 210 Turniere (stark, mittel, schwach, sehr schwach): Leicht 41, 28, 27, 24 %, Schwer 25, 24, 19, 15 %. Mittel wurde danach von 0,4 auf 0,5 gestellt.

Offen: gegen Menschen ungeprüft.
