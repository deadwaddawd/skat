// Misst fuer die Wertung: wer landet vor wem, und wie viel verschenkt jede Stufe. node poker/test/wertung.mjs <Sek> <Startzahl> <Plaetze> <Haende je Stufe> <Chips> gibt JSON aus
import { makeBot } from '../../app/poker/bot.js'; import { tournament } from '../../app/poker/engine.js'; import * as L from '../../app/poker/stufen.js'
const [, , sec, seed, N, PER, CH] = process.argv.map(Number), X = [0, .4, .8, 1.2, 1.8, 2.6, 3.8]; let s = seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const W = X.map(() => X.map(() => 0)), T = X.map(() => []); let n = 0, h = 0; const t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  const who = Array.from({ length: N }, () => rnd() * X.length | 0), book = [], J = makeBot({ ...L.JUDGE, rnd, book }), q = who.map(() => [0, 0])
  const bots = who.map((w, i) => { const b = makeBot({ rnd, ...L.options(X[w]), samples: 150, book }), f = (g, p) => { const m = b(g, p), u = L.urteil(J, g, p, m); q[i][0] += u.loss; q[i][1]++; return m }; if (!i) f.see = g => b.see(g); return f })
  const r = tournament({ bots, per: PER, stack: CH, rnd }); n++; h += r.hands; who.forEach((w, i) => { T[w].push([+(q[i][0] / Math.max(1, q[i][1])).toFixed(4), q[i][1]]); who.forEach((v, j) => { if (r.rank[i] < r.rank[j]) W[w][v]++ }) })
}
console.log(JSON.stringify({ N, PER, n, h: h / n, X, W, T }))
