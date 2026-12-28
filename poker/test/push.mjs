// „Alles oder nichts“: wie oft die Bots alles setzen und mitgehen, und ob schwaechere Stufen verlieren. node poker/test/push.mjs <Turniere>
import { makeBot } from '../../app/poker/bot.js'; import * as E from '../../app/poker/engine.js'; import { nurOptions } from '../../app/poker/stufen.js'
const N = +process.argv[2] || 60, c = {}, z = [0, 0, 0, 0]
for (let i = 0; i < N; i++) {
  const x = [0, .5, 1, 1.6], b = x.map(v => makeBot({ ...nurOptions(v), nur: true, samples: 200 }))
  const w = b.map((f, p) => Object.assign((g, me) => { const m = f(g, me); if (!p) { const k = g.raises ? 'mit' : 'zuerst' + (g.hist[0].filter(e => e.a === 'fold').length + 0) + 'v' + E.live(g); (c[k] ??= [0, 0])[1]++; c[k][0] += m[0] !== 'fold' } return m }, { see: f.see }))
  const r = E.tournament({ bots: w, stack: 1000, levels: E.LEVELS.slice(3), per: 8, onHand: g => { if (g.stacks.reduce((a, b) => a + b) !== 4000) throw 'Chips' ; if (g.hist.slice(1).flat().length) throw 'Einsatz nach dem Flop' } }); r.rank.forEach((q, p) => { z[p] += q === 1 }); c.h = (c.h || 0) + r.hands / N
}
console.log('Siege Schwer/Mittel/Leicht/schwach', z.map(v => Math.round(100 * v / N) + ' %'), Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Array.isArray(v) ? `${Math.round(100 * v[0] / v[1])} % von ${v[1]}` : Math.round(v)])))
