import assert from 'node:assert/strict'
import * as E from '../app/engine.js'
import { ruleLimit, ruleDeclare, ruleCard } from '../app/rules-bot.js'
assert.deepEqual(E.BIDS.slice(0, 12), [18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44])
// Abrechnung an von Hand gerechneten Beispielen
const end = (hand, skat, k, eyes, o = {}) => {
  const g = E.deal(0); g.declarer = 0; g.dealt[0] = hand.split(' '); g.found = g.skat = skat.split(' '); g.bid.value = o.bid || 18
  g.contract = { k, hand: !!o.hand, ouvert: !!o.ouvert, schneider: !!o.schneider, schwarz: !!o.schwarz }
  g.pts = [eyes - E.points(g.skat), 120 - eyes]; g.tricks = o.tricks || [6, 4]; E.finish(g); return g.result
}
const H1 = 'CJ HJ SA ST SK S9 S7 HA DT D7'
assert.equal(end(H1, 'S8 C9', 'S', 91).score, 33)            // mit 1, Spiel 2, Schneider 3 mal 11
assert.equal(end(H1, 'S8 C9', 'S', 61).score, 22)
assert.equal(end(H1, 'S8 C9', 'S', 60).score, -44)
assert.equal(end(H1, 'S8 C9', 'S', 30).score, -66)            // selbst Schneider
assert.equal(end(H1, 'SJ C9', 'S', 70).score, 44)             // Bube im Skat zaehlt mit: mit 3, Spiel 4
assert.equal(end(H1, 'SJ C9', 'S', 70, { hand: 1 }).score, 55)
assert.equal(end('SJ HJ SA ST SK S9 S7 HA DT D7', 'CJ C9', 'S', 70, { hand: 1, bid: 33 }).score, 55) // ohne 1 gereizt, Alter im Skat: mit 3
assert.equal(end('HJ SA ST SK SQ S9 S7 HA DT D7', 'CJ C9', 'S', 70, { hand: 1, bid: 44 }).over, true) // ohne 2, dann mit 1: ueberreizt
assert.equal(end('HJ SA ST SK SQ S9 S7 HA DT D7', 'CJ C9', 'S', 70, { hand: 1, bid: 44 }).score, -88)
assert.equal(end('CJ SJ HJ DJ SA ST HA HT CA D7', 'S8 C9', 'G', 80).score, 120)
assert.equal(end('CJ SJ HJ DJ SA ST HA HT CA CT', 'S8 C9', 'G', 120, { hand: 1, ouvert: 1, schneider: 1, schwarz: 1, tricks: [10, 0] }).score, 264)
assert.equal(end(H1, 'S8 C9', 'S', 85, { hand: 1, schneider: 1 }).score, -2 * 55) // angesagt, nicht erreicht: 1+Spiel+Hand+Schneider+angesagt
assert.equal(end('C7 C8 C9 S7 S8 S9 H7 H8 D7 D8', 'DT D9', 'N', 0, { tricks: [0, 10] }).score, 23)
assert.equal(end('C7 C8 C9 S7 S8 S9 H7 H8 D7 D8', 'DT D9', 'N', 5, { tricks: [1, 3], ouvert: 1 }).score, -92)
assert.deepEqual(E.listPoints({ score: -44, won: false }, 1, true), [40, -94, 40])
// Bedienen und Stechen
assert.deepEqual(E.legal(['CJ', 'H7', 'S9'], [[1, 'S7']], 'S'), ['CJ', 'S9'])
assert.deepEqual(E.legal(['CJ', 'H7', 'S9'], [[1, 'C7']], 'S'), ['CJ', 'H7', 'S9'])
assert.deepEqual(E.legal(['CJ', 'H7', 'S9'], [[1, 'C7']], 'N'), ['CJ'])
assert.equal(E.winner([[0, 'HA'], [1, 'DJ'], [2, 'S7']], 'S'), 1)
assert.equal(E.winner([[0, 'HT'], [1, 'HJ'], [2, 'H9']], 'N'), 1)
assert.equal(E.winner([[0, 'H7'], [1, 'CA'], [2, 'H8']], 'G'), 2)
// Reizen: Mittelhand 18, Vorhand passt, Hinterhand passt
{ const g = E.deal(0); assert.equal(E.bidder(g), 2); E.bidStep(g, true); assert.equal(E.bidder(g), 1); E.bidStep(g, false); assert.equal(E.bidder(g), 0); assert.equal(E.bidValue(g), 20); E.bidStep(g, false); assert.equal(g.declarer, 2); assert.equal(g.bid.value, 18) }
{ const g = E.deal(0); E.bidStep(g, false); E.bidStep(g, false); assert.equal(E.bidder(g), 1); E.bidStep(g, false); assert.equal(g.phase, 'passed') }
// Tausende Spiele mit den Regel-Bots
export async function match(n, lim, pick, card) {
  const st = { n, passed: 0, won: 0, played: 0, kinds: {}, over: 0 }
  for (let i = 0; i < n; i++) {
    const g = E.deal(i % 3); const L = []; for (let p = 0; p < 3; p++) L.push(lim(g.hands[p]))
    while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)])
    if (g.phase === 'passed') { st.passed++; continue }
    E.takeSkat(g); const d = pick(g.hands[g.declarer], g.bid.value); E.declare(g, d, d.drop)
    while (g.phase === 'play') { const v = E.viewFor(g, g.turn); assert(!('hands' in v)); assert.equal(v.skat === null, g.turn !== g.declarer); E.play(g, g.turn, card(v)) }
    if (g.contract.k !== 'N') { assert.equal(g.pts[0] + g.pts[1] + E.points(g.skat), 120); assert.equal(g.trace.length, 30) }
    st.played++; st.won += g.result.won; st.over += g.result.over; const k = st.kinds[g.contract.k] ??= [0, 0]; k[0]++; k[1] += g.result.won
  }
  return st
}
for (const l of ['leicht', 'mittel']) console.log(l, JSON.stringify(await match(4000, h => ruleLimit(h, l), ruleDeclare, v => ruleCard(v, l))))
// Stammtischregeln
{
  const g = E.deal(0); g.declarer = 1; g.phase = 'pick'; g.bid.value = 18; E.takeSkat(g); E.declare(g, { k: 'C' }, g.hands[1].slice(0, 2)); g.bock = true
  assert(!E.canContra(g, 0)); assert(!E.canContra(g, 2)) // 1 kommt heraus und spielt allein
  E.play(g, 1, g.hands[1][0]); assert(E.canContra(g, 2)); E.contra(g, 2); assert(!E.canContra(g, 0)); E.re(g, true); assert.equal(E.factor(g), 8)
  while (g.phase === 'play') E.play(g, g.turn, E.legal(g.hands[g.turn], g.trick, 'C')[0])
  assert.equal(g.result.score, (g.result.won ? 1 : -2) * g.result.value * 8); assert.equal(E.startsBock(g), !g.result.won || g.result.eyes[0] === 60)
  const s = (e, w) => E.ramschScores(e, w).scores
  assert.deepEqual(s([50, 40, 30], [4, 3, 3]), [-50, 0, 0]); assert.deepEqual(s([60, 60, 0], [5, 5, 0]), [-120, -120, 0]); assert.deepEqual(s([120, 0, 0], [10, 0, 0]), [120, 0, 0])
  for (let i = 0; i < 300; i++) { const r = E.deal(i % 3); E.ramsch(r); while (r.phase === 'play') E.play(r, r.turn, E.legal(r.hands[r.turn], r.trick, 'R')[0]); assert.equal(r.result.eyes3.reduce((a, b) => a + b), 120); assert(!E.startsBock(r)) }
}
console.log('Regeln ok')
