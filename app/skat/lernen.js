// Skat lernen: Fragen stellen und pruefen, eigene Spiele als Fragen, Kapitelwahl. Fortschritt und Wiederholung wie beim Poker. Ohne Anzeige
import { DECK, SUITS, PTS, RANKS, BASE, points, isTrump, trumps, legal, winner, matadors, gameValue, shuffle, deal, play } from '../engine.js'
import { memory, situation, maxims, ruleCard, strength } from '../rules-bot.js'
import { PRUEFUNG, KAP, frisch, kap, geschafft, quote, dran, antwort, weiter, GESCHAFFT } from '../poker/lernen.js'
export { PRUEFUNG, KAP, GESCHAFFT, kap, geschafft, quote, dran, antwort, weiter, frisch }

// ---------- Spiellage ----------
// r: d Alleinspieler, k Spiel, h Hand jetzt, t Karten bisher [[Platz, Karte]], f Vorhand, b Gebot, s gedrueckt (nur wenn du allein spielst), x Handspiel. Liefert dieselbe Sicht wie viewFor
export function lage(r) {
  const pts = [0, 0], tricks = [0, 0], t = r.t
  for (let i = 0; i + 3 <= t.length; i += 3) { const s = t.slice(i, i + 3), w = winner(s, r.k) === r.d ? 0 : 1; pts[w] += points(s.map(x => x[1])); tricks[w]++ }
  return { me: 0, dealer: (r.f + 2) % 3, fore: r.f, hand: r.h, declarer: r.d, contract: { k: r.k, hand: !!r.x, ouvert: false, schneider: false, schwarz: false }, trick: t.slice(t.length - t.length % 3), trace: t, top: [0, 1, 2].map(p => p === r.d ? r.b : 0), bid: r.b, pts, tricks, skat: r.s || null, open: null }
}
const FARBE = { C: 'Kreuz', S: 'Pik', H: 'Herz', D: 'Karo' }, WERT = { A: 'Ass', T: 'Zehn', K: 'König', Q: 'Dame', J: 'Bube', 9: 'Neun', 8: 'Acht', 7: 'Sieben' }
export const kname = c => `${FARBE[c[0]]}-${WERT[c[1]]}`
const hoehe = c => '789TJQKA'.indexOf(c[1])
// Warum diese Karte? Nur, was an der Lage zu sehen ist. zweite: die Karte, mit der verglichen wird
export function warum(v, best, zweite) {
  const s = situation(v), m = memory(v), { k, solo, ok } = s, T = c => isTrump(c, k), pot = points(v.trick.map(t => t[1])), nimmt = c => !s.pos || winner([...v.trick, [v.me, c]], k) === v.me, z = zweite || ok.find(c => c !== best)
  if (ok.length === 1) return 'Du hast hier keine Wahl.'
  if (k === 'R') return !s.pos ? 'Tief ausspielen, dann nimmt eher jemand anders den Stich.' : nimmt(best) ? ok.some(c => !nimmt(c)) ? 'Den Stich nimmst du jetzt, solange er wenig kostet.' : 'Den Stich bekommst du sowieso.' : 'Du bleibst unter dem Stich.'
  if (k === 'N') {
    if (solo) return !s.pos ? 'Tief ausspielen, dann müssen die anderen drüber.' : nimmt(best) ? 'Drunter bleiben geht hier nicht.' : best[0] === s.lead[0] ? 'Du bleibst drunter und bist dabei eine hohe Karte los.' : 'Du kannst nicht bedienen, also weg mit einer gefährlichen Karte.'
    return !s.pos ? hoehe(best) <= 2 ? 'Tief ausspielen: Darüber muss der Alleinspieler am ehesten.' : 'Diese Farbe bringt den Alleinspieler am ehesten in Not.' : best[0] !== s.lead[0] ? 'Du kannst nicht bedienen und machst dir eine Farbe leer.' : nimmt(best) ? 'Hohe Karten loswerden, die tiefen brauchst du später.' : 'Du bleibst drunter, damit der Stich beim Alleinspieler bleiben kann.'
  }
  const mx = maxims(v)
  if (mx?.cards.includes(best)) return { schmieren: 'Der Stich geht an deinen Partner, da gehören Augen drauf.', 'nichts verschenken': 'Der Stich ist weg, also so wenig Augen wie möglich.', 'Stich holen': `Im Stich liegen ${pot} Augen, die holt ihr euch.`, 'Ass ausspielen': 'Ein Ass in einer frischen Farbe kommt früh am ehesten durch.', nachspielen: 'Dein Partner hat diese Farbe gebracht, also spiel sie nach.' }[mx.name]
  if (!s.pos) {
    if (T(best)) return solo ? m.out.some(T) ? 'Trumpf ziehen: Was die anderen nicht mehr haben, können sie dir nicht wegstechen.' : 'Die anderen haben keinen Trumpf mehr, dieser Stich ist sicher.' : 'Trumpf nimmt dem Alleinspieler die Stiche weg.'
    if (m.master(best)) return 'In dieser Farbe kann niemand mehr höher legen.'
    return PTS[best[1]] < 4 ? 'Eine kleine Karte riskiert wenig Augen.' : solo ? 'Diese Farbe musst du früh spielen, solange du noch Trümpfe hast.' : 'Diese Farbe tut dem Alleinspieler am ehesten weh.'
  }
  if (nimmt(best)) return T(best) && !T(s.lead) ? pot ? `Im Stich liegen ${pot} Augen, dafür lohnt sich ein Trumpf.` : 'Mit diesem Trumpf kommst du ans Spiel.' : ok.some(c => !nimmt(c)) ? pot ? `Du holst ${pot} Augen und kommst ans Spiel.` : 'Du nimmst den Stich und bestimmst, was als Nächstes kommt.' : 'Den Stich bekommst du mit jeder Karte, diese ist die günstigste.'
  if (z && nimmt(z)) return T(z) && !T(s.lead) ? 'Hier lohnt sich kein Trumpf, der ist später mehr wert.' : 'Diesen Stich kannst du laufen lassen.'
  return s.cur === s.mate ? 'Der Stich liegt gerade bei deinem Partner.' : PTS[best[1]] < 4 ? 'Den Stich bekommst du nicht, also Augen sparen.' : 'Von deinen Karten ist diese am ehesten entbehrlich.'
}
// Warum diese zwei druecken?
export function warumDrueck(h, k, drop) {
  const rest = h.filter(c => !drop.includes(c)), s = [], neben = (a, f) => a.filter(c => c[0] === f && !isTrump(c, k)), n = points(drop)
  if (k === 'N') return 'Weg mit den Karten, mit denen du am ehesten einen Stich bekommst.'
  const leer = SUITS.filter(f => neben(h, f).length && !neben(rest, f).length), zehn = drop.find(c => c[1] === 'T' && !h.includes(c[0] + 'A') && neben(h, c[0]).length < 3)
  if (leer.length) s.push(`${leer.map(f => FARBE[f]).join(' und ')} ${leer.length > 1 ? 'sind' : 'ist'} dann ganz weg, da kannst du stechen.`)
  if (zehn) s.push(`Die ${kname(zehn)} hätte leicht jemand geholt.`)
  if (n >= 10) s.push(`Außerdem liegen schon ${n} Augen bei dir.`.replace(/^Außerdem l(.*)$/, s.length ? 'Außerdem l$1' : `So liegen schon ${n} Augen bei dir.`))
  return s.join(' ') || (drop.every(c => !isTrump(c, k) && c[1] !== 'A') ? 'So behältst du deine Trümpfe und Asse.' : 'So gewinnst du am öftesten.')
}

