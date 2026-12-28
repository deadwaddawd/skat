// Eigener Poker-Bot. Er sieht nur, was ein Mitspieler sieht: eigene Karten, Tisch, Einsaetze. Er fuehrt ueber jeden Gegner Buch,
// schaetzt daraus dessen moegliche Haende und rechnet fuer jede Einsatzhoehe den erwarteten Gewinn aus (Idee: G5, MIT; eigener Code).
import { rate, equity } from './hand.js'
import { legal, pot, live } from './engine.js'
const A = [], B = [], ID = new Int16Array(2704); for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) { ID[a * 52 + b] = ID[b * 52 + a] = A.length; A.push(a); B.push(b) }
const M = A.length, seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const ranks = v => { const o = [...v.keys()].sort((x, y) => v[x] - v[y]), q = new Float32Array(M); for (let i = 0; i < M;) { let j = i; while (j < M && v[o[j]] === v[o[i]]) j++; for (let k = i; k < j; k++) q[o[k]] = (i + j) / 2 / M; i = j } return { q, o } }
let PRE; const pre = () => { if (PRE) return PRE; const rnd = seeded(7), memo = {}, v = new Float64Array(M); for (let i = 0; i < M; i++) { const a = A[i] >> 2, b = B[i] >> 2, k = a * 26 + b * 2 + ((A[i] & 3) === (B[i] & 3)); v[i] = memo[k] ??= equity([A[i], B[i]], [], 3, { samples: 3000, rnd }) } return PRE = ranks(v) }
const seen = new WeakMap(), strength = (g, st) => { let c = seen.get(g); if (!c) seen.set(g, c = [pre()]); if (!c[st]) { const b = g.board.slice(0, st + 2), h = [...b, 0, 0], v = new Int32Array(M), L = b.length; for (let i = 0; i < M; i++) if (!b.includes(A[i]) && !b.includes(B[i])) { h[L] = A[i]; h[L + 1] = B[i]; v[i] = rate(h, L + 2) } c[st] = ranks(v) } return c[st] }
export const DEFAULT = { samples: 300, blur: .06, bluff: .06, real: [.8, .88, .94, 1], pos: .06, cold: .015, prior: 12, keep: .55, firm: .85, trap: .5, stake: .3 }
// Grundannahme je Lage: [Anteil Erhoehen, Anteil Mitgehen]. 0 = vor dem Flop, offen; 1 = vor dem Flop, erhoeht; 2 = danach, kein Einsatz; 3 = danach, Einsatz liegt
const BASE = [[.2, .15], [.07, .17], [.38, .62], [.1, .42]]
const lage = (st, raised) => st ? (raised ? 3 : 2) : raised ? 1 : 0
export function makeBot(opt = {}) {
  const P = { ...DEFAULT, ...opt }, rnd = P.rnd ?? Math.random, book = []
  const page = q => book[q] ??= BASE.map(([r, c]) => [r * P.prior, c * P.prior, P.prior]), freq = (q, k) => { const [r, c, n] = page(q)[k]; return [r / n, c / n] }
  const S = (q, f) => 1 / (1 + Math.exp(-(q - (1 - f)) / P.blur)) // Wahrscheinlichkeit, dass die Hand zum besten Anteil f gehoert
  const walk = (g, fn) => g.hist.forEach((H, st) => { let raised = false; for (const e of H) { if (e.a === 'sb' || e.a === 'bb') continue; fn(e, st, lage(st, raised), H); if (e.a === 'raise') raised = true } })
  const bot = (g, me) => {
    const l = legal(g, me), st = g.street, now = strength(g, st), mine = g.hole[me], T0 = pot(g), foes = []
    for (let q = 0; q < g.n; q++) if (q !== me && !g.folded[q]) foes.push({ q, w: new Float32Array(M).fill(1), acted: false })
    walk(g, (e, s, k) => { const f = foes.find(x => x.q === e.p); if (!f) return; const [r, c] = freq(e.p, k), z = strength(g, s).q; if (s === st) { f.acted = true; if (e.a === 'raise') f.raised = true }
      for (let i = 0; i < M; i++) { const up = S(z[i], r); f.w[i] *= e.a === 'raise' ? up * (1 - P.bluff) + P.bluff * r + .005 : k === 2 ? 1 - P.trap * up : S(z[i], Math.min(1, r + c)) * (1 - P.trap * up) + .01 } })
    for (const f of foes) { let s = 0; f.cum = new Float64Array(M); f.up = new Float32Array(M); for (const i of now.o) { const w = A[i] === mine[0] || A[i] === mine[1] || B[i] === mine[0] || B[i] === mine[1] || g.board.includes(A[i]) || g.board.includes(B[i]) ? 0 : f.w[i]; f.up[i] = s + w / 2; f.cum[i] = 0; s += w; f.w[i] = w }
      let t = 0; for (let i = 0; i < M; i++) { t += f.w[i]; f.cum[i] = t; f.up[i] /= s } f.sum = t; const [r, c] = freq(f.q, st ? 3 : 1); f.stay = Math.min(.995, r + c); f.max = g.stacks[f.q] + g.paid[f.q]; f.paid = g.paid[f.q] }
    // Moeglichkeiten: mitgehen/schieben und mehrere Einsatzhoehen
    const opts = [{ a: 'call', to: Math.min(g.bet, g.stacks[me] + g.paid[me]) }]
    if (l.min !== null) { const base = T0 + l.cost, sizes = st ? [.4, .7, 1.1].map(x => g.bet + x * base) : g.raises ? [g.bet * 2.6, g.bet * 3.4] : [2.3, 3].map(x => (x + g.hist[0].filter(e => e.a === 'call').length) * g.bb), top = l.max
      for (let to of sizes) { to = Math.max(l.min, Math.round(to / 5) * 5); if (to < top * .6) opts.push({ a: 'raise', to }) } if (top < 25 * g.bb || top < 2.5 * base) opts.push({ a: 'raise', to: top }) }
    for (const o of opts) { o.ev = 0; const more = o.to - g.bet, big = st ? more / (T0 + l.cost + more) / .4 : Math.max(.6, (o.to / Math.max(3 * g.bb, g.bet)) ** .45); o.stay = foes.map(f => f.acted || o.a === 'raise' || g.bet > f.paid ? (more <= 0 ? (f.acted && f.paid >= g.bet ? 1 : 1 - (1 - f.stay ** Math.max(.6, big)) * (f.paid >= g.bet ? 0 : 1)) : Math.max(f.stay ** big, f.raised ? Math.max(.35, P.firm - .12 * big) : 0, f.acted && f.paid > g.bb ? P.keep * f.stay ** (big / 3) : 0)) : 1) }
    const need = 5 - g.board.length, h = [...g.board, 0, 0, 0, 0, 0, 0, 0].slice(0, 7), used = new Uint8Array(52), pick = foes.map(() => 0), val = foes.map(() => 0)
    const late = foes.every(f => (f.q - g.button + g.n - 1) % g.n < (me - g.button + g.n - 1) % g.n), R = P.real[st] + (late ? P.pos : -P.pos / 2)
    let done = 0
    for (let s = 0; s < P.samples; s++) {
      used.fill(0); for (const c of g.board) used[c] = 1; used[mine[0]] = used[mine[1]] = 1; let ok = true
      for (let j = 0; j < foes.length && ok; j++) { const f = foes[j]; for (let t = 0; ; t++) { if (t > 12) { ok = false; break } const x = rnd() * f.sum; let lo = 0, hi = M - 1; while (lo < hi) { const m = lo + hi >> 1; if (f.cum[m] > x) hi = m; else lo = m + 1 } if (used[A[lo]] || used[B[lo]]) continue; used[A[lo]] = used[B[lo]] = 1; pick[j] = lo; break } }
      if (!ok) continue; done++
      for (let i = 0; i < need; i++) { let c; do c = rnd() * 52 | 0; while (used[c]); used[c] = 1; h[g.board.length + i] = c }
      h[5] = mine[0]; h[6] = mine[1]; const my = rate(h, 7); for (let j = 0; j < foes.length; j++) { h[5] = A[pick[j]]; h[6] = B[pick[j]]; val[j] = rate(h, 7) }
      const u = rnd()
      for (const o of opts) { let more = 0, best = 0, same = 1, n = 0, top = 0
        for (let j = 0; j < foes.length; j++) { const f = foes[j]; if (f.max > f.paid && f.up[pick[j]] + (u - .5) * .15 < 1 - o.stay[j]) continue; n++; more += Math.max(0, Math.min(o.to, f.max) - f.paid); top = Math.max(top, Math.min(o.to, f.max)); if (val[j] > my) best = 1; else if (val[j] === my) same++ }
        const cost = Math.max(0, Math.min(o.to, Math.max(top, g.paid[me])) - g.paid[me])
        if (!n) o.ev += T0; else { const allin = o.to >= g.stacks[me] + g.paid[me], r = allin ? 1 : R; o.ev += (best ? 0 : r * (T0 + more + cost) / same) - cost } }
    }
    if (!done) return l.check ? ['call'] : ['fold']
    let win = l.check ? { a: 'call', ev: -Infinity } : { a: 'fold', ev: 0 }; const stack = g.stacks[me] + g.paid[me]
    for (const o of opts) { o.ev /= done; const put = (o.to - g.paid[me]) / stack; o.ev -= P.stake * put * put * stack; if (o.a === 'raise') o.ev -= P.cold * T0; o.ev += (rnd() - .5) * (P.noise ?? .06) * T0; if (o.ev > win.ev) win = o }
    bot.last = { opts, win }; return [win.a, win.to]
  }
  bot.see = g => walk(g, (e, st, k) => { const z = page(e.p)[k]; for (let i = 0; i < 3; i++) z[i] *= .995; z[2]++; if (e.a === 'raise') z[0]++; else if (e.a !== 'fold') z[1]++ })
  bot.book = book; return bot
}
