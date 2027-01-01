// Selbst geschriebene Bots fuer „Leicht“ und „Mittel“ und die Merksaetze fuers Gegenspiel.
import { SUITS, PTS, NULL_ORDER, DECK, isTrump, trumps, legal, beats, winner, points, gameValue, BASE } from './engine.js'

const by = (a, f) => a.slice().sort((x, y) => f(x) - f(y))
const eyes = c => PTS[c[1]]
const nullRank = c => NULL_ORDER.indexOf(c[1])

// ---------- Blatt einschaetzen ----------
export function strength(hand, k) {
  const has = c => hand.includes(c)
  if (k === 'N') { // Wie sicher bleibt man unter allem drunter? 0 ist perfekt, je kleiner desto schlechter
    let risk = 0
    for (const s of SUITS) {
      const own = hand.filter(c => c[0] === s).map(nullRank).sort((a, b) => a - b)
      own.forEach((r, i) => { const below = r - i; if (below > i + (i ? 1 : 0)) risk += (below - i) * (own.length < 3 && i === own.length - 1 ? .6 : 1) })
    }
    return -risk
  }
  const j = ['CJ', 'SJ', 'HJ', 'DJ'].filter(has).length
  let v = k === 'G' ? j * 1.1 + (has('CJ') ? .4 : 0) + (has('SJ') ? .2 : 0) : j * 1.3 + (has('CJ') ? .4 : 0) + (has('SJ') ? .2 : 0)
  if (k !== 'G') { const t = hand.filter(c => c[0] === k && c[1] !== 'J'); v += t.length + (has(k + 'A') ? .5 : 0) + (has(k + 'T') ? .3 : 0) }
  for (const s of SUITS) if (s !== k) {
    const own = hand.filter(c => c[0] === s && c[1] !== 'J'), n = own.length
    if (has(s + 'A')) v += k === 'G' ? 1.4 : n > 4 ? .6 : 1
    if (has(s + 'T')) v += has(s + 'A') ? (k === 'G' ? 1 : .6) : n > 1 ? .3 : -.2
    if (k === 'G' && has(s + 'A') && has(s + 'T') && n > 3) v += (n - 3) * .8
    if (!n && k !== 'G') v += .6
  }
  return v
}
const NEED = { leicht: { suit: 8, grand: 7.6, nul: -.6 }, mittel: { suit: 7.2, grand: 7.1, nul: -1.4 } }

// Hoechstes Gebot, das der Bot mitgeht (0 = passt sofort)
export function ruleLimit(hand, level, mut = 0) {
  const n = NEED[level]; let best = 0
  for (const k of SUITS) if (strength(hand, k) >= n.suit - mut) best = Math.max(best, gameValue(hand, k))
  if (strength(hand, 'G') >= n.grand - mut) best = Math.max(best, gameValue(hand, 'G'))
  if (strength(hand, 'N') >= n.nul - mut) best = Math.max(best, 23)
  return best
}
// Skat druecken und Spiel waehlen
export function ruleDeclare(cards, bid) {
  let best = null
  for (const k of [...SUITS, 'G', 'N']) {
    const val = gameValue(cards, k); if (k === 'N' && bid > 23) continue
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const drop = [cards[i], cards[j]], rest = cards.filter(c => !drop.includes(c))
      let v = strength(rest, k)
      if (k === 'N') v = v < -5 ? v - 5 : 4 + v
      else {
        if (drop.some(c => isTrump(c, k))) v -= 3
        if (drop.some(c => c[1] === 'A')) v -= .8
        v += points(drop) * .045 - (k === 'G' ? 6.4 : 8)
        if (val < bid) v -= 8 * Math.ceil((bid - val) / BASE[k])
        v += k === 'G' ? .35 : BASE[k] * .01
      }
      if (!best || v > best.v) best = { v, k, drop }
    }
  }
  return { k: best.k, drop: best.drop, ouvert: false }
}

