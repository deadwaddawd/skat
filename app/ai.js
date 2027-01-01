// Entscheidungen der Bots. Alle Stufen fragen die SkatZero-Netze, „Leicht“ und „Mittel“ gebremst (notes.js). Solange die Netze fehlen, gelten einfache Regeln (rule).
import { BASE, DECK, PTS, matadors, shuffle, legal, gameValue, isTrump, beats, viewFor, play } from './engine.js'
import { features } from './features.js'
import { initKernel, Net } from './net.js'
import { OUTCOMES } from './bidding-data.js'
import { ramschCard } from './ramsch.js'
import { situation, memory, ruleLimit, ruleDeclare, ruleCard, maxims, explain, areaOf, egal } from './rules-bot.js'

const nets = {}, MODES = ['C', 'S', 'H', 'D', 'G', 'N', 'NO'], TABLE = [18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 45, 46, 48, 50, 54, 55, 59, 60, 63, 66, 70, 72]
export const ready = () => Object.keys(nets).length === 9
export const FILES = ['D', 'G', 'N'].flatMap(g => [0, 1, 2].map(i => `${g}_${i}`))
function decode(buf) { // Base64-Text in Bytes
  const code = new Uint8Array(128), t = new Uint8Array(buf); [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c, i) => code[c.charCodeAt(0)] = i)
  let n = t.length; while (t[n - 1] === 61) n--
  const out = new Uint8Array(n * 3 >> 2)
  for (let i = 0, o = 0; i < n; i += 4) { const v = code[t[i]] << 18 | code[t[i + 1]] << 12 | code[t[i + 2]] << 6 | code[t[i + 3]]; out[o++] = v >> 16; out[o++] = v >> 8; out[o++] = v }
  return out.buffer
}
export { decode }
// load(name, onBytes) liefert einen ArrayBuffer
export async function loadNets(load, progress = () => {}) {
  await initKernel(await load('kernel.wasm'))
  let got = 0; const total = 22634000
  await Promise.all(FILES.map(async n => { nets[n] = new Net(decode(await load(`models/${n}.txt`, b => progress(Math.min(.99, (got += b) / total))))) }))
  progress(1)
}

// ---------- Lage fuers Netz aufbereiten: Alleinspieler ist 0, Trumpf ist Karo ----------
const swap = k => c => k === 'D' || c[1] === 'J' ? c : c[0] === 'D' ? k + c[1] : c[0] === k ? 'D' + c[1] : c
export function parseBid(v) {
  const b = { D: 0, H: 0, S: 0, C: 0, N: 0 }; let j = 0
  if ([18, 27, 45].includes(v)) { b.D = 1; if (v !== 18) j = v / 9 - 1 }
  else if ([20, 30, 40, 50].includes(v)) { b.H = 1; j = v / 10 - 1 }
  else if ([22, 33, 44, 55].includes(v)) { b.S = 1; j = v / 11 - 1 }
  else if ([24, 36, 48, 60].includes(v)) { b.C = 1; j = v / 12 - 1 }
  else if ([23, 35, 46, 59].includes(v)) b.N = 1
  return [b, j]
}
function state({ hand, seen, skat, trace = [], trick = [], self = 0, k, hand_game, open, openCards, top = [0, 0, 0], pts = [0, 0], drueck, lead = 0 }) {
  const f = 'CSHD'.includes(k) ? swap(k) : c => c, known = new Set([...hand, ...seen, ...skat])
  const bids = top.map(parseBid)
  for (const [b] of bids) if ('SHC'.includes(k)) [b.D, b[k]] = [b[k], b.D]
  const played = [[], [], []]; for (const [p, c] of trace) played[p].push(f(c))
  return {
    current_hand: hand.map(f), others_hand: DECK.filter(c => !known.has(c)).map(f), trick: trick.map(([p, c]) => [p, f(c)]), trump: k[0] === 'N' ? null : k === 'G' ? 'J' : 'D',
    skat: skat.map(f), trace: trace.map(([p, c]) => [p, f(c)]), played_cards: played, points: pts, bids: bids.map(b => b[0]), bid_jacks: bids.map(b => b[1]),
    blind_hand: !!hand_game, open_hand: !!open, soloplayer_open_cards: (openCards || []).map(f), drueck: !!drueck, pos: lead, self, f
  }
}
const netFor = (k, i) => nets[(k[0] === 'N' ? 'N' : k === 'G' ? 'G' : 'D') + '_' + i]
// Bewertung jeder erlaubten Karte aus Sicht des Spielers (Netz-Punkte, hoeher ist besser)
export function cardValues(v) {
  const rel = p => (p - v.declarer + 3) % 3, c = v.contract, self = rel(v.me), top = [0, 0, 0]
  v.top.forEach((b, p) => { if (p !== v.me) top[rel(p)] = b })
  const skat = v.skat || [], own = v.pts.slice(); if (!self) for (const x of skat) own[0] += PTS[x[1]]
  const st = state({ hand: v.hand, seen: v.trace.map(t => t[1]), skat, trace: v.trace.map(([p, x]) => [rel(p), x]), trick: v.trick.map(([p, x]) => [rel(p), x]), self, k: c.k, hand_game: c.hand, open: c.ouvert && c.k === 'N', openCards: v.open, top, pts: own })
  const f = features(st), ok = legal(v.hand, v.trick, c.k), q = netFor(c.k, self).run(f.obs, f.hist, ok.map(x => [f.at(st.f(x))]))
  return ok.map((card, i) => ({ card, q: q[i] })).sort((a, b) => b.q - a.q)
}

