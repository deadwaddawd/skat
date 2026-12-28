// Wie gut trifft die Einspielrunde das Niveau? node poker/test/einspielen.mjs <Sek> <Startzahl> '<Mensch>' [Annahme-Gewicht] [Plaetze]. Zeigt x (Mittel, 10 % und 90 %) nach 8 bis 100 Haenden
import { makeBot } from '../../app/poker/bot.js'; import * as E from '../../app/poker/engine.js'; import * as L from '../../app/poker/stufen.js'
const [, , sec, seed, a, w = 8, N = 4] = process.argv, H = JSON.parse(a); let s = +seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const at = [8, 12, 16, 20, 30, 100], X = at.map(() => []), D = at.map(() => 0); const t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  const sk = { sum: .065 * w, n: +w, swing: 0 }, one = makeBot({ rnd, ...L.options(.8) }), me = makeBot({ rnd, ...H }), judge = makeBot({ ...L.JUDGE, rnd, book: one.book }); let st = Array(+N).fill(1500), b = rnd() * N | 0
  for (let h = 1; h <= 100; h++) {
    st = st.map(x => x < 500 ? 1500 : x); const g = E.start({ stacks: st, button: b, sb: 10, deck: E.deckOf(rnd) }); while (!g.over) { const p = g.turn; if (p) E.act(g, ...one(g, p)); else { const m = me(g, 0); L.learn(sk, L.urteil(judge, g, 0, m).loss); E.act(g, ...m) } } one.see(g); me.see(g); st = g.stacks; b = (b + 1) % N
    const i = at.indexOf(h); if (i >= 0) { X[i].push(L.weak('auto', sk)); D[i] += sk.n - w }
  }
}
console.log(a.padEnd(26), at.map((h, i) => { const v = X[i].sort((x, y) => x - y), n = v.length, m = v.reduce((x, y) => x + y, 0) / n; return `${h}: ${m.toFixed(2)} (${v[n * .1 | 0].toFixed(2)}-${v[n * .9 | 0].toFixed(2)}) ${(D[i] / n).toFixed(0)}Z` }).join(' | '))
