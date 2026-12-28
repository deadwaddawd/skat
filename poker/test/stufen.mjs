// Gewinnt ein simulierter Mensch auf jeder Stufe sinnvoll oft? node poker/test/stufen.mjs <Sek> <Startzahl> '<Mensch>' <stufe> [Plaetze] [Chips] [Haende je Blindstufe]. Bei auto laeuft eine lange Folge von Turnieren, die ersten 5 zaehlen nicht
import { makeBot } from '../../app/poker/bot.js'; import { tournament } from '../../app/poker/engine.js'; import * as L from '../../app/poker/stufen.js'
const [, , sec, seed, a, lv, N = 4, CH = 1500, PER = 12] = process.argv, H = JSON.parse(a); let s = +seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
let sk = L.freshSkill(), n = 0, w = 0, t2 = 0, hands = 0, X = 0, ls = 0; const t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  if (n && n % 25 === 0 && lv === 'auto') sk = L.freshSkill()
  const x = L.weak(lv, sk), one = makeBot({ rnd, ...L.options(x) }), me = makeBot({ rnd, ...H }), judge = makeBot({ ...L.JUDGE, rnd, book: one.book })
  const bots = [(g, p) => { const m = me(g, p); L.learn(sk, L.urteil(judge, g, p, m).loss); return m }, one, ...Array(N - 2).fill(0).map(() => (g, p) => one(g, p))]; bots[0].see = g => me.see(g)
  const r = tournament({ bots, per: +PER, stack: +CH, rnd }); L.placed(sk, r.rank[0], +N); n++; if (lv === 'auto' && n % 25 <= 5 && n % 25) continue
  hands += r.hands; w += r.rank[0] === 1; t2 += r.rank[0] <= 2; X += x; ls++
}
const p = w / ls; console.log(lv.padEnd(7), a.padEnd(28), 'n', ls, 'Sieg', (100 * p).toFixed(0) + ' ±' + (196 * Math.sqrt(p * (1 - p) / ls)).toFixed(0), 'Top2', (100 * t2 / ls).toFixed(0), 'Haende', (hands / ls).toFixed(0), 'x', (X / ls).toFixed(2), 'verschenkt', (sk.sum / sk.n).toFixed(3))
