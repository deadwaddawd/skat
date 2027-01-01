// Ablauf, Anzeige und Bedienung. Regeln stehen in engine.js, Bot-Entscheidungen in ai.js (laufen im Worker).
import * as E from './engine.js'
import { who, beer, cup, fingers, cardFace, ruhigeKarte, cardName, label, SYM, SUITNAME, suitIcon, wall, tischwand, weiter, raum, sign } from './art.js'
import { FIG, line, bidWord } from './talk.js'
import { WORDS } from './words.js'
import { poke, air, keepTime, wandel } from './leben.js'
import * as sound from './sound.js'
import { run as lauf, startRun, stopRun } from './testlauf.js'
import { decode, summary } from './sim.js'
import { LOOKS, setLook, ruhig } from './looks.js'
import { FARBEN, namen, gutNamen, tisch, schild, starttisch, skatMasse } from './ruhig.js'
import { freshStats, cleanStats, FEATS, countGame, countMatch } from './stats.js'
import { freshNotes, cleanNotes, takeNotes, noteBid, niveau, opponent, partner, fixed, read, AREAS } from './notes.js'
import { brain, ask, loadBrain, vorrat } from './brain.js'
// Gewinnchance des besten Farbspiels nach Trumpfzahl vor dem Skat, gemessen mit tools/skatfragen.mjs
const TRUMPFZAHL = [[4, 40], [5, 65], [6, 85], [7, 97]]
const MODELLE = ['D', 'G', 'N'].flatMap(g => [0, 1, 2].map(i => `${g}_${i}`))
import { SYMBOLE, NAME, LANG, sauber, nameVon, symbolVon, bild, alsText, anwenden, link, ausLink, fest, apfel, uhrPlatz } from './symbol.js'
import * as P from './poker.js'
import * as SG from './skatguide.js'
import * as KI from './ki/ui.js'
import * as B from './skat/blaetter.js'
import * as W from './skat/wertung.js'
import { MODI, art, titel, punkte, vorbei } from './skat/modi.js'
import { VERSIONS, VERSION } from './version.js'
import { sichern, lesen, einspielen } from './sichern.js'

const $ = s => document.querySelector(s), app = $('#app'), KEY = 'stammtisch.v1'
const LEVELS = ['auto', 'leicht', 'mittel', 'schwer'], LNAME = { auto: 'Automatisch', leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }
const fresh = () => ({
  v: 1, opp: ['lena', 'otto'], level: { mia: 'auto', otto: 'auto', lena: 'auto' }, match: null, stats: freshStats(), notes: freshNotes(), elo: W.neu(),
  set: { len: 12, seeger: false, four: false, help: true, eyes: false, calm: false, one: false, art: 'partie', flott: false, rueck: true, farbe: 'gruen', zeichen: '', titel: '', uhr: true, dunkel: false, neu: false, contra: false, bock: false, ramsch: 0, sound: true, buzz: true },
  dev: { on: false, level: 80, tip: true, auto: false, speed: 1, mins: 1, code: '', count: false, fix: false, opp: 60, look: '' }, namen: namen(3)
})
let S = fresh(), neuer = null
const ui = { view: 'start', sel: [], kind: null, ann: {}, sheet: null, say: {}, mood: {}, hold: null, helpFor: null, help: null, busy: null }
let run = 0, wake = null, ruhe

// ---------- Speichern ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { /* dann ohne */ } }
function restore(raw) {
  if (!raw || raw.v !== 1) return
  const d = fresh(), s = { ...d, ...raw, set: { ...d.set, ...raw.set }, dev: { ...d.dev, ...raw.dev }, level: { ...d.level, ...raw.level } }
  if (!Array.isArray(s.opp) || s.opp.length !== 2 || s.opp.some(o => !FIG[o])) s.opp = d.opp
  for (const k in s.level) if (!LEVELS.includes(s.level[k])) s.level[k] = 'auto'
  if (s.match && !(s.match.g?.hands?.length === 3 && s.match.seats?.length === 3)) s.match = null
  if (!FARBEN[s.set.farbe]) s.set.farbe = 'gruen'
  if ('symbol' in s.set) { if (s.set.symbol !== 'fuchs' || s.set.titel) s.set.zeichen = s.set.symbol; delete s.set.symbol } // Version 17: Fuchs war dort nur voreingestellt
  if (!LOOKS.some(l => l[0] === s.dev.look)) s.dev.look = ''
  delete s.set.look // bis Version 14 stand hier das Design; die alten gibt es jetzt nur im Testmodus
  if (!gutNamen(s.namen, 3)) s.namen = d.namen
  if (s.match && !gutNamen(s.match.namen, 2)) s.match.namen = namen(2, s.namen)
  for (const k of ['level', 'opp']) if (!(s.dev[k] >= 0 && s.dev[k] <= 100)) s.dev[k] = d.dev[k]
  if (![1, 3].includes(s.dev.mins)) s.dev.mins = 1
  if (typeof s.dev.code !== 'string') s.dev.code = ''
  if (![1, 3, 10, 0].includes(s.dev.speed)) s.dev.speed = 1
  if (!MODI[s.set.art]) s.set.art = 'partie'
  s.elo = W.sauber(s.elo); s.stats = cleanStats(s.stats); s.notes = cleanNotes(s.notes); delete s.skill; S = s
}
// Die letzten 100 Spiele, getrennt vom Spielstand, damit das staendige Speichern schnell bleibt
const LKEY = 'stammtisch.log'; let LOG = []
function loadLog() { try { const a = JSON.parse(localStorage.getItem(LKEY)); LOG = Array.isArray(a) ? a.filter(x => x?.g?.dealt?.length === 3 && x.g.result && Array.isArray(x.g.trace) && x.seats?.length === 3 && Number.isFinite(x.p)).slice(-100) : [] } catch (e) { LOG = [] } }
function logGame(p) {
  const { seats, namen } = M(), { dealer, fore, dealt, skat, found, declarer, contract, bid, trace, result, contra, bock } = G(), { quotes, ...r } = result
  const t = Date.now(); G().lt = t
  LOG.push(JSON.parse(JSON.stringify({ t, p, seats, namen, g: { dealer, fore, dealt, skat, found, declarer, contract, bid: { value: bid.value, top: bid.top }, trace, result: r, contra, bock } }))); LOG = LOG.slice(-100); saveLog()
}
const saveLog = () => { try { localStorage.setItem(LKEY, JSON.stringify(LOG)) } catch (e) { /* dann ohne Liste */ } }
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch (e) { return null } }

// ---------- Partie ----------
const M = () => S.match, G = () => S.match?.g
// Namen: im ruhigen Aussehen zufaellig und fuer eine ganze Partie gleich (S.namen gehoert zur naechsten), in den alten Designs von den Figuren
const nameIn = (m, p) => !p ? 'Du' : ruhig() ? m?.namen?.[p - 1] || 'Gegner ' + p : FIG[m.seats[p]].name
const nameOf = p => nameIn(M(), p), platzName = f => ruhig() ? S.namen[S.opp.indexOf(f)] : FIG[f].name
const bot = p => {
  const id = M().seats[p], g = G(), role = g.contract && g.declarer === p ? 'solo' : 'def', k = M().skill
  if (S.level[id] !== 'auto') return { id, ...fixed(S.level[id], { duSolo: !!g.contract && g.declarer === 0, solo: role === 'solo', mate: !!g.contract && g.declarer !== null && g.declarer !== 0 && g.declarer !== p, mut: FIG[id].mut }) }
  // Automatisch: spielst du allein, zaehlt dein Niveau als Alleinspieler, sonst das im Gegenspiel. Dein Partner spielt etwas besser als der Gegner
  const mine = g.contract && g.declarer === 0 ? 'solo' : 'def', own = S.dev.on && S.dev.fix ? S.dev.opp : k?.[mine] ?? 50, lv = g.contract && g.declarer !== null && g.declarer !== 0 && g.declarer !== p ? partner(own) : own
  return { id, ...opponent(lv, role === 'solo', FIG[id].mut) }
}
const leadRel = (g, p) => (g.fore - p + 3) % 3 // wer kommt heraus, vom Spieler aus gezaehlt
const relTop = (g, p) => [0, 1, 2].map(i => i ? g.bid.top[(p + i) % 3] : 0)

function newMatch() {
  S.match = { seats: [null, ...S.opp], namen: S.namen.slice(0, 2), art: S.set.art, len: S.set.len, seeger: S.set.seeger && S.set.art === 'partie', rules: S.set.art === 'ramsch' ? { contra: false, bock: false, ramsch: 1 } : { contra: S.set.contra, bock: S.set.bock, ramsch: S.set.ramsch }, bock: 0, rr: 0, skill: null, n: 0, rows: [], sum: [0, 0, 0], dealer: Math.floor(Math.random() * 3), g: null }; S.namen = namen(3, S.namen)
  nextGame()
}
function nextGame(again) {
  const m = M(); let force = false
  if (!again) {
    weiter(4); m.n++; m.dealer = (m.dealer + 1) % 3; m.isBock = m.bock > 0
    if (m.isBock) { m.bock--; if (!m.bock && m.rules?.ramsch === 2) m.rr = 3 } else if (m.rr > 0) { m.rr--; force = true }
  }
  if (art(m) === 'ramsch') force = true
  m.g = E.deal(m.dealer); m.g.bock = !!m.isBock; if (force) E.ramsch(m.g)
  m.lim = null; m.skill = { ...S.notes.bot } // gilt fuer das ganze Spiel
  Object.assign(ui, { sel: [], kind: null, ann: {}, sheet: null, say: {}, mood: {}, hold: null, helpFor: null, help: null, deal: true, an: null, past: null, turn: null, news: [] })
  document.querySelector('.fox')?.remove(); clearCards(); save(); go()
}

// Warten, das ein Tipp auf den Tisch abkuerzt
let skip = null
const pace = () => (S.set.flott && ui.view === 'table' ? .5 : 1) * (!S.dev.on ? 1 : S.dev.speed ? 1 / S.dev.speed : 0), rush = () => pace() < .2 // Testmodus: Tempo
const sleep = ms => new Promise(r => { const t = setTimeout(done, ms * pace()); function done() { clearTimeout(t); skip = null; r() } skip = done })
const calm = () => S.set.calm

function say(p, text, big) { ui.say[p] = { text, big }; bubbles(); clearTimeout(say['t' + p]); say['t' + p] = setTimeout(() => { delete ui.say[p]; bubbles() }, big ? 1900 : 2600) }
let quiet = 3
function chat(kind, p, chance = .4) { // hoechstens alle paar Zuege ein Spruch
  if (calm() || !p || --quiet > 0 || Math.random() > chance) return
  quiet = 4; say(p, line(kind, M().seats[p], G()?.contract?.k))
}
function moods(o) { ui.mood = o; scene() }

async function go() {
  const id = ++run, alive = () => id === run && ui.view === 'table'; ui.view = 'table'; draw()
  try { while (alive() && await step(alive)) save() } catch (e) { console.error(e); ui.busy = null }
}
async function limits() {
  const m = M(), g = m.g
  if (!m.lim) m.lim = Promise.all([1, 2].map(p => ask('limit', g.hands[p], { ...bot(p), lead: leadRel(g, p) })))
  const l = await m.lim; if (M() === m && m.g === g) m.lim = l
  return l
}
// Ein Schritt im Ablauf. false = der Mensch ist dran oder das Spiel ist aus
async function step(alive) {
  const g = G(), p = g.phase === 'bid' ? E.bidder(g) : g.turn
  if (g.phase === 'done') {
    const r = g.result, neu = M().rows.length < M().n
    if (neu && r.over && !calm()) { draw(); await sleep(1100); if (!alive()) return false; for (const q of [1, 2]) { ui.mood[q] = 'sauer'; say(q, q === g.declarer ? 'Überreizt …' : 'Ohhh.', true) } draw(); await sleep(1300); if (!alive()) return false }
    if (neu && (r.schneider || r.schwarz)) fox()
    ui.sheet = 'result'; result(); draw(); ui.lernt = study(); return false }
  if (g.phase === 'passed' && M().rules?.ramsch) {
    ui.busy = 'Alle passen: Ramsch!'; draw(); await sleep(1700); ui.busy = null; if (!alive()) return false
    E.ramsch(g); return true
  }
  if (g.reAsk) { // Kontra steht im Raum, der Alleinspieler antwortet
    const d = g.declarer; if (d === 0) { ui.sheet = 're'; draw(); return false }
    ui.think = d; draw(); const yes = await ask('wantRe', E.viewFor(g, d), bot(d)); await sleep(1000); if (!alive()) return false
    E.re(g, yes); ui.think = null; if (yes) shout(d, 're'); draw(); if (yes) await sleep(1200); return alive()
  }
  if (g.phase === 'passed') {
    draw(); chat('neu', 1, 1); ui.busy = 'Alle passen, neu geben.'; draw(); await sleep(1700); ui.busy = null
    if (alive()) nextGame(true); return false
  }
  if (p === 0) {
    if (g.phase === 'bid' || g.phase === 'pick') help(); M().t = Date.now()
    const now = g.phase + g.trace.length + g.bid.log.length; if (ui.turn !== now) { ui.turn = now; sound.buzz(12) }
    draw(); return false
  }
  const t0 = Date.now(), least = async ms => { const d = ms - (Date.now() - t0); if (d > 0) await sleep(d) }
  ui.think = p; draw()
  if (g.phase === 'bid') {
    const l = await limits(); await least(850); if (!alive()) return false
    const hear = g.bid.turn === 'hear', v = E.bidValue(g), yes = v <= l[p - 1]
    E.bidStep(g, yes); sound.play('klopf'); ui.think = null; say(p, yes ? (hear ? 'Ja.' : bidWord(v) + '?') : 'Passe.', true)
    return true
  }
  const o = { ...bot(p), lead: leadRel(g, p), bid: g.bid.value, top: relTop(g, p) }
  if (g.phase === 'pick') {
    const h = await ask('chooseHand', g.hands[p], o); await least(900); if (!alive()) return false
    if (h) { E.playHand(g); E.declare(g, h); announce(p) } else { E.takeSkat(g); say(p, 'Ich nehme auf.', false) }
    ui.think = null; draw(); await sleep(700); return alive()
  }
  if (g.phase === 'discard') {
    const x = await ask('chooseGame', g.hands[p], o); await least(1300); if (!alive()) return false
    E.declare(g, { k: x.k, ouvert: x.ouvert }, x.drop); announce(p); ui.think = null; draw(); await sleep(1300); return alive()
  }
  if (M().rules?.contra && E.canContra(g, p) && await ask('wantContra', E.viewFor(g, p), bot(p))) {
    await least(900); if (!alive()) return false
    E.contra(g, p); ui.think = null; shout(p, 'kontra'); draw(); await sleep(1400); return alive()
  }
  const c = await ask('chooseCard', E.viewFor(g, p), bot(p)); await least(calm() ? 550 : 800); if (!alive()) return false
  ui.think = null; await put(p, c.card, alive); return alive()
}
const gameName = c => SUITNAME[c.k] + (c.hand ? ' Hand' : '') + (c.ouvert ? ' Ouvert' : c.schwarz ? ', Schwarz angesagt' : c.schneider ? ', Schneider angesagt' : '')
const shout = (p, kind) => { sound.play('kontra'); sound.buzz([30, 50, 30]); if (p) say(p, line(kind, M().seats[p]), true) }
function announce(p) { say(p, gameName(G().contract) + '!', true) }

async function put(p, c, alive) {
  const g = G(), lead = g.trick[0]?.[1], worth = E.points([c])
  const w = E.play(g, p, c), free = g.contract.k === 'R'; ui.sel = []; sound.play('karte')
  if (lead && E.isTrump(c, g.contract.k) && !E.isTrump(lead, g.contract.k)) fx('stich', 520) // Trumpf sticht: der Tisch wackelt
  if (w === null) { draw(); return }
  const pot = E.points(g.last.cards.map(t => t[1])), solo = g.declarer
  ui.hold = g.last; const mine = q => free ? q !== w : (q === solo) === (w === solo)
  ui.mood = {}; for (const q of [1, 2]) if (pot >= (free ? 8 : 14)) ui.mood[q] = mine(q) ? 'froh' : 'sauer'
  draw()
  if (solo === 0 && w !== 0 && pot >= 14) fx('zwinker', 900) // die Gegner zwinkern sich zu
  if (free) { if (w && pot >= 13) chat('weg', w, .5) } else if (p && p !== w && p !== solo && w !== solo && worth >= 10) chat('schmieren', p, .7)
  else if (w && pot >= 13) chat('stich', w, .5)
  else for (const q of [1, 2]) if (!mine(q) && pot >= 14) chat('weg', q, .4)
  save(); await sleep(calm() ? 1100 : 1500)
  if (!alive()) return
  ui.hold = null; ui.mood = {}; ui.sweep = w; sound.play('stich'); draw(); ui.sweep = null; await sleep(260)
}

