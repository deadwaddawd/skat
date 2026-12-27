// Eicht die Niveau-Skala: verschenkte Netz-Punkte je Entscheidung (gekappt bei 40), wenn ein Spieler so spielt. node test/calibrate.mjs <sekunden> <stufe|temp>...
import fs from 'node:fs'; import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'
const A = new URL('../app/', import.meta.url), rd = async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
await AI.loadNets(rd); const T = +process.argv[2] * 1000
for (const who of process.argv.slice(3)) {
  const s = { solo: [0, 0], def: [0, 0] }, w = [0, 0], t0 = Date.now(); let i = 0
  while (Date.now() - t0 < T) { const g = E.deal(i++ % 3), L = []; for (const h of g.hands) L.push(await AI.limit(h, { level: 'mittel' })); while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)]); if (g.phase === 'passed') continue
    E.takeSkat(g); const d = await AI.chooseGame(g.hands[g.declarer], { level: 'schwer', bid: g.bid.value, lead: 0, top: [0, 0, 0] }); E.declare(g, d, d.drop)
    while (g.phase === 'play') { const p = g.turn, v = E.viewFor(g, p), ok = E.legal(v.hand, v.trick, v.contract.k); let c
      if (p) c = AI.chooseCard(v, { level: 'schwer' }).card
      else { c = who === 'zufall' ? ok[Math.floor(Math.random() * ok.length)] : AI.chooseCard(v, isNaN(who) ? { level: who } : { level: 'auto', temp: +who }).card
        const r = AI.rate(v, c); if (r) { const x = s[g.declarer === 0 ? 'solo' : 'def']; x[0]++; x[1] += AI.fits(v, c) ? 0 : Math.min(40, r.loss) } }
      E.play(g, p, c) } if (g.declarer === 0) { w[0]++; w[1] += g.result.won } }
  console.log(who.padEnd(7), 'allein', (s.solo[1] / s.solo[0]).toFixed(2), 'gegen', (s.def[1] / s.def[0]).toFixed(2), 'alle', ((s.solo[1] + s.def[1]) / (s.solo[0] + s.def[0])).toFixed(2), 'n', s.solo[0] + s.def[0], 'gewonnen', (w[1] / w[0] * 100).toFixed(0) + '%')
}
