// Der Bot darf nichts Verdecktes benutzen: ohne fremde Karten und ohne Kartenstapel muss er genau gleich entscheiden
import assert from 'node:assert/strict'; import { makeBot } from '../../app/poker/bot.js'; import * as E from '../../app/poker/engine.js'; import { card } from '../../app/poker/hand.js'
const mk = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
let zuege = 0, raises = 0
for (let n = 2; n <= 6; n++) { const a = [...Array(n)].map((_, i) => makeBot({ rnd: mk(i), samples: 80 })), b = [...Array(n)].map((_, i) => makeBot({ rnd: mk(i), samples: 80 })), rnd = mk(n * 99)
  for (let i = 0; i < 250; i++) { const g = E.start({ stacks: [...Array(n)].map(() => 40 + rnd() * 2500 | 0), button: i % n, sb: 10, deck: E.deckOf(rnd) })
    while (!g.over) { const p = g.turn, blind = { ...g, deck: null, hole: g.hole.map((h, q) => q === p ? h : null) }, x = a[p](g, p), y = b[p](blind, p); assert.deepEqual(x, y); const l = E.legal(g, p); if (x[0] === 'raise') { assert(x[1] >= l.min && x[1] <= l.max); raises++ } if (x[0] === 'fold') assert(!l.check, 'steigt aus, obwohl Schieben frei ist'); E.act(g, ...x); zuege++ }
    for (const z of [...a, ...b]) z.see(g) } }
// Asse vor dem Flop nie wegwerfen, 72 gegen eine Erhoehung fast nie spielen
let aa = 0, sieben = 0; for (let i = 0; i < 200; i++) for (const [t, f] of [['Ac Ad', () => aa++], ['7c 2d', () => sieben++]]) { const h = t.split(' ').map(card), rest = [...Array(52).keys()].filter(c => !h.includes(c)), g = E.start({ stacks: Array(4).fill(1500), button: 0, sb: 10, deck: [...h, ...rest] }); E.act(g, 'raise', 60); assert.equal(g.turn, 0); if (makeBot({ rnd: mk(i) })(g, 0)[0] !== 'fold') f() }
console.log('Bot ok,', zuege, 'Zuege,', raises, 'Erhoehungen; Asse gespielt', aa, '/ 200, 72 gespielt', sieben, '/ 200'); assert.equal(aa, 200); assert(sieben < 20)
