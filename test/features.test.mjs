// Vergleicht Merkmale und Bewertungen mit dem Python-Original. Aufruf: node test/features.test.mjs ref.json
import fs from 'node:fs'
import { features } from '../app/features.js'
import { decode } from '../app/ai.js'
import { initKernel, Net } from '../app/net.js'
const A = new URL('../app/', import.meta.url), rd = f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
console.log('SIMD', await initKernel(rd('kernel.wasm')))
const nets = {}; for (const g of 'DGN') for (const i of [0, 1, 2]) nets[g + '_' + i] = new Net(decode(rd(`models/${g}_${i}.txt`)))
const ref = JSON.parse(fs.readFileSync(process.argv[2])); let bad = 0, n = 0, same = 0, multi = 0, regret = 0, ms = 0; const err = []
for (const r of ref) {
  const f = features(r.st), s = a => a.join('')
  if (s(f.obs) !== r.obs || s(f.hist) !== r.hist) { if (!bad++) { console.log('ANDERS', r.g, r.i, JSON.stringify(r.st)); } continue }
  const t = performance.now(), v = nets[r.g + '_' + r.i].run(f.obs, f.hist, r.st.actions.map(a => [].concat(a).map(f.at))); ms += performance.now() - t
  v.forEach((x, k) => err.push(Math.abs(x - r.v[k]))); n += v.length
  if (v.length > 1) { multi++; const m = v.indexOf(Math.max(...v)), best = Math.max(...r.v); same += r.v[m] >= best - .01; regret += best - r.v[m] }
}
err.sort((a, b) => a - b)
console.log({ lagen: ref.length, falsch: bad, gleicheWahl: (same / multi * 100).toFixed(2) + ' %', verlustProZug: (regret / multi).toFixed(4), abwMedian: err[err.length >> 1].toFixed(3), abw99: err[err.length * .99 | 0].toFixed(3), msJeAktion: (ms / n).toFixed(3) })
if (bad) process.exit(1)
