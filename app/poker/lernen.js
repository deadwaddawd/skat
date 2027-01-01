// Lernen: Fragen stellen und pruefen, Fortschritt, Wiederholung. Ohne Anzeige; Texte und Bilder liegen in lehrer.js und guide.js
import { start, act, legal, pot, live } from './engine.js'
import { equity, rate, kind } from './hand.js'
import { makeBot, rang } from './bot.js'
import { JUDGE, NUR } from './stufen.js'
import { replay, art } from './verlauf.js'

// ---------- Eine Lage bewerten ----------
export const lage = (r, on) => { const g = start({ stacks: r.s, button: r.b, sb: r.sb, ante: r.an || 0, deck: r.c.length === 52 ? r.c : [...r.c, ...[...Array(52).keys()].filter(c => !r.c.includes(c))] }); for (const x of r.a) { const m = x === 'f' ? ['fold'] : x === 'c' ? ['call'] : ['raise', x]; on?.(g, m); act(g, ...m) } return g }
export const noetig = (cost, topf) => Math.round(100 * cost / (topf + cost))
export const KLAR = .12, TAG = 864e5
// r: Stapel, Geber, Blinds, Karten, Zuege bis zu dir. Rechnet mehrmals; nur wenn jedes Mal derselbe Zug klar vorn liegt, wird eine Frage daraus
export function bewerte(r, { nur = false, mal = 3, samples = 1500, book = [] } = {}) {
  const g = lage(r); if (g.over || g.turn) return null
  const l = legal(g, 0), T = pot(g), neu = x => makeBot({ ...(nur ? NUR : JUDGE), ...x, samples, book: book.map(q => q && q.map(z => z.slice())) }), sum = {}; let best = null, eq = 0
  // Gezeigt werden reine Chips im Schnitt. Der Zug muss aber auch dann vorn liegen, wenn der Bewerter wie sonst fuer grosse Einsaetze etwas abzieht
  const rein = neu({ stake: 0, cold: 0 }), streng = nur ? null : neu({})
  for (let i = 0; i < mal * (streng ? 2 : 1); i++) {
    const J = i < mal ? rein : streng; J(g, 0); const { opts, eq: e } = J.last; if (e === undefined) return null
    const c = opts.find(o => o.a === 'call'), up = opts.filter(o => o.a === 'raise').sort((a, b) => b.ev - a.ev)[0], v = { ...(l.check ? {} : { fold: 0 }), ...(c ? { call: c.ev } : {}), ...(up ? { raise: up.ev } : {}) }, o = Object.entries(v).sort((a, b) => b[1] - a[1])
    if (o.length < 2 || o[0][1] - o[1][1] < KLAR * T || (best && best !== o[0][0])) return null
    best = o[0][0]; if (J !== rein) continue; eq += e / mal; for (const [k, x] of o) sum[k] = (sum[k] || 0) + x / mal; if (up) (sum.to ??= []).push(up.to)
  }
  const cost = l.cost, need = noetig(cost, T), p = Math.round(100 * eq), hoch = sum.to?.sort((a, b) => a - b)[sum.to.length >> 1]
  // Die Erklaerung soll zur Rechnung passen: Aussteigen nur unter, Mitgehen nur ueber dem noetigen Wert
  if (!nur && cost && (best === 'fold' ? p > need - 2 : p < need + 3)) return null
  if (nur && !vernuenftig(g, best, p, need)) return null
  const zuletzt = g.hist[g.street].findLast(e => e.a === 'raise')
  return { r, ...(nur ? { nur: 1 } : {}), v: Object.fromEntries(['fold', 'call', 'raise'].filter(k => k in sum).map(k => [k, Math.round(sum[k])])), ...(hoch ? { to: hoch } : {}), a: best, eq: p, roh: Math.round(100 * equity(g.hole[0], g.board, live(g), { samples: 4000 })), st: g.street, cost, pot: T, up: g.raises, ...(zuletzt?.p ? { raus: zuletzt.p } : {}) }
}
// All-in-Fragen muessen auch ohne unsere Bots stimmen: Vergleich mit den ueblichen Tafeln fuer rund zehn Big Blinds (Anteil der Haende je nach Zahl der Leute dahinter)
const TAFEL = [0, .58, .33, .25, .2]
function vernuenftig(g, best, p, need) {
  if (g.stacks[0] + g.paid[0] > 13 * g.bb) return false; if (g.raises) return best === 'fold' ? p < need - 5 : p > need + 7
  const nach = g.folded.filter((f, q) => q && !f && !g.acted[q]).length, x = rang(g.hole[0]) - (1 - TAFEL[Math.min(4, nach)]); return best === 'fold' ? x < -.06 : x > .04 && g.stacks[0] >= 4 * g.bb
}
// Zu welchem Kapitel gehoert die Lage? Liefert [Kapitel, Buchstabe der Antwort] oder nichts
export function einordnen(q) {
  const a = q.a[0]; if (q.nur) return ['7', a]
  if (!q.st) return q.up ? ['2', a] : null
  if (!q.cost) return ['4', a]
  if (q.up > 1 && a !== 'r') return ['6', a]
  return a === 'r' ? null : ['3', a]
}

