// Erzeugt die gepruefte Fragensammlung app/skat/fragen.js. Eine Frage bleibt nur, wenn die Skat-KI klar urteilt und das Durchspielen vieler Verteilungen dasselbe sagt.
// node tools/skatfragen.mjs <sekunden> <startzahl> <datei.json>   sammelt;   node tools/skatfragen.mjs --bau a.json …   schreibt app/skat/fragen.js
import fs from 'node:fs'; import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'; import { memory, strength, ruleCard } from '../app/rules-bot.js'; import { lage, gut, warum } from '../app/skat/lernen.js'; import { playGame } from '../app/sim.js'
const ZIEL = { r0: 22, r1: 22, dC: 10, dS: 10, dH: 10, dD: 10, dG: 10, solo: 46, schmieren: 10, sparen: 8, ausspiel: 14, mitspiel: 16, grand: 24, nulls: 12, nullg: 14 }
if (process.argv[2] === '--bau') {
  const T = {}; for (const f of process.argv.slice(3)) for (const [k, a] of Object.entries(JSON.parse(fs.readFileSync(f)))) (T[k] ??= []).push(...a)
  if (T.tr) console.log('Gewinnchance nach Trumpfzahl', Object.entries(T.tr.reduce((o, [n, w]) => { (o[n] ??= []).push(w); return o }, {})).map(([n, a]) => `${n}: ${(100 * a.reduce((x, y) => x + y, 0) / a.length).toFixed(0)} % (${a.length})`).join(', '))
  const aus = Object.keys(ZIEL).flatMap(k => { const a = (T[k] || []).filter(q => q.t !== 'reizen' || q.g !== 'G' || q.h.filter(c => c[1] === 'J').length > 1).slice(0, ZIEL[k]); if (a.length < ZIEL[k]) console.log('zu wenig', k, a.length); return a.filter(gut) })
  fs.writeFileSync(new URL('../app/skat/fragen.js', import.meta.url), `// Gepruefte Spielsituationen, erzeugt von tools/skatfragen.mjs. Nicht von Hand aendern\nexport const FRAGEN = [\n${aus.map(q => JSON.stringify(q)).join(',\n')}\n]\n`); console.log(aus.length, 'Fragen'); process.exit()
}
// node tools/skatfragen.mjs --dazu a.json …   haengt nur weitere Aufgaben gegen Null an
if (process.argv[2] === '--dazu') {
  const F = (await import('../app/skat/fragen.js')).FRAGEN, neu = process.argv.slice(3).flatMap(f => JSON.parse(fs.readFileSync(f)).nullg).filter(gut).slice(0, ZIEL.nullg - F.filter(q => q.g === 'nullg').length)
  fs.writeFileSync(new URL('../app/skat/fragen.js', import.meta.url), `// Gepruefte Spielsituationen, erzeugt von tools/skatfragen.mjs. Nicht von Hand aendern\nexport const FRAGEN = [\n${[...F, ...neu].map(q => JSON.stringify(q)).join(',\n')}\n]\n`); console.log(neu.length, 'dazu'); process.exit()
}
// Mit --null am Ende: nur Spiele, in denen ein Gegner Null spielt
const NULL = process.argv.includes('--null')
function nullspiel(i) { for (;;) { const g = E.deal(i % 3), q = [1, 2].map(p => strength(g.hands[p], 'N')), d = q[0] > q[1] ? 1 : 2; if (q[d - 1] < -3) continue; g.declarer = d; g.bid.value = 23; g.phase = 'pick'; g.turn = d; E.takeSkat(g); E.declare(g, { k: 'N', ouvert: false }, AI.paare(g.hands[d], 'N', 0)[0].p); while (g.phase === 'play') { const p = g.turn; E.play(g, p, ruleCard(E.viewFor(g, p), 'mittel')) } return g } }
const A = new URL('../app/', import.meta.url), [sek, , datei] = process.argv.slice(2); await AI.loadNets(async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })
const ende = Date.now() + sek * 1000, T = Object.fromEntries([...Object.keys(ZIEL), 'tr'].map(k => [k, []])), je = Math.ceil(1 / 3 * 1), voll = k => T[k].length >= Math.ceil(ZIEL[k] / 3 + je)
// Eine Verteilung, die zu allem passt, was man sehen konnte
function welt(v) {
  const m = memory(v), k = v.contract.k, need = [0, 1, 2].map(p => 10 - v.trace.filter(t => t[0] === p).length)
  for (let z = 0; z < 300; z++) { const left = E.shuffle(m.out.slice()), h = [v.hand.slice(), [], []]
    for (const p of [1, 2].sort((a, b) => m.empty[b].size - m.empty[a].size)) for (let i = 0; i < left.length && h[p].length < need[p];) m.empty[p].has(m.kind(left[i])) ? i++ : h[p].push(left.splice(i, 1)[0])
    if (h[1].length < need[1] || h[2].length < need[2]) continue
    if (v.declarer) { const voll = [...h[v.declarer], ...v.trace.filter(t => t[0] === v.declarer).map(t => t[1])]; if (left.some(c => E.isTrump(c, k)) || (k === 'N' ? strength(voll, 'N') < -4 : k === 'G' ? voll.filter(c => c[1] === 'J').length < 2 || voll.filter(c => 'AT'.includes(c[1])).length < 3 : voll.filter(c => E.isTrump(c, k)).length < 5)) continue }
    return { h, skat: v.skat || left } } return null
}
function ausspielen(v, card, w) { const g = { declarer: v.declarer, contract: v.contract, bid: { value: v.bid, top: v.top }, fore: v.fore, dealer: v.dealer, hands: w.h.map(x => x.slice()), dealt: w.h, found: w.skat, skat: w.skat, trace: v.trace.slice(), trick: v.trick.slice(), pts: v.pts.slice(), tricks: v.tricks.slice(), phase: 'play', turn: 0, lead: 0 }
  g.dealt = g.hands.map((h, p) => [...h, ...v.trace.filter(t => t[0] === p).map(t => t[1])].slice(0, 10)); E.play(g, 0, card); while (g.phase === 'play') { const p = g.turn; E.play(g, p, AI.kartenWerte(E.viewFor(g, p))[0].card) }
  const won = v.contract.k === 'N' ? g.tricks[0] === 0 : g.pts[0] + E.points(w.skat) > 60; return (won === (v.declarer === 0)) ? 1 : 0 }