// ---------- Reizen ----------
const interp = (x, xs, col) => { let i = 1; while (i < xs.length - 1 && xs[i] < x) i++; const t = Math.max(0, Math.min(1, (x - xs[i - 1]) / (xs[i] - xs[i - 1]))); return col[i - 1] + t * (col[i] - col[i - 1]) }
// Was ist ein Spiel wert, wenn man bis zu diesem Gebot gehen musste?
function worth(value, cards, mode, bids) {
  const k = mode[0], hand = mode.length > 1 && mode.endsWith('H')
  if (k === 'N') { const lim = { N: 23, NO: 46, NH: 35, NOH: 59 }[mode], lose = { N: -136, NO: -182, NH: -160, NOH: -208 }[mode]; return bids.map(b => b <= lim ? value : lose) }
  const m = matadors(cards, k).n + 1 + hand, o = OUTCOMES[(k === 'G' ? 'G' : 'D') + (hand ? 'H' : '')]
  const need = n => { let s = 0; for (let i = 0; i < 6; i++) s += interp(value, o.values, o.dists.map(d => d[i])) * (i > 2 && i < 3 + n ? -130 - (k === 'G' ? 56 : 0) : o.rewards[i]); return s }
  let a, b
  return bids.map(x => x <= m * BASE[k] ? value : x <= (m + 1) * BASE[k] ? a ??= need(1) : x <= (m + 2) * BASE[k] ? b ??= need(2) : o.rewards[0])
}
// Bestes Druecken je Spiel mit 12 Karten
function bestDiscard(cards, mode, lead, top) {
  const st = state({ hand: cards, seen: [], skat: [], k: mode, open: mode === 'NO', top, drueck: true, lead }), f = features(st), at = cards.map(c => f.at(st.f(c))), pairs = [], act = []
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { pairs.push([cards[i], cards[j]]); act.push([at[i], at[j]]) }
  const q = netFor(mode, 0).run(f.obs, f.hist, act); let b = 0
  for (let i = 1; i < q.length; i++) if (q[i] > q[b]) b = i
  const loose = temp => { // schwaechere Gegner druecken auch mal das Zweitbeste
    const pool = pairs.map((p, i) => [p, q[b] - q[i]]).filter(x => x[1] <= 10 + temp), w = x => Math.exp(-x[1] / temp); let r = Math.random() * pool.reduce((n, x) => n + w(x), 0)
    return (pool.find(x => (r -= w(x)) <= 0) || pool[0])[0]
  }
  return { value: q[b], drop: pairs[b], loose, of: drop => q[pairs.findIndex(p => p.every(c => drop.includes(c)))] }
}
// Wert des Handspiels, Skat unbekannt. lead: wer kommt heraus (0 ich, 2 mein rechter, 1 mein linker Nachbar)
function handValue(cards, mode, lead, top) {
  const evalAt = trace => {
    const st = state({ hand: cards, seen: trace.map(t => t[1]), skat: [], k: mode, hand_game: true, open: mode === 'NO', top, trace, trick: trace }), f = features(st)
    return Math.max(...netFor(mode, 0).run(f.obs, f.hist, legal(cards, trace, mode[0]).map(c => [f.at(st.f(c))])))
  }
  if (!lead) return evalAt([])
  const v = DECK.filter(c => !cards.includes(c)).map(c => evalAt([[2, c]])).sort((a, b) => a - b), part = lead === 2 ? v.slice(0, 5) : v.slice(-10)
  return part.reduce((a, b) => a + b) / part.length
}
const PENALTY = { D: 15, G: 40, N: 0, NO: 0, DH: 30, GH: 60, NH: 0, NOH: 0 }
const kind = m => (['C', 'S', 'H', 'D'].includes(m[0]) ? 'D' : m[0]) + m.slice(1)
const pause = () => new Promise(r => setTimeout(r, 0))
// Mittlerer Wert je Gebot, ueber zufaellige Skats; mit penalty: andere koennten selbst gern spielen
export const memo = { on: null } // nur fuer Messungen: gleiche Blaetter nicht doppelt rechnen
export async function outlook(hand, o = {}) {
  if (!memo.on) return look(hand, o)
  const key = [...hand].sort().join('') + (o.lead || 0) + (o.penalty === false ? 'h' : ''); if (!memo.on.has(key)) memo.on.set(key, await look(hand, { ...o, samples: 24 }))
  return memo.on.get(key)
}
async function look(hand, { lead = 0, top = [0, 0, 0], samples = 24, penalty = true, alive = () => true } = {}) {
  const rest = DECK.filter(c => !hand.includes(c)), sum = TABLE.map(() => 0), run = {}
  const pairs = rest.flatMap((a, i) => rest.slice(i + 1).map(b => [a, b])); shuffle(pairs)
  const lead1 = TABLE.map(() => ({})) // welches Spiel traegt bei welchem Gebot?
  const fee = m => TABLE.map(b => penalty ? (b > 18 ? PENALTY[kind(m)] : 0) + (m === 'G' && b > 24 ? 20 : 0) : 0)
  for (let n = 0; n < samples; n++) {
    const cards = [...pairs[n], ...hand], best = TABLE.map(() => -330), whose = TABLE.map(() => null)
    for (const m of MODES) {
      const r = run[m] ??= { n: 0, s: 0 }, mean = r.s / (r.n || 1)
      if ((r.n >= 3 && mean < -100) || (r.n >= 6 && mean < -75)) continue // aussichtslos
      const { value } = bestDiscard(cards, m, lead, top); r.n++; r.s += value
      const w = worth(value, cards, m, TABLE), p = fee(m); w.forEach((x, i) => { if (x - p[i] > best[i]) { best[i] = x - p[i]; whose[i] = m[0] } })
    }
    best.forEach((x, i) => { sum[i] += x; if (whose[i]) lead1[i][whose[i]] = (lead1[i][whose[i]] || 0) + 1 })
    if (n % 2) { await pause(); if (!alive()) return null }
  }
  const pick = sum.map(x => x / samples), hands = {}
  for (const m of MODES) {
    const r = run[m]; if (r.n && r.s / r.n < -90) continue
    const v = handValue(hand, m, lead, top), p = fee(m + 'H'), acc = TABLE.map(() => 0)
    const few = pairs.slice(0, 60); for (const s of few) worth(v, [...s, ...hand], m + 'H', TABLE).forEach((x, i) => acc[i] += (x - p[i]) / few.length)
    hands[m] = { value: v, by: acc }
  }
  const game = lead1.map(o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || null)
  return { pick, hands, game, modes: Object.fromEntries(MODES.map(m => [m, run[m].n ? run[m].s / run[m].n : null])) }
}
const at = bid => { const i = TABLE.findIndex(b => b >= Math.max(18, bid)); return i < 0 ? TABLE.length - 1 : i }
// Hoechstes Gebot. mut: Lena > 0, Otto < 0
export async function limit(hand, { lead, level, rule = level, mut = 0, skill = 1, alive }) {
  if (level === 'leicht' || level === 'mittel' || !ready()) return ruleLimit(hand, rule === 'leicht' ? rule : 'mittel', rule === level ? mut / 24 : 0)
  if (level === 'schwer') mut *= .4
  const o = await outlook(hand, { lead, samples: skill < .5 ? 12 : 24, alive }); if (!o) return 0
  const thr = -5 - mut + (Math.random() - .5) * 24 * (1 - skill); let best = 0
  TABLE.forEach((b, i) => { const v = Math.max(o.pick[i], ...Object.values(o.hands).map(h => h.by[i])); if (v > thr + 10 || (v > thr && b < 27)) best = b })
  return best
}
// Reizhilfe: wie weit traegt das Blatt mit Skat, wie weit nur aus der Hand, und mit welchem Spiel
export async function advice(hand, { lead, alive }) {
  if (!ready()) { const l = ruleLimit(hand, 'mittel', 0); return { skat: l ? { bis: l, k: null } : null, hand: null } }
  const o = await outlook(hand, { lead, samples: 24, alive }); if (!o) return null
  const good = (v, b) => v > 5 || (v > -5 && b < 27); let skat = null, aus = null
  TABLE.forEach((b, i) => {
    if (good(o.pick[i], b)) skat = { bis: b, k: o.game[i] }
    const h = Object.entries(o.hands).sort((x, y) => y[1].by[i] - x[1].by[i])[0]
    if (h && good(h[1].by[i], b)) aus = { bis: b, k: h[0][0], ouvert: h[0] === 'NO' }
  })
  return { skat, hand: aus && aus.bis > (skat?.bis || 0) ? aus : null }
}
// Reizberatung nach dem Spiel: Gewinnchance je Spiel, vor dem Skat (ueber moegliche Skats gemittelt) und mit dem echten Skat
function chance(value, mode) {
  if (mode === 'N' || mode === 'NO') { const [lose, win] = mode === 'N' ? [-136, 73] : [-182, 96]; return Math.max(0, Math.min(1, (value - lose) / (win - lose))) }
  const o = OUTCOMES[mode === 'G' ? 'G' : 'D']; return [3, 4, 5].reduce((n, i) => n + interp(value, o.values, o.dists.map(d => d[i])), 0)
}
export async function coach(hand, found, { lead = 0 } = {}) {
  const rest = DECK.filter(c => !hand.includes(c)), pairs = shuffle(rest.flatMap((a, i) => rest.slice(i + 1).map(b => [a, b]))).slice(0, 24), top = [0, 0, 0], full = [...hand, ...found]
  const rows = [], after = []
  for (const m of MODES) {
    const k = m[0], ouvert = m === 'NO', sum = TABLE.map(() => 0); let win = 0
    for (const p of pairs) { const cards = [...p, ...hand], v = bestDiscard(cards, m, lead, top).value; win += chance(v, m); worth(v, cards, m, TABLE).forEach((x, i) => { sum[i] += x }) }
    let bis = null; TABLE.forEach((b, i) => { if (sum[i] / pairs.length > 0) bis = b })
    rows.push({ k, ouvert, win: win / pairs.length, bis, worth: sum[0] / pairs.length })
    const d = bestDiscard(full, m, lead, top); after.push({ k, ouvert, win: chance(d.value, m), drop: d.drop, bis: gameValue(full, k, false, ouvert), worth: worth(d.value, full, m, [18])[0] })
    await pause()
  }
  const by = (a, b) => b.worth - a.worth; return { before: rows.sort(by), after: after.sort(by)[0] }
}
// Skat aufnehmen oder Hand spielen?
export async function chooseHand(hand, { lead, level, bid, top, mut = 0, alive, force }) {
  if (level === 'leicht' || level === 'mittel' || !ready()) return null
  const o = await outlook(hand, { lead, top, samples: 24, penalty: false, alive }); if (!o) return null
  const i = at(bid), b = Object.entries(o.hands).sort((x, y) => y[1].by[i] - x[1].by[i])[0]
  if (force) return b ? { k: b[0][0], ouvert: b[0] === 'NO' } : { k: 'G', ouvert: false }
  return b && b[1].by[i] > o.pick[i] + 10 - mut * .2 && b[1].by[i] > 5 ? { k: b[0][0], ouvert: b[0] === 'NO' } : null
}
export async function chooseGame(cards, { lead, level, bid, top, temp = 0 }) {
  if (level === 'leicht' || level === 'mittel' || !ready()) return ruleDeclare(cards, bid)
  let best = null
  for (const m of MODES) {
    if (m[0] === 'N' && bid > (m === 'N' ? 23 : 46)) continue
    const d = bestDiscard(cards, m, lead, top), w = worth(d.value, cards, m, [bid])[0]
    if (!best || w > best.w) best = { w, k: m[0], ouvert: m === 'NO', drop: level === 'auto' && temp > 6 ? d.loose(Math.min(28, temp * .35)) : d.drop }
    await pause()
  }
  return best
}

