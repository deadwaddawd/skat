// Uebersetzt eine Spiellage in die Eingaben der SkatZero-Netze.
// Nachbau von skatzero/env/feature_transformations.py (MIT), Vergleich mit dem Original in test/features.test.mjs
export const RANKS = '789QKTAJ'
const SUITS = ['D', 'H', 'S', 'C'], JACKS = { C: 0, S: 1, H: 2, D: 3 }
export const allCards = SUITS.flatMap(s => [...RANKS].map(r => s + r))

// Farben werden nach Laenge sortiert, Trumpf (immer Karo) steht vorn
export function encoding(st) {
  const nul = st.trump === null, v = {}
  for (const s of SUITS) {
    const cnt = a => a.filter(c => c[0] === s && (nul || c[1] !== 'J')).length
    v[s] = cnt(st.current_hand) * 100 - cnt(st.others_hand) * 10 + (nul ? -st.current_hand.includes(s + '7') : +st.current_hand.includes(s + 'A'))
  }
  if (st.trump === 'D') v.D = 10000
  const enc = {}
  SUITS.slice().sort((a, b) => v[b] - v[a]).forEach((s, i) => enc[s] = i)
  const jack = nul ? enc : JACKS
  return { enc, at: c => (c[1] === 'J' ? jack : enc)[c[0]] * 8 + RANKS.indexOf(c[1]), jack }
}
function missing(id, trace, trump, E) {
  const m = new Float32Array(32); let base, own
  trace.forEach(([p, c], i) => {
    const t = i + 1
    if (p === id) own = c
    if (t % 3 === 1) base = c
    if (!(t % 3 === 0 || (t % 3 === 2 && trace.length === t))) return
    if (!own) return
    const tr = c => c[1] === 'J' || c[0] === trump
    if (own[0] === base[0] || (trump !== null && tr(own) && tr(base))) return
    const row = s => m.fill(1, E.enc[s] * 8, E.enc[s] * 8 + 7)
    if (trump !== null && tr(base)) { if (trump !== 'J') row(trump); for (let r = 0; r < 4; r++) m[r * 8 + 7] = 1 }
    else { row(base[0]); if (trump === null) m[E.jack[base[0]] * 8 + 7] = 1 }
  })
  return m
}
export function features(st) {
  const E = encoding(st), nul = st.trump === null, solo = st.self === 0, out = []
  const cards = a => { const m = new Float32Array(32); for (const c of a) if (c) m[E.at(c)] = 1; return m }
  const hot = (n, max) => { const m = new Float32Array(max + 1); m[Math.min(n, max)] = 1; return m }
  const flag = b => [b ? 1 : 0]
  const bid = b => { const m = new Float32Array(5); for (const s of SUITS) if (b[s]) m[E.enc[s]] = 1; if (b.N) m[4] = 1; return m }
  const last = id => { for (let i = st.trace.length; i--;) if (st.trace[i][0] === id) return [st.trace[i][1]]; return [] }
  const add = (...a) => out.push(...a)
  const pos = [0, 0, 0]; if (st.drueck) pos[st.pos] = 1
  add(cards(st.current_hand), cards(st.others_hand), cards(st.trick[0] ? [st.trick[0][1]] : []), cards(st.trick[1] ? [st.trick[1][1]] : []))
  if (solo) {
    add(cards(!st.blind_hand && st.skat.length === 2 ? st.skat : []))
    for (const i of [1, 2]) add(missing(i, st.trace, st.trump, E), cards(st.played_cards[i]))
    if (!nul) add(hot(st.points[0], 120), hot(st.points[1], 120), flag(st.drueck), pos)
    add(bid(st.bids[1]), bid(st.bids[2]), hot(st.bid_jacks[1], 4), hot(st.bid_jacks[2], 4), flag(st.blind_hand))
    if (nul) add(flag(st.open_hand), flag(st.drueck), pos)
  } else {
    const mate = 3 - st.self
    add(missing(0, st.trace, st.trump, E), cards(st.played_cards[0]), missing(mate, st.trace, st.trump, E), cards(st.played_cards[mate]), cards(last(0)), cards(last(mate)))
    if (nul) add(cards(st.open_hand ? st.soloplayer_open_cards : []))
    else add(hot(st.points[1], 120), hot(st.points[0], 120))
    add(bid(st.bids[mate]), hot(st.bid_jacks[mate], 4), flag(st.blind_hand))
    if (nul) add(flag(st.open_hand))
  }
  const obs = new Float32Array(out.reduce((n, a) => n + a.length, 0)); let o = 0
  for (const a of out) { obs.set(a, o); o += a.length }
  // Verlauf: 30 Karten zu je 35 Feldern, rechts aufgefuellt bis zum vollen Stich
  const seq = st.trace.map(t => [t[0], t[1]])
  if (seq.length % 3 === 1) seq.push([st.self, ''], [(st.self + 1) % 3, ''])
  if (seq.length % 3 === 2) seq.push([st.self, ''])
  const hist = new Float32Array(1050), start = 30 - seq.length
  seq.forEach(([p, c], i) => { const k = (start + i) * 35; hist[k + p] = 1; if (c) hist[k + 3 + E.at(c)] = 1 })
  return { obs, hist, at: E.at }
}
