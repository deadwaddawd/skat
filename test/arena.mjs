// Bots gegeneinander. node test/arena.mjs <spiele> <stufe A> <stufe B>: A sitzt reihum auf einem Platz, B auf zweien. Oder: reizen <spiele>
import fs from 'node:fs'
import * as E from '../app/engine.js'
import * as AI from '../app/ai.js'
const A = new URL('../app/', import.meta.url), rd = async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
await AI.loadNets(rd)
let seed = +(process.env.SEED || 7); const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export async function game(g, bots) {
  const ld = p => (g.fore - p + 3) % 3, L = []
  for (let p = 0; p < 3; p++) L.push(await AI.limit(g.hands[p], { ...bots[p], level: bots[p].reizt || bots[p].level, lead: ld(p) }))
  while (g.phase === 'bid') { const p = E.bidder(g); E.bidStep(g, E.bidValue(g) <= L[p]) }
  if (g.phase === 'passed') return g
  const d = g.declarer, rel = [0, 1, 2].map(i => i ? g.bid.top[(d + i) % 3] : 0), o = { ...bots[d], level: bots[d].reizt || bots[d].level, lead: ld(d), bid: g.bid.value, top: rel }
  const h = await AI.chooseHand(g.hands[d], o)
  if (h) { E.playHand(g); E.declare(g, h) } else { E.takeSkat(g); const x = await AI.chooseGame(g.hands[d], o); E.declare(g, x, x.drop) }
  while (g.phase === 'play') { const p = g.turn; E.play(g, p, AI.chooseCard(E.viewFor(g, p), bots[p]).card) }
  return g
}
const [n, a, b] = [+process.argv[2], ...process.argv.slice(3)], parse = s => { const [level, ...o] = s.split(','); return { level, ...Object.fromEntries(o.map(x => { const [k, v] = x.split('='); return [k, k === 'maxim' ? v !== '0' : k === 'reizt' ? v : +v] })) } }
const T = +(process.env.SEC || 50) * 1000, S = { [a]: [0, 0, 0, 0, 0], B: [0, 0, 0, 0, 0] }, kinds = {}; let passed = 0, hands = 0, over = 0; const t0 = Date.now()
for (let i = 0; i < n && Date.now() - t0 < T; i++) {
  const base = E.deal(i % 3, rnd)
  for (let s = 0; s < 3; s++) { // gleiche Karten, A reihum auf jedem Platz
    if (a === b && s) break
    const bots = [0, 1, 2].map(p => parse(p === s ? a : b)), g = await game(structuredClone(base), bots)
    if (g.phase === 'passed') { passed++; continue }
    const pts = E.listPoints(g.result, g.declarer, true); hands += g.contract.hand; over += g.result.over
    pts.forEach((x, p) => { const r = S[p === s ? a : 'B']; r[0]++; r[1] += x; if (p === g.declarer) { r[2]++; r[3] += g.result.won } })
    const k = kinds[g.contract.k + (g.contract.hand ? 'H' : '') + (g.contract.ouvert ? 'O' : '')] ??= [0, 0]; k[0]++; k[1] += g.result.won
  }
}
const f = r => ({ punkteProSpiel: (r[1] / r[0]).toFixed(1), alleinspiel: (r[2] / r[0] * 100).toFixed(0) + '%', gewonnen: (r[3] / r[2] * 100).toFixed(0) + '%' })
console.log(a, JSON.stringify(f(S[a])), '| gegen', b, JSON.stringify(f(S.B)), '| eingepasst', passed, 'ueberreizt', over, JSON.stringify(kinds), ((Date.now() - t0) / 1000).toFixed(0) + ' s')