// ---------- Was man aus dem Verlauf weiss ----------
export function memory(v) {
  const k = v.contract.k, seen = new Set([...v.trace.map(t => t[1]), ...v.hand, ...(v.skat || [])]), out = DECK.filter(c => !seen.has(c))
  const kind = c => isTrump(c, k) ? 'T' : c[0], empty = [new Set(), new Set(), new Set()]
  for (let i = 0; i < v.trace.length; i += 3) { const l = v.trace[i][1]; for (const [p, c] of v.trace.slice(i + 1, i + 3)) if (kind(c) !== kind(l)) empty[p].add(kind(l)) }
  return { out, kind, empty, master: c => !out.some(o => kind(o) === kind(c) && beats(o, c, k, c)) }
}
export function situation(v) {
  const k = v.contract.k, solo = v.me === v.declarer, mate = solo ? null : 3 - v.me - v.declarer
  const cur = v.trick.length ? winner(v.trick, k) : null, lead = v.trick[0]?.[1], top = cur === null ? null : v.trick.find(t => t[0] === cur)[1]
  const pos = v.trick.length, declTo = !solo && !v.trick.some(t => t[0] === v.declarer) // Alleinspieler kommt noch
  return { k, solo, mate, cur, lead, top, pos, declTo, ok: legal(v.hand, v.trick, k) }
}

// Welche Karten passen zu den Merksaetzen? null = keine Vorgabe
export function maxims(v) {
  const s = situation(v), m = memory(v), { k, ok } = s
  if (s.solo || k === 'N' || ok.length < 2) return null
  const cheap = a => { const lo = Math.min(...a.map(eyes)); return a.filter(c => eyes(c) <= lo + 1) }
  if (s.pos) {
    const safe = s.cur === s.mate && (!s.declTo || (m.master(s.top) && (isTrump(s.top, k) || !m.empty[v.declarer].has(s.top[0]) && m.out.filter(c => m.kind(c) === m.kind(s.top)).length > 2)))
    if (safe) { const fat = ok.filter(c => !isTrump(c, k) && eyes(c) >= 10); if (fat.length) return { name: 'schmieren', cards: fat }; const some = ok.filter(c => !isTrump(c, k) && eyes(c) >= 3); return some.length ? { name: 'schmieren', cards: some } : null }
    if (s.cur === v.declarer && s.pos === 2) { // Partner hat schon gespielt, der Stich ist weg oder wir holen ihn
      const win = ok.filter(c => beats(c, s.top, k, s.lead))
      if (!win.length) return { name: 'nichts verschenken', cards: cheap(ok) }
      if (points(v.trick.map(t => t[1])) >= 10) return { name: 'Stich holen', cards: win }
    }
    return null
  }
  // Ausspiel: Asse, solange die Farbe frisch ist
  const played = v.trace.filter((t, i) => i % 3 === 0)
  const ace = ok.filter(c => c[1] === 'A' && !isTrump(c, k) && !m.empty[v.declarer].has(c[0]) && !v.trace.some(t => t[1][0] === c[0] && t[1][1] !== 'J') && v.hand.filter(x => x[0] === c[0] && x[1] !== 'J').length <= 3)
  if (ace.length && k !== 'G') return { name: 'Ass ausspielen', cards: ace }
  const partner = played.filter(t => t[0] === s.mate && !isTrump(t[1], k)).map(t => t[1][0])
  const back = ok.filter(c => !isTrump(c, k) && partner.includes(c[0]) && !(c[1] === 'T' && m.out.includes(c[0] + 'A')))
  return back.length ? { name: 'nachspielen', cards: back } : null
}

