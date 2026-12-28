// Wie stark die Bots spielen. x = 0 ist volle Staerke; je groesser x, desto mehr Fehler (noise) und desto seltener erhoehen sie (cold).
// „Automatisch“ richtet sich danach, wie viel deine Entscheidungen im Schnitt verschenken (bot.loss, Anteil am Topf), und bewegt sich im Turnier in kleinen Schritten mit
import { legal, pot, live } from './engine.js'
export const FIX = { leicht: 1, mittel: .5, schwer: 0 }
export const freshSkill = () => ({ sum: 1.3, n: 20, swing: 0, j: 2 }) // Annahme zu Beginn: gut 6 % vom Topf je Entscheidung
// Einspielrunde vor dem ersten Turnier auf „Automatisch“: feste Blinds, niemand scheidet aus. 12 Haende trennen stark und schwach klar (poker/test/einspielen.mjs)
export const WARM = 12, WARM_X = .8, warmSkill = () => ({ sum: .195, n: 3, swing: 0, j: 2 }), ENOUGH = 45
// j: 2 = neue Bewertung (Version 18), aeltere Werte werden umgerechnet
export const cleanSkill = s => s && [s.sum, s.n, s.swing].every(Number.isFinite) && s.n > 0 ? { sum: s.j === 2 ? Math.max(0, s.sum) : Math.max(.005 * s.n, s.sum - .003 * s.n), j: 2, n: s.n, swing: Math.max(-.3, Math.min(.3, s.swing)) } : freshSkill()
export const learn = (s, loss) => { const k = s.n > 150 ? .99 : 1; s.sum = s.sum * k + loss; s.n = s.n * k + 1 }
// n Spieler am Tisch: Ein Sieg zaehlt mehr, je mehr mitspielen; das erste Drittel dahinter ist neutral, der letzte Platz macht es am meisten leichter
export const placed = (s, place, n = 4) => { s.swing = Math.max(-.3, Math.min(.3, s.swing + (place === 1 ? -.03 * n : Math.max(0, (place - 1) / (n - 1) - 1 / 3) * .12))) }
export const BASIS = .32, STEIL = 16 // so stark schwaecht verschenkter Topfanteil die Bots
export const weak = (level, s) => FIX[level] ?? Math.max(0, Math.min(1.8, BASIS + STEIL * s.sum / s.n + s.swing))
// „Automatisch“ im laufenden Turnier: nach jeder Hand ein kleiner Schritt. Es zaehlen die Entscheidungen dieses Turniers (form) und als Gegengewicht das bisherige Niveau, nie Kartenglueck oder Chipstand
export const freshForm = () => ({ sum: 0, n: 0 }), VORHER = 25, SCHRITT = .08
export const cleanForm = f => f && [f.sum, f.n].every(Number.isFinite) && f.sum >= 0 && f.n >= 0 ? { sum: f.sum, n: f.n } : freshForm()
export const nach = (x, s, f) => { const ziel = weak('auto', { sum: s.sum / s.n * VORHER + f.sum, n: VORHER + f.n, swing: s.swing }); return x + Math.max(-SCHRITT, Math.min(SCHRITT, ziel - x)) }
// Solange Mitgehen wenig kostet, bleiben die Bots oefter dabei (limp, gern); sonst sitzt du fast immer nur einem gegenueber
export const options = x => ({ cold: .015 + .335 * x, noise: .06 + 1.2 * x, limp: .75, gern: .5 })
// Guenstig mitgehen vor dem Flop (hoechstens 3 Big Blinds, noch keine Erhoehung): Erhoehen ist nur mit wirklich starken Haenden messbar besser.
// Sonst zaehlt der Unterschied nicht als Fehler. eq: Gewinnchance in Prozent, n: Gegner in der Hand
export const mild = ({ st, a, b, cost, pot, eq, n, loss, up }, bb) => st || up || a !== 'call' || b !== 'raise' || cost > 3 * bb || (eq * (n + 1) >= 150 && loss * pot >= .6 * bb) ? loss : 0
// Ein Zug im Urteil des Bewerters J: verschenkter Anteil, bester Zug, Chance
export function urteil(J, g, p, [a, to]) {
  const roh = J.loss(g, p, [a, to]), { win, eq } = J.last
  return { win, eq, loss: mild({ st: g.street, a, b: win.a, cost: legal(g, p).cost, pot: pot(g), eq: 100 * (eq ?? 0), n: live(g) - 1, loss: roh, up: g.raises }, g.bb) }
}
export const JUDGE = { noise: 0, dreist: [.3, .6, .8], limp: .75 } // bewertet deine Zuege, ohne Aufschlag
// „Alles oder nichts“: hier ist jeder Zug der ganze Stapel, der Aufschlag gegen grosse Einsaetze entfaellt
export const NUR = { noise: 0, nur: true, stake: 0, cold: 0, blur: .04 }, nurOptions = x => ({ ...NUR, noise: .08 + 6 * x })
