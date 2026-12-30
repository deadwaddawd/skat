// Wertung fuers Skat, Rechnung wie beim Poker (poker/wertung.js): das Ergebnis gegen Gegner bekannter Staerke und dazu, was die eigenen Karten verschenkt haben
import { START, neu, sauber, unsicher, vorlaeufig } from '../poker/wertung.js'
export { START, neu, sauber, unsicher, vorlaeufig }
// Gemessen mit test/skatwertung.mjs: 46.000 Spiele, sechs Niveaus gegen die drei festen Stufen. SC passt zu einer Partie ueber 12 Spiele
const SC = 560, DRIFT = 9, SIEG = 3, LAENGE = 12
export const STUFEN = [['leicht', 595], ['mittel', 885], ['schwer', 1150]]
// Niveau aus dem Notizbuch (so stark spielen die Gegner bei „Automatisch“) in Punkten
const NIVEAU = [[0, 450], [10, 540], [30, 765], [50, 970], [70, 1072], [100, 1110]]
// verschenkte Punkte je Karte, allein und im Gegenspiel
export const GUETE = { solo: [[0, 1150], [.25, 1101], [1.06, 1072], [2.85, 970], [6.6, 765], [9.05, 490]], def: [[0, 1150], [.08, 1101], [.39, 1072], [1.3, 970], [2.8, 765], [4, 490]] }
const STREU = { solo: l => 1.3 + 1.75 * l, def: l => .5 + 2.2 * l }, STEIL = { solo: 69, def: 155 } // Streuung je Karte, waechst mit den Fehlern; Punkte je verschenktem Punkt
const linie = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const [a, p] = t[i - 1], [b, q] = t[i]; return p + (x - a) / (b - a) * (q - p) }
export const kraft = l => STUFEN.find(x => x[0] === l)?.[1] ?? linie(NIVEAU, Math.max(0, Math.min(100, +l || 0)))
const guete = (w, l) => Math.max(400, Math.min(1300, linie(GUETE[w], l))), chance = (r, o) => 1 / (1 + 10 ** ((o - r) / SC))
const erwartet = (w, p) => { const t = GUETE[w], i = t.findIndex(([, q]) => q <= p), j = i < 0 ? t.length - 1 : Math.max(1, i), [a, u] = t[j - 1], [b, v] = t[j]; return Math.max(0, a + (p - u) / (v - u) * (b - a)) }
// geg: mittlere Staerke der Gegner, sum: Endstand, q: Karten und verschenkte Punkte, allein und im Gegenspiel
export function werten(e, { geg, sum, spiele, q }) {
  let { r, b, p: [A, C, D] } = e; const alt = r; A += DRIFT ** 2
  const steil = Math.sqrt(spiele / LAENGE), k = Math.LN10 / SC * steil, E = chance(geg + (r - geg) * steil, geg), I = 2 * E * (1 - E) * k * k, punkt = [1, 2].reduce((s, i) => s + (sum[0] > sum[i] ? 1 : sum[0] === sum[i] ? .5 : 0), 0), g = (punkt - 2 * E) * k
  { const S = 1 + A * I, d = g / S; r += A * d; b += C * d; const f = I / S; D -= C * C * f; C -= A * C * f; A -= A * A * f }
  const nach = r, start = r + b
  for (const w of ['solo', 'def']) { const [n, l] = q?.[w] || [0, 0]; if (!n) continue; const v = (STREU[w](erwartet(w, start)) * STEIL[w]) ** 2 / n /* Gewicht aus der Erwartung, sonst zaehlt Glueck mehr als Pech */, S = A + 2 * C + D + v, d = (guete(w, l / n) - r - b) / S, x = A + C, y = C + D; r += x * d; b += y * d; A -= x * x / S; D -= y * y / S; C -= x * y / S }
  if (sum[0] > sum[1] && sum[0] > sum[2]) r = Math.max(r, alt + SIEG) // ein Sieg kostet nie Punkte
  const v = Math.round(r) - Math.round(alt), pl = Math.round(nach - alt)
  return { r, b, p: [A, C, D], n: e.n + 1, h: [...e.h, { d: Date.now(), r: Math.round(r), v, p: pl, g: v - pl }].slice(-60) }
}