// ---------- Karte waehlen ----------
export function ruleCard(v, level) {
  const s = situation(v), { k, ok, solo } = s
  if (ok.length === 1) return ok[0]
  if (level === 'leicht' && Math.random() < .12) return by(ok, c => eyes(c) + Math.random() * 4)[0]
  return k === 'N' ? nullCard(v, s) : solo ? soloCard(v, s, level) : defendCard(v, s)
}
function soloCard(v, s, level) {
  const { k, ok } = s, m = memory(v), T = c => isTrump(c, k), tr = by(ok.filter(T), c => trumps(k).indexOf(c)), side = ok.filter(c => !T(c))
  const pot = points(v.trick.map(t => t[1])), low = a => by(a, c => eyes(c) + (T(c) ? 6 + 10 / (1 + trumps(k).indexOf(c)) : 0) - (v.hand.filter(x => x[0] === c[0] && !T(x)).length === 1 ? 1 : 0))[0]
  if (!s.pos) {
    const left = m.out.filter(T).length - (v.skat ? 0 : 1), sure = side.filter(m.master)
    const pull = k === 'G' ? tr.length && left > 0 && (m.master(tr[0]) || side.length > 5) : left > 0 && tr.length > (level === 'leicht' ? 2 : 1) && !(m.empty[(v.me + 1) % 3].has('T') && m.empty[(v.me + 2) % 3].has('T'))
    if (pull) return m.master(tr[0]) ? tr[0] : by(tr, c => eyes(c) * 2 - trumps(k).indexOf(c) * .5)[0]
    if (sure.length) return by(sure, c => -eyes(c))[0]
    const small = side.filter(c => eyes(c) < 10)
    return small.length ? low(small) : low(ok)
  }
  const win = ok.filter(c => beats(c, s.top, k, s.lead))
  if (!win.length) return low(ok)
  const wSide = win.filter(c => !T(c)), wT = win.filter(T).reverse()
  if (s.pos === 2) {
    if (wSide.length) return by(wSide, c => -eyes(c))[0]
    if (T(s.lead)) return by(wT, c => -eyes(c) - trumps(k).indexOf(c) * .3)[0]
    return pot >= 7 || !ok.some(c => !T(c) && eyes(c) < 3) ? by(wT, c => -(eyes(c) >= 10 ? 9 : 0) - trumps(k).indexOf(c))[0] : low(ok)
  }
  if (T(s.lead)) return m.master(wT.at(-1)) ? wT.at(-1) : low(ok)
  if (wSide.length) { const a = wSide.filter(m.master); return a.length ? a[0] : low(ok) }
  return pot >= 3 ? wT.find(c => eyes(c) < 10) || wT[0] : low(ok)
}
function defendCard(v, s) {
  const { k, ok } = s, m = memory(v), T = c => isTrump(c, k), mx = maxims(v), pool = mx?.cards || ok
  const low = a => by(a, c => eyes(c) + (T(c) ? 5 + 8 / (1 + trumps(k).indexOf(c)) : 0))[0]
  if (mx?.name === 'schmieren') return by(pool, c => -eyes(c) + (m.master(c) && c[1] === 'A' ? 2 : 0))[0]
  if (mx?.name === 'nichts verschenken') return low(pool)
  if (mx?.name === 'Stich holen') return by(pool, c => T(c) ? 20 - trumps(k).indexOf(c) : -eyes(c))[0]
  if (!s.pos) {
    if (mx) return by(mx.cards, c => mx.name === 'nachspielen' ? (m.master(c) ? -5 : eyes(c)) : 0)[0]
    const side = ok.filter(c => !T(c)), len = c => v.hand.filter(x => x[0] === c[0] && !T(x)).length, mid = (v.me + 1) % 3 === v.declarer
    const good = side.filter(c => m.master(c) && !m.empty[v.declarer].has(c[0]))
    if (good.length) return by(good, len)[0]
    return side.length ? by(side, c => (eyes(c) >= 10 ? 20 : eyes(c)) + (mid ? len(c) : -len(c)) * 1.5)[0] : low(ok)
  }
  const win = ok.filter(c => beats(c, s.top, k, s.lead))
  if (s.cur === s.mate) return low(ok)
  if (!win.length) return low(ok)
  if (s.pos === 2) return by(win, c => T(c) ? 10 - trumps(k).indexOf(c) * .5 : -eyes(c))[0]
  const sure = win.filter(c => m.master(c) && !(s.declTo && !T(c) && m.empty[v.declarer].has(c[0])))
  return sure.length ? by(sure, c => T(c) ? 30 : -eyes(c))[0] : low(ok)
}
function nullCard(v, s) {
  const { ok, solo } = s, hi = a => by(a, c => -nullRank(c))[0], lo = a => by(a, nullRank)[0], f = c => s.lead && c[0] === s.lead[0]
  const under = ok.filter(c => !f(c) || !beats(c, s.top, 'N', s.lead))
  if (solo) {
    if (!s.pos) return lo(ok)
    if (under.length) return hi(under)
    return s.pos === 2 ? hi(ok) : lo(ok)
  }
  if (!s.pos) { const m = memory(v), open = ok.filter(c => !m.empty[v.declarer].has(c[0])); return by(open.length ? open : ok, c => nullRank(c) + v.hand.filter(x => x[0] === c[0]).length * .4)[0] }
  if (s.cur === v.declarer) return under.length ? hi(under) : lo(ok)
  if (s.declTo) return f(ok[0]) ? lo(ok) : hi(ok)
  return hi(ok)
}

