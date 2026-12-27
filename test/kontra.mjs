// Eicht Kontra und Re: Netzwert beim ersten eigenen Zug gegen den Ausgang. node test/kontra.mjs <sekunden>
import fs from 'node:fs'; import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'
const A = new URL('../app/', import.meta.url), rd = async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
await AI.loadNets(rd); const T = +process.argv[2] * 1000, t0 = Date.now(), D = { def: {}, solo: {} }; let i = 0
while (Date.now() - t0 < T) {
  const g = E.deal(i++ % 3), L = []; for (const h of g.hands) L.push(await AI.limit(h, { level: 'mittel', mut: 4 })); while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)]); if (g.phase === 'passed') continue
  E.takeSkat(g); const d = await AI.chooseGame(g.hands[g.declarer], { level: 'schwer', bid: g.bid.value, lead: 0, top: [0, 0, 0] }); E.declare(g, d, d.drop); const seen = new Set(), rec = []
  while (g.phase === 'play') { const p = g.turn, v = E.viewFor(g, p); if (!seen.has(p)) { seen.add(p); rec.push([p === g.declarer ? 'solo' : 'def', AI.cardValues(v)[0].q]) } E.play(g, p, AI.chooseCard(v, { level: 'auto', temp: 4 }).card) }
  for (const [r, q] of rec) (D[r]['NG'.includes(d.k) ? d.k : 'D'] ??= []).push([q, g.result.won])
}
for (const r in D) for (const k in D[r]) { const a = D[r][k].sort((x, y) => x[0] - y[0]), n = a.length, m = Math.ceil(n / 10); console.log(r, k, n, Array.from({ length: 10 }, (_, j) => a.slice(j * m, j * m + m)).filter(b => b.length).map(b => `${b[0][0].toFixed(0)}..:${Math.round(b.filter(x => x[1]).length / b.length * 100)}%`).join('  ')) }
