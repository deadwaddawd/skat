// Testlauf: ganze Spiele ohne Anzeige, dazu ein Zahlencode, aus dem sich jedes Spiel Karte fuer Karte nachspielen laesst
import * as E from './engine.js'
import * as AI from './ai.js'
import { opponent, partner, fixed } from './notes.js'
import { FIG } from './talk.js'
// o: { lv Niveau des Autopiloten, bs/bd Staerke der Gegner, wenn du allein spielst / Gegenspieler bist, seats: [null, id, id], mut; nur fuer Messungen: stufe [null, 'leicht', 'schwer'] statt bs/bd, wild (Anteil Zufallskarten bei dir), raw }
export async function playGame(o, dealer, rnd) { // rnd: eigener Zufall fuers Geben, damit Messungen dieselben Karten vergleichen
  for (let passed = 0; ; passed++) {
    const g = E.deal((dealer + passed) % 3, rnd), ld = p => (g.fore - p + 3) % 3
    const who = p => { if (p && o.stufe) return { ...fixed(o.stufe[p], { duSolo: !!g.contract && g.declarer === 0, solo: !!g.contract && g.declarer === p, mate: !!g.contract && g.declarer > 0 && g.declarer !== p, mut: FIG[o.seats[p]].mut }), id: o.seats[p], lead: ld(p), bid: g.bid.value, top: [0, 1, 2].map(j => j ? g.bid.top[(p + j) % 3] : 0) }; const d = g.contract ? g.declarer : null, s = d === 0 ? o.bs : o.bd; return { ...opponent(!p ? o.lv : d && d !== p ? partner(s) : s, d === p, p ? FIG[o.seats[p]].mut : o.mut || 0), id: p ? o.seats[p] : undefined, lead: ld(p), bid: g.bid.value, top: [0, 1, 2].map(j => j ? g.bid.top[(p + j) % 3] : 0) } }
    const L = []; for (const p of [0, 1, 2]) L.push(await AI.limit(g.hands[p], who(p)))
    while (g.phase === 'bid') { const p = E.bidder(g); E.bidStep(g, E.bidValue(g) <= L[p]) }
    if (g.phase === 'passed') continue
    const D = g.declarer, h = await AI.chooseHand(g.hands[D], who(D))
    if (h) { E.playHand(g); E.declare(g, h) } else { E.takeSkat(g); const x = await AI.chooseGame(g.hands[D], who(D)); E.declare(g, x, x.drop) }
    while (g.phase === 'play') { const p = g.turn; if (!p && o.wild && Math.random() < o.wild) { const ok = E.legal(g.hands[0], g.trick, g.contract.k); E.play(g, 0, ok[Math.random() * ok.length | 0]); continue } E.play(g, p, AI.chooseCard(E.viewFor(g, p), who(p)).card) }
    return { raw: o.raw ? g : null, g: { dealer: g.dealer, dealt: g.dealt, found: g.contract.hand ? g.skat : g.found, drop: g.contract.hand ? null : g.skat, declarer: D, bid: g.bid.value, top: g.bid.top, contract: g.contract, trace: g.trace, score: g.result.score, won: g.result.won }, passed }
  }
}
// ---------- Zahlencode ----------
// Alles wird als Folge von Ziffern mit wechselnder Basis geschrieben. Beim Lesen ergibt sich jede Basis aus dem bisherigen Spielverlauf
const KINDS = 'CSHDGN', IDS = Object.keys(FIG), VERSION = 2 // 1: ohne die Gebote der drei Spieler
function game(io, x, v = VERSION) { // io(basis, wert) schreibt oder liest; x ist beim Lesen leer
  const g = E.deal(0), n = [10, 10, 10, 2], own = [[], [], [], []]; g.dealer = io(3, x?.dealer); g.fore = (g.dealer + 1) % 3
  const has = x && [...x.dealt, x.found]
  for (const c of E.DECK) { const free = [0, 1, 2, 3].filter(p => own[p].length < n[p]), p = free[io(free.length, x && free.findIndex(q => has[q].includes(c)))]; own[p].push(c) }
  g.hands = own.slice(0, 3); g.dealt = g.hands.map(h => h.slice()); g.skat = own[3]
  g.declarer = io(3, x?.declarer); g.bid.value = E.BIDS[io(E.BIDS.length, x && E.BIDS.indexOf(x.bid))]; g.phase = 'pick'
  if (v > 1) { const b = [0, ...E.BIDS]; g.bid.top = [0, 1, 2].map(p => b[io(b.length, x && b.indexOf(x.top[p]))]) }
  const k = KINDS[io(6, x && KINDS.indexOf(x.contract.k))], hand = io(2, x && +x.contract.hand), ouvert = !!io(2, x && +x.contract.ouvert)
  if (hand) { E.playHand(g); E.declare(g, { k, ouvert }) }
  else { E.takeSkat(g); const h = g.hands[g.declarer].slice(), a = io(12, x && h.indexOf(x.drop[0])), b = io(12, x && h.indexOf(x.drop[1])); E.declare(g, { k, ouvert }, [h[a], h[b]]) }
  for (let i = 0; g.phase === 'play'; i++) { const ok = E.legal(g.hands[g.turn], g.trick, k); E.play(g, g.turn, ok[ok.length > 1 ? io(ok.length, x && ok.indexOf(x.trace[i][1])) : 0]) }
  return g
}
function head(io, o) {
  const r = { v: io(100, VERSION) }; for (const [k, b] of [['n', 10000], ['passed', 10000], ['lv', 101], ['bs', 101], ['bd', 101], ['fix', 2], ['secs', 10000]]) r[k] = io(b, o && Math.round(o[k]))
  r.seats = [null, IDS[io(3, o && IDS.indexOf(o.seats[1]))], IDS[io(3, o && IDS.indexOf(o.seats[2]))]]; return r
}
const check = s => { let c = 7; for (const d of s) c = (c * 31 + +d) % 9973; return String(c).padStart(4, '0') }
export function encode(o, games) {
  const list = [], put = (b, v) => { if (!(v >= 0 && v < b)) throw Error('Code: ' + v + ' passt nicht in ' + b); list.push([b, v]); return v }
  head(put, { ...o, n: games.length }); for (const x of games) game(put, x)
  // Erst kleine Bloecke, dann zusammensetzen, das bleibt auch bei vielen Spielen schnell
  let n = 1n; for (let i = list.length; i > 0; i -= 40) { let part = 0n, size = 1n; for (const [b, v] of list.slice(Math.max(0, i - 40), i).reverse()) { part = part * BigInt(b) + BigInt(v); size *= BigInt(b) } n = n * size + part }
  const s = n.toString(); return s + check(s)
}
export function decode(code) {
  const s = code.replace(/\D/g, ''); if (s.length < 20 || check(s.slice(0, -4)) !== s.slice(-4)) throw Error('Code unvollständig oder verändert')
  let n = BigInt(s.slice(0, -4)); const get = b => { const v = Number(n % BigInt(b)); n /= BigInt(b); return v }
  const o = head(get), games = []; for (let i = 0; i < o.n; i++) games.push(game(get, null, o.v)); if (n !== 1n) throw Error('Code passt nicht zusammen'); return { o, games }
}
// ---------- Auswertung ----------
export function summary(games) {
  const n = games.length, sum = f => games.reduce((a, g) => a + f(g), 0), rows = [false, true].map(s => games.map(g => E.listPoints(g.result, g.declarer, s)))
  const match = (s, len) => { let w = 0; for (let k = 0; k < 6000; k++) { const t = [0, 0, 0]; for (let j = 0; j < len; j++) { const r = rows[s][Math.random() * n | 0]; t[0] += r[0]; t[1] += r[1]; t[2] += r[2] } w += t[0] > t[1] && t[0] > t[2] } return w / 6000 }
  return { n, who: [0, 1, 2].map(p => ({ solo: sum(g => g.declarer === p), won: sum(g => g.declarer === p && g.result.won), def: sum(g => g.declarer !== p), held: sum(g => g.declarer !== p && !g.result.won), points: rows[0].reduce((a, r) => a + r[p], 0) / n, seeger: rows[1].reduce((a, r) => a + r[p], 0) / n })), p12: match(0, 12), p36: match(0, 36) }
}
