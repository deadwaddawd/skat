// Fragen, Wiederholung, Fortschritt und Texte zum Lernen
import test from 'node:test'; import assert from 'node:assert/strict'
import * as Q from '../../app/poker/lernen.js'; import { FRAGEN } from '../../app/poker/fragen.js'; import * as L from '../../app/poker/lehrer.js'
import { rate } from '../../app/poker/hand.js'; import { legal, pot, act } from '../../app/poker/engine.js'; import { record } from '../../app/poker/verlauf.js'
const DAY = 864e5
test('Sammlung ist stimmig', () => {
  for (const q of FRAGEN) { const g = Q.lage(q.r), l = legal(g, 0); assert.equal(g.turn, 0); assert.equal(pot(g), q.pot); assert.equal(l.check ? 0 : l.cost, q.cost); assert.equal(g.street, q.st); if (q.t === 'lesen') { assert.ok(q.roh - q.eq >= 15); continue }
    const b = Object.entries(q.v).sort((a, b) => b[1] - a[1]); assert.equal(b[0][0], q.a); assert.ok(b[0][1] - b[1][1] >= .1 * q.pot, JSON.stringify(q)); if (q.v.raise !== undefined) assert.ok(q.to >= l.min && q.to <= l.max); if (!q.nur && q.cost) assert.ok(q.a === 'fold' ? q.eq < Q.noetig(q.cost, q.pot) : q.eq > Q.noetig(q.cost, q.pot)) }
})
test('Bewerter kommt spaeter zum selben Ergebnis', () => { let n = 0, ok = 0; for (const q of FRAGEN) { if (q.t !== 'zug') continue; const f = Q.bewerte(q.r, { nur: !!q.nur, mal: 1, samples: 3000 }); n++; if (f && f.a === q.a) ok++ } assert.ok(ok / n > .9, `${ok}/${n}`) })
test('Pruefungen: zehn gueltige, verschiedene Fragen, Antworten gemischt', () => {
  for (let k = 1; k <= 7; k++) { const c = {}; for (let i = 0; i < 30; i++) { const q = Q.fragen(k, FRAGEN); assert.equal(q.length, 10); assert.equal(new Set(q.map(x => JSON.stringify(x))).size, 10); for (const x of q) { assert.equal(x.k, k); c[x.t + x.a] = (c[x.t + x.a] || 0) + 1; if (x.o) { assert.equal(x.o.length, 3, JSON.stringify(x)); assert.equal(new Set(x.o).size, 3) } if (x.t === 'lesen') assert.equal(x.o[x.a], x.eq); if (x.t === 'preis') assert.equal(x.o[x.a], Q.noetig(x.cost, x.pot)); if (x.t === 'wer') { const v = x.h.map(h => rate([...x.b, ...h])); assert.equal(x.a, v[0] === v[1] ? 2 : v[0] > v[1] ? 0 : 1) } } }
    const m = Math.max(...Object.values(c)); assert.ok(m < 200, k + ' ' + JSON.stringify(c)) }
})
test('Wiederholung nach 1, 3 und 7 Tagen', () => {
  const s = Q.frisch(), t0 = new Date(2027, 0, 5, 22).getTime(), los = q => { s.runde = { k: 0, q: [q], i: 0, ok: [], w: null } }; Q.pruefung(s, 1, FRAGEN); const q = s.runde.q[0]; los(q); assert.equal(Q.antwort(s, -1, t0), false); assert.equal(Q.dran(s, t0).length, 0)
  let t = t0 + DAY; assert.equal(Q.dran(s, t).length, 1); los(q); Q.antwort(s, q.a, t); assert.equal(Q.dran(s, t + 2 * DAY).length, 0); t += 3 * DAY; assert.equal(Q.dran(s, t).length, 1); los(q); Q.antwort(s, q.a, t); t += 7 * DAY; assert.equal(Q.dran(s, t).length, 1); los(q); Q.antwort(s, q.a, t); assert.equal(s.wdh.length, 0)
  los(q); Q.antwort(s, -1, t); los(q); Q.antwort(s, -1, t); assert.equal(s.wdh.length, 1)
})
test('Bestehen, Rat und Speichern', () => {
  const s = Q.frisch(); Q.pruefung(s, 2, FRAGEN); for (let i = 0; ; i++) { const q = s.runde.q[s.runde.i]; Q.antwort(s, i < 2 ? -1 : q.a); assert.deepEqual(Q.sauber(JSON.parse(JSON.stringify(s))).runde.ok, s.runde.ok); if (!Q.weiter(s)) break } assert.ok(Q.geschafft(s, 2)); assert.equal(s.kap[2].best, 8); assert.equal(Q.quote(s, 2), 80)
  assert.equal(Q.rat(s, { n: 40, worst: 'lose' }).k, 3); assert.equal(Q.rat(s, { n: 3, worst: 'lose' }).k, 1); s.runde = null; Q.mischung(s, FRAGEN, []); assert.equal(s.runde.q.length, 8); const z = JSON.parse(JSON.stringify(s)); assert.deepEqual(Q.sauber(z), z)
  for (const x of [null, 5, {}, { v: 1, kap: 7, wdh: 'x', runde: { q: [{ t: 'zug' }], ok: [], i: 0 } }, { v: 1, wer: 'nix', wdh: [{ q: { k: 1, t: 'zug', a: 1 }, am: 1 }] }]) { const y = Q.sauber(x); assert.equal(y.wer, null); assert.equal(y.runde, null); assert.equal(y.wdh.length, 0) }
})
test('Texte vollstaendig', () => {
  assert.equal(L.KAPITEL.length, 8); for (const k of L.KAPITEL.slice(1)) { assert.equal(k.seiten.length, 3); for (const s of k.seiten) assert.equal(s[3].length, 4) }
  for (const w of L.IDS) for (const q of FRAGEN) { const x = { e: q.eq, r: q.roh, n: 20, up: q.up, wer: 'Emil', bb: 9, cost: q.cost, b: 20 }; for (const t of [L.satz(w, q.t === 'lesen' ? 'lesen' : L.grund(q), x)]) assert.ok(t && !/undefined|NaN/.test(t), t) }
  for (const o of Object.values(L.RAT)) assert.equal(o.length, 4)
})
test('Frage aus eigener Hand', () => { // dieselbe Lage als gespielte Hand mit falschem Zug
  let n = 0; for (const q of FRAGEN.filter(q => q.t === 'zug' && q.a === 'fold' && !q.nur).slice(0, 12)) { const g = Q.lage(q.r); act(g, 'call'); while (!g.over) act(g, 'call'); const h = record({ id: 7, before: q.r.s, book: [], warm: false }, g, 3); h.v = [...Array(g.hist.flat().filter(e => !e.p && !['sb', 'bb'].includes(e.a)).length)].map(() => ({ loss: 0 })); const i = q.r.a.length ? Q.lage(q.r).hist.flat().filter(e => !e.p && !['sb', 'bb'].includes(e.a)).length : 0; h.v[i].loss = .4
    const s = Q.stellen([h], []); assert.equal(s.length, 1); assert.equal(Q.stellen([h], [s[0].id]).length, 0); const e = Q.eigene(s[0]); if (e) { n++; assert.equal(e.a, 'fold'); assert.deepEqual(e.r.a, q.r.a); assert.ok(Q.sauber({ v: 1, runde: { k: 0, q: [e], i: 0, ok: [], w: null } }).runde) } } assert.ok(n >= 8, String(n)) })