const quote = (v, cs, n) => { const s = cs.map(() => 0); let z = 0; for (let i = 0; i < n; i++) { const w = welt(v); if (!w) continue; z++; cs.forEach((c, j) => { s[j] += ausspielen(v, c, w) }) } return z < n * .6 ? null : s.map(x => x / z) }
for (let i = 0; Date.now() < ende; i++) {
  // Reizen und Druecken
  if (!NULL) {
  const g0 = E.deal(i % 3), h = g0.hands[0]
  if (i % 2 === 0) { const c = await AI.coach(h, g0.skat, { lead: 0 }), b = c.before[0], f = c.before.filter(x => 'CSHD'.includes(x.k)).sort((a, b) => b.win - a.win)[0]; T.tr.push([h.filter(x => E.isTrump(x, f.k)).length, +f.win.toFixed(3)])
    const a = b.win >= .78 && b.bis >= 22 && b.k !== 'N' ? 1 : b.win <= .5 ? 0 : null; if (a !== null && !voll('r' + a) && (a || h.filter(x => E.isTrump(x, f.k)).length >= 4)) { const x = a ? b : f; T['r' + a].push({ k: 2, t: 'reizen', h, g: x.k, w: Math.round(100 * x.win), a }) } }
  for (const k of ['C', 'S', 'H', 'D', 'G']) if (!voll('d' + k)) { const c = E.shuffle(E.DECK.slice()).slice(0, 12); if (strength(c, k) < (k === 'G' ? 7 : 8.5)) continue; const p = AI.paare(c, k), b = p[0]; if (b.win < .6 || b.win > .97) continue; const s = p.filter(x => b.win - x.win >= .14 && !x.p.some(y => E.isTrump(y, k))), z = s[0], y = s.find(x => x !== z && b.win - x.win >= .18 && x.p.filter(q => z.p.includes(q)).length < 2); if (!z || !y) continue
    T['d' + k].push({ k: 3, t: 'drueck', h: c, g: k, o: [b.p, z.p, y.p], w: [b, z, y].map(x => Math.round(100 * x.win)), a: 0 }) }
  }
  // Kartenspiel: ein Spiel, daraus hoechstens zwei Lagen
  const lv = [100, 70, 50][i % 3], { raw: g } = NULL ? { raw: nullspiel(i) } : await playGame({ lv, bs: 80, bd: 80, seats: [null, 'lena', 'otto'], raw: true }, i % 3), c = g.contract; if (c.ouvert) continue
  const a = AI.analyse(g).moves; let nimm = 0
  for (const m of E.shuffle(a)) { if (nimm > 1 || m.n > 5) continue
    const k = c.k === 'N' ? g.declarer ? 'nullg' : 'nulls' : c.k === 'G' ? 'grand' : g.declarer ? { ausspiel: 'ausspiel', schmieren: 'schmieren', sparen: 'sparen' }[m.area] || 'mitspiel' : 'solo'; if (voll(k)) continue
    const mein = g.declarer === 0, alle = mein && !c.hand ? [...g.dealt[0], ...g.found].filter(y => !g.skat.includes(y)) : g.dealt[0], weg = g.trace.slice(0, m.i).filter(t => !t[0]).map(t => t[1]), r = { d: g.declarer, k: c.k, h: alle.filter(y => !weg.includes(y)), t: g.trace.slice(0, m.i), f: g.fore, b: g.bid.value, ...(mein && !c.hand ? { s: g.skat } : {}), ...(c.hand ? { x: 1 } : {}) }
    const v = lage(r), q = AI.kartenWerte(v), mal = mein || c.k === 'N' ? 1 : 4, s = q.map(x => ({ c: x.card, l: (q[0].q - x.q) * mal })).filter(x => x.l >= 20); if (!s.length) continue
    const o = [q[0].card, s[0].c], d = s.find(x => x.c !== o[1] && (x.c[0] !== o[1][0] || Math.abs(E.PTS[x.c[1]] - E.PTS[o[1][1]]) > 3)); if (d) o.push(d.c)
    const grob = quote(v, o, 14); if (!grob || grob[0] - Math.max(...grob.slice(1)) < .1) continue
    const w = quote(v, o, 90); if (!w || w[0] - Math.max(...w.slice(1)) < .12 || w[0] < .25) continue
    // Nichts Besseres uebersehen: auch die uebrigen Karten kurz pruefen
    const rest = E.legal(v.hand, v.trick, c.k).filter(x => !o.includes(x)); if (rest.length) { const z = quote(v, rest, 30); if (!z || Math.max(...z) > w[0] + .12) continue }
    T[k].push({ k: { solo: 4, grand: 6, nulls: 6, nullg: 6 }[k] || 5, t: 'karte', g: k, r, o, w: w.map(x => Math.round(100 * x)), a: 0 }); nimm++ }
  if (i % 5 === 0) fs.writeFileSync(datei, JSON.stringify(T))
}
fs.writeFileSync(datei, JSON.stringify(T)); console.log(Object.entries(T).map(([k, a]) => k + ' ' + a.length).join('  '))
