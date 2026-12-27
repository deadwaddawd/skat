// Wie oft gewinnt ein Mensch (temp) im Gegenspiel, wenn die Gegner fest auf dieser Staerke stehen? node test/gegenspiel.mjs <temp> <gegnerstaerke> <sekunden> [app-ordner]
import fs from 'node:fs'; import path from 'node:path'; const root = path.resolve(process.argv[5] || new URL('../app/', import.meta.url).pathname) + '/'
const [E, AI, N] = await Promise.all(['engine', 'ai', 'notes'].map(f => import(root + f + '.js'))), [T, lv, sec] = process.argv.slice(2, 5).map(Number)
await AI.loadNets(async f => { const b = fs.readFileSync(root + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })
let i = 0; const t0 = Date.now(), r = [0, 0, 0, 0], mut = [0, 16, -22], mate = N.partner || (l => l + 12)
while (Date.now() - t0 < sec * 1000) {
  const g = E.deal(i++ % 3), ld = p => (g.fore - p + 3) % 3, L = [await AI.limit(g.hands[0], { level: 'mittel' })]; for (const p of [1, 2]) L[p] = await AI.limit(g.hands[p], { ...N.opponent(lv, false, mut[p]), lead: ld(p) })
  while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)]); if (g.phase === 'passed') continue; const D = g.declarer; if (!D) { r[2]++; continue }
  E.takeSkat(g); const d = await AI.chooseGame(g.hands[D], { ...N.opponent(lv, true, mut[D]), bid: g.bid.value, lead: ld(D), top: [0, 0, 0] }); E.declare(g, d, d.drop)
  while (g.phase === 'play') { const p = g.turn; E.play(g, p, AI.chooseCard(E.viewFor(g, p), p ? N.opponent(p === D ? lv : mate(lv), p === D, mut[p]) : { level: 'auto', temp: T }).card) }
  r[0]++; r[1] += !g.result.won
}
console.log(process.argv[5] ? 'ALT' : 'NEU', 'Mensch', T, 'Gegner', lv, 'Gegenspiele', r[0], 'gewonnen', (r[1] / r[0] * 100).toFixed(0) + '%', '+/-', (100 * Math.sqrt(r[1] / r[0] * (1 - r[1] / r[0]) / r[0])).toFixed(0), 'selbst gespielt', Math.round(r[2] / (r[0] + r[2]) * 100) + '%')
