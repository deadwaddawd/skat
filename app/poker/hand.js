// Karten sind Zahlen 0..51: Rang*4+Farbe, Rang 0 = Zwei, 12 = Ass. Bewertet 5 bis 7 Karten, groesser ist besser.
export const R = '23456789TJQKA', S = 'cdhs'
export const card = t => R.indexOf(t[0]) * 4 + S.indexOf(t[1]), name = c => R[c >> 2] + S[c & 3]
const N = 8192, POP = new Uint8Array(N), STR = new Uint8Array(N), HI = new Uint8Array(N), TOP5 = new Uint16Array(N)
for (let m = 1; m < N; m++) {
  POP[m] = POP[m >> 1] + (m & 1); HI[m] = 31 - Math.clz32(m)
  for (let h = 12; h >= 3; h--) { const w = h === 3 ? 0b1000000001111 : 31 << (h - 4); if ((m & w) === w) { STR[m] = h; break } }
  let x = m; while (POP[x] > 5 || (x > m)) x &= x - 1; TOP5[m] = x
}
const top = (m, n) => { let x = m; while (POP[x] > n) x &= x - 1; return x }
export function rate(c, n = c.length) {
  let a = 0, b = 0, d = 0, e = 0
  for (let i = 0; i < n; i++) { const x = c[i], r = 1 << (x >> 2); switch (x & 3) { case 0: a |= r; break; case 1: b |= r; break; case 2: d |= r; break; default: e |= r } }
  const f = POP[a] > 4 ? a : POP[b] > 4 ? b : POP[d] > 4 ? d : POP[e] > 4 ? e : 0, all = a | b | d | e
  if (f && STR[f]) return 8 << 20 | STR[f]
  const four = a & b & d & e; if (four) return 7 << 20 | HI[four] << 13 | 1 << HI[all & ~(1 << HI[four])]
  const three = (a & b & (d | e)) | (d & e & (a | b)), two = (a & b) | (a & d) | (a & e) | (b & d) | (b & e) | (d & e)
  if (three) { const t = HI[three], p = two & ~(1 << t); if (p) return 6 << 20 | t << 4 | HI[p]; if (f) return 5 << 20 | TOP5[f]; if (STR[all]) return 4 << 20 | STR[all]; return 3 << 20 | t << 13 | top(all & ~(1 << t), 2) }
  if (f) return 5 << 20 | TOP5[f]
  if (STR[all]) return 4 << 20 | STR[all]
  if (two) { const p = HI[two], q = two & ~(1 << p); if (q) { const s = HI[q]; return 2 << 20 | (p << 4 | s) << 4 | HI[all & ~(1 << p) & ~(1 << s)] } return 1 << 20 | p << 13 | top(all & ~(1 << p), 3) }
  return TOP5[all]
}
export const KIND = ['hohe Karte', 'ein Paar', 'zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush']
export const kind = v => v >> 20
// Gewinnanteil gegen n-1 zufaellige Haende. show: Zahl der Tischkarten beim Vergleich (3 = schon am Flop)
export function equity(hole, board, n, { samples = 400, show = 5, rnd = Math.random } = {}) {
  if (board.length > show) show = board.length
  const used = new Uint8Array(52); for (const c of hole) used[c] = 1; for (const c of board) used[c] = 1
  const deck = []; for (let c = 0; c < 52; c++) if (!used[c]) deck.push(c)
  const k = show - board.length, need = k + 2 * (n - 1), L = board.length + k, h = new Array(L + 2), o = new Array(L + 2); let sum = 0
  for (let i = 0; i < board.length; i++) h[i] = o[i] = board[i]
  for (let s = 0; s < samples; s++) {
    for (let i = 0; i < need; i++) { const j = i + (rnd() * (deck.length - i) | 0), t = deck[i]; deck[i] = deck[j]; deck[j] = t }
    for (let i = 0; i < k; i++) h[board.length + i] = o[board.length + i] = deck[i]
    h[L] = hole[0]; h[L + 1] = hole[1]; const me = rate(h, L + 2); let same = 1, lost = false
    for (let p = 0; p < n - 1; p++) { o[L] = deck[k + 2 * p]; o[L + 1] = deck[k + 2 * p + 1]; const v = rate(o, L + 2); if (v > me) { lost = true; break } if (v === me) same++ }
    if (!lost) sum += 1 / same
  }
  return sum / samples
}