// ---------- Fragen ----------
// t: stich (wer bekommt ihn), augen (wie viele liegen), wert (Spielwert), reizen, drueck, karte, zahl (Truempfe), stand (Augen)
const W = Math.random, misch = a => shuffle(a.slice()), eins = a => a[W() * a.length | 0], rund = (x, o) => { const u = [...new Set([x, ...o])].filter(y => y >= 0).slice(0, 3).sort((a, b) => a - b); return { o: u, a: u.indexOf(x) } }
function stich() { // Buben und Trumpf sollen oft vorkommen, der Stich muss moeglich sein
  for (;;) { const k = eins('CSHDCSHDG'), c = misch(DECK).slice(0, 3), f = W() * 3 | 0, t = c.map((x, i) => [(f + i) % 3, x]), n = c.filter(x => isTrump(x, k)).length; if (n === 3 || (!n && c[1][0] !== c[0][0] && c[2][0] !== c[0][0] && W() < .8) || (n === 0 && W() < .5)) continue; return { k: 1, t: 'stich', s: k, c: t, a: winner(t, k) } }
}
function augen() { for (;;) { const c = misch(DECK).slice(0, 3), n = points(c); if (n < 7) continue; return { k: 1, t: 'augen', c: c.map((x, i) => [i, x]), ...rund(n, misch([n + (c.some(x => x[1] === 'T') ? 1 : 2), n - (c.some(x => x[1] === 'A') ? 1 : 2), n + 7])) } } }
function wert() { for (;;) { const h = misch(DECK).slice(0, 10), k = SUITS.slice().sort((a, b) => strength(h, b) - strength(h, a))[0]; if (trumps(k).filter(c => h.includes(c)).length < 5) continue; const { n } = matadors(h, k); if (n > 4 || (n === 1 && W() < .6)) continue; const x = gameValue(h, k); return { k: 2, t: 'wert', h, s: k, ...rund(x, [n * BASE[k], (n + 2) * BASE[k]]) } } }
// Ein paar Stiche aus einem echten Spielverlauf, danach wird gezaehlt
function zaehlen(art) {
  for (;;) {
    const g = deal(W() * 3 | 0), d = art === 'zahl' ? 0 : W() * 3 | 0, k = SUITS.slice().sort((a, b) => strength(g.hands[d], b) - strength(g.hands[d], a))[0]; if (trumps(k).filter(c => g.hands[d].includes(c)).length < 5) continue
    Object.assign(g, { declarer: d, phase: 'play', turn: g.fore, lead: g.fore, contract: { k, hand: true, ouvert: false, schneider: false, schwarz: false } })
    const n = 3 + (W() * 2 | 0); while (g.trace.length < 3 * n) { const p = g.turn, v = { me: p, hand: g.hands[p], declarer: d, contract: g.contract, trick: g.trick, trace: g.trace, skat: null }; play(g, p, ruleCard(v, 'mittel')) }
    if (art === 'stand') { const x = g.pts[0]; if (x < 12) continue; return { k: 7, t: 'stand', d, s: k, c: g.trace, ...rund(x, misch([x - 3, x + 4, x + 10, x - 10])) } }
    const eigen = g.hands[0].filter(c => isTrump(c, k)).length, x = 11 - eigen - g.trace.filter(t => isTrump(t[1], k)).length; if (x < 1) continue
    return { k: 7, t: 'zahl', s: k, c: g.trace, h: g.hands[0], ...rund(x, misch([x - 1, x + 1, x + 2])) }
  }
}
const viele = (n, f) => { const o = [], da = new Set(); while (o.length < n) { const q = f(), id = JSON.stringify(q); if (!da.has(id)) { da.add(id); o.push(q) } } return o }
// Reihenfolge der Antworten mischen, damit sie nichts verraet
export const ordne = q => { if (!['drueck', 'karte'].includes(q.t)) return q; const i = misch([...q.o.keys()]); return { ...q, o: i.map(j => q.o[j]), ...(q.w ? { w: i.map(j => q.w[j]) } : {}), a: i.indexOf(q.a) } }
const bank = (F, k, n) => { const g = {}; for (const q of misch(F.filter(q => q.k === k))) (g[q.t === 'reizen' ? 'r' + q.a : q.g?.replace(/^null./, 'null') || q.t] ??= []).push(q); const r = misch(Object.values(g)), o = []; for (let i = 0; o.length < n && r.some(x => x.length); i++) { const q = r[i % r.length].pop(); if (q) o.push(q) } return o }
export function fragen(k, F, n = PRUEFUNG) {
  const h = Math.ceil(n * .4), o = k === 1 ? [...viele(n - h, stich), ...viele(h, augen)] : k === 2 ? [...viele(h, wert), ...bank(F, 2, n - h)] : k === 7 ? [...viele(n - h, () => zaehlen('zahl')), ...viele(h, () => zaehlen('stand'))] : bank(F, k, n)
  return misch(o).map(ordne)
}

