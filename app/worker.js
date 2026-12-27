// Fuehrt ai.js im Hintergrund aus, damit die Anzeige fluessig bleibt.
import * as AI from './ai.js'
import { playGame } from './sim.js'
import { fetchFile } from './fetch.js'
const extra = { load: () => AI.loadNets(fetchFile, p => postMessage({ progress: p })), playGame }
onmessage = async ({ data: { id, fn, args } }) => {
  try { postMessage({ id, ok: await (extra[fn] || AI[fn])(...args) }) } catch (e) { postMessage({ id, err: String(e) }) }
}
