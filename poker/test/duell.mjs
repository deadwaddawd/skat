// Turniere zwischen Bot-Varianten: node poker/test/duell.mjs <Sek> <Startzahl> '<Held>' '<Gegner>' [Haende je Stufe]. Ein Held gegen drei Gegner, Plaetze reihum
import { makeBot } from '../../app/poker/bot.js'; import { tournament } from '../../app/poker/engine.js'
const [, , sec, seed, a, b, per = 12] = process.argv, H = JSON.parse(a), F = JSON.parse(b)
let s = +seed; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
let n = 0, w = 0, top2 = 0, hands = 0, loss = 0, dec = 0, open = 0, can = 0; const t0 = Date.now()
while (Date.now() - t0 < sec * 1000) {
  const seat = n % 4, judge = makeBot({ noise: 0, rnd }), hero = makeBot({ rnd, ...H }), bots = [0, 1, 2, 3].map(i => i === seat ? hero : makeBot({ rnd, ...F }))
  if (H.richter) { const raw = hero; bots[seat] = Object.assign((g, me) => { const m = raw(g, me); loss += judge.loss(g, me, m); dec++; return m }, { see: g => { raw.see(g); judge.see(g) } }) }
  else bots[seat] = Object.assign((g, me) => { const m = hero(g, me); if (!g.street && !g.raises && g.button === me && !g.hist[0].some(e => e.a === 'call')) { can++; open += m[0] !== 'fold' } return m }, { see: hero.see })
  const r = tournament({ bots, per: +per, rnd }); n++; w += r.rank[seat] === 1; top2 += r.rank[seat] <= 2; hands += r.hands
}
const p = w / n; console.log(JSON.stringify({ held: a, geg: b, n, sieg: +(100 * p).toFixed(1), pm: +(196 * Math.sqrt(p * (1 - p) / n)).toFixed(1), top2: Math.round(100 * top2 / n), haende: Math.round(hands / n), offen: can ? Math.round(100 * open / can) : undefined, verlust: dec ? +(loss / dec).toFixed(4) : undefined }))
