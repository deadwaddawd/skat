// Zeitraffer: ein Mensch mit fester Spielweise gegen zwei Gegner auf Automatisch. node test/adapt.mjs <temp|zufall> <sekunden>
import fs from 'node:fs'; import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'; import { freshNotes, takeNotes, niveau, temp } from '../app/notes.js'
const A = new URL('../app/', import.meta.url), rd = async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
await AI.loadNets(rd); const who = process.argv[2], t0 = Date.now(), n = freshNotes(), at = [], late = { solo: [0, 0], def: [0, 0], pts: [0, 0] }; let i = 0
while (Date.now() - t0 < process.argv[3] * 1000) {
  const g = E.deal(i++ % 3), L = []; for (const h of g.hands) L.push(await AI.limit(h, { level: 'mittel' })); while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)]); if (g.phase === 'passed') continue
  E.takeSkat(g); const D = g.declarer, d = await AI.chooseGame(g.hands[D], { level: 'schwer', bid: g.bid.value, lead: 0, top: [0, 0, 0] }); E.declare(g, d, d.drop); const b = { ...n.bot }
  while (g.phase === 'play') { const p = g.turn, v = E.viewFor(g, p), ok = E.legal(v.hand, v.trick, v.contract.k)
    const t = p ? temp(Math.min(100, b[D ? 'def' : 'solo'] + (D && D !== p ? 12 : 0)), p === D ? 'solo' : 'def') : +who
    E.play(g, p, !p && who === 'zufall' ? ok[Math.floor(Math.random() * ok.length)] : AI.chooseCard(v, { level: 'auto', temp: t }).card) }
  takeNotes(n, AI.analyse(g), g)
  if (n.games > 15) { const x = late[D ? 'def' : 'solo']; x[0]++; x[1] += g.result.won === !D; late.pts[D ? 1 : 0] += g.result.score }
  if ([5, 10, 20, 40, 80, 160].includes(n.games)) at.push(`${n.games}: ${niveau(n)}/${Math.round((n.bot.solo + n.bot.def) / 2)}`)
}
console.log(who.padEnd(6), 'Niveau/Gegner nach Spielen', at.join('  '), '| allein gewonnen', Math.round(late.solo[1] / late.solo[0] * 100) + '%', 'Gegenspiel', Math.round(late.def[1] / late.def[0] * 100) + '%')