// ---------- Fragen ----------
const W = Math.random, misch = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = W() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }, karten = n => misch([...Array(52).keys()]).slice(0, n)
// Farben tauschen: Dieselbe Lage sieht beim naechsten Mal anders aus
const faerben = q => { const f = misch([0, 1, 2, 3]), m = c => (c >> 2) * 4 + f[c & 3]; return { ...q, r: { ...q.r, c: q.r.c.map(m) } } }
function wer() { // Wer gewinnt? Nicht zu oft „hohe Karte“, manchmal geteilt
  for (;;) { const c = karten(9), b = c.slice(0, 5), h = [c.slice(5, 7), c.slice(7)], v = h.map(x => rate([...b, ...x])), k = v.map(kind); if (Math.max(...k) < 1 || (Math.max(...k) < 2 && W() < .7) || (v[0] === v[1] && W() < .6)) continue; return { k: 1, t: 'wer', h, b, a: v[0] === v[1] ? 2 : v[0] > v[1] ? 0 : 1 } }
}
function was() { // Welche Hand hast du?
  const ziel = 1 + (W() * 7 | 0); for (let i = 0; i < 4000; i++) { const c = karten(7), h = c.slice(0, 2), b = c.slice(2), k = kind(rate(c)); if (k !== ziel || kind(rate(b)) === k) continue
    const o = misch([k, ...misch([1, 2, 3, 4, 5, 6, 7].filter(x => x !== k && Math.abs(x - k) < 4)).slice(0, 2)]).sort((x, y) => x - y); return { k: 1, t: 'was', h, b, o, a: o.indexOf(k) } } return was()
}
function preis() { // Ab wann lohnt sich Mitgehen?
  const cost = 20 * (1 + (W() * 9 | 0)), topf = Math.round(cost * [1.5, 2, 3, 4, 5][W() * 5 | 0] / 10) * 10, x = noetig(cost, topf), roh = Math.round(100 * cost / topf), o = [...new Set([x, roh, x < 24 ? x + 22 : x - 11])].sort((a, b) => a - b); return { k: 3, t: 'preis', cost, pot: topf, o, a: o.indexOf(x) }
}
// Alle vor dir sind raus, n kommen noch nach dir: erhoehen oder aussteigen? Anteil der Haende, die sich dort lohnen
export const OFFEN = [0, .8, .5, .32, .22]
function hand(k) { // Kapitel 5 nimmt mittlere Haende: Da entscheidet der Platz
  for (;;) { const h = karten(2), n = 1 + (W() * 4 | 0), q = rang(h), d = q - (1 - OFFEN[n]); if (Math.abs(d) < .1 || (k === 5 && (q < .3 || q > .74)) || (W() < .5) !== (d > 0)) continue; return { k, t: 'start', h, n, q: Math.round(100 * q), a: d > 0 ? 1 : 0 } }
}
const viele = (n, f) => { const o = [], da = new Set(); while (o.length < n) { const q = f(), id = JSON.stringify(q); if (!da.has(id)) { da.add(id); o.push(q) } } return o }
const bank = (F, k, n, t) => { // gleichmaessig ueber die Antworten, damit Raten nicht hilft
  const g = {}; for (const q of misch(F.filter(q => q.k === k && (!t || q.t === t)))) (g[q.t + q.a] ??= []).push(q); const o = [], r = misch(Object.values(g)); for (let i = 0; o.length < n && r.some(x => x.length); i++) { const q = r[i % r.length].pop(); if (q) o.push(faerben(q)) } return o }
