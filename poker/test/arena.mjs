// node arena.mjs <Sekunden> <Startzahl> <Held> <Gegner,Gegner,...>  -> Plaetze des Helden in Turnieren mit wechselnder Sitzordnung
import * as D from './deepbot.js'; import { makeBot } from '../../app/poker/bot.js'; import { tournament, pot } from '../../app/poker/engine.js'
const [, , sec, seed, hero, foes, json] = process.argv
let s = +seed * 7919 + 1; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const make = n => n === 'deep' ? D.deepBot('deepbot-full.bin', { rnd }) : n === 'single' ? D.deepBot('deepbot-single.bin', { rnd }) : n.startsWith('eigen') ? makeBot({ rnd, ...(n[5] === '{' ? JSON.parse(n.slice(5).replaceAll(';', ',')) : {}) }) : D[n + 'Bot']()
const F = foes.split(','), n = F.length + 1, place = Array(n).fill(0), st = { dec: 0, fold: 0, call: 0, raise: 0, vpip: 0, hands: 0, ms: 0 }, end = Date.now() + sec * 1000; let k = 0, hands = 0
while (Date.now() < end || k % n) { const at = k % n, names = F.slice(); names.splice(at, 0, hero); const bots = names.map(make), b = bots[at]
  const w = (g, p) => { const t = performance.now(), r = b(g, p); st.ms += performance.now() - t; st.dec++; st[r[0]]++; return r }; w.see = b.see && (g => b.see(g)); bots[at] = w
  const r = tournament({ bots, rnd, onHand: g => { if (g.dealt[at]) { st.hands++; if (g.hist[0].some(e => e.p === at && (e.a === 'call' || e.a === 'raise'))) st.vpip++ } } }); place[r.rank[at] - 1]++; hands += r.hands; k++ }
console.log(JSON.stringify({ hero, foes, k, place, hands, st }))
