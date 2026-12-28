// Misst Kennzahlen fuer viele Einstellungen mit denselben Karten. node test/ziele.mjs messen <sekunden> <startzahl> <datei> <niveau:allein/gegen oder niveau:leicht|mittel|schwer[/zweiter]> ...   |   lauf <sekunden> <startzahl> <datei> <niveau> ...   |   node test/ziele.mjs zeigen <dateien>
// Ziele: 12er-Partien 40-45 %, Alleinspiele 75-85 %, Gegenspiele 25-35 %, selbst Alleinspieler 28-35 %
import fs from 'node:fs'; import * as E from '../app/engine.js'
const [mode, ...a] = process.argv.slice(2), mul = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
if (mode === 'messen' || mode === 'lauf') {
  const AI = await import('../app/ai.js'), { playGame } = await import('../app/sim.js'), { bold } = await import('../app/notes.js'), A = new URL('../app/', import.meta.url); await AI.loadNets(async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })
  const t0 = Date.now(), R = {}, conf = a.slice(3)
  const wild = lv => ({ 10: .3, 20: .15, 30: .06 })[lv] || 0, /* geeicht: das Notizbuch schaetzt diese Spieler auf etwa 10, 20, 30 */ me = lv => ({ lv, wild: wild(lv), seats: [null, 'lena', 'otto'], mut: -bold(lv) })
  // lauf: neue Spieler mit fester Spielweise, die Gegner passen sich an wie in der App
  if (mode === 'lauf') { const { freshNotes, takeNotes, niveau } = await import('../app/notes.js'), LEN = 60
    for (let r = 0; Date.now() - t0 < a[0] * 1000; r++) { const N = conf.map(freshNotes)
      for (let i = 0; i < LEN; i++) { AI.memo.on = new Map(); for (const [j, c] of conf.entries()) { const n = N[j], b = { ...n.bot }, { g, raw } = await playGame({ ...me(+c), bs: b.solo, bd: b.def, raw: true }, i % 3, mul(+a[1] * 100000 + r * 1000 + i)); takeNotes(n, AI.analyse(raw), raw); (R[c] ??= []).push([g.declarer, +g.won, g.score, i, niveau(n), b.solo, b.def]) } } } }
  else for (let i = 0; Date.now() - t0 < a[0] * 1000; i++) { AI.memo.on = new Map(); for (const c of conf) { const [lv, x] = c.split(':'), y = x.split('/'), fest = isNaN(y[0]) ? { stufe: [null, y[0], y[1] || y[0]] } : { bs: +y[0], bd: +y[1] }, { g } = await playGame({ ...me(+lv), ...fest }, i % 3, mul(+a[1] * 100000 + i)); (R[c] ??= []).push([g.declarer, +g.won, g.score]) } }
  fs.writeFileSync(a[2], JSON.stringify(R))
} else {
  const R = {}; for (const f of a) for (const [c, l] of Object.entries(JSON.parse(fs.readFileSync(f)))) (R[c] ??= []).push(...l)
  for (const [c, l] of Object.entries(R)) if (l[0].length > 3) { delete R[c]; R[c + ' Sp.1-12'] = l.filter(x => x[3] < 12); R[c + ' ab 13'] = l.filter(x => x[3] >= 12) }
  const pc = (x, n) => (n ? Math.round(x / n * 100) + '%' : '-').padStart(4)
  console.log('Niveau:Gegner   Spiele | allein  gewonnen | Gegenspiel gew. | Punkte Du/Lena/Otto | 12er 36er | Seeger 12er | Lena gew. Otto gew.')
  for (const [c, l] of Object.entries(R)) { const n = l.length, me = l.filter(x => !x[0]), df = l.filter(x => x[0]), P = s => l.map(([d, w, v]) => E.listPoints({ score: v, won: !!w }, d, s)), win = (p, len) => { let w = 0; for (let k = 0; k < 20000; k++) { const t = [0, 0, 0]; for (let j = 0; j < len; j++) { const r = p[Math.random() * n | 0]; t[0] += r[0]; t[1] += r[1]; t[2] += r[2] } w += t[0] > t[1] && t[0] > t[2] } return pc(w, 20000) }, p = P(false), s = P(true), by = q => { const x = l.filter(y => y[0] === q); return `${pc(x.length, n)} ${pc(x.filter(y => y[1]).length, x.length)}` }
    console.log(c.padEnd(14), String(n).padStart(6), ' |', pc(me.length, n), '  ', pc(me.filter(x => x[1]).length, me.length), '   |  ', pc(df.filter(x => !x[1]).length, df.length), '±' + (100 * Math.sqrt(.21 / df.length)).toFixed(0), '     |', [0, 1, 2].map(q => (p.reduce((m, r) => m + r[q], 0) / n).toFixed(1).padStart(5)).join(' '), '  |', win(p, 12), win(p, 36), '|', win(s, 12), '   |', by(1), '|', by(2), l[0].length > 3 ? '| geschaetzt/Gegner ' + [4, 5, 6].map(q => (l.reduce((m, x) => m + x[q], 0) / n).toFixed(0)).join('/') : '') }
}
