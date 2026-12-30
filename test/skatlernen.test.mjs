import assert from 'node:assert/strict'
import * as Q from '../app/skat/lernen.js'; import * as E from '../app/engine.js'; import { FRAGEN } from '../app/skat/fragen.js'; import { punkte, vorbei, art } from '../app/skat/modi.js'; import { stich } from '../app/skat/blaetter.js'; import * as W from '../app/skat/wertung.js'; import { ruleCard } from '../app/rules-bot.js'
assert.ok(FRAGEN.length > 150); for (const q of FRAGEN) assert.ok(Q.gut(q), JSON.stringify(q))
// Die Lage aus der Frage muss dem echten Spiel entsprechen
for (let i = 0; i < 300; i++) { const g = E.deal(i % 3), d = i % 3; Object.assign(g, { declarer: d, phase: 'play', contract: { k: 'CSHDGN'[i % 6], hand: true, ouvert: false, schneider: false, schwarz: false } }); g.turn = g.lead = g.fore; g.bid.value = 18
  while (g.phase === 'play') { if (g.turn === 0) { const v = E.viewFor(g, 0), l = Q.lage({ d, k: g.contract.k, h: g.hands[0], t: g.trace, f: g.fore, b: 18, x: 1 }); for (const k of ['me', 'fore', 'dealer', 'declarer', 'trick', 'trace', 'pts', 'tricks', 'hand', 'skat', 'open']) assert.deepEqual(l[k], v[k], k)
      const ok = E.legal(v.hand, v.trick, v.contract.k); for (const c of ok) { const s = Q.warum(v, c); assert.ok(s && !/undefined|NaN/.test(s)) } }
    E.play(g, g.turn, ruleCard(E.viewFor(g, g.turn), 'mittel')) }
  for (let n = 1; n <= g.trace.length / 3; n++) { const s = stich(g, n); assert.equal(s.h.length, 11 - n); assert.ok(s.h.includes(s.t.find(x => !x[0])[1])) }
  if (g.contract.k !== 'N') { const s = stich(g, 10); assert.equal(s.pts[0] + s.pts[1], 120 - (d ? E.points(g.skat) : 0)) } }
// Selbst erzeugte Fragen nachrechnen
for (let i = 0; i < 60; i++) for (const k of [1, 2, 7]) for (const q of Q.fragen(k, FRAGEN)) { assert.ok(Q.gut(q), JSON.stringify(q)); if (q.o) assert.equal(new Set(q.o.map(String)).size, q.o.length)
  if (q.t === 'stich') assert.equal(q.a, E.winner(q.c, q.s)); if (q.t === 'augen') assert.equal(q.o[q.a], E.points(q.c.map(x => x[1]))); if (q.t === 'wert') assert.equal(q.o[q.a], E.gameValue(q.h, q.s))
  if (q.t === 'zahl') assert.equal(q.o[q.a], E.trumps(q.s).filter(c => !q.h.includes(c) && !q.c.some(t => t[1] === c)).length)
  if (q.t === 'stand') { let n = 0; for (let j = 0; j < q.c.length; j += 3) { const s = q.c.slice(j, j + 3); if (E.winner(s, q.s) === q.d) n += E.points(s.map(x => x[1])) } assert.equal(q.o[q.a], n) } }
for (let k = 1; k <= 7; k++) assert.equal(Q.fragen(k, FRAGEN).length, 10)
// Fortschritt: kaputter Speicher, Wiederholung, Mischung
assert.deepEqual(Q.sauber({ v: 1, kap: { 1: { best: 99, l: 'x' } }, wdh: [{ q: { k: 1 }, am: 1 }], runde: { q: [{}], ok: [], i: 0 } }), { ...Q.sauber(null), kap: { 1: { best: 10, l: [], gelesen: false } } })
const s = Q.sauber(null); Q.pruefung(s, 3, FRAGEN); for (;;) { const q = s.runde.q[s.runde.i]; Q.antwort(s, s.runde.i < 2 ? (q.a + 1) % q.o.length : q.a); assert.deepEqual(Q.sauber(JSON.parse(JSON.stringify(s))), JSON.parse(JSON.stringify(s))); if (!Q.weiter(s)) break }
assert.equal(s.kap[3].best, 8); assert.equal(s.wdh.length, 2); assert.equal(Q.dran(s, Date.now() + 2 * 864e5).length, 2); Q.mischung(s, FRAGEN); assert.equal(s.runde.q.length, 8)
assert.deepEqual(Q.rat(s, 'sparen'), { k: 5, art: 'sparen' }); assert.deepEqual(Q.rat(s, 'druecken'), { k: 1 })
// Bierlachs
const m = { art: 'bier', sum: [-300, 0, 0], n: 5, len: 3, seeger: true }; assert.deepEqual(punkte(m, { won: true, score: 40, k: 'H' }, 0), [0, -40, -40]); assert.deepEqual(punkte(m, { won: false, score: -80, k: 'H' }, 1), [0, -80, 0]); assert.deepEqual(punkte(m, { k: 'R', scores: [0, 120, 0] }, null), [-120, 0, -120]); assert.deepEqual(punkte(m, { k: 'R', scores: [-50, 0, 0] }, null), [-50, 0, 0])
assert.ok(!vorbei(m)); m.sum[1] = -301; assert.ok(vorbei(m)); assert.ok(vorbei({ n: 3, len: 3, sum: [0, 0, 0] })); assert.equal(art({}), 'partie')
// Wertung: Sieg kostet nie, starke Gegner bringen mehr, gutes Spiel zaehlt auch bei Niederlage, kaputter Speicher
{ const q = l => ({ solo: [16, 16 * l], def: [40, 20 * l], gut: 1, n: 1 }), w = (x, e = W.neu()) => W.werten(e, { geg: 885, sum: [50, 0, 0], spiele: 12, q: q(1), ...x }); assert.ok(w({ q: q(12) }).r >= 903); assert.ok(w({ geg: 1150 }).r > w({ geg: 595 }).r); assert.ok(w({ sum: [-50, 0, 0], q: q(.1) }).r > w({ sum: [-50, 0, 0], q: q(3) }).r); assert.ok(w({ sum: [-50, 0, 0], q: undefined }).r < 900); assert.ok(Number.isFinite(w({ q: { solo: [0, 0], def: [0, 0] } }).r)); assert.deepEqual(W.sauber({ r: 'x' }), W.neu()); assert.equal(W.kraft('schwer'), 1150); assert.ok(W.kraft(43) > 850 && W.kraft(43) < 950) }
console.log('Skat lernen: alles gut,', FRAGEN.length, 'Fragen')