// Ein Satz, was fuer die bessere Karte spricht. Nur Tatsachen aus der Lage, keine Vermutungen
export function explain(v, best, card) {
  const s = situation(v), m = memory(v), { k, solo } = s, T = c => isTrump(c, k), mx = maxims(v), win = c => !s.pos || beats(c, s.top, k, s.lead), pot = points(v.trick.map(t => t[1]))
  if (mx && mx.cards.includes(best) && !mx.cards.includes(card)) return {
    schmieren: 'Der Stich geht an deinen Partner, da gehören Augen drauf.', 'nichts verschenken': 'Der Stich ist weg, also möglichst wenig Augen dazulegen.', 'Stich holen': 'In dem Stich liegen viele Augen, den lohnt es zu holen.',
    'Ass ausspielen': 'Ein Ass in einer frischen Farbe kommt früh am ehesten durch.', nachspielen: 'Dein Partner hat diese Farbe angespielt, bring sie noch mal.' }[mx.name]
  if (k === 'N') {
    if (!s.pos) return nullRank(best) < nullRank(card) ? (solo ? 'Tief ausspielen hält dich eher unter den anderen.' : 'Eine tiefe Karte zwingt den Alleinspieler eher drüber.') : 'Die hohe Karte bist du hier gefahrlos los.'
    return win(card) && !win(best) ? 'Darunter bleiben war möglich.' : nullRank(best) > nullRank(card) ? 'Hohe Karten loswerden, solange es nichts kostet.' : 'Die tiefe Karte brauchst du hier, die hohe später nicht.'
  }
  if (!s.pos) {
    if (T(best) && !T(card)) return solo ? v.hand.some(c => !T(c) && 'AT'.includes(c[1])) ? 'Erst Trumpf ziehen, dann sind deine Asse und Zehnen sicherer.' : 'Trumpf ausspielen nimmt den anderen ihre Trümpfe.' : 'Trumpf nimmt dem Alleinspieler Stiche weg.'
    if (!T(best) && T(card)) return m.master(best) ? 'In dieser Farbe kann keiner der anderen höher legen, den Trumpf kannst du sparen.' : 'Den Trumpf brauchst du später noch.'
    if (T(best)) return m.master(best) ? 'Diesen Trumpf kann keiner der anderen überbieten.' : eyes(best) < eyes(card) ? 'Mit einem kleinen Trumpf riskierst du weniger Augen.' : 'Dieser Trumpf war hier günstiger zum Ausspielen.'
    return m.master(best) ? 'In dieser Farbe kann keiner der anderen höher legen.' : eyes(best) < eyes(card) ? 'Mit einer kleinen Karte riskierst du weniger Augen.' : best[0] !== card[0] ? 'Diese Farbe war hier günstiger zum Ausspielen.' : 'Aus dieser Farbe war die andere Karte günstiger.'
  }
  if (win(best) && !win(card)) return `Den Stich mit ${pot} Augen konntest du übernehmen.`
  if (!win(best) && win(card)) return T(card) && !T(s.lead) ? 'Hier musstest du nicht stechen, der Trumpf ist später mehr wert.' : 'Diesen Stich konntest du laufen lassen.'
  if (win(best)) { const b = s.pos === 2 ? 'Beide Karten nehmen den Stich' : 'Beide Karten liegen erst einmal vorn'; return eyes(best) > eyes(card) ? b + ', die bessere bringt mehr Augen mit.' : b + ', deine wäre später nützlicher.' }
  return eyes(best) < eyes(card) ? 'Den Stich bekommst du nicht, also Augen sparen.' : best[0] !== card[0] ? 'Diese Farbe loszuwerden hilft dir später beim Stechen.' : 'Die andere Karte wäre später nützlicher.'
}
// Beide Karten schlaegt niemand mehr, und sie sind gleich viel wert: kein Fehler
export function egal(v, a, b) {
  const s = situation(v), m = memory(v), T = c => isTrump(c, s.k); if (s.k === 'N' || s.pos || m.kind(a) !== m.kind(b)) return false
  return !m.out.some(T) && ![a, b].some(c => m.out.some(o => m.kind(o) === m.kind(c) && beats(o, c, s.k, c)))
}
// Zu welchem Bereich im Notizbuch gehoert diese Entscheidung?
export function areaOf(v) {
  if (v.contract.k === 'N') return 'null'
  if (v.me === v.declarer) return v.trick.length ? 'stechen' : 'angriff'
  return { schmieren: 'schmieren', 'nichts verschenken': 'sparen' }[maxims(v)?.name] || (v.trick.length ? 'mitspiel' : 'ausspiel')
}
