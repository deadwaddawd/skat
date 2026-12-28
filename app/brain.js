// Verbindung zur Skat-KI: im Worker, oder notfalls direkt in der Seite.
import { fetchFile } from './fetch.js'
const wait = new Map(); let worker, direct, id = 0
export const brain = { state: 'idle', progress: 0, onchange: () => {} }
const set = (state, progress = brain.progress) => { Object.assign(brain, { state, progress }); brain.onchange() }
async function inPage() {
  worker = null; direct ??= await import('./ai.js')
  for (const [, w] of wait) w.again(); wait.clear()
}
function open() {
  if (worker || direct) return
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      if ('progress' in data) return set(brain.state, data.progress)
      const w = wait.get(data.id); wait.delete(data.id); data.err ? w?.no(Error(data.err)) : w?.yes(data.ok)
    }
    worker.onerror = e => { e.preventDefault?.(); inPage() }
  } catch (e) { inPage() }
}
export function ask(fn, ...args) {
  open()
  return new Promise((yes, no) => {
    const again = async () => { try { direct ??= await import('./ai.js'); yes(await (fn === 'load' ? direct.loadNets(fetchFile, p => set(brain.state, p)) : direct[fn](...args))) } catch (e) { no(e) } }
    if (!worker) return again()
    wait.set(++id, { yes, no, again }); worker.postMessage({ id, fn, args })
  })
}
// Legt die Modelle fuers Offline-Spielen ab, ohne sie zu rechnen: wer nur Poker spielt, braucht sie nicht im Speicher
export async function vorrat(namen) {
  if (!navigator.serviceWorker?.controller) return
  for (const n of namen) { if (brain.state !== 'idle' || document.visibilityState !== 'visible') return; const u = new URL(`models/${n}.txt`, import.meta.url); if (!await caches.match(u)) await (await fetch(u)).arrayBuffer() }
}
let loading
export function loadBrain() {
  if (brain.state === 'ready' || brain.state === 'loading') return loading
  brain.seit = performance.now(); set('loading', 0)
  return loading = ask('load').then(() => set('ready', 1), () => set('failed'))
}