function result() {
  const m = M(), g = m.g, r = g.result; if (m.rows.length >= m.n) return
  const s = punkte(m, r, g.declarer), solo = p => p === g.declarer, up = r.k === 'R' ? s[0] >= 0 : r.won === solo(0); if (m.rules?.bock && E.startsBock(g)) { m.bock = (m.bock || 0) + 3; r.bock = true }
  sound.play(up ? 'gewonnen' : 'verloren'); sound.buzz(up ? [20, 40, 20] : 60); m.rows.push({ k: r.k, d: g.declarer, s, won: r.won, x: E.factor(g) }); m.sum = m.sum.map((x, i) => x + s[i]); (m.geg ??= []).push(gegner())
  r.quotes = [1, 2].map(p => ({ who: m.seats[p], mood: (r.k === 'R' ? s[p] >= 0 : solo(p) === r.won) ? 'froh' : 'sauer', text: line(r.k === 'R' ? (s[p] > 0 ? 'marsch' : s[p] < 0 ? 'ramschSchlecht' : 'ramschGut') : solo(p) ? (r.won ? (r.eyes?.[0] < 66 ? 'knapp' : 'gewonnen') : 'verloren') : r.won ? 'dagegen' : 'gehalten', m.seats[p], r.k) }))
  if (counts(g)) logGame(s[0]); else m.dev = true
  ui.news = counts(g) ? countGame(S.stats, g) : []; save()
}
// Nach jedem Spiel schreibt Mia mit; die Analyse liegt dann auch gleich bereit
const gegner = () => { const k = M().skill, f = o => S.level[o] === 'auto' ? S.dev.on && S.dev.fix ? S.dev.opp : k ? (k.solo + k.def) / 2 : 27 : S.level[o]; return M().seats.slice(1).map(f).map(W.kraft) }
async function study() {
  const g = G(), m = M(); if (brain.state !== 'ready' || ui.an || g.contract.k === 'R' || (rush() && S.dev.auto && !counts(g))) return
  ui.an = 'wait'
  try {
    const a = await ask('analyse', g), me = g.bid.log.filter(b => b[0] === 0), out = me.find(b => b[1] === 'passe')
    const lim = g.noted || !me.length ? null : await ask('limit', g.dealt[0], { level: 'schwer', lead: leadRel(g, 0) })
    if (!g.noted && counts(g)) { g.noted = true; qualitaet(m, g, a); if (!g.hilfe) { takeNotes(S.notes, a, g); S.notes.f = [...(S.notes.f || []), ...KI.fehlerSkat({ art: 'skat', g, an: a })].slice(-60) } if (lim !== null && !g.hilfe) noteBid(S.notes, { top: g.bid.top[0], passedAt: out ? out[2] : null, limit: lim }); save() }
    if (G() !== g) return // schon das naechste Spiel: gemerkt ist es trotzdem
    ui.an = a
  } catch (e) { console.error(e); if (G() === g) ui.an = null }
  if (ui.sheet === 'review') draw()
}
// Was die eigenen Entscheidungen wert waren: fuer Wertung, Notizbuch und Fragen aus eigenen Spielen
function qualitaet(m, g, a) {
  const q = m.q ??= { solo: [0, 0], def: [0, 0], gut: 0, n: 0 }, r = q[g.declarer === 0 ? 'solo' : 'def'], d = a.drop
  for (const x of a.moves) { r[0]++; r[1] += x.fit ? 0 : Math.min(40, x.loss); q.n++; q.gut += x.fit || x.loss <= 8 ? 1 : 0 } if (d) { q.n++; q.gut += d.loss <= 12 ? 1 : 0 }
  const x = LOG.find(y => y.t === g.lt); if (x) { x.v = a.moves.filter(y => y.loss > 20 && !y.fit).map(y => [y.i, Math.round(y.loss), y.best, y.area, y.alt.find(z => z[1] > 20)?.[0] || 0]); saveLog() }
}
const wertbar = m => !!MODI[art(m)].wert && !m.dev && !m.hilfe
function werten(m) {
  const platz = 1 + (m.sum[1] > m.sum[0]) + (m.sum[2] > m.sum[0]); if (m.q?.n) S.notes.p = [...(S.notes.p || []), { d: Date.now(), a: art(m), n: m.rows.length, r: platz, g: m.q.gut, z: m.q.n }].slice(-12)
  if (!wertbar(m) || !m.geg?.length) return; S.elo = W.werten(S.elo, { geg: m.geg.flat().reduce((a, b) => a + b, 0) / m.geg.flat().length, sum: m.sum, spiele: m.rows.length, q: m.q }); m.e = S.elo.h.at(-1).v
}
async function endMatch() {
  const m = M(), lern = ui.lernt; if (m.over) return; m.over = true
  ui.news = m.dev || !MODI[art(m)].wert ? [] : countMatch(S.stats, m.sum, m.seats.slice(1).map(o => S.level[o])); ui.sheet = 'final'; save(); draw()
  await lern?.catch(() => {}); werten(m); save(); if (ui.sheet === 'final') draw() // die letzte Analyse kann noch laufen
}

// ---------- Kleine Momente ----------
function fx(cls, ms) { if (calm() || rush()) return; const el = $('#scene'); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(fx[cls]); fx[cls] = setTimeout(() => el.classList.remove(cls), ms) }
const still = () => rush() || calm() || matchMedia('(prefers-reduced-motion:reduce)').matches
function fox() { // der Fuchs tanzt bei Schneider oder Schwarz ueber den Tisch
  if (still() || ruhig()) return
  const el = document.createElement('div'); el.className = 'fox'; el.innerHTML = `<div>${who('fuchs')}</div>`; app.append(el); setTimeout(() => el.remove(), 3600)
}
// Karten fliegen in Gruppen zu den Mitspielern, der Skat bleibt kurz in der Mitte
function dealing() {
  if (still()) return
  const root = $('#cards'), w = 40 * L.u, from = { x: L.W / 2 - w / 2, y: R.tisch ? R.tisch.y + R.tisch.h / 2 - w * .7 : L.H * .4 }; if (R.tisch) from.x = R.tisch.x + R.tisch.w / 2 - w / 2
  sound.play('geben')
  const fly = (to, delay, stay) => { const el = document.createElement('div'); el.className = 'k'; el.style.width = w + 'px'; el.style.zIndex = 90; el.innerHTML = cardFace('#'); root.append(el)
    const a = `translate(${from.x}px,${from.y}px)`, b = `translate(${to.x - (stay ? 0 : w / 2)}px,${to.y - w * .7}px) rotate(${stay ? 0 : 160}deg) scale(${stay ? 1 : .7})`
    el.animate([{ transform: a, opacity: 0 }, { transform: a, opacity: 1, offset: .15 }, { transform: b, opacity: 1, offset: stay ? .4 : .85 }, { transform: b, opacity: stay ? 1 : 0, offset: stay ? .85 : 1 }, { transform: b, opacity: 0 }], { duration: stay ? 1500 : 420, delay, fill: 'both', easing: 'ease-out' }).finished.then(() => el.remove(), () => el.remove()) }
  ;[3, 4, 3].forEach((n, r) => { for (const p of [1, 2]) for (let i = 0; i < n; i++) fly(headAt(p), r * 260 + p * 60 + i * 28) })
  for (const i of [-1, 1]) fly({ x: from.x + i * w * .55, y: from.y + w * .7 }, 230, true)
}
// Wer lange ueberlegt, wird beobachtet: Otto trommelt, Mia rueckt die Brille, Lena wippt
let idle; const watch = () => { clearTimeout(idle); $('#scene').classList.remove('warten'); if (calm() || ui.view !== 'table' || ui.sheet) return; const g = G(), me = g && (g.turn === 0 || (g.phase === 'bid' && E.bidder(g) === 0)); if (me) idle = setTimeout(() => $('#scene').classList.add('warten'), 7000) }

// ---------- Zuege des Menschen ----------
function myBid(yes) { const g = G(); if (E.bidder(g) !== 0 || g.phase !== 'bid') return; E.bidStep(g, yes); sound.play('klopf'); save(); go() }
function myContra() { const g = G(); if (!E.canContra(g, 0)) return; E.contra(g, 0); ui.sel = []; shout(0, 'kontra'); save(); go() }
function myRe(yes) { const g = G(); ui.sheet = null; E.re(g, yes); if (yes) shout(0, 're'); save(); go() }
function tapCard(c) {
  const g = G(); if (!g || g.turn !== 0 || ui.hold) return
  if (g.phase === 'discard') { ui.sel = ui.sel.includes(c) ? ui.sel.filter(x => x !== c) : [...ui.sel.slice(-1), c]; return draw() }
  if (g.phase !== 'play' || !E.legal(g.hands[0], g.trick, g.contract.k).includes(c)) return
  if (S.set.one || ui.sel[0] === c) return myCard(c)
  ui.sel = [c]; draw()
}
async function myCard(c) {
  const g = G(); if (g.turn !== 0 || g.phase !== 'play' || ui.hold) return
  const id = ++run, alive = () => id === run && ui.view === 'table'
  await put(0, c, alive); save(); if (alive()) go()
}
function pickup(hand) { const g = G(); if (g.phase !== 'pick') return; hand ? E.playHand(g) : E.takeSkat(g); if (!hand) ui.neu = g.found; ui.sel = []; ui.kind = null; ui.ann = {}; save(); draw() }
// Spiele mit Tipps oder Autopilot zaehlen nicht fuer Statistik und Notizbuch, ausser man will es so
const counts = g => !g.dev || S.dev.count
function myGame() {
  const g = G(), k = ui.kind; if (!k || (g.phase === 'discard' && ui.sel.length !== 2)) return
  E.declare(g, { k, ...ui.ann }, ui.sel); ui.sel = []; ui.neu = null; save(); go()
}
async function analyse() {
  ui.sheet = 'review'; const past = ui.past
  if (past) { // altes Spiel aus der Liste: nur ansehen, nichts mehr notieren
    if (past.an) return; draw(); if (brain.state !== 'ready') await loadBrain()
    past.an = brain.state === 'ready' ? await ask('analyse', past.g).catch(() => 'fail') : 'fail'; if (ui.past === past) draw(); if (past.an === 'fail') past.an = null; return
  }
  const g = G(); if (ui.an) return
  draw(); if (brain.state !== 'ready') await loadBrain()
  if (G() !== g) return
  if (brain.state === 'ready') await (ui.lernt = study()); else ui.an = 'fail'
  draw(); if (ui.an === 'fail') ui.an = null
}
// Reizberatung: was war mit den Karten von Spieler p drin?
async function coach(p = 0) {
  const g = V(), key = `${g.dealt[0].join('')}${p}`; ui.sheet = 'coach'; ui.cp = p; if (ui.coach?.key === key && ui.coach.rows) return
  ui.coach = { key }; draw(); if (brain.state !== 'ready') await loadBrain()
  const r = brain.state === 'ready' ? await ask('coach', g.dealt[p], g.contract.hand ? g.skat : g.found, { lead: (g.fore - p + 3) % 3 }).catch(() => null) : null
  if (ui.coach.key === key) { ui.coach = r ? { key, ...r, rows: r.before } : { key, fail: true }; if (ui.sheet === 'coach') draw() }
}
// ---------- Testmodus: Tipps und Autopilot ----------
// Oeffnet sich unter „Ueber das Spiel“: dreimal auf eine freie Flaeche tippen, Code GIG
async function devMove(g) {
  const lv = S.dev.level, o = { ...opponent(lv, g.contract && g.declarer === 0, 0), lead: leadRel(g, 0), bid: g.bid.value, top: relTop(g, 0) }
  if (g.reAsk) { const yes = await ask('wantRe', E.viewFor(g, 0), o); return { do: yes ? 're' : 'nore', text: yes ? 'Re sagen' : 'kein Re' } }
  if (g.phase === 'bid') { if (ui.devLim?.g !== g || ui.devLim.lv !== lv) ui.devLim = { g, lv, v: await ask('limit', g.hands[0], o) }; const v = E.bidValue(g), yes = v <= ui.devLim.v; return { do: yes ? 'bid' : 'pass', text: yes ? (g.bid.turn === 'hear' ? 'Ja' : v + ' sagen') : 'Passen' } }
  if (g.phase === 'pick') { const h = await ask('chooseHand', g.hands[0], o); return { do: h ? 'hand' : 'take', text: h ? 'Hand spielen' : 'Skat aufnehmen' } }
  if (g.phase === 'declare') { const h = await ask('chooseHand', g.hands[0], { ...o, force: true }) || { k: 'G' }; return { do: 'declare', k: h.k, ouvert: h.ouvert, drop: [], text: gname(h) + 'ansagen' } }
  if (g.phase === 'discard') { const x = await ask('chooseGame', g.hands[0], o); return { do: 'declare', k: x.k, ouvert: x.ouvert, drop: x.drop, text: `${x.drop.map(c => SYM[c[0]] + label(c)).join(' ')} drücken, ${gname(x).trim()}` } }
  if (M().rules?.contra && E.canContra(g, 0) && await ask('wantContra', E.viewFor(g, 0), o)) return { do: 'kontra', text: 'Kontra' }
  const c = (await ask('chooseCard', E.viewFor(g, 0), o)).card; return { do: 'play', card: c, text: SYM[c[0]] + label(c) }
}
function devAct(t) {
  if (t.do === 'next') return DO.next()
  if (t.do === 'play') return myCard(t.card)
  if (t.do === 'declare') { ui.kind = t.k; ui.ann = t.ouvert ? { ouvert: true } : {}; ui.sel = t.drop; return myGame() }
  DO[t.do]()
}
function dev() {
  const d = S.dev, g = G(); document.querySelectorAll('.rat').forEach(e => e.classList.remove('rat'))
  if (!d.on || !(d.tip || d.auto) || ui.view !== 'table' || !g || ui.hold || ui.busy) return
  const done = g.phase === 'done' && ui.sheet === 'result', mine = g.reAsk ? g.declarer === 0 : g.phase === 'bid' ? E.bidder(g) === 0 : ['pick', 'discard', 'declare', 'play'].includes(g.phase) && g.turn === 0
  if (!mine && !(done && d.auto)) { ui.tip = null; return }
  const key = [M().n, g.phase, g.trace.length, g.bid.log.length, g.reAsk, g.contra, d.level].join()
  if (ui.tip?.key !== key || ui.tip.g !== g) {
    const t = ui.tip = { key, g }; if (!done) g.dev = true
    ;(done ? Promise.resolve({ do: 'next', text: '' }) : devMove(g)).then(x => { if (ui.tip === t) { Object.assign(t, x); draw() } }, e => console.error(e)); return
  }
  const t = ui.tip; if (!t.do) return
  if (d.auto && !t.timer && (!ui.sheet || ui.sheet === 're' || done)) t.timer = setTimeout(() => { t.timer = 0; if (ui.tip === t && S.dev.on && S.dev.auto && ui.view === 'table' && !ui.hold && (!ui.sheet || ui.sheet === 're' || ui.sheet === 'result')) { ui.tip = null; devAct(t); draw() } }, done ? Math.max(500, 2600 * pace()) : 800 * pace())
  if (done) return
  const drop = (t.drop || []).filter(c => !ui.sel.includes(c)), mark = t.do === 'play' ? [nodes.get(t.card), ui.sel[0] === t.card && $('#bar [data-do=play]')]
    : t.do === 'declare' ? drop.length ? drop.map(c => nodes.get(c)) : [ui.kind !== t.k ? $(`[data-kind=${t.k}]`) : t.ouvert && !ui.ann.ouvert ? $('[data-opt=ouvert]') : $('#bar [data-do=declare]')] : [$(`${t.do.endsWith('re') ? '#sheet' : '#bar'} [data-do=${t.do}]`)]
  mark.forEach(e => e && e.classList.add('rat'))
}
// Testlauf: viele Spiele gleichzeitig ohne Anzeige
async function testRun() {
  const d = S.dev, bot = S.notes.bot; ui.runFail = null; ui.copied = ''; awake()
  try {
    const code = await startRun({ lv: d.level, bs: d.fix ? d.opp : Math.round(bot.solo), bd: d.fix ? d.opp : Math.round(bot.def), fix: +d.fix, seats: [null, ...S.opp] }, d.mins * 60, () => { if (ui.sheet === 'lauf') draw() })
    if (code) { d.code = code; save() }
  } catch (e) { console.error(e); ui.runFail = 'Der Testlauf hat nicht geklappt. Schließ andere Apps und versuch es noch mal.' }
  if (ui.sheet === 'lauf') draw()
}
let seenRun = {}
const lastRun = () => { const c = S.dev.code; if (!c) return null; if (seenRun.c !== c) { try { const x = decode(c); seenRun = { c, o: x.o, s: summary(x.games) } } catch (e) { seenRun = { c } } } return seenRun.s ? seenRun : null }
async function copyRun() {
  try { await navigator.clipboard.writeText(S.dev.code); ui.copied = 'Kopiert. Jetzt im Chat einfügen.' } catch (e) { const t = $('#zahlen'); t?.focus(); t?.select(); ui.copied = 'Bitte die markierten Zahlen von Hand kopieren.' }
  const m = $('#kopiert'); if (m) m.textContent = ui.copied
}
async function help() {
  const g = G(); if (!S.set.help || ui.helpFor === g || (rush() && S.dev.auto)) return
  ui.helpFor = g; ui.help = null
  if (brain.state === 'loading') await loadBrain()
  const v = await ask('advice', g.dealt[0], { lead: leadRel(g, 0) }).catch(() => null)
  if (ui.helpFor === g) { ui.help = v || { fail: true }; if (G() === g && ['bid', 'pick'].includes(g.phase)) draw() }
}