const lesen = q => { if (q.t !== 'lesen' || q.o) return q; const o = misch([q.eq, q.roh, q.roh > 60 ? Math.max(3, q.eq - (q.eq > 25 ? 18 : 0)) : Math.min(95, q.roh + 20)]), u = [...new Set(o)]; if (u.length < 3) u.push(Math.min(97, q.roh + 20)); u.sort((a, b) => a - b); return { ...q, o: u, a: u.indexOf(q.eq) } }
export const PRUEFUNG = 10, GESCHAFFT = 8
export function fragen(k, F, n = PRUEFUNG) {
  const h = Math.ceil(n * .4), o = k === 1 ? [...viele(n - h, wer), ...viele(h, was)] : k === 2 ? [...viele(n - h, () => hand(2)), ...bank(F, 2, h)] : k === 3 ? [...viele(Math.floor(n * .3), preis), ...bank(F, 3, n - Math.floor(n * .3))] : k === 5 ? viele(n, () => hand(5)) : bank(F, k, n)
  return misch(o).map(lesen)
}

// ---------- Fragen aus eigenen Haenden ----------
// Jede Stelle mit deutlichem Fehler wird noch einmal streng geprueft
export const stellen = (hands, fort) => hands.slice().reverse().flatMap(h => (h.v || []).map((d, i) => ({ h, i, d, id: `${h.t}.${h.h}.${i}` }))).filter(x => x.d.loss >= KLAR && !fort.includes(x.id))
export function eigene({ h, i, id }) {
  let k = -1, a = null; const z = []; replay(h, (g, m) => { if (g.turn === 0 && ++k === i) a = z.slice(); z.push(m[0] === 'fold' ? 'f' : m[0] === 'raise' ? m[1] : 'c') }); if (!a) return null
  const q = bewerte({ s: h.s, b: h.b, sb: h.sb, ...(h.an ? { an: h.an } : {}), c: h.c, a }, { nur: h.m === 'push', samples: 1200, book: h.bk || [] }); if (!q) return null
  return { ...q, k: +(einordnen(q)?.[0] || (q.st ? 4 : 2)), t: 'zug', id, d: h.d, ...(h.nm ? { nm: h.nm } : {}) }
}

