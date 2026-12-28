import assert from 'node:assert/strict'; import { card, rate, kind, equity } from '../../app/poker/hand.js'; import * as E from '../../app/poker/engine.js'
const v = t => rate(t.split(' ').map(card)), gt = (a, b) => assert(v(a) > v(b), a + ' > ' + b), eq = (a, b) => assert.equal(v(a), v(b))
gt('As Ks Qs Js Ts 2c 3d', 'Ah Ad Ac As Kd 2c 3d'); gt('5s 4s 3s 2s As Kd Kc', '9h 9d 9c 9s Kd'); gt('Ah Ad Ac Kd Kh 2c 3d', 'As Qs 9s 5s 2s Kd Kc'); gt('6h 5d 4c 3d 2h Kd Kc', 'As 2d 3c 4d 5h Kd Kc'); gt('Ah Ad Kc Kd 5h', 'Ah Ad Qc Qd Kh'); gt('Ah Ad 9c 5d 3h', 'Ah Ad 9c 5d 2h'); eq('Ah Kd 9c 9d 8h 7s 2c', 'As Kh 9c 9d 8h 7s 3c'); gt('Kh Kd Kc 4d 4h 4s 2c', 'Qh Qd Qc Ad Ah 3s 2c'); eq('Ah Ad Kc Kd Qc Qd 2h', 'Ah Ad Kc Kd Qc Js 2h')
// Haeufigkeiten aller 5-Karten-Haende muessen exakt stimmen
const n = Array(9).fill(0), c = [0, 0, 0, 0, 0]; for (c[0] = 0; c[0] < 48; c[0]++) for (c[1] = c[0] + 1; c[1] < 49; c[1]++) for (c[2] = c[1] + 1; c[2] < 50; c[2]++) for (c[3] = c[2] + 1; c[3] < 51; c[3]++) for (c[4] = c[3] + 1; c[4] < 52; c[4]++) n[kind(rate(c, 5))]++
assert.deepEqual(n, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40])
assert(Math.abs(equity([card('As'), card('Ah')], [], 2, { samples: 40000 }) - .852) < .01); assert(Math.abs(equity([card('7c'), card('2h')], [], 2, { samples: 40000 }) - .346) < .01)
// Side Pots: drei ungleiche All-ins
const d = 'As Ah Ks Kh Qs Qh 2c 7d 9h 3s 4d'.split(' ').map(card), g = E.start({ stacks: [100, 300, 1000], button: 0, sb: 10, deck: [...d, ...[...Array(52).keys()].filter(x => !d.includes(x))] })
assert.equal(g.turn, 0); E.act(g, 'raise', 100); E.act(g, 'raise', 300); E.act(g, 'raise', 1000); assert(g.over); assert.deepEqual(g.stacks, [300, 400, 700])
// Zu kleines All-in eroeffnet das Erhoehen nicht neu, der grosse Blind darf noch erhoehen
{ const h = E.start({ stacks: [1000, 1000, 130], button: 0, sb: 10 }); E.act(h, 'raise', 100); E.act(h, 'call'); E.act(h, 'raise', 130); assert.equal(h.turn, 0); assert.equal(E.legal(h).min, null); assert.equal(E.legal(h).cost, 30) }
{ const h = E.start({ stacks: [1000, 1000, 1000], button: 0, sb: 10 }); E.act(h, 'call'); E.act(h, 'call'); assert.equal(h.turn, 2); assert.equal(E.legal(h).min, 40); E.act(h, 'call'); assert.equal(h.street, 1); assert.equal(h.turn, 1) }
// Zufallsspiele: Chips bleiben erhalten, jede Hand endet, Einsaetze sind erlaubt
for (let i = 0; i < 60000; i++) { const m = 2 + i % 5, st = [...Array(m)].map(() => 1 + Math.random() * 900 | 0), sum = st.reduce((a, b) => a + b), z = E.start({ stacks: st, button: i % m, sb: 10, ante: i % 3 ? 0 : 5 }); let k = 0; while (!z.over) { const l = E.legal(z), r = Math.random(); assert(l.cost >= 0 && z.stacks[z.turn] > 0); E.act(z, r < .15 ? 'fold' : r < .6 ? 'call' : 'raise', l.min + Math.random() ** 3 * (l.max - l.min)); assert(++k < 200) } assert.equal(z.stacks.reduce((a, b) => a + b), sum); assert(z.stacks.every(s => s >= 0 && Number.isInteger(s))) }
console.log('Regeln ok')
