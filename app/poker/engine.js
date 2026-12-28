// Texas Hold'em ohne Limit: eine Hand mit 2 bis 10 Plaetzen, Side Pots und Ante. Alle Einsaetze sind Gesamtbetraege der laufenden Runde
import { rate } from './hand.js'
export const STREETS = ['preflop', 'flop', 'turn', 'river']
export function deckOf(rnd = Math.random) { const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = rnd() * (i + 1) | 0;[d[i], d[j]] = [d[j], d[i]] } return d }
const nextIn = (g, p, ok) => { for (let i = 1; i <= g.n; i++) { const q = (p + i) % g.n; if (ok(q)) return q } return -1 }
export function start({ stacks, button, sb, bb = sb * 2, ante = 0, deck = deckOf() }) {
  const n = stacks.length, g = { n, stacks: stacks.slice(), sb, bb, ante, deck: deck.slice(), dealt: stacks.map(s => s > 0), folded: stacks.map(s => s <= 0), paid: Array(n).fill(0), put: Array(n).fill(0), board: [], street: 0, hist: [[], [], [], []], bet: 0, step: bb, raises: 0, acted: Array(n).fill(false), over: false, button }
  g.hole = stacks.map((s, i) => g.dealt[i] ? [g.deck[2 * i], g.deck[2 * i + 1]] : null); g.at = 2 * n
  const inn = q => g.dealt[q], alive = g.dealt.filter(Boolean).length
  if (ante) for (let p = 0; p < n; p++) if (g.dealt[p]) { const a = Math.min(ante, g.stacks[p]); g.stacks[p] -= a; g.put[p] += a }
  g.sbAt = alive === 2 ? button : nextIn(g, button, inn); g.bbAt = nextIn(g, g.sbAt, inn)
  for (const [p, x, a] of [[g.sbAt, sb, 'sb'], [g.bbAt, bb, 'bb']]) { pay(g, p, Math.min(x, g.stacks[p])); g.hist[0].push({ p, a, to: g.paid[p] }) }
  g.bet = bb; g.turn = g.bbAt; advance(g); return g
}
function pay(g, p, x) { g.stacks[p] -= x; g.paid[p] += x; g.put[p] += x }
export const pot = g => g.put.reduce((a, b) => a + b, 0)
export const live = g => g.folded.reduce((n, f) => n + !f, 0)
const canAct = (g, p) => !g.folded[p] && g.stacks[p] > 0
// Was darf der Spieler am Zug? call: Gesamtbetrag zum Mitgehen, min/max: Gesamtbetrag beim Erhoehen (null, wenn es nicht geht)
export function legal(g, p = g.turn) {
  const max = g.stacks[p] + g.paid[p], call = Math.min(g.bet, max), full = g.bet + g.step
  const open = !g.acted[p] || g.bet - g.paid[p] >= g.step // nach einem zu kleinen All-in darf nicht noch einmal erhoeht werden
  const rivals = g.stacks.some((s, q) => q !== p && canAct(g, q)), ok = max > g.bet && open && rivals
  return { check: g.paid[p] >= g.bet, call, cost: call - g.paid[p], min: ok ? Math.min(full, max) : null, max: ok ? max : null }
}
// a: 'fold' | 'call' (auch Schieben) | 'raise' mit Gesamtbetrag to
export function act(g, a, to) {
  const p = g.turn, l = legal(g, p); if (g.over) throw Error('Hand ist vorbei')
  if (a === 'raise' && l.min === null) a = 'call'
  if (a === 'fold') { g.folded[p] = true; g.hist[g.street].push({ p, a, to: 0 }) }
  else if (a === 'raise') { to = Math.round(Math.max(l.min, Math.min(l.max, to))); const up = to - g.bet; pay(g, p, to - g.paid[p]); if (up >= g.step) { g.step = up; g.acted.fill(false) } g.bet = to; g.raises++; g.hist[g.street].push({ p, a, to, allin: g.stacks[p] === 0 }) }
  else { pay(g, p, l.cost); g.hist[g.street].push({ p, a: l.cost ? 'call' : 'check', to: g.paid[p], allin: g.stacks[p] === 0 }) }
  g.acted[p] = true; advance(g); return g
}
function advance(g) {
  for (;;) {
    if (live(g) === 1) return finish(g)
    const q = nextIn(g, g.turn, x => canAct(g, x) && (!g.acted[x] || g.paid[x] < g.bet))
    const others = g.stacks.some((s, x) => x !== q && canAct(g, x))
    if (q >= 0 && (others || g.paid[q] < g.bet)) { g.turn = q; return }
    if (g.street === 3) return finish(g)
    g.street++; const k = g.street === 1 ? 3 : 1; for (let i = 0; i < k; i++) g.board.push(g.deck[g.at++])
    g.paid.fill(0); g.acted.fill(false); g.bet = 0; g.step = g.bb; g.raises = 0; g.turn = g.button
  }
}
// Toepfe: jeder Einsatzstand bildet einen eigenen Topf
export function pots(g) {
  const out = [], lv = [...new Set(g.put.filter((x, p) => x > 0 && !g.folded[p]))].sort((a, b) => a - b); let low = 0
  for (const v of lv) { let sum = 0; for (const x of g.put) sum += Math.max(0, Math.min(x, v) - low); out.push({ sum, who: g.put.map((x, p) => p).filter(p => !g.folded[p] && g.put[p] >= v) }); low = v }
  const rest = g.put.reduce((s, x) => s + Math.max(0, x - low), 0); if (rest && out.length) out.at(-1).sum += rest // Einsaetze Ausgestiegener ueber dem hoechsten Stand
  return out
}
function finish(g) {
  g.over = true; g.turn = -1; g.won = Array(g.n).fill(0); const show = live(g) > 1; g.shown = show
  const val = g.hole.map((h, p) => show && !g.folded[p] ? rate([...g.board, ...h]) : 0); g.val = val
  for (const t of pots(g)) {
    const best = Math.max(...t.who.map(p => val[p])), w = t.who.filter(p => val[p] === best), each = Math.floor(t.sum / w.length); let odd = t.sum - each * w.length
    for (let i = 1; i <= g.n; i++) { const p = (g.button + i) % g.n; if (w.includes(p)) { const x = each + (odd > 0 ? 1 : 0); if (odd > 0) odd--; g.won[p] += x; g.stacks[p] += x } } // Restchips links vom Geber
  }
}
// Turnier: bots[p](g, p) liefert [aktion, betrag]. Gibt die Plaetze zurueck (1 = Sieger)
export function tournament({ bots, stack = 1500, levels = LEVELS, per = 90, maxHands = 1e9, rnd = Math.random, onHand }) {
  const n = bots.length; let stacks = Array(n).fill(stack), button = rnd() * n | 0, rank = Array(n).fill(0), left = n, h = 0
  while (left > 1 && h < maxHands) {
    const [sb, ante] = levels[Math.min(levels.length - 1, h / per | 0)], g = start({ stacks, button, sb, ante, deck: deckOf(rnd) }), before = stacks
    while (!g.over) { const p = g.turn, [a, to] = bots[p](g, p); act(g, a, to) }
    for (const b of bots) b.see?.(g); onHand?.(g, h); stacks = g.stacks; h++
    const out = before.map((s, p) => p).filter(p => before[p] > 0 && stacks[p] === 0).sort((a, b) => before[a] - before[b]); for (const p of out) rank[p] = left--
    do button = (button + 1) % n; while (!stacks[button])
  }
  stacks.map((s, p) => [s, p]).filter(x => x[0] > 0).sort((a, b) => a[0] - b[0]).forEach(([, p]) => { rank[p] = left-- })
  return { rank, hands: h, stacks }
}
export const LEVELS = [[10, 0], [15, 0], [25, 0], [50, 0], [100, 0], [100, 25], [200, 25], [300, 50], [400, 50], [600, 75]]
