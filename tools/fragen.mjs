// Erzeugt die gepruefte Fragensammlung app/poker/fragen.js. Bots spielen, der Bewerter rechnet jede Lage mehrmals; nur eindeutige bleiben.
// node tools/fragen.mjs <sekunden> <je Art> <datei.json>   sammelt;   node tools/fragen.mjs --bau a.json b.json …   schreibt app/poker/fragen.js
import fs from 'node:fs'
import * as E from '../app/poker/engine.js'
import { equity } from '../app/poker/hand.js'
import { makeBot } from '../app/poker/bot.js'
import { options, nurOptions, JUDGE, NUR } from '../app/poker/stufen.js'
import { bewerte, einordnen } from '../app/poker/lernen.js'
const ZIEL = { '2f': 14, '2c': 14, '2r': 14, '3f': 30, '3c': 30, '4c': 28, '4r': 28, '6l': 28, '6f': 16, '6c': 14, '7f': 28, '7r': 14, '7c': 14 }
if (process.argv[2] === '--bau') {
  const T = {}; for (const f of process.argv.slice(3)) for (const [k, a] of Object.entries(JSON.parse(fs.readFileSync(f)))) (T[k] ??= []).push(...a)
  const aus = Object.keys(ZIEL).flatMap(k => { const a = (T[k] || []).slice(0, ZIEL[k]); if (a.length < ZIEL[k]) console.log('zu wenig', k, a.length); return a })
  fs.writeFileSync(new URL('../app/poker/fragen.js', import.meta.url), `// Gepruefte Spielsituationen fuer die Pruefungen, erzeugt von tools/fragen.mjs. Nicht von Hand aendern\nexport const FRAGEN = [\n${aus.map(q => JSON.stringify(q)).join(',\n')}\n]\n`); console.log(aus.length, 'Fragen'); process.exit()
}
const ende = Date.now() + process.argv[2] * 1000, je = +process.argv[3], T = Object.fromEntries(Object.keys(ZIEL).map(k => [k, []])), voll = k => T[k].length >= je
const add = (k, q) => { if (!voll(k)) T[k].push(q) }
while (Date.now() < ende && Object.keys(T).some(k => !voll(k))) {
  const nur = Math.random() < .3, n = nur ? 3 + (Math.random() * 3 | 0) : 3 + (Math.random() * 3 | 0), x = [.1, .4, .8, 1.1], bots = [...Array(n)].map((_, i) => makeBot({ ...(nur ? nurOptions(x[i % 4] / 3) : options(x[i % 4])), samples: 150 })), sb = nur ? 50 : [10, 15, 25][Math.random() * 3 | 0]
  const g = E.start({ stacks: Array(n).fill(0).map(() => nur ? 400 + (Math.random() * 18 | 0) * 50 : 700 + (Math.random() * 28 | 0) * 50), button: Math.random() * n | 0, sb }), anfang = g.stacks.map((s, i) => s + g.put[i]), acts = []; let genommen = 0
  while (!g.over) { const p = g.turn, viel = g.hist.flat().filter(e => e.a === 'raise' || e.a === 'call' || e.a === 'check').length
    if (!genommen && viel <= 7 && Math.random() < (g.street ? .8 : nur || g.raises ? .6 : 0)) {
      // aus Sicht von Platz 0: alles so drehen, dass die Person unten sitzt
      const d = i => (i - p + n) % n, zu = a => a.reduce((o, v, i) => { o[d(i)] = v; return o }, []), deck = []; for (let i = 0; i < n; i++) { deck[2 * d(i)] = g.deck[2 * i]; deck[2 * d(i) + 1] = g.deck[2 * i + 1] }
      const r = { s: zu(anfang), b: d(g.button), sb, c: [...deck, ...g.deck.slice(2 * n, 2 * n + 5)], a: acts.slice() }, q = bewerte(r, { nur, mal: 2, samples: 1500 })
      if (q) { const k = einordnen(q); if (k && !voll(k[0] + k[1]) || q.roh - q.eq >= 18 && !voll('6l')) { const f = bewerte(r, { nur, mal: 4, samples: 6000 }); if (f) { const e = einordnen(f)
        if (!nur && f.st && f.raus && f.roh - f.eq >= 18 && f.eq >= 5 && !voll('6l')) { add('6l', { ...f, k: 6, t: 'lesen' }); genommen = 1 } else if (e && !voll(e[0] + e[1])) { add(e[0] + e[1], { ...f, k: +e[0], t: 'zug' }); genommen = 1 } } } } }
    const m = bots[p](g, p); acts.push(m[0] === 'fold' ? 'f' : m[0] === 'raise' && E.legal(g, p).min !== null ? Math.round(Math.max(E.legal(g, p).min, Math.min(E.legal(g, p).max, m[1]))) : 'c'); E.act(g, ...m) } for (const b of bots) b.see(g) }
fs.writeFileSync(process.argv[4], JSON.stringify(T)); console.log(Object.entries(T).map(([k, a]) => k + ':' + a.length).join(' '))
