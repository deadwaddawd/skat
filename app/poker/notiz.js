// Verstecktes Notizbuch fuer Poker: Niveau, Staerke der Gegner, Spielweise und Schwaechen. Alles aus der laufenden Einschaetzung (stufen.js) und den gemerkten Haenden (verlauf.js)
import { staerke, guete } from './wertung.js'
import { replay } from './verlauf.js'
import { legal } from './engine.js'
const WO = ['Vor dem Flop', 'Am Flop', 'Am Turn', 'Am River']
const von = p => Math.max(0, Math.min(100, Math.round((p - 560) / 5.9))) // 100 = volle Staerke, wie „Schwer“
export const zahl = x => von(staerke(x))
export function lesen(hands, skill, form) {
  const z = { n: 0, dabei: 0, hoch: 0, einsatz: 0, raus: 0, setzt: 0, mit: 0 }, w = WO.map(() => ({ n: 0, s: 0 }))
  for (const h of hands) { if (h.m) continue // „Alles oder nichts“ sagt nichts ueber die normale Spielweise
    let dran = false, dabei = false, hoch = false
    replay(h, (g, [a]) => { if (g.turn) return
      if (!g.street) { dran = true; if (a === 'raise') hoch = dabei = true; else if (a === 'call' && !legal(g, 0).check) dabei = true; return }
      if (!legal(g, 0).check) { z.einsatz++; if (a === 'fold') z.raus++; else if (a === 'call') z.mit++ } if (a === 'raise') z.setzt++ })
    if (dran) { z.n++; z.dabei += dabei; z.hoch += hoch }
    for (const d of h.v || []) { w[d.st].n++; w[d.st].s += d.loss }
  }
  const stil = [], q = (a, b) => a / Math.max(1, b)
  if (z.n >= 15) { const d = q(z.dabei, z.n), h = q(z.hoch, z.dabei)
    stil.push(d > .5 ? 'Du spielst sehr viele Hände mit, auch schwache.' : d < .2 ? 'Du wartest auf gute Karten und steigst sonst aus.' : 'Du suchst dir die Hände passend aus.')
    if (z.dabei >= 8) stil.push(h > .55 ? 'Vor dem Flop erhöhst du gern selbst.' : h < .2 ? 'Vor dem Flop gehst du fast immer nur mit.' : 'Vor dem Flop mischst du Mitgehen und Erhöhen.') }
  if (z.setzt + z.mit >= 12) { const a = q(z.setzt, z.setzt + z.mit); stil.push(a > .65 ? 'Nach dem Flop setzt du lieber selbst, als mitzugehen.' : a < .35 ? 'Nach dem Flop gehst du lieber mit, als selbst zu setzen.' : 'Nach dem Flop halten sich Setzen und Mitgehen die Waage.') }
  if (z.einsatz >= 10) { const r = q(z.raus, z.einsatz); if (r > .6) stil.push('Bei Einsätzen steigst du oft aus. Das nutzen die Gegner im Turnier aus.'); else if (r < .25) stil.push('Du lässt dich kaum aus einer Hand drängen.') }
  return { z, stil, niveau: von(guete(skill.sum / skill.n)), form: form?.n >= 10 ? von(guete(form.sum / form.n)) : null,
    orte: w.map((o, i) => ({ name: WO[i], n: o.n, r: q(o.s, o.n) })).filter(o => o.n >= 8).map(o => ({ ...o, mark: o.r < .025 ? 'sitzt' : o.r < .055 ? 'meist gut' : 'hier noch üben' })) }
}
