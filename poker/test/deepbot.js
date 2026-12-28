// Nachbau von DeepBot (github.com/tamlhp/deepbot-poker, Cyril Schreven, Apache-2.0) samt seiner Uebungsgegner. Nur zum Messen, nicht Teil des Spiels.
// Rechenweg und Eigenheiten (auch der Fehler bei den Runden-Bloecken) sind bewusst gleich geblieben.
import fs from 'node:fs'
import { equity, rate, kind } from '../hand.js'
import { legal, pot, live } from '../engine.js'
const sig = x => 1 / (1 + Math.exp(-x)), last = (g, p) => g.paid[p], INI = 1500
const read = f => { const b = fs.readFileSync(new URL(f, import.meta.url)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
function parse(w, full) { // Reihenfolge: alphabetisch nach den Schichtnamen in PyTorch
  let i = 0; const take = n => w.subarray(i, i += n), lstm = (n, h) => { const bh = take(4 * h), bi = take(4 * h), wh = take(4 * h * h), wi = take(4 * h * n); return { n, h, bh, bi, wh, wi } }, ten = f => [...Array(10)].map(f)
  const N = { gen: ten(() => lstm(12, 10)) }; if (full) { N.game = ten(() => lstm(4, 5)); N.round = ten(() => lstm(4, 5)) }
  N.gc = ten(() => take(10)); N.gh = ten(() => take(10)); const lin = (n, m) => ({ n, m, b: take(m), w: take(n * m) })
  N.l1 = lin(full ? 200 : 100, 50); N.l2 = lin(50, 10); N.l3 = lin(10, 1); if (full) { N.oc = ten(() => take(5)); N.oh = ten(() => take(5)); take(100) }
  if (i !== w.length) throw Error('Netz passt nicht: ' + i + ' von ' + w.length); return N
}
function step(L, x, s) { // PyTorch: Tore i, f, g, o
  const { n, h } = L, z = new Float64Array(4 * h); for (let r = 0; r < 4 * h; r++) { let v = L.bi[r] + L.bh[r]; for (let k = 0; k < n; k++) v += L.wi[r * n + k] * x[k]; for (let k = 0; k < h; k++) v += L.wh[r * h + k] * s.h[k]; z[r] = v }
  const H = new Float64Array(h), C = new Float64Array(h); for (let k = 0; k < h; k++) { C[k] = sig(z[h + k]) * s.c[k] + sig(z[k]) * Math.tanh(z[2 * h + k]); H[k] = sig(z[3 * h + k]) * Math.tanh(C[k]) }
  return { h: H, c: C }
}
const dense = (L, x) => { const y = new Float64Array(L.m); for (let r = 0; r < L.m; r++) { let v = L.b[r]; for (let k = 0; k < L.n; k++) v += L.w[r * L.n + k] * x[k]; y[r] = Math.tanh(v) } return y }
const raise = (l, to) => l.min === null ? ['call'] : ['raise', Math.max(l.min, Math.min(l.max, to))], fold = l => l.check ? ['call'] : ['fold']
function decide(y, g, p, full) {
  const l = legal(g, p), min = l.min ?? Infinity, twice = g.raises >= 2, BB = g.bb; y = y * INI + last(g, p)
  if (full) return y > .75 * INI ? raise(l, Infinity) : y > min && !twice ? raise(l, BB * Math.round(y / BB)) : y > l.call ? ['call'] : fold(l)
  return y < l.call ? fold(l) : y < min || (twice && y < 2 / 3 * INI) ? ['call'] : y > 2 / 3 * INI ? raise(l, Infinity) : raise(l, BB * Math.round(y / BB))
}
export function deepBot(file = 'deepbot-full.bin', { samples = 400, rnd, trace } = {}) {
  const w = typeof file === 'string' ? read(file) : file, full = w.length > 20000, N = parse(w, full); let st = null, hand = null
  return (g, p) => {
    if (hand !== g) { hand = g; st = { gen: N.gen.map((_, i) => ({ h: N.gh[i], c: N.gc[i] })), opp: full ? [...Array(g.n)].map(() => N.game.map((_, i) => ({ h: N.oh[i], c: N.oc[i] }))) : null } }
    const n = live(g), l = legal(g, p), x = new Float64Array(12), k = full ? n : 1, sbp = g.sbAt; x[g.street] = 1; x[4] = (n - 1) / 6
    const after = (sbp - 1 - p + 12) % 6; let gone = 0; for (let d = 0; d < after; d++) { const q = (sbp - 1 - d + 12) % 6; if (g.folded[q] || g.stacks[q] === 0) gone++ }
    x[5] = ((sbp - 1 - gone - p + 18) % 6) / 6; x[6] = k * equity(g.hole[p], g.board, n, { samples, rnd }); x[7] = g.street <= 1 ? k * equity(g.hole[p], g.board, n, { samples, show: 3, rnd }) : 0
    x[8] = g.stacks[p] / INI; x[9] = (g.bet - last(g, p)) / INI; x[10] = pot(g) / INI; x[11] = g.bb / INI
    const out = []; N.gen.forEach((L, i) => { st.gen[i] = step(L, x, st.gen[i]); out.push(...st.gen[i].h) })
    if (full) { const avg = new Float64Array(100); let m = 0, H = g.hist[g.street]
      for (let q = 0; q < g.n; q++) if (q !== p) { const y = [0, 0, 0, 0]
        for (let j = H.length - 1; j >= 0 && H[j].p !== p; j--) if (H[j].p === q) { const e = H[j]; let before = 0; const mine = H.slice(0, j).filter(z => z.p === q && z.a !== 'fold'); if (e.a === 'fold') mine.pop(); for (const z of mine) before = Math.max(before, z.to); if (e.a !== 'sb' && e.a !== 'bb') y[0] = (e.to - before) / INI; if (e.a === 'raise') y[1] = 1; else if (e.a === 'call' || e.a === 'check') y[2] = 1; else if (e.a === 'fold') y[3] = 1; break }
        const o = []; N.game.forEach((L, i) => { st.opp[q][i] = step(L, y, st.opp[q][i]); o.push(...st.opp[q][i].h) }); const e9 = o.slice(45); for (let i = 0; i < 10; i++) o.push(...e9)
        if (!g.folded[q]) { m++; for (let i = 0; i < 100; i++) avg[i] += o[i] } }
      for (const v of avg) out.push(v / (m || 1)) }
    const y = dense(N.l3, dense(N.l2, dense(N.l1, out)))[0]; trace?.(x, y); return decide(y, g, p, full)
  }
}
export const callBot = () => () => ['call']
export const conservativeBot = () => (g, p) => { const [a, b] = g.hole[p].map(c => c >> 2).sort((x, y) => y - x); return a >= 11 && b >= 9 ? ['call'] : ['fold'] }
export const maniacBot = () => (g, p) => { const l = legal(g, p); return raise(l, g.bet + (g.raises ? 2 : 1) * pot(g)) }
export const equityBot = () => (g, p) => { const n = live(g), e = equity(g.hole[p], g.board, n) * n, l = legal(g, p); return e > 1.6 ? raise(l, g.bet + 2 * pot(g)) : e > 1.4 ? raise(l, g.bet + pot(g)) : e > 1.2 ? raise(l, 0) : e > 1 ? ['call'] : fold(l) }
export const candidBot = () => (g, p) => decide(equity(g.hole[p], g.board, live(g)) ** 7, g, p, false)
// Der „Ruler“: feste Tabellen eines einfachen Strategiebuchs
export const pstratBot = () => (g, p) => {
  const l = legal(g, p), [A, B] = g.hole[p].slice().sort((x, y) => y - x), a = (A >> 2) + 2, b = (B >> 2) + 2, suit = (A & 3) === (B & 3), was = g.raises > 0, V = t => '??23456789TJQKA'.indexOf(t)
  const grp = q => { const r = (q - g.sbAt + g.n) % 6; return r <= 1 ? 'blinds' : r >= 4 ? 'late' : 'middle' }, pos = grp(p), pr = (x, y) => a === b && a <= V(x) && a >= V(y), un = (hi, lo, s) => (!s || suit) && [...hi].some((h, i) => a === V(h) && b >= V(lo[i]) && b < a)
  const calls = g.hist[g.street].filter(e => e.a === 'call' || e.a === 'check').length, bbs = g.stacks[p] / g.bb; let s = 'fold'
  if (bbs > 12) {
    if (!g.street) { if (pr('A', 'Q') || un('A', 'K')) s = 'rr'; else if (pr('J', 'J')) s = pos === 'middle' ? 'rf' : 'rr'; else if (pr('T', '8') || un('A', 'Q')) s = 'rf'; else if ((pr('7', '7') || un('AK', 'TJ')) && pos !== 'middle') s = 'rf'
      if (s === 'rr') return raise(l, was ? 3 * g.bet : (3 + calls) * g.bb); if (s === 'rf' && !was) return raise(l, (3 + calls) * g.bb); return fold(l) }
    const v = rate([...g.board, ...g.hole[p]]), K = kind(v), br = g.board.map(c => (c >> 2) + 2); let go = K >= 3
    if (K === 2) { const q = [v >> 8 & 15, v >> 4 & 15].map(x => x + 2); go = q.includes(a) && q.includes(b) && a >= q[0] }
    if (K === 1) { const q = (v >> 13 & 15) + 2; go = (a === q || b === q) && br.every(x => x <= q) }
    if (!go && g.street < 3) { const all = [...g.hole[p], ...g.board]; if (suit && all.filter(c => (c & 3) === (A & 3)).length >= 4) go = true; else { const set = [...new Set(all.map(c => (c >> 2) + 2))].filter(x => x < 14), two = set.filter(x => set.includes(x - 1) && set.includes(x + 1)); go = two.some(x => two.includes(x + 1)) } }
    if (!go) return fold(l); return raise(l, !was ? 2 / 3 * pot(g) : g.raises === 1 ? 3 * g.bet + pot(g) : Infinity)
  }
  if (!was) { if (pos === 'middle') s = bbs > 9 ? un('A', 'Q') || un('A', 'T', 1) || pr('A', '6') : bbs > 5 ? un('AKQJ', 'TTTT') || un('AKQJT9', '248778', 1) || pr('A', '2') : un('AKQJ', '28TT') || un('AKQJT9876', '246766655', 1) || pr('A', '2'); else s = un('AKQJT', '24999') || un('AKQJT9876', '222766655', 1) || pr('A', '2') }
  else { const q = g.hist[g.street].findLast(e => e.a === 'raise').p, r = grp(q), z = g.stacks[q] / g.bb, mid = z <= 12 && z > 6
    s = r === 'middle' ? pr('A', '7') || (mid ? un('A', 'Q') : un('A', 'J')) : r === 'late' ? pr('A', '5') || (mid ? un('AK', 'TQ') || un('AK', '7Q', 1) : un('AKQ', '5TJ')) : pr('A', '2') || (mid ? un('AK', '8Q') || un('AK', '2Q', 1) : un('AKQJ', '2TJT')) }
  return s ? (s === 'fold' ? fold(l) : raise(l, Infinity)) : fold(l)
}