// ---------- Kontra und Re ----------
// Schwellen aus test/kontra.mjs: ab hier gewinnt der Alleinspieler hoechstens jedes zweite Mal, beim Re mindestens neun von zehn
export function wantContra(v, { level, rule = level, mut = 0 }) {
  if (rule === 'leicht') return false
  if (level === 'mittel' || !ready()) return v.contract.k !== 'N' && v.hand.filter(c => isTrump(c, v.contract.k)).length >= (v.contract.k === 'G' ? 2 : 4) && v.hand.filter(c => c[1] === 'A').length >= 2
  return cardValues(v)[0].q > (v.contract.k === 'N' ? 18 : 11) - mut * .15
}
export function wantRe(v, { level, rule = level, mut = 0 }) {
  if (rule === 'leicht') return false
  if (level === 'mittel' || !ready()) return v.hand.filter(c => isTrump(c, v.contract.k)).length >= 7
  return cardValues(v)[0].q > 65 - mut * .5
}

// ---------- Karte ----------
// Die Merksaetze gehen vor, solange sie nach Ansicht der Skat-KI nicht klar schaden (Netz-Punkte, im Gegenspiel geviertelt)
const limitAt = temp => 24 + Math.min(16, temp * .3) + Math.max(0, temp - 80) * .3 // so viel darf ein einzelner Zug hoechstens kosten
const TRUST = { schmieren: 5, 'nichts verschenken': 5, 'Stich holen': 3, 'Ass ausspielen': 2, nachspielen: 2 }
// Dumm und fuer jeden am Tisch zu sehen: beim Null ohne Not den Stich nehmen
function fatal(v, m) {
  const s = situation(v); if (v.contract.k !== 'N' || !s.solo || !s.pos || !s.ok.some(c => !beats(c, s.top, 'N', s.lead))) return []
  return s.ok.filter(c => beats(c, s.top, 'N', s.lead) && (s.pos === 2 || m.master(c)))
}
// Oder Zehn und Ass in einen verlorenen Stich werfen, obwohl eine billige Karte da ist
function gift(v) {
  const s = situation(v); if (v.contract.k === 'N' || !s.pos || s.cur === s.mate || !s.ok.some(c => PTS[c[1]] <= 4)) return []
  return s.ok.filter(c => PTS[c[1]] >= 10 && !beats(c, s.top, s.k, s.lead))
}
// Eigenheiten am Tisch, nur bei etwa gleich guten Karten: Otto zieht gern Trumpf, Lena spielt gern hoch aus, Mia geht sparsam mit Augen um
const HABIT = { otto: (c, k) => isTrump(c, k) ? 4 : 0, lena: (c, k) => !isTrump(c, k) && 'AT'.includes(c[1]) ? 4 : 0, mia: c => PTS[c[1]] < 4 ? 2 : 0 }
export function chooseCard(v, { level, rule = level, temp = 0, maxim = true, skill = 1, id }) {
  if (v.contract.k === 'R') return { card: ramschCard(v, rule === 'leicht' ? 4 : rule === 'mittel' ? 14 : Math.round(6 + 44 * skill)) }
  if (level === 'leicht' || level === 'mittel' || !ready()) return { card: ruleCard(v, rule === 'leicht' ? rule : 'mittel') }
  let q = cardValues(v); const bad = fatal(v, memory(v)); if (bad.length) q = q.filter(x => !bad.includes(x.card))
  const mx = maxim ? maxims(v) : null; let why = null
  if (mx) { const fit = q.filter(x => mx.cards.includes(x.card)); if (fit.length && q[0].q - fit[0].q <= TRUST[mx.name]) { q = fit; why = mx.name } }
  // Automatisch: je niedriger das Niveau, desto oefter eine schwaechere Karte. Nie beim Schmieren, nie ein Zug, der wie ein Defekt aussieht
  if (level === 'auto' && temp > 0 && q[1] && why !== 'schmieren' && why !== 'nichts verschenken') {
    const unit = v.me === v.declarer || v.contract.k === 'N' ? 1 : 4, dear = gift(v), habit = !v.trick.length && HABIT[id] || (() => 0)
    const pool = q.map(x => ({ card: x.card, loss: (q[0].q - x.q) * unit })).filter(x => x.loss <= Math.min(limitAt(temp), 5 + temp * 3) && !(x.loss > 3 && dear.includes(x.card))).map(x => ({ card: x.card, loss: Math.max(0, x.loss - habit(x.card, v.contract.k)) }))
    let r = Math.random() * pool.reduce((n, x) => n + Math.exp(-x.loss / temp), 0)
    for (const x of pool) if ((r -= Math.exp(-x.loss / temp)) <= 0) return { card: x.card, why }
  }
  return { card: q[0].card, why }
}
export const fits = (v, card) => !!maxims(v)?.cards.includes(card)
// Wie viel hat die Karte des Menschen gekostet? Nur aus dem, was er wissen konnte; klar ist ein Fehler erst ab der Schwelle
export function rate(v, card) {
  const q = cardValues(v); if (q.length < 2) return null
  const loss = (q[0].q - q.find(x => x.card === card).q) * (v.me === v.declarer || v.contract.k === 'N' ? 1 : 4)
  return { loss, clear: loss > 20 && !fits(v, card), best: q[0].card }
}