// ---------- Anzeige ----------
let L = {}
const melder = document.createElement('i'); melder.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:1px;height:env(safe-area-inset-top,0px)'; app.append(melder)
function measure() {
  const wurzel = document.documentElement.style; wurzel.setProperty('--uhr', '0px'); const gemeldet = melder.offsetHeight; ui.uhr = uhrPlatz(gemeldet, app.clientHeight > app.clientWidth); wurzel.setProperty('--uhr', (S.set.uhr ? ui.uhr : 0) + 'px')
  const W = app.clientWidth, H = app.clientHeight, cs = getComputedStyle(document.documentElement), px = n => { const d = document.createElement('i'); d.style.cssText = `position:absolute;width:var(${n})`; app.append(d); const v = d.offsetWidth; d.remove(); return v }
  const land = W > H * 1.05, safe = { t: px('--top'), b: px('--bot'), l: px('--lft'), r: px('--rgt') }
  const u = land ? Math.max(.72, Math.min(1.5, Math.min((W - safe.l - safe.r) / 860, H / 420))) : Math.max(.78, Math.min(1.5, Math.min(W / 412, H / 780)))
  document.documentElement.style.fontSize = 16 * Math.max(.86, u) + 'px'
  L = { W, H, land, u, safe }
}
function regions(n) { // n = Karten auf der Hand
  const { W, H, land, u, safe } = L, disc = ['discard', 'declare'].includes(G()?.phase) && G().turn === 0
  if (ruhig()) return skatMasse(L, n, disc)
  if (land) {
    const side = Math.min(150, Math.max(104, W * .155)) + 0, cw = Math.min(H * .235, 118 * u), right = Math.max(124, W * .16)
    const handTop = H - cw * 1.42 * .97 - safe.b
    return { side, sceneH: Math.min(handTop - 46, side * 1.18), cw, rows: 1, handTop, handL: safe.l + 12, handR: W - right - safe.r - 14, mid: { l: safe.l + side + 14, t: 6 + safe.t, r: safe.r + side + 14, b: H - handTop + 14 * u }, bar: { r: safe.r + 12, w: right - 8, b: 12 + safe.b } }
  }
  const sceneH = safe.t + Math.max(96, Math.min(190, H * (disc ? .155 : .21))), barH = 66 + safe.b, rows = n > 7 ? 2 : 1, per = Math.ceil(n / rows)
  const room = H - sceneH - 28 - barH, want = Math.min(room * (disc ? .43 : .5), H * .36), cw = Math.min(W * .235, 112 * u, (W - 20) / (per > 5 ? 4.9 : 4.55), rows === 2 ? want / 2.35 : want / 1.6)
  const handH = rows === 2 ? Math.min(cw * 2.95, want) : cw * 1.42 + 14
  return { sceneH, cw, rows, per, handH, handTop: H - barH - handH - 4, handL: 10, handR: W - 10, mid: { l: 12, t: sceneH + 34, r: 12, b: barH + handH + 26 }, bar: { l: 14, r: 14, b: 13 + safe.b } }
}
let R = {}
const px = o => Object.entries(o).map(([k, v]) => `${k}:${v}px`).join(';')
const HEAD = {}
function headAt(p) { // Mitte des Gesichts, fuer Sprechblasen und Kartenwege
  if (p === 0) return { x: L.W / 2, y: L.H }
  if (R.tag) return { x: R.tag[p][0], y: R.tag[p][1] }
  if (L.land) return { x: p === 1 ? L.safe.l + R.side / 2 : L.W - L.safe.r - R.side / 2, y: R.sceneH * .5 }
  return { x: p === 1 ? L.W * .17 : L.W * .83, y: R.sceneH * .6 }
}
// Ruhiges Aussehen: Kopfzeile, Tisch und Namensschilder. Unter dem Namen steht beim Reizen, was jemand macht, danach der Punktestand
function stand(p) {
  const g = G(), b = g.bid
  if (g.phase !== 'bid') return ['pick', 'discard', 'declare'].includes(g.phase) ? g.declarer === p ? 'spielt' : 'passt' : `${sgn(M().sum[p])} Punkte`
  return b.out[p] ? 'passt' : b.say === p ? b.turn === 'hear' ? `reizt ${E.bidValue(g)}` : 'überlegt' : b.hear === p ? b.turn === 'hear' ? 'überlegt' : 'hört' : 'wartet'
}
function augen() { // „Augen mitzaehlen“ aus den Einstellungen
  const g = G(), c = g.contract; if (!S.set.eyes || !c || !['play', 'done'].includes(g.phase)) return ''
  return c.k === 'R' ? `Augen ${g.eyes[0]}` : c.k === 'N' ? '' : `Augen ${g.pts[0] + (g.declarer === 0 && !c.hand ? E.points(g.skat) : 0)} : ${g.pts[1]}`
}
function ruhigeSzene() {
  const g = G(), m = M(), { W } = L, u = R.u, now = g.phase === 'bid' ? E.bidder(g) : g.turn, k = R.kopf, tip = S.dev.on && ui.tip?.text ? `<br>${S.dev.auto ? 'Auto' : 'Tipp'}: ${ui.tip.text}` : ''
  const an = p => ui.hold ? ui.hold.win === p : now === p && g.phase !== 'done' && !ui.busy, aus = p => p && (g.phase === 'bid' ? g.bid.out[p] : ['pick', 'discard', 'declare'].includes(g.phase) && g.declarer !== p), t = R.tisch
  const html = `<div class="kopfz" style="left:${k.l}px;right:${k.r}px;top:${k.t}px"><span>${[titel(m), g.bock ? 'Bock' : '', 'Du ' + sgn(m.sum[0]), augen()].filter(Boolean).join(' · ')}${tip}</span><button class="menu" data-do="menu" aria-label="Menü"><i></i><i></i></button></div>`
    + (t ? tisch(t.x, t.y, t.w, t.h, t.r, u) + [1, 2, 0].map(p => schild(nameOf(p), ...R.tag[p], p ? stand(p) : '', { u: L.u, rand: W, g: g.dealer === p, cls: an(p) ? 'on' : aus(p) ? 'out' : '' })).join('') : '')
  if (html !== HEAD.html) $('#scene').innerHTML = HEAD.html = html
}
function scene() {
  if (ui.view !== 'table') return
  if (ruhig()) return ruhigeSzene()
  const g = G(), m = M(), { W, land, safe } = L, h = R.sceneH, kb = Object.keys(FIG).find(f => !m.seats.includes(f))
  const now = g.phase === 'bid' ? E.bidder(g) : g.turn
  const tag = p => { const solo = g.declarer === p && g.contract; return `<div class="pl ${solo ? 'solo' : ''}" style="left:${headAt(p).x}px;top:${land ? h - 2 : h - 1}px">${nameOf(p)}<small>${solo ? 'spielt' : g.contract && g.declarer !== null && g.declarer !== 0 && g.declarer !== p ? 'mit dir' : g.phase === 'bid' && g.dealer === p ? 'gibt' : ''}</small></div>`.replace('<small></small>', '') }
  const cls = p => ui.think === p ? 'think' : g.phase === 'bid' && g.bid.out[p] ? 'back' : now === p ? 'now' : ''
  const mood = p => ui.mood[p] || (ui.think === p ? 'denkt' : g.phase === 'bid' && !g.bid.out[p] ? 'froh' : 'ruhig')
  const fig = (id, x, y, s, c, md) => `<div class="fig f-${id} ${c}" style="${px({ left: x, top: y, width: s, height: s })}">${who(id, md)}</div>`
  const slate = `<div class="slate" style="left:${land ? safe.l + 10 : 9}px;top:${land ? h + 40 : safe.t + 8}px">${titel(m).replace(' von ', '/')}${g.bock ? '<br>Bock: doppelt' : ''}${S.dev.on && ui.tip?.text ? `<br>${S.dev.auto ? 'Auto' : 'Tipp'}: ${ui.tip.text}` : ''}</div>`
  const menu = `<button class="menu" data-do="menu" aria-label="Menü" style="right:${safe.r + 10}px;top:${land ? h + 38 : safe.t + 8}px"><i></i><i></i><i></i></button>`
  const thing = (id, x, y, s) => `<div class="thing" style="${px({ left: x, top: y - s * 1.2, width: s })}">${id === 'mia' ? cup() : beer()}</div>`, drum = (id, x, y, s) => id === 'otto' ? `<div class="drum" style="${px({ left: x, top: y, width: s })}">${fingers()}</div>` : ''
  let s
  if (land) {
    const box = (p, x) => { const w = R.side, k = Math.min(w, h - 16); return `<div class="box" style="${px({ left: x, top: 0, width: w, height: h })}">${tischwand(w, h)}${air()}${fig(m.seats[p], (w - k) / 2, h - k - 4, k, cls(p), mood(p))}</div><div class="rim" style="${px({ left: x, top: h - 8, width: w, height: 32 })}"></div>` + thing(m.seats[p], p === 1 ? x + w - k * .27 : x + 4, h - 3, k * .22) + drum(m.seats[p], x + w * (p === 1 ? .04 : .68), h - 14, k * .24) }
    s = box(1, safe.l) + box(2, W - safe.r - R.side) + tag(1) + tag(2)
  } else {
    const k = Math.min(W * .33, h - safe.t - 6, 190), kk = k * .74
    s = tischwand(W, h) + `<div class="box" style="${px({ left: 0, top: 0, width: W, height: h })}">${air()}</div>` + fig(kb, W / 2 - kk / 2, h - kk + 4, kk, '', 'ruhig') + fig(m.seats[1], W * .17 - k / 2, h - k + 5, k, cls(1), mood(1)) + fig(m.seats[2], W * .83 - k / 2, h - k + 5, k, cls(2), mood(2))
    s += `<div class="rim" style="left:0;right:0;top:${h - 5}px;height:32px"></div>` + thing(m.seats[1], W * .325, h, k * .2) + thing(m.seats[2], W * .63, h, k * .2) + [1, 2].map(p => drum(m.seats[p], p === 1 ? 3 : W - k * .24 - 3, h - 13, k * .24)).join('') + tag(1) + tag(2) + `<div class="pl quiet" style="left:50%;top:${h}px">${FIG[kb].name} schaut zu</div>`
  }
  const html = s + slate + menu; if (html !== HEAD.html) { $('#scene').innerHTML = HEAD.html = html; keepTime($('#scene')) } wandel($('#scene'), raum(), still())
}
function bubbles() {
  if (ui.view !== 'table') { $('#bubbles').innerHTML = ''; return }
  if (ruhig()) { $('#bubbles').innerHTML = [1, 2].filter(p => ui.say[p] && R.tisch).map(p => `<div class="bub ${p === 1 ? 'l' : 'r'}" style="top:${R.tag[p][1] + 17 * L.u}px;${p === 1 ? `left:${Math.max(8, R.tag[1][0] - 56 * R.u)}` : `right:${Math.max(8, L.W - R.tag[2][0] - 56 * R.u)}`}px">${ui.say[p].text}</div>`).join(''); return }
  $('#bubbles').innerHTML = [1, 2].filter(p => ui.say[p]).map(p => {
    const b = ui.say[p], h = headAt(p), off = L.land ? R.side * .5 + 8 : L.W * .13, y = L.land ? R.sceneH * .3 : Math.max(L.safe.t + 6, R.sceneH * .16)
    return `<div class="bub ${b.big ? 'loud' : ''} ${p === 1 ? 'l' : 'r'}" style="top:${y + (p === 2 && !L.land && ui.say[1] ? 40 * L.u : 0)}px;${p === 1 ? `left:${h.x + off}` : `right:${L.W - h.x + off}`}px">${b.text}</div>`
  }).join('')
}

// Karten sind feste Elemente, die nur ihr Ziel wechseln; dadurch laufen sie von selbst animiert
const nodes = new Map()
function clearCards() { nodes.clear(); $('#cards').innerHTML = '' }
function cards() {
  const want = new Map(), g = G(); if (ui.view !== 'table' || !g) return clearCards()
  const k = g.contract?.k || ui.kind, H = E.sortHand(g.hands[0], k), { W, land, u } = L, disc = g.phase === 'discard' && g.turn === 0
  const mine = g.phase === 'play' && g.turn === 0 && !ui.hold, ok = mine ? E.legal(g.hands[0], g.trick, k) : null
  R = regions(H.length); const w = R.cw, lift = 16 * u
  const klasse = (c, sel) => 'mine' + (ok && !ok.includes(c) ? ' dim' : '') + (sel ? ' sel' : '') + (disc && ui.neu?.includes(c) && !sel ? ' neu' : ''), tr = ui.hold ? ui.hold.cards : g.trick, open = g.contract?.ouvert && g.declarer !== 0 && g.phase === 'play'
  if (ruhig()) {
    H.forEach((c, i) => { const sel = ui.sel.includes(c), [x, y] = R.karte[i]; want.set(c, { c, x, y: y - (sel ? 16 * R.u : 0), rot: 0, w, z: 20 + i, cls: klasse(c, sel), i }) })
    tr.forEach(([p, c], i) => { const tief = open && !land ? R.tisch.h * .14 : 0, [x, y] = R.spot[p]; want.set(c, { c, x: x - R.tw / 2, y: y - R.tw * .71 + (p ? tief * 1.6 : tief * .4), rot: 0, w: R.tw, z: 60 + i, cls: ui.hold?.win === p ? 'win' : '', from: p }) })
    if (open) { const o = E.sortHand(g.hands[g.declarer], k), ow = R.offen.w, st = Math.min(ow * .9, (R.tisch.w * .86 - ow) / 9), mx = R.tisch.x + R.tisch.w / 2; o.forEach((c, i) => want.set(c, { c, x: mx - (st * (o.length - 1) + ow) / 2 + i * st, y: R.offen.y, rot: 0, w: ow, z: 5 + i, cls: '', from: g.declarer })) }
  } else {
  const rows = R.rows === 2 ? [H.slice(0, Math.ceil(H.length / 2)), H.slice(Math.ceil(H.length / 2))] : [H]
  rows.forEach((row, r) => {
    const span = R.handR - R.handL, n = row.length, stp = n > 1 ? Math.min((span - w) / (n - 1), w * (land ? .9 : .92)) : 0, x0 = R.handL + (span - w - stp * (n - 1)) / 2
    row.forEach((c, i) => {
      const t = i - (n - 1) / 2, sel = ui.sel.includes(c), y = R.handTop + (R.rows === 2 ? r * (R.handH - w * 1.42 - 6) : 6) + t * t * 1.1 * u
      want.set(c, { c, x: x0 + i * stp, y: y - (sel ? lift : 0), rot: t * (land ? .8 : 1.3), w, z: 20 + r * 12 + i, cls: klasse(c, sel), i: r * 5 + i })
    })
  })
  // Stich
  const mid = { x: W / 2, t: R.mid.t, b: L.H - R.mid.b }, free = mid.b - mid.t - (land ? 58 : 60) * u - (open ? 62 * u : 0)
  const tw = land ? Math.min(free / 1.42 / 1.16, 128 * u) : Math.min(W * .295, free / 1.42 / 1.3, 170), top = mid.t + (land ? 30 : 32) * u + (open ? 62 * u : 0) + (land ? 0 : Math.max(0, free - tw * 1.42 * 1.4) * .5)
  const spot = { 1: land ? [-1.02, 0, -8] : [-.93, .02, -7], 2: land ? [1.02, 0, 8] : [.93, .02, 7], 0: land ? [0, .16, -1] : [0, free / tw / 1.42 > 1.45 ? .4 : .28, -1] }
  tr.forEach(([p, c], i) => { const s = spot[p]; want.set(c, { c, x: mid.x - tw / 2 + s[0] * tw, y: top + s[1] * tw * 1.42, rot: s[2], w: tw, z: 60 + i, cls: ui.hold && ui.hold.win === p ? 'win' : '', from: p }) })
  // Offene Karten beim Ouvert
  if (open) { const o = E.sortHand(g.hands[g.declarer], k), ow = 44 * u, st = Math.min(ow * .82, (W - R.mid.l - R.mid.r - ow) / 9); o.forEach((c, i) => want.set(c, { c, x: mid.x - (st * (o.length - 1) + ow) / 2 + i * st, y: mid.t + 30 * u, rot: 0, w: ow, z: 5 + i, cls: '', from: g.declarer })) }
  }
  const root = $('#cards'), tf = o => `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) rotate(${o.rot}deg)`
  for (const [c, el] of nodes) if (!want.has(c)) {
    nodes.delete(c); const to = headAt(ui.sweep ?? 0); el.style.transform = `translate(${to.x - 30}px,${to.y}px) scale(.35)`; el.style.opacity = 0; el.classList.remove('win'); setTimeout(() => el.remove(), 330)
  }
  for (const [c, o] of want) {
    let el = nodes.get(c)
    if (!el) {
      el = document.createElement('button'); el.dataset.card = c; el.innerHTML = cardFace(c); el.setAttribute('aria-label', cardName(c)); nodes.set(c, el); root.append(el)
      const a = o.from ? headAt(o.from) : { x: W / 2, y: L.H * .4 }; el.className = 'k'; el.style.width = o.w + 'px'; el.style.transform = `translate(${a.x - o.w / 2}px,${a.y - o.w / 2}px) scale(.5)`
      if (ui.deal && !calm()) el.style.transitionDelay = o.i * 45 + 'ms'
      el.offsetWidth
    } else el.style.transitionDelay = ''
    el.className = 'k ' + o.cls; el.tabIndex = o.cls.includes('mine') ? 0 : -1
    el.style.zIndex = o.z; el.style.width = o.w + 'px'; el.style.transform = tf(o)
  }
  if (ui.deal) { ui.deal = false; if (!g.bid.log.length && !g.trace.length) dealing() }
}

