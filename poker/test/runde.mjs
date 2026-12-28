// Wie viele Spieler sehen den Flop? node poker/test/runde.mjs <Sek> <Startzahl> <Stufe x> '{"limp":0.7,"gern":0.5}'. Platz 0 geht als „Mensch“ vor dem Flop immer mit
import { makeBot } from '../../app/poker/bot.js'; import * as E from '../../app/poker/engine.js'; import * as L from '../../app/poker/stufen.js'
const [, , sec, seed, x, o = '{}'] = process.argv; let s = +seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const c = [0, 0, 0, 0]; let n = 0, raised = 0, pot = 0; const one = makeBot({ rnd, ...L.options(+x), ...JSON.parse(o) }), t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  const g = E.start({ stacks: [1500, 1500, 1500, 1500], button: n % 4, sb: 10, ante: 0, deck: E.deckOf(rnd) }); let done = false
  while (!g.over) { if (g.street && !done) { done = true; c[[1, 2, 3].filter(p => !g.folded[p]).length]++; raised += g.hist[0].some(e => e.a === 'raise'); pot += E.pot(g) } const p = g.turn; E.act(g, ...(p || g.street ? one(g, p) : ['call'])) }
  one.see(g); if (!done) c[0]++; n++
}
const k = n - c[0]; console.log(`x ${x} ${o}`.padEnd(40), 'n', n, '| Bots beim Flop 1/2/3:', c.slice(1).map(v => Math.round(100 * v / k) + ' %').join(' '), '| erhoeht', Math.round(100 * raised / k) + ' %', 'Topf', Math.round(pot / k), 'kein Flop', Math.round(100 * c[0] / n) + ' %')