// ---------- Spielanalyse: das fertige Spiel nachspielen und jede Karte des Menschen bewerten ----------
export function analyse(g) {
  const r = structuredClone(g), c = g.contract, d = g.declarer, moves = []
  let drop = null
  if (d === 0 && !c.hand) {
    const cards = [...g.dealt[0], ...g.found], lead = (g.fore + 3) % 3, top = [0, g.bid.top[1], g.bid.top[2]], bid = g.bid.value
    const mode = k => k === 'N' && c.ouvert ? 'NO' : k, mine = bestDiscard(cards, mode(c.k), lead, top), own = worth(mine.of(g.skat), cards, mode(c.k), [bid])[0]
    let best = { w: worth(mine.value, cards, mode(c.k), [bid])[0], k: c.k, ouvert: c.ouvert, drop: mine.drop }
    for (const m of MODES) { if (m[0] === 'N' && bid > (m === 'N' ? 23 : 46)) continue; const x = bestDiscard(cards, m, lead, top), w = worth(x.value, cards, m, [bid])[0]; if (w > best.w + 15) best = { w, k: m[0], ouvert: m === 'NO', drop: x.drop } }
    drop = { loss: best.w - own, k: best.k, ouvert: best.ouvert, drop: best.drop, mine: g.skat }
  }
  r.hands = g.dealt.map((h, p) => p === d && !c.hand ? [...h, ...g.found].filter(x => !g.skat.includes(x)) : h.slice())
  Object.assign(r, { trace: [], trick: [], pts: [0, 0], tricks: [0, 0], last: null, result: null, phase: 'play', turn: g.fore, lead: g.fore })
  for (const [i, [p, card]] of g.trace.entries()) {
    if (p === 0) {
      const v = viewFor(r, 0), q = cardValues(v)
      if (q.length > 1) {
        const x = q.find(y => y.card === card), loss = card !== q[0].card && egal(v, q[0].card, card) ? 0 : (q[0].q - x.q) * (d === 0 || c.k === 'N' ? 1 : 4)
        moves.push({ i, n: r.tricks[0] + r.tricks[1] + 1, card, best: q[0].card, loss, fit: fits(v, card), area: areaOf(v), trick: v.trick, why: loss > 0 ? explain(v, q[0].card, card) : '', alt: q.slice(1).filter(y => y !== x).map(y => [y.card, Math.round((q[0].q - y.q) * (d === 0 || c.k === 'N' ? 1 : 4))]) })
      }
    }
    play(r, p, card)
  }
  return { drop, moves }
}
// Fuer den Tipp am Tisch und die Fragensammlung
export const kartenWerte = v => cardValues(v)
export function paare(cards, mode, lead = 0) { const d = bestDiscard(cards, mode, lead, [0, 0, 0]), o = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const p = [cards[i], cards[j]]; o.push({ p, win: chance(d.of(p), mode) }) } return o.sort((a, b) => b.win - a.win) }