// ---------- Fortschritt ----------
export const KAP = 7, STUFEN = [1, 3, 7]
export const frisch = () => ({ v: 1, wer: null, tisch: true, kap: {}, wdh: [], fort: [], runde: null })
const gut = q => q && q.k >= 1 && q.k <= KAP && ['wer', 'was', 'preis', 'start', 'zug', 'lesen'].includes(q.t) && Number.isFinite(q.t === 'zug' ? q.eq : q.a) && (!q.r || (() => { try { return lage(q.r).turn === 0 } catch (e) { return false } })())
export function sauber(x) {
  const d = frisch(); if (x?.v !== 1) return d; const f = Array.isArray(x.fort) ? x.fort.filter(s => typeof s === 'string').slice(-300) : []
  for (let k = 1; k <= KAP; k++) { const z = x.kap?.[k]; if (z) d.kap[k] = { best: Math.max(0, Math.min(PRUEFUNG, z.best | 0)), l: Array.isArray(z.l) ? z.l.map(v => v ? 1 : 0).slice(-20) : [], gelesen: !!z.gelesen } }
  const r = x.runde, ok = r && Array.isArray(r.q) && r.q.length && r.q.every(gut) && Array.isArray(r.ok) && r.ok.length <= r.q.length && r.i >= 0 && r.i < r.q.length
  return { ...d, wer: ['ruth', 'anton', 'vera', 'kolja'].includes(x.wer) ? x.wer : null, tisch: x.tisch !== false, fort: f, wdh: (Array.isArray(x.wdh) ? x.wdh : []).filter(w => gut(w?.q) && Number.isFinite(w.am)).slice(-40), runde: ok ? { ...r, w: r.w ?? null } : null }
}
export const kap = (s, k) => s.kap[k] ??= { best: 0, l: [], gelesen: false }
export const geschafft = (s, k) => (s.kap[k]?.best || 0) >= GESCHAFFT
export const quote = (s, k) => { const l = s.kap[k]?.l || []; return l.length ? Math.round(100 * l.reduce((a, b) => a + b, 0) / l.length) : null }
const morgens = (t, tage) => { const d = new Date(t); d.setHours(4, 0, 0, 0); return +d + tage * TAG } // faellig ab dem fruehen Morgen
export const dran = (s, t = Date.now()) => s.wdh.filter(w => w.am <= t)
// Antwort auf die laufende Frage. Falsche kommen nach 1, 3 und 7 Tagen wieder
export function antwort(s, wahl, t = Date.now()) {
  const R = s.runde, q = R.q[R.i], ok = wahl === q.a; if (R.w !== null) return ok; R.w = wahl; R.ok.push(ok ? 1 : 0); (R.g ??= [])[R.i] = wahl
  const z = kap(s, q.k); z.l = [...z.l, ok ? 1 : 0].slice(-20); if (q.id && !s.fort.includes(q.id)) s.fort = [...s.fort, q.id].slice(-300)
  const key = JSON.stringify(q), i = s.wdh.findIndex(w => JSON.stringify(w.q) === key)
  if (i >= 0) { const w = s.wdh[i]; if (!ok) Object.assign(w, { s: 0, am: morgens(t, 1) }); else if (w.am <= t && ++w.s >= STUFEN.length) s.wdh.splice(i, 1); else w.am = morgens(t, STUFEN[w.s]) }
  else if (!ok) s.wdh = [...s.wdh, { q, s: 0, am: morgens(t, 1) }].slice(-40)
  return ok
}
export function weiter(s) { const R = s.runde; if (R.i + 1 >= R.q.length) { if (R.k) { const z = kap(s, R.k); z.best = Math.max(z.best, R.ok.reduce((a, b) => a + b, 0)) } return false } R.i++; R.w = null; return true }
export const pruefung = (s, k, F) => { s.runde = { k, q: fragen(k, F), i: 0, ok: [], w: null } }
// Fuenf Minuten: erst was wieder dran ist, dann eigene Haende, der Rest aus dem, was noch wackelt
export function mischung(s, F, eigen = [], n = 8) {
  const q = [...dran(s).slice(0, 4).map(w => w.q), ...eigen.slice(0, 3)], ks = [1, 2, 3, 4, 5, 6, 7].filter(k => s.kap[k]?.l.length || s.kap[k]?.gelesen || geschafft(s, k)), pool = ks.length ? ks.sort((a, b) => (quote(s, a) ?? 0) - (quote(s, b) ?? 0)).slice(0, 4) : [2, 3, 4]
  for (let i = 0; q.length < n; i++) q.push(...fragen(pool[i % pool.length], F, 4).slice(0, 1)); s.runde = { k: 0, q, i: 0, ok: [], w: null }
}
export const THEMA = { rang: 1, start: 2, preis: 3, setzen: 4, platz: 5, lesen: 6, push: 7 }
export function auswahl(s, F, { thema }, n = 8) { if (!THEMA[thema]) return mischung(s, F, [], n); s.runde = { k: 0, q: fragen(THEMA[thema], F, n), i: 0, ok: [], w: null } }
// Welches Kapitel bringt gerade am meisten? Erst die teuerste Schwaeche aus gespielten Haenden, sonst der Reihe nach
export const PASST = { lose: 3, raus: 3, brav: 4, 'maß': 4, wild: 6 }
export function rat(s, u) { const k = u.n >= 15 && PASST[u.worst]; if (k && !geschafft(s, k)) return { k, art: u.worst }; for (let i = 1; i <= KAP; i++) if (!geschafft(s, i)) return { k: i }; return { k: 0 } }
export { art }