// Gezielt ueben: thema, spiel und seite wie in ki/prompts.js, leere Auswahl wird Schritt fuer Schritt weiter gefasst
export function auswahl(s, F, { thema = 'egal', spiel = 'egal', seite = 'egal' }, n = 8) {
  const th = { reizen: q => q.t === 'reizen', druecken: q => q.t === 'drueck', ausspielen: q => q.t === 'karte' && !lage(q.r).trick.length, legen: q => q.t === 'karte' && lage(q.r).trick.length > 0 }[thema] || (q => thema !== 'egal' || spiel === 'egal' && seite === 'egal' || q.t === 'karte')
  const art = q => { const k = q.t === 'karte' ? q.r.k : q.g[0]; return k === 'N' ? 'null' : k === 'G' ? 'grand' : 'farbe' }, sp = q => spiel === 'egal' || art(q) === spiel, se = q => seite === 'egal' || q.t !== 'karte' || (q.r.d ? 'gegenspiel' : 'allein') === seite
  const l = [q => th(q) && sp(q) && se(q), q => th(q) && sp(q), th].map(f => F.filter(f)).find(a => a.length) || F
  s.runde = { k: 0, q: thema === 'zaehlen' ? fragen(7, F, n) : misch(l).slice(0, n).map(ordne), i: 0, ok: [], w: null }
}

