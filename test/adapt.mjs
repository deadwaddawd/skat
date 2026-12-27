// Zeitraffer: ein Mensch mit fester Spielweise gegen Lena und Otto auf Automatisch. node test/adapt.mjs <temp|zufall> <sekunden>
import fs from 'node:fs'; import * as E from '../app/engine.js'; import * as AI from '../app/ai.js'; import { freshNotes, takeNotes, niveau, opponent, partner } from '../app/notes.js'; import { FIG } from '../app/talk.js'
const A = new URL('../app/', import.meta.url), rd = async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
await AI.loadNets(rd); const who = process.argv[2], T = process.argv[3] * 1000, t0 = Date.now(), at = [], R = { frueh: { s: [0, 0], d: [0, 0] }, spaet: { s: [0, 0], d: [0, 0] } }, solo = [0, 0, 0]; let i = 0, runs = 0, n
const ids = [null, 'lena', 'otto']
while (Date.now() - t0 < T) { n = freshNotes(); runs++ // jeder Lauf ist ein neuer Spieler mit 40 Spielen
 while (n.games < 40 && Date.now() - t0 < T) {
  const g = E.deal(i++ % 3), b = { ...n.bot }, ld = p => (g.fore - p + 3) % 3, L = [await AI.limit(g.hands[0], { level: 'mittel' })]
  for (const p of [1, 2]) L[p] = await AI.limit(g.hands[p], { ...opponent(b.def, false, FIG[ids[p]].mut), lead: ld(p) })
  while (g.phase === 'bid') E.bidStep(g, E.bidValue(g) <= L[E.bidder(g)]); if (g.phase === 'passed') continue
  const D = g.declarer; solo[D]++; const o = p => p ? { ...opponent(D && D !== p ? partner(b.def) : b[D ? 'def' : 'solo'], p === D, FIG[ids[p]].mut), id: ids[p] } : { level: 'auto', temp: +who || 0 }
  E.takeSkat(g); const d = await AI.chooseGame(g.hands[D], { ...o(D), level: D ? 'auto' : 'schwer', bid: g.bid.value, lead: ld(D), top: [0, 0, 0] }); E.declare(g, d, d.drop)
  while (g.phase === 'play') { const p = g.turn, v = E.viewFor(g, p), ok = E.legal(v.hand, v.trick, v.contract.k); E.play(g, p, !p && who === 'zufall' ? ok[Math.floor(Math.random() * ok.length)] : AI.chooseCard(v, o(p)).card) }
  takeNotes(n, AI.analyse(g), g); const x = R[n.games <= 12 ? 'frueh' : 'spaet'][D ? 'd' : 's']; x[0]++; x[1] += g.result.won === !D
  if ([5, 10, 20, 40].includes(n.games)) (at[n.games] ??= []).push([niveau(n), n.bot.solo, n.bot.def])
 } }
const avg = (a, j) => Math.round(a.reduce((s, x) => s + x[j], 0) / a.length), pc = x => `${Math.round(x[1] / x[0] * 100)}% von ${x[0]}`
console.log(who.padEnd(6), runs, 'Spieler | Niveau, Gegner allein/gegen:', Object.keys(at).map(k => `${k}: ${[0, 1, 2].map(j => avg(at[k], j)).join('/')}`).join('  '), '\n       allein gewonnen frueh', pc(R.frueh.s), 'spaet', pc(R.spaet.s), '| Gegenspiel frueh', pc(R.frueh.d), 'spaet', pc(R.spaet.d), '| Alleinspiele Du/Lena/Otto', solo.join('/'))
