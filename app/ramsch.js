// Ramsch: jeder gegen jeden, nur die Buben sind Trumpf. Dafuer gibt es kein Netz, darum denkt der Bot moegliche Kartenverteilungen durch.
import { DECK, PTS, shuffle, legal, isTrump, beats, winner, ramschScores } from './engine.js'
import { memory } from './rules-bot.js'
const by = (a, f) => a.reduce((b, c) => f(c) < f(b) ? c : b), RANK = '789QKTA'
const height = c => c[1] === 'J' ? 9 + 'DHSC'.indexOf(c[0]) : RANK.indexOf(c[1])
// Schnelle Spielweise fuers Durchdenken: unter dem Stich bleiben, Augen abwerfen, tief ausspielen
function quick(hand, trick) {
  const ok = legal(hand, trick, 'R'); if (ok.length === 1) return ok[0]
  if (!trick.length) return by(ok, c => height(c) + Math.random() * 3)
  const w = winner(trick, 'R'), top = trick.find(t => t[0] === w)[1], lead = trick[0][1], under = ok.filter(c => !beats(c, top, 'R', lead))
  if (under.length) return by(under, c => -PTS[c[1]] * 2 - height(c))
  return trick.length === 2 ? by(ok, c => -height(c)) : by(ok, height)
}
// Eine Verteilung der unbekannten Karten, die zu den gezeigten Fehlfarben passt
function guess(v, m, need) {
  for (let tries = 0; tries < 12; tries++) {
    const left = shuffle(m.out.slice()), h = [[], [], []]; h[v.me] = v.hand.slice(); let ok = true
    for (const p of [1, 2].map(i => (v.me + i) % 3).sort((a, b) => m.empty[b].size - m.empty[a].size)) for (let i = 0; i < left.length && h[p].length < need[p];) if (tries > 9 || !m.empty[p].has(m.kind(left[i]))) h[p].push(left.splice(i, 1)[0]); else i++
    for (const p of [0, 1, 2]) if (h[p].length < need[p]) ok = false
    if (ok) return { h, skat: left }
  }
  return null
}
export function ramschCard(v, samples = 40) {
  const ok = legal(v.hand, v.trick, 'R'); if (ok.length === 1) return ok[0]
  const m = memory(v), need = [10, 10, 10], base = [0, 0, 0], won = [0, 0, 0], sum = ok.map(() => 0)
  for (const [p] of v.trace) need[p]--
  for (let i = 0; i + 2 < v.trace.length; i += 3) { const t = v.trace.slice(i, i + 3), w = winner(t, 'R'); won[w]++; for (const [, c] of t) base[w] += PTS[c[1]] }
  for (let n = 0; n < samples; n++) {
    const g = guess(v, m, need); if (!g) continue
    ok.forEach((first, i) => {
      const h = g.h.map(x => x.slice()), eyes = base.slice(), tr = won.slice(); let trick = v.trick.slice(), p = v.me, c = first, last = 0
      for (;;) {
        h[p] = h[p].filter(x => x !== c); trick.push([p, c]); p = (p + 1) % 3
        if (trick.length === 3) { p = last = winner(trick, 'R'); tr[p]++; for (const [, x] of trick) eyes[p] += PTS[x[1]]; trick = []; if (!h[p].length) break }
        c = quick(h[p], trick)
      }
      for (const x of g.skat) eyes[last] += PTS[x[1]]
      const s = ramschScores(eyes, tr).scores; sum[i] += s[v.me] - (s[(v.me + 1) % 3] + s[(v.me + 2) % 3]) / 2 - eyes[v.me] * .15
    })
  }
  return ok[sum.indexOf(Math.max(...sum))]
}