const wo = (k, t) => `<button class="wort" data-word="${k}">${t}</button>`
const gname = x => x.k ? SUITNAME[x.k] + (x.ouvert ? ' Ouvert' : '') + ' ' : ''
const helpText = h => h.fail ? 'Reizhilfe gerade nicht da' : !h.skat && !h.hand ? 'Reizhilfe: lieber passen' : [h.skat && `${gname(h.skat) || 'Dein Blatt '}bis ${h.skat.bis}`, h.hand && `${h.skat ? '' : 'nur '}aus der Hand: ${gname(h.hand)}bis ${h.hand.bis}`].filter(Boolean).join('<br>').replace(/^n/, 'N')
const btn = (d, t, c = '', off) => `<button class="btn ${c}" data-do="${d}" ${off ? 'disabled' : ''}>${t}</button>`
const sym = k => suitIcon(k)
function ruhigeMitte() {
  const g = G(), me = g.turn === 0 || (g.phase === 'bid' && E.bidder(g) === 0), el = $('#mid'), { land } = L, m = R.mid, bar = [], disc = ['discard', 'declare'].includes(g.phase) && me, klein = R.klein
  const spielt = ['play', 'done'].includes(g.phase) && !ui.busy; el.style.cssText = spielt ? 'inset:0' : `left:${m.l}px;top:${m.t}px;right:${m.r}px;${disc ? '' : `bottom:${m.b}px`}`; el.className = spielt ? 'spielt' : disc ? 'wahlf' : ''
  let s = ''
  if (ui.busy) s = `<div class="titel">${ui.busy}</div>`
  else if (g.phase === 'bid') {
    const b = g.bid, v = E.bidValue(g), i = b.i, on = me && !ui.think, ask = b.turn === 'hear', von = Math.max(0, Math.min(E.BIDS.length - 5, i - 1)), wer = E.bidder(g)
    s = `<div>${on ? b.stage === 3 ? 'Alle passen. Spielst du?' : ask ? nameOf(b.say) + ' reizt dich' : 'Du reizt ' + nameOf(b.hear) : wer === null ? '' : nameOf(wer) + ' überlegt'}</div><div class="big">${v}</div><div class="chips">${E.BIDS.slice(von, von + 5).map(x => `<span class="${x === v ? 'on' : ''}">${x}</span>`).join('')}</div>`
    if (S.set.help) {
      const h = ui.help, t = ui.helpFor !== g || h === null ? 'rechnet …' : helpText(h).replace(/^Reizhilfe:? /, '').replace('<br>', ', ')
      s += `<div class="rhilfe"><span>Reizhilfe:</span> ${t}</div>`; if (R.tisch.h > 285 * R.u) s += `<div class="werte">${[...E.SUITS, 'G'].map(k => `${SUITNAME[k]} ${E.gameValue(g.hands[0], k)}`).join(' · ')}</div>`
    }
    bar.push(btn('pass', 'Passen', '', !on), btn('bid', on ? (ask ? `Ja, ${v}${land ? '' : ' halte ich'}` : `${v} sagen`) : 'Moment …', 'm', !on))
  } else if (g.phase === 'pick' && me) {
    const h = ui.helpFor === g && S.set.help ? ui.help : null, blind = h?.hand && g.bid.value > (h.skat?.bis || 0)
    s = `<div class="titel gr">Du spielst!</div><div class="leise">${blind ? `Für ${g.bid.value} reicht dein Blatt wohl nur ${wo('hand', 'aus der Hand')}, also ohne den ${wo('skat', 'Skat')}.` : `Gereizt bis ${g.bid.value}. ${wo('hand', 'Hand')} oder ${wo('skat', 'Skat')}?`}</div><div class="zwei" style="--w:${Math.min(78, R.tisch.h / R.u * (land ? .3 : .26)) * R.u}px">${cardFace('#').repeat(2)}</div>`
    bar.push(...(blind ? [btn('take', 'Skat aufnehmen'), btn('hand', 'Hand spielen', 'm')] : [btn('hand', 'Hand spielen'), btn('take', 'Skat aufnehmen', 'm')]))
  } else if (disc) {
    const hand = g.phase === 'declare', bid = g.bid.value, k = ui.kind, need = 2 - ui.sel.length, over = k && k !== 'N' && E.gameValue(g.hands[0], k, hand) < bid
    const tile = q => { const v = E.gameValue(g.hands[0], q, hand, q === 'N' && ui.ann.ouvert), low = v < bid, no = q === 'N' && !E.canNull(g, true); return `<button class="tile ${k === q ? 'on' : ''} ${low ? 'low' : ''}" data-kind="${q}" ${no ? 'disabled' : ''}>${SUITNAME[q]}${'GN'.includes(q) ? '' : ' ' + SYM[q]}<small>${v}${low ? `, unter ${bid}` : ''}</small></button>` }
    const opt = (o, t) => `<button class="opt ${ui.ann[o] ? 'on' : ''}" data-opt="${o}">${t}</button>`, info = hand ? 'Aus der Hand' : over ? `Das reicht nur mit Schneider für ${bid}` : need ? `Noch ${need === 2 ? 'zwei Karten' : 'eine Karte'} drücken` : `Gedrückt: ${E.points(ui.sel)} Augen für dich`
    s = `<div class="titel">${klein && !land ? (over && !hand ? info : 'Was spielst du?') : 'Was spielst du?'}</div>${klein && !land ? '' : `<div class="${over && !hand ? '' : 'leise'}">${info}</div>`}<div class="tiles" style="--zh:${R.tl}px">${[...E.SUITS.slice().reverse(), 'G', 'N'].map(tile).join('')}</div>`
    if (k === 'N') s += `<div class="opts">${opt('ouvert', 'Ouvert (offen)')}</div>`; else if (hand && k) s += `<div class="opts">${opt('schneider', 'Schneider')}${opt('schwarz', 'Schwarz')}${opt('ouvert', 'Ouvert')}</div>`
    const bad = !k || (!hand && need) || (k === 'N' && !E.canNull(g, ui.ann.ouvert))
    bar.push(btn('declare', !k ? 'Spiel wählen' : !hand && need ? `Noch ${need} drücken` : SUITNAME[k] + ' ansagen', 'm', bad))
  } else if (spielt) {
    const c = g.contract, on = me && !ui.hold && g.phase === 'play', l = g.trick[0], free = c.k === 'R', open = c.ouvert && g.declarer !== 0 && g.phase === 'play', t = R.tisch, spiel = `${SUITNAME[c.k]}${'GNR'.includes(c.k) ? '' : ' ' + SYM[c.k]}${c.hand && !free ? ' Hand' : ''}${c.ouvert ? ' Ouvert' : ''}`
    const wer = free ? 'jeder für sich' : `${g.declarer ? nameOf(g.declarer) + ' spielt' : 'du spielst'}${c.ouvert ? '' : c.schwarz ? ', Schwarz' : c.schneider ? ', Schneider' : ''}`, st = free ? `Deine Stiche ${g.won[0]}` : `${g.contra ? (g.contra > 1 ? 'Re' : 'Kontra') + ' · ' : 'Stiche '}${g.tricks[0]} : ${g.tricks[1]}`
    const lead = l && E.isTrump(l[1], c.k) ? 'Trumpf' : l && SUITNAME[l[1][0]], ok = on && l ? E.legal(g.hands[0], g.trick, c.k) : [], muss = ok.length < g.hands[0].length || ok.every(x => E.isTrump(x, c.k) === E.isTrump(l[1], c.k) && (E.isTrump(x, c.k) || x[0] === l[1][0]))
    const hin = ui.hold ? `Stich geht an ${ui.hold.win ? nameOf(ui.hold.win) : 'dich'}` : on ? l ? `${lead} liegt, ${muss ? land ? 'bedienen' : 'du musst bedienen' : land ? 'freie Wahl' : 'du hast freie Wahl'}` : 'Du kommst raus' : '', mx = t.x + t.w / 2
    s = land ? `<div class="mitte" style="left:${mx}px;top:${open ? R.mitte - 5 * R.u : R.mitte}px"><b>${spiel}</b> <span>${wer}, ${st}</span></div>${open ? '' : `<div class="hin" style="left:${mx}px;top:${R.hin}px">${hin}</div>`}`
      : open ? `<div class="hin" style="left:${mx}px;top:${t.y + 17 * R.u}px">${spiel}</div>${t.h < 230 * R.u ? '' : `<div class="hin" style="left:${mx}px;top:${R.hin}px">${hin || st}</div>`}`
      : `<div class="mitte" style="left:${mx}px;top:${R.mitte}px"><b class="${spiel.length > 13 ? 'eng' : ''}">${spiel}</b><span>${wer}</span><span>${st}</span></div><div class="hin" style="left:${mx}px;top:${R.hin}px">${hin}</div>`
    const x = ui.sel[0]
    bar.push(on && M().rules?.contra && E.canContra(g, 0) ? btn('kontra', 'Kontra') : btn('last', 'Letzter Stich', '', !g.last), btn('play', x ? `${SYM[x[0]]} ${label(x)} spielen` : on ? 'Karte wählen' : ui.hold ? 'Weiter' : 'Moment …', 'm', !(on && x) && !ui.hold))
  } else if (g.phase !== 'passed') s = `<div class="titel">${nameOf(g.turn)} ${g.phase === 'pick' ? 'bekommt das Spiel' : 'drückt zwei Karten'} …</div>`
  if (el.innerHTML !== s) el.innerHTML = s
  const b = $('#bar'), p = R.bar; b.style.cssText = land ? `right:${p.r}px;width:${p.w}px;bottom:${p.b}px` : `left:${p.l}px;right:${p.r}px;bottom:${p.b}px;--bh:${p.h}px;grid-template-columns:${bar.length > 1 ? '32% 1fr' : '1fr'}`; b.innerHTML = bar.join('')
}
function middle() {
  if (ruhig()) return ruhigeMitte()
  const g = G(), me = g.turn === 0 || (g.phase === 'bid' && E.bidder(g) === 0), el = $('#mid'), { land } = L, m = R.mid, bar = []
  el.style.cssText = `left:${m.l}px;top:${m.t}px;right:${m.r}px;bottom:${m.b}px`; el.className = 'on-dark'
  const room = L.H - m.t - m.b, small = room < 250 * L.u
  let s = ''
  if (ui.busy) s = `<div class="hand" style="font-size:1.6rem">${ui.busy}</div>`
  else if (g.phase === 'bid') {
    const b = g.bid, v = E.bidValue(g), i = b.i, on = me && !ui.think, ask = b.turn === 'hear'
    const near = E.BIDS.slice(Math.max(0, i - 1), Math.max(0, i - 1) + (land ? 7 : 6))
    s = `<div class="hand" style="font-size:1.45rem">${on ? b.stage === 3 ? 'Alle passen. Spielst du?' : ask ? nameOf(b.say) + ' reizt dich' : 'Du reizt ' + nameOf(b.hear) : E.bidder(g) === null ? '' : b.turn === 'say' ? `${nameOf(b.say)} überlegt` : `${nameOf(b.hear)} überlegt`}</div>
      <div class="big" ${small ? 'style="font-size:3.4rem"' : ''}>${v}</div>`
    if (!small || land) s += `<div class="chips">${near.map(x => `<span class="chip ${x === v ? 'on' : x < v ? 'old' : ''}">${x}</span>`).join('')}</div>`
    if (S.set.help) {
      const list = [...E.SUITS, 'G'].map(k => [k, E.gameValue(g.hands[0], k)]), h = ui.help
      s += `<div class="pap help"><b>${ui.helpFor !== g || h === null ? 'Reizhilfe rechnet …' : helpText(h)}</b>${small && !land ? '' : `<div>${list.map(([k, x]) => `<span>${SUITNAME[k]}<i class="t${k}">${x}</i></span>`).join('')}</div>`}</div>`
    }
    bar.push(btn('pass', 'Passen', '', !on), btn('bid', on ? (ask ? `Ja, ${v} halte ich` : `${v} sagen`) : 'Moment …', 'm', !on))
  } else if (g.phase === 'pick' && me) {
    const h = ui.helpFor === g && S.set.help ? ui.help : null, blind = h?.hand && g.bid.value > (h.skat?.bis || 0)
    s = `<h2>Du spielst!</h2><div>${blind ? `Für ${g.bid.value} reicht dein Blatt wohl nur ${wo('hand', 'aus der Hand')}, also ohne den Skat aufzunehmen.` : `Gereizt bis ${g.bid.value}. ${wo('skat', 'Skat')} aufnehmen, oder gleich ${wo('hand', 'aus der Hand')} spielen?`}</div><div class="mini gap">${`<div class="c" style="width:${small ? 50 : 66}px">${cardFace('#')}</div>`.repeat(2)}</div>`
    bar.push(...(blind ? [btn('take', 'Skat aufnehmen'), btn('hand', 'Hand spielen', 'm')] : [btn('hand', 'Hand spielen'), btn('take', 'Skat aufnehmen', 'm')]))
  } else if ((g.phase === 'discard' || g.phase === 'declare') && me) {
    const hand = g.phase === 'declare', bid = g.bid.value, k = ui.kind
    const tile = q => {
      const v = E.gameValue(g.hands[0], q, hand, q === 'N' && ui.ann.ouvert), low = v < bid, no = q === 'N' && !E.canNull(g, true)
      return `<button class="tile ${k === q ? 'on' : ''} ${low ? 'low' : ''}" data-kind="${q}" ${no ? 'disabled' : ''}>${SUITNAME[q]} ${q === 'G' || q === 'N' ? '' : sym(q)}<b>${v}</b>${low ? `<small>unter ${bid}</small>` : ''}</button>`
    }
    const opt = (o, t) => `<button class="opt ${ui.ann[o] ? 'on' : ''}" data-opt="${o}">${t}</button>`, need = 2 - ui.sel.length
    const over = k && k !== 'N' && E.gameValue(g.hands[0], k, hand) < bid
    s = `<div class="hand" style="font-size:1.35rem">${hand ? 'Aus der Hand. Was spielst du?' : over ? `Achtung: Das reicht nur mit Schneider für ${bid}.` : need ? `Was spielst du? Noch ${need === 2 ? 'zwei Karten' : 'eine Karte'} drücken` : `Gedrückt: ${E.points(ui.sel)} Augen für dich`}</div>
      <div class="tiles" ${land ? 'style="grid-template-columns:repeat(6,1fr);width:100%"' : ''}>${[...E.SUITS.slice().reverse(), 'G', 'N'].map(tile).join('')}</div>`
    if (k === 'N') s += `<div class="opts">${opt('ouvert', 'Ouvert (offen)')}</div>`
    else if (hand && k) s += `<div class="opts">${opt('schneider', 'Schneider')}${opt('schwarz', 'Schwarz')}${opt('ouvert', 'Ouvert')}</div>`
    const bad = !k || (!hand && need) || (k === 'N' && !E.canNull(g, ui.ann.ouvert))
    bar.push(btn('declare', !k ? 'Spiel wählen' : !hand && need ? `Noch ${need} drücken` : SUITNAME[k] + ' ansagen', 'm', bad))
  } else if (g.phase === 'play' || g.phase === 'done') {
    el.classList.add('play'); const c = g.contract, on = me && !ui.hold && g.phase === 'play', l = g.trick[0]
    const free = c.k === 'R', eyes = S.set.eyes && free ? ` · Augen ${g.eyes[0]}` : S.set.eyes && c.k !== 'N' ? ` · Augen ${g.pts[0] + (g.declarer === 0 && !c.hand ? E.points(g.skat) : 0)} : ${g.pts[1]}` : ''
    s = `<div class="chip">${free ? `Ramsch, jeder für sich · Deine Stiche ${g.won[0]}` : `${g.declarer === 0 ? 'Du spielst' : nameOf(g.declarer) + ' spielt'} ${gameName(c)} ${'GN'.includes(c.k) ? '' : sym(c.k)} · ${g.contra ? (g.contra > 1 ? 'Re' : 'Kontra') + ' · ' : ''}Stiche ${g.tricks[0]} : ${g.tricks[1]}`}${eyes}</div>`
    const lead = l && E.isTrump(l[1], c.k) ? 'Trumpf' : l && SUITNAME[l[1][0]], ok = on && l ? E.legal(g.hands[0], g.trick, c.k) : []
    s += `<div class="hand" style="font-size:1.3rem;text-shadow:0 1px 3px #0009">${ui.hold ? `Stich geht an ${ui.hold.win ? nameOf(ui.hold.win) : 'dich'}` : on ? (l ? (ok.length < g.hands[0].length || ok.every(x => E.isTrump(x, c.k) === E.isTrump(l[1], c.k) && (E.isTrump(x, c.k) || x[0] === l[1][0])) ? `${lead} liegt, du musst bedienen` : `${lead} liegt, du hast freie Wahl`) : 'Du kommst raus') : ''}</div>`
    const x = ui.sel[0]
    bar.push(on && M().rules?.contra && E.canContra(g, 0) ? btn('kontra', 'Kontra') : btn('last', 'Letzter<br>Stich', '', !g.last), btn('play', x ? `${SYM[x[0]]} ${label(x)} spielen` : on ? 'Karte wählen' : ui.hold ? 'Weiter' : 'Moment …', 'm', !(on && x) && !ui.hold))
  } else if (g.phase !== 'passed') s = `<div class="hand" style="font-size:1.6rem">${nameOf(g.turn)} ${g.phase === 'pick' ? 'bekommt das Spiel' : 'drückt zwei Karten'} …</div>`
  if (el.innerHTML !== s) el.innerHTML = s
  const b = $('#bar'), p = R.bar; b.style.cssText = land ? `right:${p.r}px;width:${p.w}px;bottom:${p.b}px` : `left:${p.l}px;right:${p.r}px;bottom:${p.b}px;grid-template-columns:${bar.length > 1 ? '30% 1fr' : '1fr'}`
  b.innerHTML = bar.join('')
}

// Startseite im ruhigen Aussehen: Tisch mit Namen, drei Zeilen zum Weitertippen, ein grosser Knopf
const wertzahl = () => Math.round(S.elo.r).toLocaleString('de-DE'), artname = () => MODI[S.set.art].name + (MODI[S.set.art].lang ? `, ${S.set.len} Spiele` : '')
function ruhigerStart(el) {
  const m = M(), pk = S.set.spiel === 'poker', on = m && !m.over, icon = (d, t, p) => `<button class="ic" data-do="${d}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></button>`, tab = (k, t, an) => `<button data-do="${k}" role="tab" aria-selected="${an}" class="${an ? 'on' : ''}">${t}</button>`, lnk = (d, t) => `<button data-do="${d}">${t}</button>`
  const leute = on ? m.namen : S.namen.slice(0, 2), zeile = (a, l, w) => `<button ${a} aria-label="${l}: ${w}, antippen zum Ändern"><span>${l}</span><b class="lvl">${w}</b></button>`
  const load = laedt() ? `<div class="lade">Die Skat-KI wird geladen: <span class="proz">${Math.round(brain.progress * 100)}</span> %<div class="meter"><i style="width:${brain.progress * 100}%"></i></div></div>` : brain.state === 'failed' ? '<div class="lade">Die Skat-KI ließ sich nicht laden. Bis dahin spielen alle nach einfachen Regeln. <button data-do="reload">Noch mal laden</button></div>' : ''
  const teile = pk ? P.startTeile() : {
    tisch: starttisch(leute.map(n => [n]), [cardFace('CJ'), cardFace('SA')], 1).replace(/<\/div>$/, `<button class="wert" data-do="selo" aria-label="Deine Wertung: ${wertzahl()}">Wertung <b>${wertzahl()}</b></button></div>`), links: [['rules', 'Hausregeln'], ['looks', 'Aussehen'], ['how', 'Bedienung'], ['words', 'Begriffe']],
    zeilen: (on ? m.seats.slice(1) : S.opp).map((f, i) => zeile(`data-lvl="${f}"`, leute[i], LNAME[S.level[f]])).join('') + zeile('data-do="smodi"', on ? 'Nächste Partie' : 'Spiel', artname()) + `<button data-do="slernen" aria-label="Lernen: ${SG.zeile()}"><span>Lernen</span><b class="lvl">${SG.zeile()}</b></button>`,
    knopf: on ? `<div class="weiter">${btn('resume', `Weiterspielen<small>${titel(m)}</small>`, 'm')}${btn('new', 'Neu')}</div>` : btn('new', 'Skat spielen', 'm')
  }
  const hinweis = S.set.neu ? '<div class="blase" role="status"><b>Neues Aussehen</b>Farbe und Karten änderst du hier.</div>' : ''
  const html = `<div class="st ${L.land ? 'quer' : ''}"><div class="oben"><div class="wahl" role="tablist" aria-label="Spiel">${tab('skat', 'Skat', !pk)}${tab('poker', 'Poker', pk)}</div><div class="icons">${icon('stats', 'Statistik', '<path d="M6 19v-6M12 19V5M18 19v-9"/>')}${icon('prefs', 'Einstellungen', '<path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="2.500"/><circle cx="9" cy="16" r="2.500"/>')}</div></div>
    ${teile.tisch}<div class="unten"><div class="opt3">${teile.zeilen}</div><div class="spiele">${teile.knopf}</div><div class="lnk">${teile.links.map(([d, t]) => d === 'looks' ? `<span>${lnk(d, t)}${hinweis}</span>` : lnk(d, t)).join('')}</div></div>
    <div class="fuss">${pk ? '' : load}<button data-do="about">${neuer ? 'Neue Version ist da' : `Über das Spiel, Version ${VERSION}`}</button>${install ? '<button data-do="install">Auf den Startbildschirm legen</button>' : ''}</div></div>`
  if (el._r !== html) { el._r = html; el.style.cssText = ''; delete el.dataset.eng; const f = document.activeElement?.closest?.('#start') && [...el.querySelectorAll('button')].indexOf(document.activeElement); el.innerHTML = html; if (f >= 0) el.querySelectorAll('button')[f]?.focus() }
  if (!start.on) { start.on = true; el.classList.add('ein'); setTimeout(() => el.classList.remove('ein'), 900) }
}
function start() {
  const el = $('#start'); el.hidden = ui.view !== 'start'; if (el.hidden) { start.on = false; return }
  if (ruhig()) return ruhigerStart(el)
  const { W, H, land, safe } = L, sideways = land && H <= 560, w = sideways ? W * .46 : W, fw = Math.min(w, 560) / 3, m = M()
  const kb = Object.keys(FIG).find(f => !S.opp.includes(f)), order = S.set.spiel === 'poker' ? ['mia', 'otto', 'lena'] : [S.opp[0], kb, S.opp[1]]
  const load = laedt() ? `<div><div class="note" style="margin-bottom:5px">Die Skat-KI wird geladen: <span class="proz">${Math.round(brain.progress * 100)}</span> %</div><div class="meter"><i style="width:${brain.progress * 100}%"></i></div></div>` : brain.state === 'failed' ? '<div class="note">Die Skat-KI ließ sich nicht laden. Bis dahin spielen alle nach einfachen Regeln. <button data-do="reload" style="text-decoration:underline;min-height:44px">Noch mal laden</button></div>' : ''
  // Alles passt auf einen Bildschirm: erst die Knoepfe messen, der Raum bekommt den Rest. Wird es eng, ruecken die Knoepfe zusammen (data-eng)
  if (!el.children.length) el.innerHTML = '<div class="room"></div><div class="st"></div>'
  const [room, st] = el.children, on = m && !m.over, put = (e, k, html) => { if (e._h !== k) { e._h = k; e.innerHTML = html(); return true } }
  // Oben umschalten, darunter geht es nur um ein Spiel
  const pk = S.set.spiel === 'poker', tab = (k, t, zeichen) => `<button data-do="${k}" role="tab" aria-selected="${pk === (k === 'poker')}" class="${pk === (k === 'poker') ? 'on' : ''}">${zeichen}${t}</button>`
  const tabs = `<div class="wahl" role="tablist" aria-label="Spiel">${tab('skat', 'Skat', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="11" height="16" rx="2" transform="rotate(-10 8 12)"/><rect x="10" y="4" width="11" height="16" rx="2" transform="rotate(8 15 12)"/></svg>')}${tab('poker', 'Poker', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></svg>')}</div>`
  const skat = () => `<div class="seats">${order.map((f, i) => `<div class="${i === 1 ? 'seat off' : 'seat'}"><button data-swap="${f}" style="width:100%;min-height:44px" aria-label="${FIG[f].name} ${i === 1 ? 'an den Tisch holen' : 'zuschauen lassen'}"><b>${i === 1 ? 'schaut zu' : FIG[f].name}</b><span>${i === 1 ? 'an den Tisch holen' : FIG[f].art}</span></button>${i === 1 ? '' : `<button class="lvl" data-lvl="${f}">${LNAME[S.level[f]]}</button>`}</div>`).join('')}</div>
  <div class="spiele">${on ? `<div class="weiter">${btn('resume', `Weiterspielen<small>${titel(m)}</small>`, 'm')}${btn('new', 'Neu')}</div>` : btn('new', 'Skat spielen', 'm')}</div>
  <div class="two three" style="grid-template-columns:repeat(4,1fr)">${btn('slernen', 'Lernen')}${btn('smodi', 'Spiel')}${btn('looks', 'Aussehen')}${btn('rules', 'Regeln')}</div>${load}`, fuss = pk ? P.fuss() : artname() + '.'
  const list = `${tabs}${pk ? P.startHtml() : skat()}
  <div class="note"><span class="lang">${fuss} </span><button data-do="about" style="text-decoration:underline;min-height:44px">${neuer ? 'Neue Version ist da' : `Über das Spiel, Version ${VERSION}`}</button>${install ? ' <button data-do="install" style="text-decoration:underline;min-height:44px">Auf den Startbildschirm legen</button>' : ''}</div>`
  put(st, list, () => list); st.style.height = ''
  const least = sideways ? 0 : Math.max(safe.t + 82 + fw * .95, 185); let need = 0
  for (const k of sideways ? [1, 2] : [0, 1, 2]) { el.dataset.eng = k; need = st.offsetHeight; if (H - need >= least) break }
  const h = sideways ? H : Math.round(Math.max(least, Math.min(H - need, H * .52))), fits = need + (sideways ? 0 : h) <= H + 1; el.style.overflowY = fits ? 'hidden' : 'auto'; if (fits) { el.scrollTop = 0; st.style.height = H - (sideways ? 0 : h) + 'px' }
  const icon = (d, t, p) => `<button class="ic" data-do="${d}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></button>`
  if (put(room, [w, h, order, pk, S.dev.look, safe.t, safe.r].join(), () => `${wall(w, h)}${air()}${sign()}<div class="icons">${pk ? '' : icon('words', 'Begriffe', '<path d="M12 6.500C9.500 4.600 6 4.200 3 4.800v13.400c3-.6 6.500-.2 9 1.700 2.500-1.900 6-2.300 9-1.700V4.800c-3-.6-6.500-.2-9 1.700zv13.400"/>')}${icon('stats', 'Statistik', '<path d="M5 20v-7M12 20V4M19 20V9" stroke-width="4"/>')}${icon('prefs', 'Einstellungen', '<circle cx="12" cy="12" r="3.200"/><path d="M12 2.500v3.200M12 18.300v3.200M2.500 12h3.200M18.300 12h3.200M5.300 5.300l2.200 2.200M16.500 16.500l2.200 2.200M5.300 18.700l2.200-2.200M16.500 7.500l2.200-2.200" stroke-width="3"/><circle cx="12" cy="12" r="6.300"/>')}</div><div class="trio" style="top:${h - fw * 1.02 - 30}px">${order.map((f, i) => `<div class="f-${f}" style="transform:scale(${pk ? 1 : i === 1 ? .82 : 1.05});transform-origin:50% 100%">${who(f, i === 1 && !pk ? 'ruhig' : 'froh')}</div>`).join('')}</div><div class="rim" style="left:0;right:0;bottom:0;height:38px"></div>${order.map((f, i) => `<div class="pl" style="left:${w / 2 + (i - 1) * fw}px;bottom:6px">${FIG[f].name}</div>`).join('')}`)) { room.style.height = h + 'px'; keepTime(room) }
  if (!start.on) { start.on = true; el.classList.add('ein'); setTimeout(() => el.classList.remove('ein'), 900) }
}