// ---------- Fragen aus eigenen Spielen ----------
// Zu jedem Spiel im Verlauf liegen die Fehler dabei: [Stelle, Verlust, beste Karte, Bereich, weitere schwache Karte]
export const GEBIET = { angriff: 4, stechen: 4, druecken: 3, ausspiel: 5, schmieren: 5, sparen: 5, mitspiel: 5, null: 6 }
export function eigene(log, fort, n = 8) {
  const o = []
  for (const x of log.slice().reverse()) for (const [i, loss, best, area, dritte] of x.v || []) {
    const id = `${x.t}.${i}`, g = x.g, c = g.contract; if (o.length >= n) return o; if (loss <= 20 || fort.includes(id) || c.ouvert || g.trace[i]?.[0] !== 0) continue
    const mein = g.declarer === 0, alle = mein && !c.hand ? [...g.dealt[0], ...g.found].filter(y => !g.skat.includes(y)) : g.dealt[0], weg = g.trace.slice(0, i).filter(t => !t[0]).map(t => t[1])
    const r = { d: g.declarer, k: c.k, h: alle.filter(y => !weg.includes(y)), t: g.trace.slice(0, i), f: g.fore, b: g.bid.value, ...(mein && !c.hand ? { s: g.skat } : {}), ...(c.hand ? { x: 1 } : {}) }, q = { k: c.k === 'N' || c.k === 'G' ? 6 : GEBIET[area] || 4, t: 'karte', r, o: [best, g.trace[i][1], ...(dritte ? [dritte] : [])], a: 0, id, d: x.t, nm: x.namen }
    if (gut(q)) o.push(ordne(q))
  }
  return o
}

// ---------- Stand ----------
const karte = c => DECK.includes(c), karten = a => Array.isArray(a) && a.every(karte), zug = a => Array.isArray(a) && a.every(t => [0, 1, 2].includes(t?.[0]) && karte(t[1])), spiel = k => typeof k === 'string' && 'CSHDGN'.includes(k) && k.length === 1
export function gut(q) {
  if (!q || !(q.k >= 1 && q.k <= KAP) || !Number.isInteger(q.a) || q.a < 0) return false
  const o = Array.isArray(q.o) && q.a < q.o.length
  return ({ stich: () => spiel(q.s) && zug(q.c) && q.c.length === 3 && q.a < 3, augen: () => o && zug(q.c), wert: () => o && karten(q.h) && spiel(q.s), reizen: () => karten(q.h) && q.a < 2 && spiel(q.g), drueck: () => o && karten(q.h) && spiel(q.g) && q.o.every(karten), zahl: () => o && zug(q.c) && karten(q.h) && spiel(q.s), stand: () => o && zug(q.c) && spiel(q.s),
    karte: () => { try { const r = q.r; return o && karten(r.h) && zug(r.t) && spiel(r.k) && [0, 1, 2].includes(r.d) && [0, 1, 2].includes(r.f) && karten(q.o) && q.o.every(c => legal(r.h, lage(r).trick, r.k).includes(c)) } catch (e) { return false } } }[q.t] || (() => false))()
}
export function sauber(x) {
  const d = { ...frisch(), wer: 'ruth' }; if (x?.v !== 1) return d
  for (let k = 1; k <= KAP; k++) { const z = x.kap?.[k]; if (z) d.kap[k] = { best: Math.max(0, Math.min(PRUEFUNG, z.best | 0)), l: Array.isArray(z.l) ? z.l.map(v => v ? 1 : 0).slice(-20) : [], gelesen: !!z.gelesen } }
  const r = x.runde, ok = r && Array.isArray(r.q) && r.q.length && r.q.every(gut) && Array.isArray(r.ok) && r.ok.length <= r.q.length && r.i >= 0 && r.i < r.q.length
  return { ...d, fort: Array.isArray(x.fort) ? x.fort.filter(s => typeof s === 'string').slice(-300) : [], wdh: (Array.isArray(x.wdh) ? x.wdh : []).filter(w => gut(w?.q) && Number.isFinite(w.am)).slice(-40), runde: ok ? { ...r, w: r.w ?? null } : null }
}
export const pruefung = (s, k, F) => { s.runde = { k, q: fragen(k, F), i: 0, ok: [], w: null } }
export function mischung(s, F, mein = [], n = 8) {
  const q = [...dran(s).slice(0, 4).map(w => w.q), ...mein.slice(0, 3)], ks = [1, 2, 3, 4, 5, 6, 7].filter(k => s.kap[k]?.l.length || s.kap[k]?.gelesen || geschafft(s, k)), pool = ks.length ? ks.sort((a, b) => (quote(s, a) ?? 0) - (quote(s, b) ?? 0)).slice(0, 4) : [2, 4, 5]
  for (let i = 0; q.length < n; i++) q.push(...fragen(pool[i % pool.length], F, 4).slice(0, 1)); s.runde = { k: 0, q, i: 0, ok: [], w: null }
}
// Naechstes Kapitel: zuerst, was in den gespielten Spielen am meisten kostet, sonst der Reihe nach
export function rat(s, teuer) { const k = GEBIET[teuer]; if (k && !geschafft(s, k)) return { k, art: teuer }; for (let i = 1; i <= KAP; i++) if (!geschafft(s, i)) return { k: i }; return { k: 0 } }
