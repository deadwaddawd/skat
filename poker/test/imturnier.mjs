// „Automatisch“ im Turnier: node poker/test/imturnier.mjs <Sek> <Startzahl> '<Mensch>' <bisheriger Verlust> <mit 1 | ohne 0>. Zeigt Siege und x am Anfang, nach 10, 25 und 40 Haenden
import { makeBot } from '../../app/poker/bot.js'; import { tournament } from '../../app/poker/engine.js'; import * as L from '../../app/poker/stufen.js'
const [, , sec, seed, a, alt, mit] = process.argv, H = JSON.parse(a); let s = +seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
let n = 0, w = 0; const at = [0, 10, 25, 40], X = at.map(() => []), t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  const sk = { sum: alt * 100, n: 100, swing: 0 }, form = L.freshForm(), book = []; let x = L.weak('auto', sk), h = 0, one = makeBot({ rnd, ...L.options(x), book }); X[0].push(x)
  const me = makeBot({ rnd, ...H }), judge = makeBot({ ...L.JUDGE, rnd, book }), bot = (g, p) => one(g, p), ich = (g, p) => { const m = me(g, p), l = L.urteil(judge, g, p, m).loss; L.learn(sk, l); L.learn(form, l); return m }
  ich.see = g => { me.see(g); one.see(g); h++; if (+mit) { x = L.nach(x, sk, form); one = makeBot({ rnd, ...L.options(x), book }) } const i = at.indexOf(h); if (i > 0) X[i].push(x) }
  const r = tournament({ bots: [ich, bot, bot, bot], per: 12, stack: 1500, rnd }); n++; w += r.rank[0] === 1
}
const p = w / n; console.log(+mit ? 'mit ' : 'ohne', a.padEnd(26), 'bisher', alt, 'n', n, 'Sieg', (100 * p).toFixed(0) + ' ±' + (196 * Math.sqrt(p * (1 - p) / n)).toFixed(0), 'x', X.map((v, i) => { v.sort((a, b) => a - b); return `${at[i]}: ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)} (${v[v.length * .1 | 0]?.toFixed(2)}-${v[v.length * .9 | 0]?.toFixed(2)})` }).join(' | '))
