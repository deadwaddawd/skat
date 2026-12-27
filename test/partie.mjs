// Wie oft gewinnt Niveau A (Platz 0, wie der Autopilot) eine Partie gegen Lena und Otto auf fester Staerke? node test/partie.mjs <niveau> <allein/gegen> <sekunden> [mut]
import fs from 'node:fs'; import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'; import { opponent, partner } from '../app/notes.js'; import { FIG } from '../app/talk.js'
const A = new URL('../app/', import.meta.url); await AI.loadNets(async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })
const lv = +process.argv[2], [bs, bd] = process.argv[3].split('/').map(Number), T = process.argv[4] * 1000, mine = +(process.argv[5] || 0), ids = [0, 'lena', 'otto'], rows = [], solo = [0, 0, 0], won = [0, 0, 0]; let i = 0; const t0 = Date.now()
while (Date.now() - t0 < T) {
  const g = E.deal(i++ % 3), ld = p => (g.fore - p + 3) % 3, mut = p => p ? FIG[ids[p]].mut : mine
  const o = p => { const d = g.contract ? g.declarer : null; return { ...opponent(!p ? lv : d === null || d === p || !d ? (d === 0 ? bs : bd) : partner(bd), d === p, mut(p)), id: ids[p], lead: ld(p), bid: g.bid.value, top: [0, 1, 2].map(j => j ? g.bid.top[(p + j) % 3] : 0) } }, L = []
  for (const p of [0, 1, 2]) L.push(await AI.limit(g.hands[p], o(p))); while (g.phase === 'bid') { const p = E.bidder(g); E.bidStep(g, E.bidValue(g) <= L[p]) } if (g.phase === 'passed') continue
  const D = g.declarer, h = await AI.chooseHand(g.hands[D], o(D)); if (h) { E.playHand(g); E.declare(g, h) } else { E.takeSkat(g); const x = await AI.chooseGame(g.hands[D], o(D)); E.declare(g, x, x.drop) }
  while (g.phase === 'play') { const p = g.turn; E.play(g, p, AI.chooseCard(E.viewFor(g, p), o(p)).card) }
  rows.push([E.listPoints(g.result, D, false), E.listPoints(g.result, D, true)]); solo[D]++; won[D] += g.result.won
}
const n = rows.length, avg = (s, p) => (rows.reduce((a, r) => a + r[s][p], 0) / n).toFixed(1), win = (s, len) => { let w = 0; for (let k = 0; k < 20000; k++) { const t = [0, 0, 0]; for (let j = 0; j < len; j++) rows[Math.random() * n | 0][s].forEach((x, p) => t[p] += x); w += t[0] > t[1] && t[0] > t[2] } return Math.round(w / 200) + '%' }
console.log(`Niveau ${lv} (mut ${mine}) gegen ${bs}/${bd}: ${n} Spiele | allein`, solo.map((x, p) => `${Math.round(x / n * 100)}% (gew. ${Math.round(won[p] / x * 100)}%)`).join(' '), '| Punkte je Spiel einfach', [0, 1, 2].map(p => avg(0, p)).join('/'), 'Seeger', [0, 1, 2].map(p => avg(1, p)).join('/'), '| gewinnt 12er-Partie einfach', win(0, 12), 'Seeger', win(1, 12), '36er', win(0, 36))
