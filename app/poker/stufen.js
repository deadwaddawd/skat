// Wie stark die Bots spielen. x = 0 ist volle Staerke; je groesser x, desto mehr Fehler (noise) und desto seltener erhoehen sie (cold).
// „Automatisch“ richtet sich danach, wie viel deine Entscheidungen im Schnitt verschenken (bot.loss, Anteil am Topf), und aendert sich nur zwischen Turnieren
export const FIX = { leicht: 1, mittel: .5, schwer: 0 }
export const freshSkill = () => ({ sum: 1.4, n: 20, swing: 0 }) // Annahme zu Beginn: 7 % vom Topf je Entscheidung
// Einspielrunde vor dem ersten Turnier auf „Automatisch“: feste Blinds, niemand scheidet aus. 12 Haende trennen stark und schwach klar (poker/test/einspielen.mjs)
export const WARM = 12, WARM_X = .8, warmSkill = () => ({ sum: .21, n: 3, swing: 0 }), ENOUGH = 45
export const cleanSkill = s => s && [s.sum, s.n, s.swing].every(Number.isFinite) && s.n > 0 ? { sum: Math.max(0, s.sum), n: s.n, swing: Math.max(-.3, Math.min(.3, s.swing)) } : freshSkill()
export const learn = (s, loss) => { const k = s.n > 150 ? .99 : 1; s.sum = s.sum * k + loss; s.n = s.n * k + 1 }
export const placed = (s, place) => { s.swing = Math.max(-.3, Math.min(.3, s.swing + [0, -.12, 0, .04, .08][place])) }
export const weak = (level, s) => FIX[level] ?? Math.max(0, Math.min(1.8, .5 + 12 * s.sum / s.n + s.swing))
// Solange Mitgehen wenig kostet, bleiben die Bots oefter dabei (limp, gern); sonst sitzt du fast immer nur einem gegenueber
export const options = x => ({ cold: .015 + .335 * x, noise: .06 + 1.2 * x, limp: .75, gern: .5 })
export const JUDGE = { noise: 0, limp: .75 } // bewertet deine Zuege, ohne Aufschlag
