import assert from 'node:assert/strict'; import fs from 'node:fs'
import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'; import { freshNotes, cleanNotes, takeNotes, noteBid, niveau, temp, read, fixed } from '../app/notes.js'; import { freshStats, cleanStats, countGame, countMatch } from '../app/stats.js'
const A = new URL('../app/', import.meta.url), rd = async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
await AI.loadNets(rd)
// Kaputter Speicher darf nichts verderben
assert.deepEqual(cleanNotes({ v: 1, games: 'x', a: { schmieren: [1, 9, 2], quatsch: [1] } }).a, { schmieren: [1, 1, 2, 0] }); assert.equal(cleanStats({ games: -3, got: { x: 1 } }).games, 0)
{ const n = freshNotes(); noteBid(n, { top: 24, passedAt: null, limit: 20 }); noteBid(n, { top: 0, passedAt: 18, limit: 24 }); noteBid(n, { top: 20, passedAt: 22, limit: 20 }); assert.deepEqual(n.bid, { brav: 1, passt: 1, mutig: 1 }) }
const st = freshStats(), out = {}; let hands = 0
for (const lv of ['schwer', 'leicht', 'zufall']) {
  const n = freshNotes(), t0 = Date.now(); let i = 0
  while (Date.now() - t0 < 11000 && n.games < 120) {
    const g = E.deal(i++ % 3), L = g.hands.map(() => 0); for (let p = 0; p < 3; p++) L[p] = await AI.limit(g.hands[p], { level: 'mittel' })
    while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)]); if (g.phase === 'passed') continue
    const hand = i % 5 === 0; hands += hand
    if (hand) { E.playHand(g); E.declare(g, { k: 'CSHD'[i % 4] }) } else { E.takeSkat(g); const d = await AI.chooseGame(g.hands[g.declarer], { level: g.declarer === 0 && lv !== 'schwer' ? 'mittel' : 'schwer', bid: g.bid.value, lead: (g.fore - g.declarer + 3) % 3, top: [0, 0, 0] }); E.declare(g, d, d.drop) }
    const views = []
    while (g.phase === 'play') { const p = g.turn, v = E.viewFor(g, p), ok = E.legal(v.hand, v.trick, v.contract.k), c = p ? AI.chooseCard(v, { level: 'schwer' }).card : lv === 'zufall' ? ok[Math.floor(Math.random() * ok.length)] : AI.chooseCard(v, { level: lv, maxim: false }).card; if (!p && ok.length > 1) views.push(AI.cardValues(v)[0].card); E.play(g, p, c) }
    const a = AI.analyse(structuredClone(g)); assert.deepEqual(a.moves.map(m => m.best), views) // Nachspielen ergibt genau die Lagen von damals
    for (const m of a.moves) { assert(m.loss >= 0); assert(m.loss === 0 || m.why, 'Begruendung fehlt') } if (a.drop) assert(a.drop.loss >= 0)
    takeNotes(n, a, g); countGame(st, g)
  }
  out[lv] = niveau(n); console.log(lv, n.games, 'Spiele, Niveau', niveau(n), 'allein', niveau(n, 'solo'), 'Gegenspiel', niveau(n, 'def'), 'Gegner', n.bot, read(n).list.map(a => a.k + ' ' + (a.r * 100).toFixed(0) + '%').join(', '))
}
assert(out.schwer >= 85 && out.schwer > out.leicht && out.leicht > out.zufall); for (const r of ['solo', 'def']) for (let l = 15; l < 100; l++) assert(temp(l, r) >= temp(l + 1, r))
{ const c = cleanNotes({ v: 1, games: 5, bot: { solo: 900 }, mood: -99 }); assert.deepEqual([c.bot, c.mood], [{ solo: 100, def: 18 }, { solo: -14, def: -14 }]) }; assert.equal(st.games, st.solo + st.def); assert.deepEqual(countMatch(st, [50, 10, 20], ['schwer', 'schwer']), ['partie', 'schwer'])
console.log('Notizbuch ok', Object.keys(st.got).join(' '))
// Feste Stufen: Leicht schwaecher als Mittel, Mittel schwaecher als Schwer, der Partner staerker als der Gegner
for (const duSolo of [true, false]) { const [a, b, c] = ['leicht', 'mittel', 'schwer'].map(x => fixed(x, { duSolo, solo: !duSolo, mut: 0 })); assert(a.temp > b.temp && b.temp > c.temp); assert.equal(a.rule, 'leicht'); assert.equal(c.level, 'schwer') }
assert(fixed('leicht', { mate: true, mut: 0 }).temp < fixed('leicht', { mut: 0 }).temp)
