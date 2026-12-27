// Rechnet die SkatZero-Netze: ein LSTM ueber die gespielten Karten, danach sechs Schichten.
// Ohne WebAssembly-SIMD laeuft dieselbe Rechnung in einfachem JavaScript.
const PAGE = 65536
let mem, f32, top = 1 << 18, addcols, fast = false
const slow = (x, nIn, W, y, nOut) => {
  x >>= 2; W >>= 2; y >>= 2
  for (let j = 0; j < nIn; j++) {
    const v = f32[x + j]; if (v === 0) continue
    const c = W + j * nOut; for (let i = 0; i < nOut; i++) f32[y + i] += v * f32[c + i]
  }
}
export async function initKernel(bytes) {
  mem = new WebAssembly.Memory({ initial: 16 })
  f32 = new Float32Array(mem.buffer); addcols = slow
  try { addcols = (await WebAssembly.instantiate(bytes, { env: { memory: mem } })).instance.exports.addcols; fast = true } catch (e) { /* dann eben langsam */ }
  return fast
}
function alloc(n) {
  const p = top; top += (n * 4 + 15) & ~15
  const need = Math.ceil(top / PAGE) - mem.buffer.byteLength / PAGE
  if (need > 0) { mem.grow(need); f32 = new Float32Array(mem.buffer) }
  return p
}
const H = 128, HID = 512
let io
export class Net {
  constructor(buf) {
    io ??= { x: alloc(1024), h: alloc(H), g: alloc(HID), base: alloc(HID), a: alloc(HID), b: alloc(HID), act: alloc(32) }
    this.nIn = new Int32Array(buf, 0, 1)[0]
    let o = 4
    const floats = n => { const r = new Float32Array(buf, o, n); o += n * 4; return r }
    const put = a => { const p = alloc(a.length); f32.set(a, p >> 2); return p }
    this.lw = put(floats(105 * HID)); this.lr = put(floats(H * HID)); this.lb = floats(HID)
    const dims = [this.nIn, HID, HID, HID, HID, HID, 1]
    this.layers = dims.slice(0, 6).map((n, l) => ({ n, out: dims[l + 1], s: floats(n), b: floats(dims[l + 1]) }))
    for (const L of this.layers) {
      const q = new Int8Array(buf, o, L.n * L.out); o += L.n * L.out
      L.w = alloc(L.n * L.out)
      for (let j = 0, k = L.w >> 2, z = 0; j < L.n; j++) for (let i = 0; i < L.out; i++) f32[k++] = q[z++] * L.s[j]
    }
  }
  lstm(hist) {
    const h = io.h >> 2, g = io.g >> 2, x = io.x >> 2, c = new Float32Array(H)
    f32.fill(0, h, h + H)
    for (let t = 0; t < 10; t++) {
      f32.set(this.lb, g)
      f32.set(hist.subarray(t * 105, t * 105 + 105), x)
      addcols(io.x, 105, this.lw, io.g, HID); addcols(io.h, H, this.lr, io.g, HID)
      for (let i = 0; i < H; i++) { // Reihenfolge der Tore: Eingang, Ausgang, Vergessen, Zelle
        const s = v => 1 / (1 + Math.exp(-v))
        c[i] = s(f32[g + 2 * H + i]) * c[i] + s(f32[g + i]) * Math.tanh(f32[g + 3 * H + i])
        f32[h + i] = s(f32[g + H + i]) * Math.tanh(c[i])
      }
    }
  }
  // obs, hist: Merkmale der Lage; actions: je Karte (oder Kartenpaar) die Liste der gesetzten Felder 0..31
  run(obs, hist, actions) {
    this.lstm(hist)
    const x = io.x >> 2, base = io.base >> 2, n0 = this.nIn
    f32.copyWithin(x, io.h >> 2, (io.h >> 2) + H); f32.set(obs, x + H); f32.fill(0, x + n0 - 32, x + n0)
    f32.set(this.layers[0].b, base); addcols(io.x, n0, this.layers[0].w, io.base, HID)
    const relu = p => { for (let i = p >> 2, e = i + HID; i < e; i++) if (f32[i] < 0) f32[i] = 0 }
    return actions.map(fields => {
      let p = io.a, q = io.b
      f32.copyWithin(p >> 2, base, base + HID)
      f32.fill(0, io.act >> 2, (io.act >> 2) + 32); for (const i of fields) f32[(io.act >> 2) + i] = 1
      addcols(io.act, 32, this.layers[0].w + (n0 - 32) * HID * 4, p, HID); relu(p)
      for (let l = 1; l < 5; l++) { f32.set(this.layers[l].b, q >> 2); addcols(p, HID, this.layers[l].w, q, HID); relu(q);[p, q] = [q, p] }
      let v = this.layers[5].b[0]; const w = this.layers[5].w >> 2, z = p >> 2
      for (let i = 0; i < HID; i++) v += f32[z + i] * f32[w + i]
      return v
    })
  }
}
