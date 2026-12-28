// Wie weit liegen verschieden starke Spieler auseinander? Gemischte Tische, jeder gegen jeden nach Platz. node poker/test/staerke.mjs <Sek> <Startzahl> <Plaetze> <Haende je Blindstufe> <Chips>
import { makeBot } from '../../app/poker/bot.js'; import { tournament } from '../../app/poker/engine.js'; import * as L from '../../app/poker/stufen.js'
const [, , sec, seed, N = 4, PER = 12, CH = 1500] = process.argv.map((x, i) => i > 1 ? +x : x); let s = seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const X = [0, .5, 1, 1.5, 2.2, 3.5], W = X.map(() => X.map(() => 0)), loss = X.map(() => [0, 0, 0, 0]); let n = 0, h = 0; const t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  const who = Array(N).fill(0).map(() => rnd() * X.length | 0), bots = who.map(k => makeBot({ rnd, samples: 150, ...L.options(X[k]) })), J = makeBot({ ...L.JUDGE, rnd, book: bots[1].book }), l = [0, 0]
  const seat = bots.map((b, p) => { const f = (g, q) => { const m = b(g, q); if (!p) { l[0] += J.loss(g, 0, m); l[1]++ } return m }; f.see = b.see; return f })
  const r = tournament({ bots: seat, per: PER, stack: CH, rnd }); n++; h += r.hands; for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) r.rank[a] < r.rank[b] ? W[who[a]][who[b]]++ : W[who[b]][who[a]]++
  if (l[1]) { const m = l[0] / l[1], z = loss[who[0]]; z[0]++; z[1] += m; z[2] += m * m; z[3] += l[1] }
}
console.log(JSON.stringify({ N, PER, n, h: h / n, X, W, loss }))