// ---------- Blaetter: Menue, Regeln, Abrechnung ----------
const mini = (cs, gap) => `<div class="mini on-paper ${gap ? 'gap' : ''}">${cs.map(c => `<div class="c">${cardFace(c)}</div>`).join('')}</div>`
// Blaetter zeigen das laufende oder ein altes Spiel aus der Liste
const V = () => ui.past ? ui.past.g : G(), PARTS = { Spiel: 'spiel', Hand: 'hand', Schneider: 'schneider', angesagt: 'angesagt', Schwarz: 'schwarz', Ouvert: 'ouvert' }
const nm = p => nameIn(ui.past || M(), p), sgn = n => n < 0 ? '−' + -n : String(n)
function board(rows) {
  const m = M(), r = m.rows.slice(-rows)
  return `<div class="board"><table><tr><th>Spiel</th>${[0, 1, 2].map(p => `<th>${nm(p)}</th>`).join('')}</tr>${r.map((x, i) => `<tr><td>${m.rows.length - r.length + i + 1} ${SUITNAME[x.k]}${x.x > 1 ? ` ×${x.x}` : ''}</td>${x.s.map(v => `<td>${v ? sgn(v) : ''}</td>`).join('')}</tr>`).join('')}<tr class="sum"><td>Stand</td>${m.sum.map(v => `<td>${sgn(v)}</td>`).join('')}</tr></table></div>`
}
const sprueche = r => `<div class="quotes">${(r.quotes || []).map((q, i) => `<div class="quote">${ruhig() ? `<b>${nm(i + 1)}</b>` : who(q.who, q.mood, 'face')}<p>„${q.text}“</p></div>`).join('')}</div>`
const news = () => (ui.news || []).map(id => `<div class="news"><i>✓</i><span>Neuer Erfolg: <b>${FEATS.find(f => f[0] === id)[1]}</b></span></div>`).join('')
const HOW = `<div><b>Reizen:</b> „Ja“ hält das Gebot, „Passen“ steigt aus.</div><div><b>Drücken:</b> Zwei Karten antippen, dann das Spiel wählen.</div><div><b>Ausspielen:</b> Antippen hebt die Karte, ein zweiter Tipp spielt sie. Dunkle Karten darfst du gerade nicht legen.</div><div><b>Schneller:</b> Ein Tipp auf den Tisch überspringt die Wartezeit.</div><div><b>Drehen:</b> Du kannst das Handy jederzeit drehen.</div>`
// Klappliste am Menueknopf. Reicht der Platz darunter nicht, sitzt sie links daneben.
const PIC = {
  ptable: '<path d="M8.500 6H20M8.500 12H20M8.500 18H20M4 6h.1M4 12h.1M4 18h.1"/>', stipp: '<path d="M9.500 18h5M10.500 21h3M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2h5c0-.8.400-1.500 1-2A6 6 0 0 0 12 3"/>', score: '<path d="M8.500 6H20M8.500 12H20M8.500 18H20M4 6h.1M4 12h.1M4 18h.1"/>', hilfe: '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.800 2.800 0 1 1 4 2.600c-.9.500-1.300 1-1.300 2M12 17v.1"/>',
  prefs: '<circle cx="12" cy="12" r="3.200"/><path d="M12 2.500v3.200M12 18.300v3.200M2.500 12h3.200M18.300 12h3.200M5.300 5.300l2.200 2.200M16.500 16.500l2.200 2.200M5.300 18.700l2.200-2.200M16.500 7.500l2.200-2.200" stroke-width="3"/><circle cx="12" cy="12" r="6.300"/>', dev: '<path d="M9 3h6M10 3v6l-5 9.500A1.700 1.700 0 0 0 6.500 21h11a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 15h9"/>', home: '<path d="M3.500 11.500 12 4l8.500 7.500M6 10v10h12V10M10 20v-6h4v6"/>'
}
function pop(o) {
  const q = $(ui.view === 'poker' ? '#poker .menu' : '#scene .menu').getBoundingClientRect(), a = app.getBoundingClientRect(), row = Math.max(46, 50 * Math.max(.86, L.u)), H = o.length * row + 2, low = q.bottom - a.top + 9, fits = low + H < a.height - 8 - L.safe.b
  return `<nav class="pop" aria-label="Menü" style="--row:${row.toFixed(1)}px;right:${(fits ? a.right - q.right : a.right - q.left + 9).toFixed()}px;top:${Math.max(8, fits ? low : Math.min(q.top - a.top, a.height - H - 8 - L.safe.b)).toFixed()}px">${o.map(([d, t]) => `<button data-do="${d}"><svg viewBox="0 0 24 24" aria-hidden="true">${PIC[d]}</svg>${t}</button>`).join('')}</nav>`
}
const KOSTET = { angriff: 'Ausspiel allein', stechen: 'Stechen', druecken: 'Drücken', ausspiel: 'Ausspiel zu zweit', schmieren: 'Schmieren', sparen: 'Augen sparen', mitspiel: 'Gegenspiel', null: 'Null' }
const SHEETS = {
  smodi: () => B.modi(S.set, L.land, M() && !M().over), stisch: () => B.tisch(S.set), selo: () => B.wertung(S.elo, L.land), swieder: () => B.rueckblick(M(), nm, augen()),
  stich: () => { const a = ui.past ? ui.past.an : ui.an; return a?.moves ? B.stichblatt(V(), a, Math.min(ui.st || 1, V().trace.length / 3), nm, L.land) : '' },
  menu: () => pop([...(SG.amZug() ? [['stipp', 'Tipp von Ruth']] : []), ['score', 'Spielstand'], ['hilfe', 'Hilfe'], ['prefs', 'Einstellungen'], ...(S.dev.on ? [['dev', 'Testmodus']] : []), ['home', 'Startseite']]),
  pmenu: () => pop([...(!ruhig() && P.kannHilfe() || []), ...(P.played() ? [['ptable', 'Hände']] : []), ['hilfe', 'Hilfe'], ['prefs', 'Einstellungen'], ['home', 'Startseite']]),
  hilfe: () => `<div class="pane dark"><h2>So geht’s</h2>${HOW}<div class="two">${btn('words', 'Begriffe')}${btn('rules', 'Hausregeln')}</div>${KI.regel('skat')}${btn('close', 'Weiterspielen', 'm')}</div>`,
  score: () => `<div class="pane dark"><h2>Spielstand</h2>${M().rows.length ? board(36) : '<div>Noch ist kein Spiel zu Ende.</div>'}${btn('close', 'Zurück', 'm')}</div>`,
  how: () => `<div class="pane dark"><h2>So geht’s</h2>${HOW}${btn('close', 'Alles klar', 'm')}</div>`,
  about: () => `<div class="pane dark"><h2>Über das Spiel</h2><div class="fassung"><span><b>Version ${VERSION}</b><small>vom ${VERSIONS[0][1]}, ${neuer ? `neu ist Version ${neuer}` : neuer === 0 ? 'das ist die neueste' : 'gerade nicht geprüft'}</small></span>${neuer ? btn('update', 'Aktualisieren', 'm') : btn('version', 'Was ist neu?')}</div><div>Das Spiel läuft ganz auf deinem Gerät. Karten, Züge und Spielstand verlassen es nicht.</div><div>Gegner auf „Automatisch“ merken sich, wie du spielst, und stellen sich auf dich ein, beim Skat und beim Poker. Auch das bleibt nur hier. <button data-do="tear" style="text-decoration:underline;min-height:44px">Gemerktes löschen</button></div><div>Beim Skat nutzen alle Gegner SkatZero, eine freie Skat-KI von Jimboom7 (MIT-Lizenz): „Leicht“ und „Mittel“ gebremst, „Schwer“ mit voller Stärke. „Automatisch“ passt sich dir an.</div><div>Beim Poker spielt ein eigener Bot, alle gleich stark. Es geht nur um Spielchips.</div><div>Alle Bots kennen nur ihre eigenen Karten und das, was offen auf dem Tisch passiert ist.</div><a href="LICENSES.txt" style="color:inherit;padding:10px 0">Lizenztexte</a>${btn('close', 'Zurück', 'm')}</div>`,
  code: () => `<div class="pane dark"><h2>Code</h2><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" aria-label="Code">${ui.wrong ? '<div>Der Code stimmt nicht.</div>' : ''}<div class="two">${btn('about', 'Zurück')}${btn('unlock', 'Öffnen', 'm')}</div></div>`,
  dev() {
    const d = S.dev, tg = (l, n, key) => `<button class="row ${d[key] ? 'on' : ''}" data-dev="${key}" aria-pressed="${d[key]}"><span>${l}<small>${n}</small></span><i class="tg"></i></button>`
    const range = (key, l) => `<label class="regler"><span>${l}: <b>${d[key]}</b></span><input type="range" min="0" max="100" value="${d[key]}" data-range="${key}"></label>`
    return `<div class="pane pap"><h2>Testmodus</h2><div><div class="lab">Alte Designs, nur hier</div><div class="altd">${[['', 'Aus'], ...LOOKS].map(([k, t]) => `<button class="${d.look === k ? 'on' : ''}" data-alt="${k}" aria-pressed="${d.look === k}">${t}</button>`).join('')}</div><div class="note" style="margin-top:8px">Kanzlerrunde ist Satire: gezeichnete Figuren, alle Sprüche frei erfunden.</div></div>${range('level', 'Niveau der Tipps und des Autopiloten')}${tg('Tipps zeigen', 'Markiert im Spiel, was du drücken sollst', 'tip')}${tg('Autopilot', 'Spielt für dich, auch das nächste Spiel', 'auto')}<div><div class="lab">Tempo</div><div class="seg">${[[1, 'Normal'], [3, '3-fach'], [10, '10-fach'], [0, 'Sofort']].map(([v, t]) => `<button class="${d.speed === v ? 'on' : ''}" data-speed="${v}">${t}</button>`).join('')}</div></div>${tg('Gegner fest einstellen', 'Sonst passen sie sich an wie immer', 'fix')}${d.fix ? range('opp', 'Stärke der Gegner') : ''}${tg('Spiele zählen mit', 'Für Statistik, Liste und Einschätzung', 'count')}${btn('lauf', 'Testlauf: viele Spiele auf einmal')}<div class="two">${btn('devoff', 'Ausschalten')}${btn('close', 'Fertig', 'm')}</div></div>`
  },
  lauf() {
    const d = S.dev, b = S.notes.bot, r = lastRun(), busy = lauf.state !== 'idle', pc = (x, n) => n ? Math.round(x / n * 100) + ' %' : '–', num = x => sgn(Math.round(x * 10) / 10).replace('.', ',')
    const top = `<h2>Testlauf</h2><div>Der Autopilot spielt auf Niveau ${d.level} gegen ${S.opp.map(platzName).join(' und ')}, ${d.fix ? `fest auf Stärke ${d.opp}` : `Stärke wie gerade bei dir (allein ${Math.round(b.solo)}, Gegenspiel ${Math.round(b.def)})`}. Ohne Kontra, Bock und Ramsch.</div>`
    if (busy) return `<div class="pane dark">${top}<div class="lauf"><b>${lauf.done}</b> Spiele fertig</div><div class="note">${lauf.state === 'load' ? 'Die Skat-KI wird mehrfach geladen …' : `Noch ${lauf.left} Sekunden, ${lauf.workers} Tische gleichzeitig`}</div><div class="meter"><i style="width:${lauf.state === 'run' ? 100 - lauf.left / d.mins / .6 : 0}%"></i></div><div class="note">Lass die App so lange offen.</div>${btn('laufstop', 'Jetzt auswerten', 'm', lauf.state === 'load')}</div>`
    const seg = `<div class="pap" style="padding:3px"><div class="seg">${[[1, '1 Minute'], [3, '3 Minuten']].map(([v, t]) => `<button class="${d.mins === v ? 'on' : ''}" data-mins="${v}">${t}</button>`).join('')}</div></div>`
    const res = r ? `<div class="board lauftab"><table><tr><th>${r.s.n} Spiele</th><th>Auto</th>${[1, 2].map(p => `<th>${platzName(r.o.seats[p])}</th>`).join('')}</tr>${[['Allein', w => pc(w.solo, r.s.n)], ['davon gew.', w => pc(w.won, w.solo)], ['Gegenspiel gew.', w => pc(w.held, w.def)], ['Punkte je Spiel', w => num(w.points)], ['Seeger-Fabian', w => num(w.seeger)]].map(([t, f]) => `<tr><td>${t}</td>${r.s.who.map(w => `<td>${f(w)}</td>`).join('')}</tr>`).join('')}</table></div>
      <div>Niveau ${r.o.lv} gegen ${r.o.bs === r.o.bd ? r.o.bs : `${r.o.bs}/${r.o.bd}`}: Der Autopilot gewinnt etwa <b>${pc(r.s.p12, 1)}</b> der Partien mit 12 Spielen und <b>${pc(r.s.p36, 1)}</b> mit 36.${r.s.n < 100 ? ' Bei so wenigen Spielen ist das nur grob.' : ''}</div>
      <div><div class="lab">Zahlencode mit allen Spielen (${d.code.length} Ziffern)</div><textarea id="zahlen" readonly rows="3" aria-label="Zahlencode">${d.code}</textarea><div id="kopiert" class="note" role="status">${ui.copied || ''}</div></div>${btn('laufcopy', 'Zahlencode kopieren', 'm')}` : ''
    return `<div class="pane dark">${top}${ui.runFail ? `<div>${ui.runFail}</div>` : ''}${seg}${btn('laufstart', r ? 'Neuer Testlauf' : 'Testlauf starten', r ? '' : 'm')}${res}${btn('dev', 'Zurück')}</div>`
  },
  version: () => `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Was ist neu?</h2><div class="glossar">${VERSIONS.slice(0, 3).map(fassung).join('')}</div><details class="aelter"><summary>Ältere Versionen</summary><div class="glossar">${VERSIONS.slice(3).map(fassung).join('')}</div></details>${btn('about', 'Zurück', 'm')}</div>`,
  sichern: () => `<div class="pane pap"><h2>Stand sichern</h2><div>Wertung, Verlauf, Lernstand und Einstellungen liegen nur auf diesem Gerät. Als Datei kannst du sie aufheben oder auf ein anderes Gerät mitnehmen.</div>${btn('sichere', 'Datei speichern', 'm')}<label class="btn datei">Datei laden<input type="file" id="datei" aria-label="Datei laden"></label>${ui.sicher ? `<div role="status">${ui.sicher}</div>` : ''}<div class="note" style="text-align:left">Auf dem iPhone wählst du beim Speichern „In Dateien sichern“.</div>${btn('close', 'Zurück', 'm')}</div>`,
  laden: () => { const x = ui.stand; return `<div class="pane dark"><h2>Diesen Stand laden?</h2><div>${x.d ? `Vom ${new Date(x.d).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}: ` : ''}${x.turniere} ${x.turniere === 1 ? 'Pokerturnier' : 'Pokerturniere'}, ${x.haende} Hände im Verlauf${x.wertung ? `, Wertung ${x.wertung}` : ''}.</div><div>Er ersetzt alles, was jetzt auf diesem Gerät gespeichert ist.</div><div class="two">${btn('close', 'Abbrechen')}${btn('einspielen', 'Laden', 'm')}</div></div>` },
  words: () => `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Begriffe</h2><div class="glossar">${Object.values(WORDS).map(([t, x]) => `<div><b>${t}</b>${x}</div>`).join('')}</div>${btn('close', 'Zurück', 'm')}</div>`,
  re: () => `<div class="pane dark"><h2>${nm(G().contraBy)} sagt Kontra!</h2><div>Das Spiel zählt jetzt doppelt. Bist du dir sicher? Mit ${wo('kontra', 'Re')} zählt es vierfach, für beide Seiten.</div><div class="two">${btn('nore', 'Weiterspielen')}${btn('re', 'Re sagen', 'm')}</div></div>`,
  rules: () => SHEETS.options('rules'), prefs: () => SHEETS.options('prefs'),
  options(which) {
    const o = S.set, seg = (l, key, a) => `<div><div class="lab">${l}</div><div class="seg">${a.map(([v, t]) => `<button class="${o[key] === v ? 'on' : ''}" data-set="${key}" data-val='${JSON.stringify(v)}'>${t}</button>`).join('')}</div></div>`
    const tg = (l, n, key) => `<button class="row ${o[key] ? 'on' : ''}" data-set="${key}" data-val="${!o[key]}" aria-pressed="${o[key]}"><span>${l}<small>${n}</small></span><i class="tg"></i></button>`
    if (which === 'rules') return `<div class="pane pap"><div><h2>Hausregeln</h2><div class="hand" style="color:var(--red)">An diesem Tisch gilt:</div></div>${seg('Abrechnung ' + wo('seeger', 'Was ist das?'), 'seeger', [[false, 'Einfach'], [true, 'Seeger-Fabian']])}${seg('Kontra und Re ' + wo('kontra', 'Was ist das?'), 'contra', [[false, 'Aus'], [true, 'Erlaubt']])}${seg('Bockrunden ' + wo('bock', 'Was ist das?'), 'bock', [[false, 'Aus'], [true, 'An']])}${seg('Ramsch ' + wo('ramsch', 'Was ist das?'), 'ramsch', [[0, 'Aus'], [1, 'Wenn alle passen'], ...(o.bock ? [[2, 'Auch nach Bock']] : [])])}${o.bock && o.ramsch === 2 ? '<div style="color:#6b5038">Nach jeder Bockrunde folgen drei Spiele Ramsch.</div>' : ''}${M() && !M().over ? '<div style="color:#6b5038">Änderungen gelten ab der nächsten Partie.</div>' : ''}${btn('close', 'Fertig', 'm')}</div>`
    return `<div class="pane pap"><h2>Einstellungen</h2><button class="row" data-do="looks"><span>Aussehen<small>Farbe und Karten</small></span><i class="pfeil"></i></button><button class="row" data-do="symbol"><span>Symbol und Name<small>So liegt die App auf dem Startbildschirm</small></span><i class="pfeil"></i></button>${pokern() ? P.helpRow() + P.neuRow() : tg('Reizhilfe', 'Zeigt, wie weit dein Blatt trägt', 'help') + `<button class="row" data-do="stisch"><span>Spieltisch<small>Tempo, Augen und Bedienung</small></span><i class="pfeil"></i></button>`}${tg('Töne', 'Leise Kartengeräusche', 'sound')}${tg('Vibration', 'Kurz, wenn du dran bist', 'buzz')}${tg('Ruhiger Modus', 'Ohne Sprüche und Wackeln', 'calm')}${ui.uhr ? tg('Platz für die Uhr', 'Ausschalten, wenn oben zu viel leer ist', 'uhr') : ''}${KI.zeile()}${ui.view === 'start' ? `<button class="row" data-do="sichern"><span>Stand sichern<small>Als Datei aufheben oder wieder laden</small></span><i class="pfeil"></i></button>` : btn('full', 'Vollbild')}${btn('close', 'Fertig', 'm')}</div>`
  },
  last() { const l = G().last; return `<div class="pane dark"><h2>Letzter Stich</h2><div class="trk">${l.cards.map(([p, c]) => `<div>${cardFace(c)}${nm(p)}</div>`).join('')}</div><div>Ging an ${l.win ? nameOf(l.win) : 'dich'}: ${E.points(l.cards.map(t => t[1]))} Augen.</div>${btn('close', 'Zurück', 'm')}</div>` },
  quit: () => `<div class="pane dark"><h2>Neue Partie?</h2><div>Die laufende Partie geht dabei verloren.</div><div class="two">${btn('close', 'Abbrechen', 'm')}${btn('fresh', 'Neu anfangen', 'weg')}</div></div>`,
  wait: () => `<div class="pane dark"><h2>Gleich geht’s los</h2><div>Beim ersten Mal lädt die Skat-KI einmalig rund 23 MB: <span class="proz">${Math.round(brain.progress * 100)}</span> %</div><div class="meter"><i style="width:${brain.progress * 100}%"></i></div>${btn('nowait', 'Sofort anfangen, erst mal einfacher')}</div>`,
  hands() { const g = V(); return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Alle Karten</h2><div class="hands">${[0, 1, 2].map(p => `<div><div class="lab">${nm(p)}</div>${mini(E.sortHand(g.dealt[p], g.contract.k))}</div>`).join('')}<div style="display:flex;gap:26px;flex-wrap:wrap"><div><div class="lab">Skat vom Geben</div>${mini(g.contract.hand ? g.skat : g.found, 1)}</div>${g.contract.hand ? '' : `<div><div class="lab">Gedrückt</div>${mini(g.skat, 1)}</div>`}</div></div>${btn('result', 'Zurück', 'm')}</div>` },
  result() {
    if (G().contract.k === 'R') return SHEETS.ramsch()
    const g = G(), m = M(), r = g.result, d = g.declarer, you = d === 0, name = SUITNAME[r.k], good = r.won === you
    const head = r.over ? `${you ? 'Du hast' : nameOf(d) + ' hat'} überreizt` : you ? `${name} ${r.won ? 'gewonnen!' : 'verloren'}` : r.won ? `${nameOf(d)} gewinnt ${name}` : `${name} zu Fall gebracht!`
    const sub = r.k === 'N' ? (r.won ? 'Kein einziger Stich, genau richtig.' : `Ein Stich ging an ${you ? 'dich' : nameOf(d)}.`) : `${r.eyes[0]} zu ${r.eyes[1]} Augen${r.schwarz ? ', das ist Schwarz' : r.schneider ? ', das ist Schneider' : ''}.` + (r.over ? ` Der Spielwert reicht nicht für ${r.bid}.` : '')
    let calc = r.k === 'N' ? `<p>${r.parts[0][0]} zählt fest ${r.parts[0][1]}</p>` : `<p>${r.parts.map(([t, n], i) => wo(PARTS[t] || 'spitzen', i ? `${t} ${n}` : t)).join(', ')}</p><div>${r.over ? `${wo('ueberreizt', 'Überreizt')}: Nötig wären ${r.value} gewesen` : `${r.factor} mal ${r.base} für ${name}`}</div>`
    if (!r.won) calc += `<div>Verloren zählt doppelt minus</div>`
    if (g.contra) calc += `<div>${g.contra > 1 ? 'Kontra und Re: mal 4' : 'Kontra: mal 2'}</div>`
    if (g.bock) calc += '<div>Bockrunde: mal 2</div>'
    if (m.seeger) calc += `<div>${wo('seeger', 'Seeger-Fabian')}: ${r.won ? '50 dazu' : '50 ab, je 40 für die Gegner'}</div>`
    const left = `<div class="res"><div><h2>${head}</h2><div style="font-weight:600;font-size:1.05rem;margin-top:5px">${sub}</div></div><div class="pap calc"><div><span class="hand" style="color:var(--red)">So wird gerechnet</span>${calc}</div><strong style="${r.won ? '' : 'color:var(--red)'}">${sgn(r.score)}</strong></div>${sprueche(r)}</div>`
    return `<div class="pane dark wide"><div class="res ${L.land ? 'wide' : ''}">${left}<div class="res">${board(L.land ? 3 : 5)}${r.bock ? `<div class="news"><i>×2</i><span>${wo('bock', 'Bockrunde')}! Die nächsten drei Spiele zählen doppelt.</span></div>` : ''}${news()}<div class="two">${btn('hands', 'Alle Karten')}${btn('review', 'Spielanalyse')}</div><div style="display:grid">${btn('next', vorbei(m) ? 'Endstand' : `Spiel ${m.n + 1} geben`, 'm')}</div></div></div></div>`
  },
  ramsch() {
    const g = G(), m = M(), r = g.result, s = r.scores, you = s[0], who_ = [0, 1, 2].filter(p => s[p] < 0), head = r.march ? (you > 0 ? 'Durchmarsch!' : `Durchmarsch für ${nm(s.findIndex(x => x > 0))}`) : you < 0 ? 'Ramsch verloren' : 'Gut weggeduckt!'
    const calc = r.march ? '<p>Alle zehn Stiche: 120 gut</p>' : `<p>${who_.map(nm).join(' und ')} ${who_.length > 1 || who_[0] === 0 ? (who_.includes(0) && who_.length === 1 ? 'hast' : 'haben') : 'hat'} die meisten Augen: ${Math.max(...r.eyes3)}</p>${r.virgin ? '<div>Jemand blieb ohne Stich: mal 2</div>' : ''}`
    const left = `<div class="res"><div><h2>${head}</h2><div style="font-weight:600;font-size:1.05rem;margin-top:5px">Augen: ${[0, 1, 2].map(p => `${nm(p)} ${r.eyes3[p]}`).join(', ')}.</div></div><div class="pap calc"><div><span class="hand" style="color:var(--red)">So wird gerechnet</span>${calc}${g.bock ? '<div>Bockrunde: mal 2</div>' : ''}</div><strong style="${you < 0 ? 'color:var(--red)' : ''}">${sgn(you)}</strong></div>${sprueche(r)}</div>`
    return `<div class="pane dark wide"><div class="res ${L.land ? 'wide' : ''}">${left}<div class="res">${board(L.land ? 3 : 5)}${news()}<div style="display:grid">${btn('hands', 'Alle Karten')}</div><div style="display:grid">${btn('next', vorbei(m) ? 'Endstand' : `Spiel ${m.n + 1} geben`, 'm')}</div></div></div></div>`
  },
  coach() {
    const g = V(), c = ui.coach || {}, back = btn('review', 'Zurück', 'm'), tabs = `<div class="seg">${[0, 1, 2].map(p => `<button class="${ui.cp === p ? 'on' : ''}" data-coach="${p}">${nm(p)}</button>`).join('')}</div>`, head = `<h2>Reizberatung</h2><div class="pap" style="padding:3px">${tabs}</div>${mini(E.sortHand(g.dealt[ui.cp]))}`
    if (!c.rows) return `<div class="pane dark"><div class="res">${head}<div>${c.fail ? 'Die Skat-KI ließ sich gerade nicht laden. Versuch es später noch mal.' : 'Die Skat-KI rechnet …'}</div></div>${back}</div>`
    const pct = x => Math.max(1, Math.min(99, Math.round(x * 100))) + ' %', b = c.before[0], a = c.after, go = b.bis && b.worth > 0, name = x => gname(x).trim()
    const tip = `<div class="pap tipp"><div><small>Vor dem Skat</small><b>${go ? name(b) : 'Passen'}</b><span>${go ? `reizen bis ${b.bis}` : 'zu riskant'}</span></div><div><small>Mit dem Skat</small><b>${a.worth > 0 ? name(a) : 'Schwierig'}</b><span>${a.worth > 0 ? `${pct(a.win)}, zählt ${a.bis}` : `am ehesten ${name(a)}`}</span></div><div class="cmp">${(g.contract.hand ? g.skat : g.found).map(x => `<div>${cardFace(x)}<small>Skat</small></div>`).join('')}<i></i>${a.drop.map(x => `<div class="top">${cardFace(x)}<small>drücken</small></div>`).join('')}</div></div>`
    const rows = `<div class="chance"><div class="kopf"><span>Spiel</span><span>Gewinnchance vor dem Skat</span><span>bis</span></div>${c.rows.map(x => `<div class="${x === b && go ? 'best' : ''}"><span>${name(x).replace('Null Ouvert', 'Null Ouv.')}</span><i><u style="width:${Math.max(2, x.win * 100)}%"></u></i><em>${pct(x.win)}</em><span>${x.bis || '–'}</span></div>`).join('')}</div>`
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><div class="res ${L.land ? 'wide' : ''}"><div class="res">${head}${tip}</div><div class="res">${rows}<div class="note" style="text-align:left">Schätzung der Skat-KI über viele mögliche Skats, nur mit diesen zehn Karten. „Bis“ heißt: So weit lohnt sich das Reizen.</div></div></div>${back}</div>`
  },
  // Liste der letzten Spiele und ein einzelnes davon
  history: () => `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Letzte Spiele</h2>${LOG.length ? `<div class="liste">${LOG.map((x, i) => { const g = x.g, k = g.contract.k; return `<button data-past="${i}"><span><b>${k === 'R' ? 'Ramsch' : `${nameIn(x, g.declarer)}: ${gameName(g.contract)}`}</b><small>${new Date(x.t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></span><em>${sgn(x.p)}</em><span class="blatt">${E.sortHand(g.dealt[0], k).map(c => `<i class="t${c[0]}">${SYM[c[0]]}${label(c)}</i>`).join('')}</span></button>` }).reverse().join('')}</div>` : '<div>Ab jetzt landet hier jedes fertige Spiel, bis zu 100.</div>'}${btn('stats', 'Zurück', 'm')}</div>`,
  past() {
    const x = ui.past, g = x.g, r = g.result, d = g.declarer, R_ = r.k === 'R'
    return `<div class="pane dark"><h2>${R_ ? 'Ramsch' : `${nm(d)}: ${gameName(g.contract)}`}</h2><div style="font-weight:600">${R_ ? `Augen: ${[0, 1, 2].map(p => `${nm(p)} ${r.eyes3[p]}`).join(', ')}` : `${r.won ? 'Gewonnen' : 'Verloren'}${r.over ? ', überreizt' : ''}${r.eyes ? ` mit ${r.eyes[0]} zu ${r.eyes[1]} Augen` : ''}, gereizt bis ${r.bid}.`} Für dich: ${sgn(x.p)} Punkte.</div>${mini(E.sortHand(g.dealt[0], r.k))}<div class="two">${btn('hands', 'Alle Karten')}${R_ ? '' : btn('review', 'Spielanalyse')}</div>${btn('history', 'Zurück', 'm')}</div>`
  },
  review() {
    const a = ui.past ? ui.past.an || 'wait' : ui.an, back = btn('result', 'Zurück', 'm')
    if (a === 'wait' || !a) return `<div class="pane dark"><h2>Spielanalyse</h2><div>${brain.state === 'loading' ? `Die Skat-KI wird geladen: <span class="proz">${Math.round(brain.progress * 100)}</span> %` : 'Die Skat-KI schaut sich deine Karten an …'}</div>${back}</div>`
    if (a === 'fail') return `<div class="pane dark"><h2>Spielanalyse</h2><div>Die Skat-KI ließ sich gerade nicht laden. Versuch es später noch mal.</div>${back}</div>`
    const miss = a.moves.filter(m => m.loss > 8 && !m.fit).sort((x, y) => y.loss - x.loss).slice(0, 3).sort((x, y) => x.n - y.n), good = a.moves.filter(m => m.loss <= 8 || m.fit).length, d = a.drop, dropBad = d && d.loss > 12, all = a.moves.length + (d ? 1 : 0), fine = good + (d && !dropBad ? 1 : 0)
    const grade = l => l > 45 ? ['teuer', 'bad'] : l > 20 ? ['klarer Fehler', 'bad'] : ['ungenau', ''], tag = l => { const [t, c] = grade(l); return `<span class="grade ${c}">${t}</span>` }
    const one = (c, t, cls = '') => `<div class="${cls}">${cardFace(c)}<small>${t}</small></div>`, chosen = `${SUITNAME[V().contract.k]}${V().contract.ouvert ? ' Ouvert' : ''}`, better = d && SUITNAME[d.k] + (d.ouvert ? ' Ouvert' : '')
    const items = miss.map(m => `<div class="pap rev"><div class="row2"><b>Stich ${m.n}</b>${tag(m.loss)}</div><div class="cmp">${m.trick.map(([p, c]) => one(c, nm(p), 'lay')).join('')}${m.trick.length ? '<i></i>' : ''}${one(m.card, 'gespielt')}${one(m.best, 'besser', 'top')}</div><p>${m.why}</p>${KI.zurStelle(kix(a), m.i)}</div>`)
    if (dropBad) items.unshift(`<div class="pap rev"><div class="row2"><b>${better === chosen ? 'Drücken' : 'Ansage'}</b>${tag(d.loss)}</div><div class="cmp">${d.mine.map(c => one(c, 'gedrückt')).join('')}<i></i>${d.drop.map(c => one(c, 'besser', 'top')).join('')}</div><p>${better === chosen ? `Für ${chosen} waren das die besseren zwei Karten.` : `Statt ${chosen} war ${better} hier aussichtsreicher.`}</p>${KI.zurStelle(kix(a), -1)}</div>`)
    const head = !items.length ? (V().result.won === (V().declarer === 0) ? 'Kein klarer Fehler dabei. Stark gespielt!' : 'Kein klarer Fehler dabei. Diesmal waren die Karten dagegen.') : `${fine} von ${all} Entscheidungen waren gut.`
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Spielanalyse</h2><div style="font-weight:600">${head}</div>${items.length ? `<div class="revs">${items.join('')}</div>` : ''}<div class="note" style="text-align:left">Die Skat-KI bewertet nur mit dem, was du in dem Moment wissen konntest. Sie ist stark, aber nicht unfehlbar.</div>${ui.past ? '' : SG.zumSpiel(a)}${KI.unten(kix(a))}<div class="two">${btn('stich', 'Stich für Stich')}${btn('coach', 'Reizberatung')}</div>${back}</div>`
  },
  stats() {
    if (pokern()) return P.statsHtml()
    const s = S.stats, pc = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–', big = (n, t) => `<div><b>${n}</b>${t}</div>`
    if (!s.games) return `<div class="pane dark"><h2>Statistik</h2><div>Hier steht nach deinem ersten Spiel, wie es läuft.</div>${btn('close', 'Zurück', 'm')}</div>`
    const kinds = ['G', 'C', 'S', 'H', 'D', 'N'].filter(k => s.kinds[k]?.[0])
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Statistik</h2><div class="res ${L.land ? 'wide' : ''}"><div class="res"><div class="figs">${big(s.games, 'Spiele')}${big(pc(s.soloWon, s.solo), 'als Alleinspieler gewonnen')}${big(pc(s.defWon, s.def), 'im Gegenspiel gehalten')}${big(s.bestStreak, 'längste Serie')}${big(`${s.matchWon} von ${s.matches}`, 'Partien gewonnen')}${big(s.best ? s.best.value : '–', s.best ? 'bestes Spiel: ' + s.best.name : 'bestes Spiel')}</div>
      ${kinds.length ? `<div class="bars">${kinds.map(k => { const [n, w] = s.kinds[k]; return `<div><span>${SUITNAME[k]}</span><i><u style="width:${w / n * 100}%"></u></i><span>${w} von ${n}</span></div>` }).join('')}</div>` : ''}${trend()}<button class="row" data-do="selo"><span>Wertung ${wertzahl()}<small>Wie stark du spielst, wie bei Elo</small></span><i class="pfeil"></i></button></div>
      <div><div class="lab">Erfolge: ${Object.keys(s.got).length} von ${FEATS.length}</div><div class="feats">${FEATS.map(([id, t, x]) => `<div class="${s.got[id] ? 'got' : ''}"><i>${s.got[id] ? '✓' : ''}</i><span><b>${t}</b><br>${x}</span></div>`).join('')}</div></div></div>
      <div class="note" style="text-align:left">Alles bleibt nur auf diesem Gerät.</div>${btn('history', 'Letzte Spiele')}${btn('close', 'Zurück', 'm')}<button data-do="wipe" class="note" style="text-decoration:underline;min-height:44px">Statistik zurücksetzen</button></div>`
  },
  // Versteckt: fuenfmal auf den Tisch der Startseite tippen, nicht auf ein Namensschild
  notes() {
    const s = S.notes, { list, bid, teuer } = read(s), mx = teuer[0]?.[1] || 1, big = (n, t) => `<div><b style="color:var(--red)">${n}</b>${t}</div>`
    return `<div class="pane pap ${L.land ? 'wide' : ''}"><div><h2>Notizbuch</h2><div class="hand" style="color:var(--red);margin-top:3px">${s.games ? `${s.games} ${s.games === 1 ? 'Spiel' : 'Spiele'} mitgeschrieben` : 'Noch leer'}</div></div>
      <div class="figs">${big(niveau(s), 'Niveau')}${big(niveau(s, 'solo'), 'als Alleinspieler')}${big(niveau(s, 'def'), 'im Gegenspiel')}${big(Math.round((s.bot.solo + s.bot.def) / 2), 'Gegner jetzt')}${big(Math.round(s.bot.solo), 'wenn du allein spielst')}${big(Math.round(s.bot.def), 'wenn du Gegenspieler bist')}</div>
      <div class="marks">${list.map(a => `<div><span>${a.name}</span><em class="${a.r >= .06 ? 'bad' : a.r < .02 ? 'good' : ''}">${a.mark}</em></div>`).join('')}${bid ? `<div><span>${bid}</span></div>` : ''}</div>
      ${teuer.length ? `<div><div class="lab">Das kostet dich am meisten</div><div class="bars parten">${teuer.slice(0, 4).map(([k, x]) => `<div><span>${KOSTET[k]}</span><i><u style="width:${x / mx * 100}%"></u></i><span>${Math.round(x)} %</span></div>`).join('')}</div><div class="note" style="text-align:left;margin-top:6px">${AREAS[teuer[0][0]][1]}</div></div>` : ''}
      ${s.p?.length ? `<div><div class="lab">Letzte Partien</div><div class="marks">${s.p.slice(-6).reverse().map(x => `<div><span>${new Date(x.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}, ${MODI[x.a]?.name || 'Partie'}, Platz ${x.r}</span><em>${Math.round(100 * x.g / x.z)} % gut</em></div>`).join('')}</div></div>` : ''}${KI.musterSkat(s.f || [])}${btn('close', 'Zurück', 'm')}</div>`
  },
  looks() {
    const o = S.set, k = ['SA', 'HK'], ein = (key, v, an, t) => `<button class="${an ? 'on' : ''}" data-set="${key}" data-val='${JSON.stringify(v)}' aria-pressed="${an}">${t}</button>`, z = (a, b) => `<i class="s">♠</i><i class="h">♥</i><i class="${a}">♦</i><i class="${b}">♣</i>`
    return `<div class="pane dark aus"><h2>Aussehen</h2>${ruhig() ? '' : '<div>Gerade ist im Testmodus ein altes Design an. Farbe und helle oder dunkle Karten siehst du erst ohne es.</div>'}<div><div class="lab">Farbe</div><div class="farben">${Object.entries(FARBEN).map(([f, x]) => ein('farbe', f, o.farbe === f, `<i style="background:${x.bg};--ft:${x.tb};--fl:${x.tl};--fk:${x.dk};--fi:${x.ink}"><s></s>${ruhigeKarte('SA', o.dunkel ? 'dunkel' : 'hell')}</i>${x.name}`)).join('')}</div></div>
      <div><div class="lab">Karten</div><div class="kart">${[[false, 'Hell'], [true, 'Dunkel']].map(([v, t]) => ein('dunkel', v, o.dunkel === v, `<div>${k.map(c => ruhigeKarte(c, v ? 'dunkel' : 'hell')).join('')}</div>${t}`)).join('')}</div></div>
      <div><div class="lab">Kartenfarben</div><div class="kfw">${[[false, 'Zweifarbig', 'h', 's'], [true, 'Vierfarbig', 'd4', 'c4']].map(([v, t, a, b]) => ein('four', v, o.four === v, `<span class="kf">${z(a, b)}</span>${t}`)).join('')}</div></div>${btn('close', 'Fertig', 'm')}</div>`
  },
  symbol() {
    const o = S.set, k = symbolVon(o), da = fest(), weg = da && apfel() ? `Das iPhone ändert Symbol und Name nicht nachträglich. Öffne den Link in Safari und leg die App von dort neu auf den Startbildschirm. Die Auswahl steckt schon im Link.<br><b>Die neue App beginnt ohne Spielstände.</b> Deine bleiben in der alten, solange du sie nicht löschst.`
      : da ? 'Manche Handys übernehmen die Änderung nach einiger Zeit von allein. Sonst öffne den Link im Browser und leg die App von dort neu auf den Startbildschirm.'
      : apfel() ? 'So kommt die App auf den Startbildschirm: in Safari auf Teilen tippen, dann auf „Zum Home-Bildschirm“.' : install ? '' : 'So kommt die App auf den Startbildschirm: im Menü des Browsers auf „Zum Startbildschirm hinzufügen“ tippen.'
    return `<div class="pane dark aus sym"><h2>Symbol und Name</h2><div><div class="lab">Symbol</div><div class="symb">${Object.entries(SYMBOLE).map(([s, [t]]) => `<button class="${s === k ? 'on' : ''}" data-symbol="${s}" aria-pressed="${s === k}"><img src="${bild(s)}" alt="" width="64" height="64">${t}</button>`).join('')}</div></div>
      <label><span class="lab">Name, höchstens ${LANG} Zeichen</span><input id="titel" type="text" maxlength="${LANG}" value="${alsText(sauber(o.titel))}" placeholder="${NAME}" autocomplete="off" enterkeyhint="done"></label>
      ${weg ? `<div class="note" style="text-align:left">${weg}</div>` : ''}${ui.linkda ? `<div role="status">${ui.linkda}</div>` : ''}${da ? btn('symlink', 'Link kopieren') : install ? btn('install', 'Auf den Startbildschirm legen') : ''}${btn('close', 'Fertig', 'm')}</div>`
  },
  tear: () => `<div class="pane dark"><h2>Gemerktes löschen?</h2><div>Die Gegner lernen dich dann neu kennen. Spielstand und Statistik bleiben.</div><div class="two">${btn('about', 'Abbrechen', 'm')}${btn('torn', 'Löschen', 'weg')}</div></div>`,
  wipe: () => `<div class="pane dark"><h2>Wirklich zurücksetzen?</h2><div>Alle Zahlen, Erfolge und die Liste der letzten Spiele gehen verloren. Die laufende Partie bleibt.</div><div class="two">${btn('stats', 'Abbrechen', 'm')}${btn('wiped', 'Zurücksetzen', 'weg')}</div></div>`,
  final() {
    const m = M(), o = [0, 1, 2].sort((a, b) => m.sum[b] - m.sum[a]), win = o[0], bier = art(m) === 'bier', l = o[2]
    const titel = bier ? l ? `${nameOf(l)} verliert die Runde` : 'Du verlierst die Runde' : win === 0 ? 'Du gewinnst die Partie!' : `${nameOf(win)} gewinnt die Partie`
    const wert = m.e !== undefined ? `<button class="row" data-do="selo"><span>Wertung ${wertzahl()} <span class="plus">${m.e < 0 ? '−' + -m.e : '+' + m.e}</span><small>${SG.LOB(m.q)}</small></span><i class="pfeil"></i></button>` : m.hilfe && MODI[art(m)].wert ? '<div class="note">Mit Hilfe gespielt, zählt nicht für die Wertung.</div>' : ''
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>${titel}</h2><div class="res ${L.land ? 'wide' : ''}">${ruhig() ? '' : `<div class="trk">${[1, 2].map(p => `<div style="width:40%;max-width:150px">${who(m.seats[p], o.indexOf(p) < o.indexOf(0) ? 'froh' : 'sauer', 'face')}</div>`).join('')}</div>`}${board(L.land ? 3 : 6)}</div>${wert}${news()}<div class="two">${btn('home', 'Startseite')}${btn('fresh', 'Noch eine Partie', 'm')}</div></div>`
  }
}
// Was Gemini zu einem Spiel wissen darf
const KIX = new WeakMap(), kix = an => KIX.get(an) || (KIX.set(an, { art: 'skat', g: V(), an, namen: [nm(1), nm(2)] }), KIX.get(an))
// Punkteverlauf und Kartenglueck aus den letzten Spielen
function trend() {
  if (LOG.length < 2) return ''
  let sum = 0; const p = [0, ...LOG.map(x => sum += x.p)], lo = Math.min(...p), hi = Math.max(...p), span = hi - lo || 1, X = i => 6 + i / (p.length - 1) * 288, Y = v => 84 - (v - lo) / span * 74, n = LOG.length, avg = f => (LOG.reduce((s, x) => s + x.g.dealt[0].filter(f).length, 0) / n).toFixed(2).replace('.', ',')
  return `<div><div class="lab">Deine Punkte in den letzten ${n} Spielen</div><div class="kurve" data-p="${p.join()}"><svg viewBox="0 0 300 94" role="img" aria-label="Punkteverlauf, zuletzt ${sgn(sum)}"><path d="M6 ${Y(0).toFixed(1)}H294" stroke="#fff" stroke-opacity=".3"/><polyline points="${p.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--a)" stroke-width="2" stroke-linejoin="round"/><circle cx="294" cy="${Y(sum).toFixed(1)}" r="4" fill="var(--a)" stroke="var(--dk)" stroke-width="2"/></svg><span>Stand jetzt: ${sgn(sum)}</span></div></div>
  <div><div class="lab">Dein Kartenglück je Blatt</div><div class="figs">${[['Buben', c => c[1] === 'J'], ['Asse', c => c[1] === 'A'], ['Zehnen', c => c[1] === 'T']].map(([t, f]) => `<div><b>${avg(f)}</b>${t}</div>`).join('')}</div><div class="note" style="text-align:left;margin-top:6px">Auf lange Sicht ist jeweils 1,25 normal.</div></div>`
}
app.addEventListener('pointermove', e => { // Finger auf der Kurve zeigt den Stand nach jedem Spiel
  const k = e.target.closest?.('.kurve'); if (!k) return; const p = k.dataset.p.split(',').map(Number), b = k.querySelector('svg').getBoundingClientRect(), i = Math.max(0, Math.min(p.length - 1, Math.round((e.clientX - b.left) / b.width * (p.length - 1))))
  k.querySelector('span').textContent = i ? `Nach Spiel ${i}: ${sgn(p[i])}` : 'Start: 0'; const c = k.querySelector('circle'), lo = Math.min(...p), span = Math.max(...p) - lo || 1; c.setAttribute('cx', 6 + i / (p.length - 1) * 288); c.setAttribute('cy', 84 - (p[i] - lo) / span * 74)
})
app.addEventListener('submit', e => { KI.submit(e) })
app.addEventListener('input', e => { if (KI.input(e) || P.input(e)) return; if (e.target.id === 'titel') { S.set.titel = sauber(e.target.value); anwenden(S.set); save(); return } const k = e.target.dataset.range; if (!k) return; S.dev[k] = +e.target.value; e.target.closest('label').querySelector('b').textContent = e.target.value; save() })
app.addEventListener('change', async e => { if (e.target.id !== 'datei') return; const f = e.target.files[0]; if (!f) return; ui.stand = f.size < 2e7 ? lesen(await f.text()) : null; if (ui.stand) ui.sheet = 'laden'; else { ui.sicher = 'Das ist keine Datei mit einem gesicherten Stand.'; ui.sheet = 'sichern' } draw() })
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'titel') return e.target.blur(); if (e.key === 'Enter' && e.target.id === 'code') { DO.unlock(); draw() } })
function word(k) { const el = $('#word'); el.hidden = !k; const w = Array.isArray(k) ? k : WORDS[k]; if (k) el.innerHTML = `<div class="pap"><h2>${w[0]}</h2><p>${w[1]}</p></div>` }
// Kurze Rueckfragen liegen im ruhigen Aussehen als Karte unten ueber dem Tisch
const fassung = ([n, d, t]) => `<div><b>Version ${n}</b><small>${d}</small>${t.join('<br>')}</div>`
const KURZ = ['quit', 'wipe', 'tear', 'locked', 're', 'pready', 'pwarm', 'pquit', 'wait', 'code', 'ghilfe', 'pwieder', 'laden', 'stipp', 'swieder']
// Kopfzeile jedes Fensters: Ueberschrift und daneben das X. Sie bleibt oben stehen, der Inhalt scrollt darunter durch. Der Knopf unten faellt dafuer weg
const ZU = ['Zurück', 'Fertig', 'Alles klar', 'Weiterspielen']
function nachOben(el) {
  const p = el.querySelector('.pane'), k = p && !p.querySelector('.gx') && [...p.querySelectorAll('.btn')].filter(x => x.dataset.do === 'close' || ZU.includes(x.textContent)).pop(); if (!k) return
  const r = k.parentElement; k.remove(); if (r !== p && r.children.length === 1) r.classList.add('allein')
  p.insertAdjacentHTML('afterbegin', `<div class="zu"><button class="gx" data-do="${k.dataset.do}" aria-label="${k.textContent}"></button></div>`); const t = p.children[1], h = t?.matches('h2,.gtit') ? t : t?.querySelector(':scope>h2'); if (h) p.firstElementChild.prepend(h)
}
function sheet() { const el = $('#sheet'), html = ui.sheet ? SHEETS[ui.sheet]() : ''; el.hidden = !html; if (el._h !== html) { const t = el._n === ui.sheet ? el.scrollTop : 0; el.classList.toggle('auf', el._n !== ui.sheet); el.classList.toggle('leicht', html.startsWith('<nav')); el.classList.toggle('kurz', KURZ.includes(ui.sheet)); el.innerHTML = el._h = html; if (!KURZ.includes(ui.sheet)) nachOben(el); el._n = ui.sheet; el.scrollTop = t } }

function draw() {
  app.classList.toggle('four', S.set.four); app.dataset.karten = S.set.dunkel ? 'dunkel' : 'hell'; app.classList.toggle('calm', S.set.calm || rush()); app.classList.toggle('flott', rush())
  start(); P.draw(); const t = ui.view === 'table'; for (const id of ['#scene', '#mid', '#bar', '#cards']) $(id).hidden = !t
  if (t) { cards(); scene(); middle() }
  bubbles(); sheet(); watch(); dev()
}
let install = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (ui.view === 'start') draw() })
addEventListener('appinstalled', () => { install = null; draw() })

// ---------- Knoepfe ----------
async function full() {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }) } catch (e) { /* iPhone oder eingebettet: geht nicht */ }
}
// Der Bildschirm bleibt beim Spielen an, aber nur zwei Minuten nach dem letzten Tippen. Danach gilt wieder die Zeit, die am Handy eingestellt ist
const spielt = () => ui.view !== 'start' || lauf.state === 'run'
async function awake() {
  clearTimeout(ruhe); ruhe = setTimeout(() => lauf.state === 'run' ? awake() : schlaf(), 120000); if (wake) return
  wake = 1; try { const w = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { if (wake === w) wake = null }); if (spielt()) wake = w; else { wake = null; w.release() } } catch (e) { wake = null }
}
const schlaf = () => { clearTimeout(ruhe); const w = wake; if (w?.release) { wake = null; w.release().catch(() => {}) } }
app.addEventListener('pointerdown', () => { if (ui.view !== 'start') awake() })
const enter = () => { full(); awake(); try { if (!history.state?.table) history.pushState({ table: 1 }, '') } catch (e) { /* egal */ } }
function begin(fn) { ui.view === 'start' && brain.state === 'idle' && loadBrain(); enter(); if (brain.state === 'loading') { // meist ist sie gleich da; das Ladefenster kommt erst nach einer halben Sekunde
  ui.sheet = null; ui.after = fn; ui.bald = true; setTimeout(() => { if (!ui.bald) return; ui.bald = false; ui.sheet = 'wait'; draw() }, 500)
} else { ui.sheet = null; fn() } }
// Welches Spiel die Startseite zeigt, merkt sich die App
const pokern = () => ui.view === 'poker' || (ui.view === 'start' && S.set.spiel === 'poker')
function spielwahl(k) { if (S.set.spiel === k) return; S.set.spiel = k; start.on = false; save(); ki() }
// Die Skat-KI wird nur fuer Skat gebraucht und erst geladen, wenn die Startseite ruhig steht
function ki(ms = 900) { clearTimeout(ki.k); ki.k = setTimeout(() => S.set.spiel === 'skat' ? brain.state === 'idle' && loadBrain() : vorrat(MODELLE).catch(() => {}), S.set.spiel === 'skat' ? ms : 9000) }
const laedt = () => brain.state === 'loading' && performance.now() - brain.seit > 900 // kurzes Laden bleibt unsichtbar
const DO = {
  smodi: () => { ui.sheet = 'smodi' }, stisch: () => { ui.sheet = 'stisch' }, selo: () => { ui.zuW = ui.sheet; ui.sheet = 'selo' }, szurueck: () => { ui.sheet = ui.zuW === 'final' ? 'final' : ui.zuW === 'stats' ? 'stats' : null }, stich: () => { const a = ui.past ? ui.past.an : ui.an; ui.st = a?.moves?.filter(m => !m.fit).sort((x, y) => y.loss - x.loss)[0]?.n || 1; ui.sheet = 'stich' },
  skat: () => spielwahl('skat'), poker: () => spielwahl('poker'), menu: () => { ui.sheet = ui.view === 'poker' ? 'pmenu' : 'menu' }, hilfe: () => { ui.sheet = ui.view === 'poker' ? 'philfe' : 'hilfe' }, score: () => { ui.sheet = 'score' }, how: () => { ui.sheet = 'how' }, about: () => { ui.sheet = 'about'; fresher() }, version: () => { ui.sheet = 'version' }, update: () => { update() }, rules: () => { ui.sheet = 'rules' }, prefs: () => { ui.sheet = 'prefs' }, words: () => { ui.sheet = 'words' }, kontra: myContra, dev: () => { ui.sheet = 'dev' }, lauf: () => { ui.copied = ''; ui.sheet = 'lauf' }, laufstart: () => { testRun() }, laufstop: stopRun, laufcopy: () => { copyRun() }, devoff: () => { S.dev = fresh().dev; ui.tip = null; save(); aussehen(); DO.close() }, unlock: () => { ui.wrong = $('#code').value.trim().toUpperCase() !== 'GIG'; if (!ui.wrong) { S.dev.on = true; save(); ui.sheet = 'dev' } }, re: () => myRe(true), nore: () => myRe(false), coach: () => { coach() }, history: () => { ui.past = null; ui.sheet = 'history' }, last: () => { ui.sheet = 'last' },
  hands: () => { ui.sheet = 'hands' }, result: () => { ui.sheet = ui.past ? 'past' : 'result' }, full: () => { full(); ui.sheet = null },
  close: () => { if (ui.sheet === 're') return myRe(false); if (['ptisch', 'stisch'].includes(ui.sheet)) { ui.sheet = 'prefs'; return } if (['laden', 'sichern'].includes(ui.sheet)) { ui.sheet = ui.sheet === 'laden' ? 'sichern' : 'prefs'; return } if (['looks', 'symbol'].includes(ui.sheet) && ui.zu === 'prefs') { ui.sheet = 'prefs'; return } ui.past = null; ui.sheet = ui.view === 'table' && G()?.phase === 'done' ? (M().over ? 'final' : 'result') : null },
  home: () => { P.verlassen(); P.stop(); run++; ui.view = 'start'; ui.sheet = null; ui.say = {}; ui.think = null; ui.hold = null; clearCards(); if (M()?.over) S.match = null; save(); schlaf() },
  new: () => { if (M() && !M().over) ui.sheet = 'quit'; else begin(newMatch) }, fresh: () => begin(newMatch), resume: () => begin(() => { const seit = M().t; ui.deal = true; go(); if (rueck(seit)) draw() }),
  sichern: () => { ui.sicher = ''; ui.sheet = 'sichern' }, sichere: async () => { let r; try { r = await sichern(VERSION) } catch (e) { r = null } ui.sicher = r === 'abgebrochen' ? '' : r ? 'Datei erstellt.' : 'Das hat nicht geklappt.'; if (ui.sheet === 'sichern') draw() },
  einspielen: () => { P.stop(); const da = einspielen(ui.stand.stand); if (!da) { ui.sicher = 'Der Stand passt nicht in den Speicher. Es bleibt alles, wie es war.'; ui.sheet = 'sichern'; return } Storage.prototype.setItem = () => {}; location.reload() }, // bis zum Neustart darf nichts mehr den neuen Stand ueberschreiben
  symbol: () => { ui.linkda = ''; ui.zu = ui.sheet; ui.sheet = 'symbol' },
  symlink: async () => { const l = link(S.set); try { await navigator.clipboard.writeText(l); ui.linkda = 'Link kopiert.' } catch (e) { ui.linkda = `Bitte von Hand kopieren:<br><span class="lnkt">${alsText(l)}</span>` } if (ui.sheet === 'symbol') draw() },
  notes: () => { ui.sheet = 'notes' }, looks: () => { ui.zu = ui.sheet; ui.sheet = 'looks' }, tear: () => { ui.sheet = 'tear' }, torn: () => { S.notes = freshNotes(); P.unlearn(); save(); ui.sheet = 'about' },
  review: () => { analyse() }, stats: () => { ui.sheet = 'stats' }, wipe: () => { ui.sheet = 'wipe' }, wiped: () => { S.stats = freshStats(); LOG = []; try { localStorage.removeItem(LKEY) } catch (e) { /* egal */ } KI.leere(); save(); ui.sheet = 'stats' }, install: () => { install?.prompt(); install = null },
  nowait: () => { const f = ui.after; ui.after = null; ui.sheet = null; f?.() }, reload: () => loadBrain(),
  pass: () => myBid(false), bid: () => myBid(true), take: () => pickup(false), hand: () => pickup(true), declare: myGame,
  play: () => { if (ui.hold) return skip?.(); if (ui.sel[0]) myCard(ui.sel[0]) },
  next: () => { vorbei(M()) ? endMatch() : nextGame() }
}
// Nach einer Pause mitten im Spiel zeigen, was war
function rueck(seit) {
  const g = G(); if (!S.set.rueck || ui.view !== 'table' || ui.sheet || !g || M().over || ['done', 'passed'].includes(g.phase) || !Number.isFinite(seit) || Date.now() - seit < B.PAUSE || (!g.bid.log.length && !g.contract)) return false
  M().t = Date.now(); ui.sheet = 'swieder'; return true
}
// Wo du gerade entscheiden musst, fuer den Tipp am Tisch
function stelle() {
  const g = G(); if (ui.view !== 'table' || !g || ui.hold || ui.busy || g.reAsk || !(g.phase === 'bid' ? E.bidder(g) === 0 : ['pick', 'discard', 'declare', 'play'].includes(g.phase) && g.turn === 0)) return null
  const lead = leadRel(g, 0), o = { level: 'schwer', lead, bid: g.bid.value, top: relTop(g, 0) }
  return { g, key: [M().n, g.dealt[0].join(''), g.phase, g.trace.length, g.bid.log.length].join(), lead, o, wert: g.phase === 'bid' ? E.bidValue(g) : 0, hoert: g.bid.turn === 'hear', v: g.phase === 'play' ? E.viewFor(g, 0) : null }
}
let taps = 0, tapAt = 0
// Aussehen anwenden: das ruhige, ausser im Testmodus ist ein altes Design gewaehlt
function aussehen() {
  if (!setLook(S.dev.on && S.dev.look || 'ruhig', S.set.farbe)) return
  P.forget(); ui.say = {}; clearCards(); R = {}; HEAD.html = ''; const el = $('#start'); el._r = ''; el.innerHTML = ''; el.style.cssText = ''; start.on = false; for (const id of ['#scene', '#mid', '#bar']) { $(id).innerHTML = ''; $(id).className = '' }
}
app.addEventListener('click', e => {
  const b = e.target.closest('button, a'), d = b?.dataset || {}; sound.wakeSound()
  if (d.word) return word(d.word)
  if (d.zahl) return word(P.zahl(+d.zahl))
  if (!$('#word').hidden) return word(null)
  if (b?.disabled || b?.tagName === 'A') return
  if (S.set.neu && !ui.neuDa) { ui.neuDa = 1; S.set.neu = false; save(); draw() } // Hinweis verschwindet beim ersten Tippen
  if (!b && !ui.sheet && !ruhig()) poke(e.clientX, e.clientY)
  if (!b && e.target.closest('.trio,.stisch') && !e.target.closest('.tg')) { taps = Date.now() - tapAt < 700 ? taps + 1 : 1; tapAt = Date.now(); if (taps === 5) { taps = 0; ui.sheet = pokern() ? 'pnotes' : 'notes'; draw() } return }
  if (!b && ui.sheet === 'about' && e.target.closest('.pane')) { taps = Date.now() - tapAt < 1200 ? taps + 1 : 1; tapAt = Date.now(); if (taps === 3) { taps = 0; ui.wrong = false; ui.sheet = S.dev.on ? 'dev' : 'code'; draw(); $('#code')?.focus() } return }
  if (d.symbol) { S.set.zeichen = d.symbol; ui.linkda = ''; anwenden(S.set); save(); return draw() }
  if (d.mins) { S.dev.mins = +d.mins; save(); return draw() }
  if (d.speed) { S.dev.speed = +d.speed; save(); return draw() }
  if ('alt' in d) { S.dev.look = d.alt; save(); aussehen(); return draw() }
  if (d.dev) { S.dev[d.dev] = !S.dev[d.dev]; save(); return draw() }
  if (d.ki) return KI.click(d)
  if (P.click(d) || SG.click(d)) return draw()
  if (d.sart) { S.set.art = d.sart; save(); return draw() }
  if (d.stich) { ui.st = +d.stich; return draw() }
  if (d.do) { document.querySelector('.fox')?.remove(); DO[d.do](); return draw() }
  if (d.card) return ui.hold ? skip?.() : tapCard(d.card)
  if (d.past) { ui.past = LOG[d.past]; ui.sheet = 'past'; return draw() }
  if (d.coach) { coach(+d.coach); return draw() }
  if (d.kind) { ui.kind = d.kind; ui.ann = {}; if (d.kind === 'N' && !E.canNull(G(), false)) ui.ann.ouvert = true; return draw() }
  if (d.opt) { ui.ann[d.opt] = !ui.ann[d.opt]; if (d.opt === 'ouvert' && ui.ann.ouvert && ui.kind !== 'N') ui.ann.schneider = ui.ann.schwarz = true; if (d.opt === 'schwarz' && ui.ann.schwarz) ui.ann.schneider = true; if (d.opt === 'schneider' && !ui.ann.schneider) ui.ann.schwarz = ui.ann.ouvert = false; if (d.opt === 'schwarz' && !ui.ann.schwarz) ui.ann.ouvert = false; return draw() }
  if (d.set) { S.set[d.set] = JSON.parse(d.val); if (d.set === 'help') ui.helpFor = null; if (d.set === 'bock' && !S.set.bock) S.set.ramsch = Math.min(1, S.set.ramsch); sound.setSound(S.set); sound.wakeSound(); if (d.set === 'farbe') { aussehen(); anwenden(S.set) } if (d.set === 'uhr') measure(); save(); if (d.set === 'help' && G()?.phase === 'bid' && ui.view === 'table') help(); return draw() }
  if (d.lvl) { S.level[d.lvl] = LEVELS[(LEVELS.indexOf(S.level[d.lvl]) + 1) % 4]; save(); loadBrain(); return draw() }
  if (d.swap) { // Zuschauer kommt an den Tisch, dafuer steht jemand auf
    if (M() && !M().over) { ui.sheet = 'locked'; return draw() }
    const kb = Object.keys(FIG).find(f => !S.opp.includes(f)); if (d.swap === kb) S.opp = [S.opp[1], kb]; else S.opp = S.opp.map(o => o === d.swap ? kb : o); save(); return draw()
  }
  if (e.target.id === 'sheet') { if (['menu', 'score', 'stats', 'notes', 'looks', 'how', 'about', 'rules', 'prefs', 'words', 'history', 'past', 'dev', 'code', 'last', 'quit', 'locked', 'pwarm', 'pquit', 'version', 'plog', 'ptour', 'pana', 'pelo', 'pmodi', 'pnotes', 'pmenu', 'prank', 'phow', 'hilfe', 'philfe', 'ghilfe', 'pwieder', 'ptisch', 'laden', 'sichern', 'smodi', 'stisch', 'selo', 'swieder', 'stipp'].includes(ui.sheet)) { DO.close(); draw() } return }
  if (!e.target.closest('#start, #sheet, #pbar')) { skip?.(); P.tap() }
})
SHEETS.locked = () => `<div class="pane dark"><h2>Erst fertig spielen</h2><div>In der laufenden Partie bleiben die Plätze besetzt. Mit „Neue Partie“ kannst du danach tauschen.</div>${btn('close', 'Alles klar', 'm')}</div>`
// Zurueck-Geste: erst ein offenes Blatt schliessen, dann das Menue zeigen, statt das Spiel zu verlassen
addEventListener('popstate', () => { word(null); if (ui.view === 'start') return; const men = ui.view === 'poker' ? 'pmenu' : 'menu'; ui.sheet && ui.sheet !== men ? (P.over() ? DO.home() : DO.close()) : ui.sheet = ui.sheet ? null : men; if (ui.view === 'start') return draw(); try { history.pushState({ table: 1 }, '') } catch (e) { /* egal */ } draw() })
let weg = 0
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') { weg = Date.now(); return sound.hushSound() } if (weg && (P.wieder(weg) || rueck(weg))) draw(); weg = 0; fresher(); sound.wakeSound(); if (ui.view !== 'start') awake() })
let rz; const resized = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measure(); draw() }) }
new ResizeObserver(resized).observe(app); new ResizeObserver(resized).observe(melder); addEventListener('pageshow', resized); for (const ms of [150, 600, 1800]) setTimeout(resized, ms) // das iPhone meldet den Platz fuer die Uhr manchmal erst nach dem Start
addEventListener('orientationchange', resized)
brain.onchange = () => {
  if (brain.state !== 'loading' && (ui.sheet === 'wait' || ui.bald)) { ui.bald = false; const f = ui.after; ui.after = null; ui.sheet = null; f?.() }
  if (brain.state === 'loading') { // nur die Zahl und den Balken weiterruecken, nicht alles neu zeichnen
    const p = [...app.querySelectorAll('.proz')]; if (p.length) { p.forEach(e => { e.textContent = Math.round(brain.progress * 100) }); app.querySelectorAll('.meter i').forEach(e => { e.style.width = brain.progress * 100 + '%' }); return }
    if (!laedt() && ui.sheet !== 'wait' && ui.sheet !== 'review') return
  } else if (!app.querySelector('.proz') && brain.state === 'ready' && ui.sheet !== 'review') return
  if (ui.view === 'start' || ui.sheet === 'wait' || ui.sheet === 'review') draw()
}

Object.assign(SHEETS, P.SHEETS, SG.SHEETS); Object.assign(DO, SG.DO)
KI.init({ uebe: (art, x) => (art === 'skat' ? SG : P.GUIDE).uebe(x), draw: () => draw(), sheet: k => { ui.sheet = k }, offen: () => ui.sheet }); Object.assign(SHEETS, KI.SHEETS)
SG.init({ log: () => LOG, namen: () => ui.view === 'table' ? [nameOf(1), nameOf(2)] : S.namen, teuer: () => read(S.notes).teuer[0]?.[0], L: () => L, view: () => ui.view, draw: () => draw(), sheet: k => { ui.sheet = k }, offen: () => ui.sheet, ask, stelle, TRUMPF: TRUMPFZAHL, fragt: () => wertbar(M()), mitHilfe: () => { M().hilfe = 1; G().hilfe = 1; save() } })
P.init({ L: () => L, ruhig, calm: still, view: () => ui.view, pace, draw: () => draw(), sheet: k => { ui.sheet = k }, offen: () => ui.sheet, heim: () => DO.home(), enter: () => { enter(); ui.sheet = null; ui.view = 'poker' } }); for (const k in P.DO) DO[k] ??= P.DO[k]
function boot(hot) {
  const alt = hot?.S || load(); restore(alt); if (alt?.v === 1 && alt.set && !('neu' in alt.set)) S.set.neu = true // einmaliger Hinweis fuer alle, die das alte Aussehen kennen
  if (!['skat', 'poker'].includes(S.set.spiel)) { S.set.spiel = P.running() && !(M() && !M().over) ? 'poker' : 'skat'; save() }
  aussehen(); loadLog(); sound.setSound(S.set)
  if (M()?.lim && !Array.isArray(M().lim)) M().lim = null
  window.claude?.hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)) }))
  navigator.storage?.persist?.().catch(() => {}) // bittet den Browser, Notizen und Stand nicht aufzuraeumen
  const neu = ausLink(); if (neu) { Object.assign(S.set, neu); aussehen(); save(); ui.sheet = 'symbol' }
  anwenden(S.set); measure(); draw(); offline().then(() => ki())
}
const hot = window.claude?.hot
hot?.ready ? hot.ready(boot) : boot(hot?.data)
// Offline: nur auf eigenem Webspace, eingebettete Seiten duerfen das nicht.
// Beim ersten Besuch erst den Service Worker uebernehmen lassen, damit er die Modelle gleich mit ablegt
async function offline() {
  if (!window.isSecureContext || window !== window.top || /claude/.test(location.hostname) || !navigator.serviceWorker) return
  try {
    await navigator.serviceWorker.register(new URL('./sw.js', import.meta.url))
    if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 6000))])
  } catch (e) { /* dann eben nur online */ }
}
// Gibt es eine neuere Fassung? sw.js liegt nie im Offline-Speicher, daher kommt die Nummer frisch vom Server. null: nicht geprueft, 0: aktuell
async function fresher() {
  try { const n = +(await (await fetch(new URL('./sw.js', import.meta.url), { cache: 'no-store' })).text()).match(/NR = (\d+)/)[1], was = neuer; neuer = n > VERSION ? n : 0; if (neuer !== was && (ui.view === 'start' || ui.sheet === 'about')) draw() } catch (e) { /* offline */ }
}
async function update() { // holt die neue Fassung und startet neu; Spielstaende bleiben
  const los = () => location.reload(); setTimeout(los, 15000)
  try {
    const r = await navigator.serviceWorker.getRegistration(); if (!r) return los(); navigator.serviceWorker.addEventListener('controllerchange', los, { once: true }); await r.update()
    const w = r.installing || r.waiting, go = () => w.postMessage('jetzt'); if (!w) return los(); w.state === 'installed' ? go() : w.addEventListener('statechange', () => w.state === 'installed' && go())
  } catch (e) { los() }
}
fresher(); addEventListener('online', fresher)
window.stammtisch = { state: () => S, ui, draw: () => draw(), poker: P, guide: P.guide, skatguide: SG.state, stelle } // fuer Tests
