// Viele Testspiele gleichzeitig: mehrere Hintergrund-Prozesse, jeder mit eigener Skat-KI
import { encode } from './sim.js'
export const run = { state: 'idle', done: 0, left: 0, workers: 0 }
let pool = [], end = null
const call = (w, fn, ...args) => new Promise((yes, no) => { w.onmessage = ({ data }) => { if ('progress' in data) return; data.err ? no(Error(data.err)) : yes(data.ok) }; w.onerror = () => no(Error('Hintergrundprozess')); w.postMessage({ id: 1, fn, args }) })
export const stopRun = () => { end = 0 }
export async function startRun(o, secs, onchange, max = 400) {
  if (run.state !== 'idle') return null
  const games = []; let passed = 0, seat = 0, last = null; Object.assign(run, { state: 'load', done: 0, left: secs }); end = Infinity; onchange()
  const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 3) - 1))
  try {
    // Nacheinander laden: reicht der Speicher nicht fuer alle, laeuft es mit weniger weiter
    for (let i = 0; i < n && end; i++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); try { await call(w, 'load'); pool.push(w) } catch (e) { last = e; w.terminate(); break } }
    if (!pool.length) throw last || Error('abgebrochen')
    const t0 = Date.now(); if (end) end = t0 + secs * 1000; Object.assign(run, { state: 'run', workers: pool.length }); onchange()
    const tick = setInterval(() => { run.left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); onchange() }, 500)
    try {
      await Promise.all(pool.map(async w => { while (Date.now() < end && games.length < max) { const r = await call(w, 'playGame', o, seat++ % 3); games.push(r.g); passed += r.passed; run.done = games.length } }).map(p => p.catch(e => { last = e })))
    } finally { clearInterval(tick) }
    if (!games.length) { if (last) throw last; return null }
    return encode({ ...o, passed: Math.min(9999, passed), secs: Math.min(9999, (Date.now() - t0) / 1000) }, games)
  } finally { pool.forEach(w => w.terminate()); pool = []; run.state = 'idle'; onchange() }
}
