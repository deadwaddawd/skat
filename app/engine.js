// Skatregeln nach Internationaler Skatordnung, ohne Anzeige.
export const SUITS = ['C', 'S', 'H', 'D'], RANKS = ['A', 'T', 'K', 'Q', '9', '8', '7']
export const DECK = ['C', 'S', 'H', 'D'].flatMap(s => ['J', ...RANKS].map(r => s + r))
export const BASE = { D: 9, H: 10, S: 11, C: 12, G: 24 }
export const PTS = { A: 11, T: 10, K: 4, Q: 3, J: 2, 9: 0, 8: 0, 7: 0 }
export const NULL_ORDER = '789TJQKA'
export const points = cs => cs.reduce((n, c) => n + PTS[c[1]], 0)
export const BIDS = [...new Set([23, 35, 46, 59, ...[9, 10, 11, 12].flatMap(b => Array.from({ length: 17 }, (_, i) => b * (i + 2))), ...Array.from({ length: 10 }, (_, i) => 24 * (i + 2))])].filter(v => v <= 264).sort((a, b) => a - b)
export const nullValue = c => c.hand ? (c.ouvert ? 59 : 35) : c.ouvert ? 46 : 23

export function shuffle(a, rnd = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

export function deal(dealer, rnd) {
  const d = shuffle(DECK.slice(), rnd), hands = [d.slice(0, 10), d.slice(10, 20), d.slice(20, 30)]
  const fore = (dealer + 1) % 3
  return {
    dealer, fore, hands, dealt: hands.map(h => h.slice()), skat: d.slice(30), phase: 'bid',
    bid: { hear: fore, say: (dealer + 2) % 3, stage: 1, turn: 'say', i: 0, value: 0, top: [0, 0, 0], out: [false, false, false], log: [] },
    declarer: null, contract: null, trick: [], trace: [], lead: fore, turn: null, pts: [0, 0], tricks: [0, 0], last: null, result: null
  }
}
export const isTrump = (c, k) => k !== 'N' && (c[1] === 'J' || c[0] === k)
export const trumps = k => k === 'N' ? [] : ['CJ', 'SJ', 'HJ', 'DJ', ...('GR'.includes(k) ? [] : RANKS.map(r => k + r))]

// ---------- Reizen ----------
export const bidder = g => g.phase !== 'bid' ? null : g.bid.turn === 'say' ? g.bid.say : g.bid.hear
export const bidValue = g => BIDS[g.bid.i]
export function bidStep(g, yes) {
  const b = g.bid, p = bidder(g), v = BIDS[b.i]
  b.log.push([p, yes ? (b.turn === 'hear' ? 'ja' : v) : 'passe', v])
  const win = (w, l) => {
    b.out[l] = true
    if (b.stage === 1) { b.stage = 2; b.hear = w; b.say = g.dealer; b.turn = 'say' }
    else if (b.value) { g.declarer = w; g.phase = 'pick'; g.turn = w }
    else { b.stage = 3; b.hear = b.say = w; b.turn = 'say' } // Vorhand darf noch 18 sagen
  }
  if (b.stage === 3) {
    if (yes) { b.value = b.top[p] = v; g.declarer = p; g.phase = 'pick'; g.turn = p } else { b.out[p] = true; g.phase = 'passed' }
    return
  }
  if (b.turn === 'say') { if (yes) { b.top[p] = v; b.turn = 'hear' } else win(b.hear, p) }
  else if (yes) { b.top[p] = b.value = v; b.i++; b.turn = 'say' }
  else { b.value = v; b.i++; win(b.say, p) }
}

// ---------- Skat, Druecken, Ansage ----------
export function takeSkat(g) { g.hands[g.declarer].push(...g.skat); g.found = g.skat; g.skat = []; g.phase = 'discard' }
export function playHand(g) { g.phase = 'declare' }
export function declare(g, contract, drop) {
  if (g.phase === 'discard') {
    if (drop?.length !== 2) throw Error('zwei Karten druecken')
    g.hands[g.declarer] = g.hands[g.declarer].filter(c => !drop.includes(c)); g.skat = drop.slice()
    if (g.hands[g.declarer].length !== 10) throw Error('Karte nicht auf der Hand')
  }
  const c = { k: contract.k, hand: g.phase === 'declare', ouvert: !!contract.ouvert, schneider: false, schwarz: false }
  if (c.k !== 'N' && c.hand) { c.schwarz = !!contract.schwarz || c.ouvert; c.schneider = !!contract.schneider || c.schwarz } else if (c.k !== 'N') c.ouvert = false
  g.contract = c; g.phase = 'play'; g.turn = g.lead = g.fore
}
export const canNull = (g, ouvert, hand = g.phase === 'declare') => nullValue({ hand, ouvert }) >= g.bid.value

// ---------- Stammtischregeln ----------
// Ramsch: niemand spielt allein, der Skat geht an den letzten Stich
export function ramsch(g) {
  g.declarer = null; g.contract = { k: 'R', hand: true, ouvert: false, schneider: false, schwarz: false }
  g.eyes = [0, 0, 0]; g.won = [0, 0, 0]; g.phase = 'play'; g.turn = g.lead = g.fore
}
// Die meisten Augen verlieren. Ohne Stich eines Mitspielers (Jungfrau) doppelt, alle zehn Stiche (Durchmarsch) gewinnen 120
export function ramschScores(eyes, won) {
  const all = won.indexOf(10); if (all >= 0) return { scores: [0, 1, 2].map(p => p === all ? 120 : 0), march: true, virgin: false }
  const top = Math.max(...eyes), virgin = won.includes(0)
  return { scores: eyes.map(e => e === top ? -top * (virgin ? 2 : 1) : 0), march: false, virgin }
}
// Kontra sagt ein Gegenspieler, bevor er seine erste Karte legt. Darauf darf der Alleinspieler Re sagen
export const canContra = (g, p) => g.phase === 'play' && g.declarer !== null && p !== g.declarer && g.turn === p && !g.contra && !g.trace.some(t => t[0] === p)
export function contra(g, p) { if (!canContra(g, p)) throw Error('Kontra nicht erlaubt'); g.contra = 1; g.contraBy = p; g.reAsk = true }
export function re(g, yes) { if (!g.reAsk) return; g.reAsk = false; if (yes) g.contra = 2 }
export const factor = g => 2 ** (g.contra || 0) * (g.bock ? 2 : 1)
// Loest dieses Spiel eine Bockrunde aus?
export const startsBock = g => { const r = g.result, c = g.contract; return c.k !== 'R' && ((!r.over && r.eyes?.[0] === 60) || (c.k === 'G' && c.hand && r.won) || (g.contra > 0 && !r.won)) }

// Mit oder ohne wie vielen Spitzen
export function matadors(cards, k) {
  const t = trumps(k), has = cards.includes(t[0]); let n = 0
  while (n < t.length && cards.includes(t[n]) === has) n++
  return { mit: has, n }
}
// Reizwert eines normal gewonnenen Spiels
export const gameValue = (cards, k, hand = false, ouvert = false) => k === 'N' ? nullValue({ hand, ouvert }) : BASE[k] * (matadors(cards, k).n + 1 + hand)

// ---------- Spielen ----------
export function legal(hand, trick, k) {
  if (!trick.length) return hand.slice()
  const l = trick[0][1], same = isTrump(l, k) ? c => isTrump(c, k) : c => c[0] === l[0] && !isTrump(c, k), f = hand.filter(same)
  return f.length ? f : hand.slice()
}
const power = (c, k, lead) => k === 'N' ? (c[0] === lead[0] ? NULL_ORDER.indexOf(c[1]) : -1)
  : isTrump(c, k) ? 100 - trumps(k).indexOf(c) : c[0] === lead[0] ? 7 - RANKS.indexOf(c[1]) : -1
export const beats = (a, b, k, lead) => power(a, k, lead) > power(b, k, lead)
export function winner(trick, k) { return trick.reduce((w, t) => beats(t[1], w[1], k, trick[0][1]) ? t : w)[0] }

export function play(g, p, c) {
  if (g.phase !== 'play' || g.turn !== p || !legal(g.hands[p], g.trick, g.contract.k).includes(c)) throw Error('Karte nicht erlaubt: ' + c)
  g.hands[p] = g.hands[p].filter(x => x !== c); g.trick.push([p, c]); g.trace.push([p, c])
  if (g.trick.length < 3) { g.turn = (p + 1) % 3; return null }
  const w = winner(g.trick, g.contract.k), side = w === g.declarer ? 0 : 1
  if (g.contract.k === 'R') { g.eyes[w] += points(g.trick.map(t => t[1])); g.won[w]++ }
  g.pts[side] += points(g.trick.map(t => t[1])); g.tricks[side]++
  g.last = { cards: g.trick, win: w }; g.trick = []; g.turn = g.lead = w
  if (!g.hands[w].length || (g.contract.k === 'N' && side === 0)) finish(g)
  return w
}

// ---------- Abrechnung ----------
export function finish(g) {
  const c = g.contract, bid = g.bid.value
  if (c.k === 'R') {
    g.eyes[g.last.win] += points(g.skat); const s = ramschScores(g.eyes, g.won)
    g.result = { k: 'R', bid: 0, parts: [], over: false, won: false, eyes3: g.eyes, march: s.march, virgin: s.virgin, scores: s.scores.map(x => x * factor(g)), factor: factor(g) }
    g.phase = 'done'; g.turn = null; return
  }
  const r = { bid, k: c.k, parts: [], over: false }
  if (c.k === 'N') { r.won = g.tricks[0] === 0; r.value = nullValue(c); r.parts.push(['Null' + (c.hand ? ' Hand' : '') + (c.ouvert ? ' Ouvert' : ''), r.value]) }
  else {
    const all = [...g.dealt[g.declarer], ...(c.hand ? g.skat : g.found)]
    const m = matadors(all, c.k), eyes = g.pts[0] + points(g.skat); let f = m.n
    const add = t => r.parts.push([t, ++f])
    r.eyes = [eyes, 120 - eyes]
    r.parts.push([(m.mit ? 'Mit ' : 'Ohne ') + m.n, m.n]); add('Spiel')
    if (c.hand) add('Hand')
    const black = g.tricks[1] === 0 || g.tricks[0] === 0, cut = eyes >= 90 || eyes <= 30 || black
    if (cut || c.schneider) add('Schneider'); if (c.schneider) add('angesagt')
    if (black || c.schwarz) add('Schwarz'); if (c.schwarz) add('angesagt')
    if (c.ouvert) add('Ouvert')
    r.schneider = cut; r.schwarz = black; r.factor = f; r.base = BASE[c.k]; r.value = f * r.base
    r.won = c.schwarz ? g.tricks[1] === 0 : c.schneider ? eyes >= 90 : eyes >= 61
  }
  if (r.value < bid) { r.over = true; r.won = false; const b = r.base || 1; r.value = Math.ceil(bid / b) * b }
  r.mult = factor(g); r.score = (r.won ? r.value : -2 * r.value) * r.mult
  g.result = r; g.phase = 'done'; g.turn = null
}
// Punkte fuer die Liste: einfach oder nach Seeger-Fabian (drei am Tisch: je 40 fuers gewonnene Gegenspiel)
export function listPoints(r, declarer, seeger) {
  if (r.k === 'R') return r.scores.slice()
  const s = [0, 0, 0]; s[declarer] = r.score
  if (seeger) { s[declarer] += r.won ? 50 : -50; if (!r.won) for (let p = 0; p < 3; p++) if (p !== declarer) s[p] += 40 }
  return s
}

// Alles, was Spieler p wissen darf, und nichts anderes
export function viewFor(g, p) {
  const solo = p === g.declarer, c = g.contract
  return structuredClone({
    me: p, dealer: g.dealer, fore: g.fore, hand: g.hands[p], declarer: g.declarer, contract: c, trick: g.trick, trace: g.trace,
    top: g.bid.top, bid: g.bid.value, pts: g.pts, tricks: g.tricks, skat: solo && c && !c.hand ? g.skat : null,
    open: c?.ouvert && !solo ? g.hands[g.declarer] : null
  })
}
export const sortHand = (cards, k) => {
  const suits = ['C', 'H', 'S', 'D']
  if (k === 'N') return cards.slice().sort((a, b) => suits.indexOf(a[0]) - suits.indexOf(b[0]) || NULL_ORDER.indexOf(b[1]) - NULL_ORDER.indexOf(a[1]))
  const t = trumps(k || 'G'), order = suits.filter(s => s !== k)
  return cards.slice().sort((a, b) => {
    const x = t.indexOf(a), y = t.indexOf(b)
    if (x >= 0 || y >= 0) return (x < 0 ? 99 : x) - (y < 0 ? 99 : y)
    return order.indexOf(a[0]) - order.indexOf(b[0]) || RANKS.indexOf(a[1]) - RANKS.indexOf(b[1])
  })
}
