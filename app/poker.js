// Poker am selben Tisch: Turnier gegen drei bis sechs Gegner. Im ruhigen Aussehen sitzen alle zugleich am Tisch, in den alten Designs sind immer drei zu sehen. Ablauf, Anzeige und Bedienung; Regeln, Bot und Stufen liegen in poker/
import * as E from './poker/engine.js'
import { equity, S as SUITS, R as RANKS } from './poker/hand.js'
import { makeBot, rang } from './poker/bot.js'
import { OFFEN } from './poker/lernen.js'
import * as GUIDE from './guide.js'
import * as KI from './ki/ui.js'
export { GUIDE }
import * as L from './poker/stufen.js'
import * as V from './poker/verlauf.js'
import * as W from './poker/wertung.js'
import { MODI, modus, offen, alles, werfer, punkte as kopfPunkte, nachPunkten } from './poker/modi.js'
import { lesen, zahl as stufe } from './poker/notiz.js'
import { helpText, five, say as handName } from './poker/worte.js'
import { who, gast, tischwand, weiter, raum, cardFace, cardName, SYM, label } from './art.js'
import { FIG } from './talk.js'
import { namen, gutNamen, tisch, schild, stapel, haeufchen, starttisch, pokerMasse } from './ruhig.js'
import { air, keepTime, flights, wandel } from './leben.js'
import * as sound from './sound.js'

const KEY = 'stammtisch.poker', IDS = [null, 'mia', 'otto', 'lena', 'gast0', 'gast1', 'gast2'], PLACE = ['', 'Erster', 'Zweiter', 'Dritter', 'Vierter', 'Fünfter', 'Sechster', 'Siebter'], CHIPS = 1500, FOES = [3, 4, 5, 6], BLITZ = 4
const LV = { auto: 'Automatisch', leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }, LVN = { ...LV, mix: 'Wechselnd' }, LEN = { 4: ['Blitz', 15], 8: ['Kurz', 40], 12: ['Normal', 55], 20: ['Lang', 70] }
const $ = s => document.querySelector(s), num = x => x.toLocaleString('de-DE'), code = c => SUITS[c & 3].toUpperCase() + RANKS[c >> 2], ruhig = () => C.ruhig(), nameIn = (l, p) => !p ? 'Du' : ruhig() ? l?.[p - 1] || 'Gegner ' + p : p > 3 ? gast(p - 4)[0] : FIG[IDS[p]].name, nameOf = p => nameIn(S.t?.namen, p), zeros = n => Array(n).fill(0), upto = n => [...Array(n).keys()]
// Betraege am Tisch: Chips oder, auf Wunsch, Big Blinds
const geld = x => { const bb = S.t?.g?.bb; if (!S.set.bb || !bb) return num(x); const v = x / bb; return `${(v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('de-DE')}\u00a0BB` }
const foes = () => upto(S.t.stacks.length).slice(1), all = () => upto(S.t.stacks.length)
const fresh = () => ({ v: 1, set: { modus: 'turnier', level: 'auto', len: 12, foes: 3, help: true, flott: false, fein: true, bb: false, rueck: true }, skill: L.freshSkill(), known: false, stats: V.freshStats(), elo: W.neu(), t: null, namen: namen(6) })
let alt = null // laeuft gerade eine nachgespielte Hand, wartet hier das echte Spiel
let S = fresh(), C = null, run = 0, skip = null, probe = false, brain = null, LOG = V.freshLog()
const blank = () => ({ raise: null, sure: false, say: {}, mood: {}, fast: false, show: 0, from: 9, hold: null, think: null, open: false, res: null, note: '', page: 0, vor: null, news: [] })
export const ui = blank()
export const state = () => S
export const log = () => LOG
export const guide = GUIDE.state
export const verlassen = () => { probe = false; zurueck() }
export const played = () => !alt && LOG.hands.some(h => h.t === S.t?.id)
const spielart = () => MODI[S.set.modus], gegner = () => spielart().foes || S.set.foes, laenge = () => spielart().len || S.set.len, startChips = () => spielart().chips || CHIPS
const push = t => t?.m === 'push', frei = t => t?.m === 'frei', kopf = t => t?.m === 'kopf'
// Was ist erlaubt? Bei „Alles oder nichts“ nur der ganze Stapel
const darf = g => { const l = E.legal(g, 0); return push(S.t) && l.min !== null ? { ...l, check: false, min: null, call: l.max, cost: l.max - g.paid[0], alles: true } : l }

// ---------- Speichern ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify(alt ? { ...S, t: alt.t } : S)) } catch (e) { /* dann ohne */ } }
const LKEY = KEY + '.log'
function saveLog() { try { localStorage.setItem(LKEY, JSON.stringify(LOG)) } catch (e) { LOG.hands = LOG.hands.slice(LOG.hands.length >> 1); try { localStorage.setItem(LKEY, JSON.stringify(LOG)) } catch (e) { /* dann ohne */ } } }
function valid(t) {
  const m = t?.stacks?.length, four = a => Array.isArray(a) && a.length === m && a.every(Number.isFinite), g = t?.g
  if (m !== 2 && m !== 3 && !FOES.includes(m - 1)) return false
  if (t.m && !MODI[t.m]) return false
  return !!t && four(t.stacks) && four(t.rank) && Number.isFinite(t.hand) && LEN[t.len] && Array.isArray(t.book) && t.stacks[t.button] >= 0 && (!g || (four(g.stacks) && four(g.paid) && four(g.put) && g.deck?.length === 52 && g.n === m && g.hole?.length === m && Array.isArray(g.board) && g.hist?.length === 4))
}
function restore() {
  try { LOG = V.cleanLog(JSON.parse(localStorage.getItem(LKEY))) } catch (e) { /* ohne Verlauf */ }
  let r = null; try { r = JSON.parse(localStorage.getItem(KEY)) } catch (e) { /* neu anfangen */ }
  const d = fresh(); if (r?.v !== 1) return
  S = { ...d, ...r, set: { ...d.set, ...r.set }, skill: L.cleanSkill(r.skill), stats: V.cleanStats(r.stats), elo: W.sauber(r.elo), t: valid(r.t) ? r.t : null }
  if (!gutNamen(S.namen, 6)) S.namen = d.namen
  if (S.t && !gutNamen(S.t.namen, S.t.stacks.length - 1)) S.t.namen = namen(S.t.stacks.length - 1, S.namen)
  S.elo = W.ohneAbbruch(S.elo, LOG.tours); if (LOG.tours.some(x => x.ab && 'e' in x)) { LOG.tours.forEach(x => { if (x.ab) delete x.e }); saveLog(); save() } // In Version 18 kostete Abbrechen Punkte
  S.known = r.known ?? S.skill.n >= L.ENOUGH; if (!LV[S.set.level]) S.set.level = 'auto'; if (r.set?.len === BLITZ) { S.set.modus = 'blitz'; S.set.len = 12 } if (!MODI[S.set.modus]) S.set.modus = 'turnier'; if (!LEN[S.set.len]) S.set.len = 12; if (!FOES.includes(S.set.foes)) S.set.foes = 3
}

// ---------- Turnier ----------
export const running = () => S.t && !S.t.over
const needWarm = () => S.set.level === 'auto' && !S.known && !['push', 'frei'].includes(S.set.modus) // die Bots kennen dich noch nicht
const stand = (t, h = t.hand) => offen(t) ? 0 : Math.min(E.LEVELS.length - 1, (MODI[t.m]?.ab || 0) + (h / t.len | 0)), blinds = t => E.LEVELS[stand(t)]
const bot = () => brain ??= makeBot({ ...(push(S.t) ? L.nurOptions : L.options)(S.t.x), book: S.t.book })
// Turnier in die Wertung: Platz und Entscheidungen. Turniere von vor der Wertung haben kein q und zaehlen nicht
const zaehlt = t => !!t && !t.warm && !t.hilfe && MODI[modus(t)].wert && Number.isFinite(t.q?.n) && Number.isFinite(t.gx?.n)
function wertung(platz) {
  const t = S.t; if (!zaehlt(t) || t.wert || !t.gx.n) return
  S.elo = W.werten(S.elo, { geg: t.gx.s / t.gx.n, n: t.stacks.length - 1, platz, verschenkt: t.q.n ? t.q.s / t.q.n : 0, zuege: t.q.n, blitz: t.len === BLITZ }); t.wert = S.elo.h.at(-1)
}
function newTournament() {
  if (running() && S.t.hand && !S.t.warm) tour() // Abbrechen zaehlt nicht fuer die Wertung
  const warm = needWarm(), n = (warm ? Math.max(3, gegner()) : gegner()) + 1, chips = warm ? CHIPS : startChips(); if (warm) S.skill = L.warmSkill()
  // Die Namen gelten fuers ganze Turnier. Nach dem Einspielen bleiben dieselben Leute sitzen
  const leute = [...(S.t?.warm && S.t.over ? S.t.namen : []), ...S.namen.filter(x => !(S.t?.warm && S.t.over && S.t.namen.includes(x)))].slice(0, n - 1); S.namen = namen(6, S.namen)
  const ich = warm ? chips : spielart().ich || chips
  S.t = { id: Date.now(), m: S.set.modus, namen: leute, start: ich, low: ich, warm, level: S.set.level, len: laenge(), x: warm ? L.WARM_X : L.weak(S.set.level, S.skill), stacks: [ich, ...Array(n - 1).fill(chips)], button: Math.random() * n | 0, hand: 0, form: L.freshForm(), q: { s: 0, n: 0 }, gx: { s: 0, n: 0 }, rank: zeros(n), outAt: zeros(n), ko: zeros(n), bilanz: 0, book: [], g: null, done: false, over: false }
  brain = null; probe = false; Object.assign(ui, blank()); save()
}
function deal() {
  const t = S.t, [sb, ante] = blinds(t); if (offen(t)) t.stacks = t.stacks.map(x => x < 500 ? CHIPS : x); if (t.g) do t.button = (t.button + 1) % t.stacks.length; while (!t.stacks[t.button])
  if (LV[t.neu]) { if (t.neu !== t.level) { t.level = t.neu; t.mix = true; t.x = L.weak(t.level, S.skill); brain = null } delete t.neu } // Staerke wurde im Turnier umgestellt
  if (t.level === 'auto' && !t.warm) { t.form = L.cleanForm(t.form); t.x = L.nach(t.x, S.skill, t.form); brain = null }
  if (zaehlt(t)) { t.gx.s += W.staerke(t.x); t.gx.n++ }
  weiter(3); t.before = t.stacks.slice(); t.g = E.start({ stacks: t.stacks, button: t.button, sb, ante }); t.done = false
  Object.assign(ui, blank(), { from: 0, page: ui.page }); if (t.g.turn > 0) turnTo(t.g.turn); else if (gone(ui.page)) ui.page ^= 1; ui.note = t.hand && stand(t) > stand(t, t.hand - 1) ? `Blinds steigen auf ${sb}/${2 * sb}` : ''; save()
}
// Was niemand mitgegangen ist, bekommt der Setzer zurueck; das ist kein Gewinn
function refund(g) { const o = upto(g.n).sort((a, b) => g.put[b] - g.put[a]); return { p: o[0], x: g.put[o[0]] - g.put[o[1]] } }
function settle() {
  const t = S.t, g = t.g; if (t.done) return; if (t.ueb) { t.done = true; return } t.done = true; t.stacks = g.stacks.slice(); t.hand++; t.id ??= Date.now(); t.start ??= CHIPS
  LOG.hands.push({ ...V.record(t, g, t.hand), nm: t.namen }); LOG.hands = V.kuerzen(LOG.hands); saveLog(); setTimeout(study, 350); bot().see(g); if (t.stacks[0]) t.low = Math.min(t.low ?? CHIPS, t.stacks[0])
  if (t.warm) { if (t.hand >= L.WARM) { t.over = true; S.known = true; tour() } return save() }
  if (frei(t)) { t.bilanz = (t.bilanz || 0) + t.stacks[0] - t.before[0]; ui.news = V.countHand(S.stats, g, 0); return save() }
  t.ko ??= zeros(t.stacks.length)
  let left = t.before.filter(x => x > 0).length; ui.news = V.countHand(S.stats, g, all().filter(p => p && t.before[p] > 0 && !t.stacks[p]).length)
  for (const p of all().filter(p => t.before[p] > 0 && !t.stacks[p]).sort((a, b) => t.before[a] - t.before[b])) { t.rank[p] = left--; t.outAt[p] = t.hand; for (const q of werfer(g, p)) t.ko[q]++ }
  if (left === 1 || t.rank[0]) {
    if (left > 1) rest(left); else t.rank[t.stacks.findIndex(x => x > 0)] = 1
    t.over = true; if (kopf(t)) t.pl = nachPunkten(t.ko, t.rank); if (MODI[modus(t)].wert) ui.news.push(...V.countTour(S.stats, t)); wertung(t.rank[0]); tour(); if (t.level === 'auto' && !t.mix && MODI[modus(t)].wert) L.placed(S.skill, t.rank[0], t.stacks.length)
  }
  save()
}
// Turnier in den Verlauf schreiben
function tour() { const t = S.t; LOG.tours = [...LOG.tours.filter(x => x.id !== t.id), { id: t.id, d: Date.now(), n: t.stacks.length, len: t.len, ...(t.m ? { m: t.m } : {}), ...(frei(t) ? { b: t.bilanz } : {}), lv: t.mix ? 'mix' : t.level, w: t.warm ? 1 : 0, r: (t.pl || t.rank)[0], h: t.hand, ...(t.wert ? { e: t.wert.v } : {}), ...(t.over ? {} : { ab: 1 }) }].slice(-V.TOURS); saveLog() }
// Bewertet die neuesten Haende zuerst, immer eine auf einmal, damit nichts ruckelt
function study() {
  clearTimeout(study.k); const h = LOG.hands.findLast(x => !x.v); if (!h) return
  try { h.v = V.analyse(h); if (!h.w && V.bluff(h)) { ui.news.push(...V.countBluff(S.stats)); save() } } catch (e) { console.error(e); h.v = [] }
  saveLog(); C.draw(); study.k = setTimeout(study, 60)
}
// Du bist raus: Den Rest spielen die Bots sofort zu Ende, damit alle Plaetze feststehen
function rest(left) {
  const t = S.t, st = t.stacks.slice(); let b = t.button, h = t.hand
  for (let i = 0; i < 400 && left > 1; i++) {
    do b = (b + 1) % st.length; while (!st[b]); const [sb, ante] = E.LEVELS[stand(t, h)], g = E.start({ stacks: st, button: b, sb, ante }), was = st.slice(); h++
    while (!g.over) { const [a, to] = bot()(g, g.turn); E.act(g, a, to) }
    g.stacks.forEach((x, p) => { st[p] = x }); for (const p of all().filter(p => was[p] > 0 && !st[p]).sort((x, y) => was[x] - was[y])) { t.rank[p] = left--; t.outAt[p] = h; for (const q of werfer(g, p)) t.ko[q]++ }
  }
  for (const p of all().filter(p => st[p] > 0).sort((x, y) => st[x] - st[y])) t.rank[p] = left--
}

// ---------- Drei von allen ----------
// Zu sehen sind immer drei Gegner nebeneinander: Seite 0 die ersten drei, Seite 1 die letzten drei. Gewechselt wird nur, wenn jemand dran ist, den man gerade nicht sieht
const many = () => S.t.stacks.length > 4, shift = (page = ui.page) => page ? S.t.stacks.length - 4 : 0, slot = p => p - shift(), sees = p => ruhig() || (slot(p) > 0 && slot(p) < 4)
const duo = () => S.t.stacks.length === 3, sitz = p => duo() && p === 2 ? 3 : slot(p) // zu zweit sitzen sie links und rechts
const gone = page => [1, 2, 3].every(s => !S.t.stacks[s + shift(page)])
const turnTo = p => { if (!p || sees(p)) return false; ui.page ^= 1; for (const q in ui.say) if (!sees(+q)) delete ui.say[q]; return true }
const SLIDE = 520

// ---------- Ablauf ----------
const sleep = ms => new Promise(r => { const k = setTimeout(done, ui.fast ? 40 : ms * tempo()); function done() { clearTimeout(k); skip = null; r() } skip = done })
const tempo = () => C.pace() * (S.set.flott ? .5 : 1)
export const tap = () => skip?.()
export function stop() { run++; Object.assign(ui, { say: {}, think: null, raise: null }); skip = null }
function speak(p, t, loud) { if (!p) return; ui.say = { [p]: { t, loud } }; clearTimeout(speak.k); speak.k = setTimeout(() => { ui.say = {}; draw() }, loud ? 2200 : 1700) }
export async function go() {
  const id = ++run, alive = () => id === run && C.view() === 'poker'
  try { while (alive() && await step(alive)); } catch (e) { console.error(e) }
}
function apply(p, a, to) {
  const g = S.t.g, st = g.street, paid = g.paid.slice(), bet = g.bet; E.act(g, a, to); const e = g.hist[st].at(-1)
  S.t.um = Date.now(); if (e.a !== 'fold') paid[p] = e.to; if (g.over || g.street !== st) ui.hold = paid
  if (e.a === 'raise' || e.a === 'call') sound.play('chips'); else sound.play(e.a === 'fold' ? 'karte' : 'klopf')
  const big = e.allin && e.a === 'raise'; speak(p, e.a === 'fold' ? 'Ich bin raus.' : e.a === 'check' ? 'Ich schiebe.' : e.a === 'call' ? (e.allin ? 'Mit allem mit!' : 'Ich gehe mit.') : big ? 'All-in!' : ruhig() ? (bet ? 'Ich erhöhe.' : 'Ich setze.') : bet ? `Ich erhöhe auf ${geld(e.to)}.` : `Ich setze ${geld(e.to)}.`, big || (e.a === 'call' && e.allin))
  save()
}
const g0 = () => S.t.g
async function step(alive) {
  if (C.offen() === 'pwieder') { await sleep(300); return alive() }
  const t = S.t, g = t.g
  if (!g || t.next) { t.next = false; deal(); sound.play('geben'); C.draw(); await sleep(Math.max(ui.note ? 1600 : 0, 650 + 150 * g0().dealt.filter(Boolean).length)); ui.note = ''; ui.from = 9; return alive() }
  if (ui.hold) { C.draw(); await sleep(750); if (!alive()) return false; ui.hold = null }
  if (g.over && g.shown && !ui.open) { ui.open = true; if (many() && !ruhig() && foes().every(p => g.folded[p] || !sees(p))) turnTo(foes().find(p => !g.folded[p])); C.draw(); await sleep(800); return alive() }
  if (ui.show < g.board.length) {
    ui.from = ui.show; ui.show = ui.show < 3 ? 3 : ui.show + 1; sound.play('karte'); C.draw(); await sleep(g.over ? 1300 : ui.show > 3 ? 780 : 980); ui.from = 9; return alive()
  }
  if (g.over) {
    settle(); ui.say = {}; ui.res = result(); ui.raise = null; const me = g.won[0] - (refund(g).p === 0 ? refund(g).x : 0) > 0, inn = !g.folded[0]
    ui.mood = Object.fromEntries(foes().map(p => [p, ui.res.win.includes(p) ? 'froh' : !g.folded[p] && g.shown ? 'sauer' : 'ruhig']))
    if (!ui.res.win.includes(0) && !ui.res.win.some(sees)) turnTo(ui.res.win[0])
    if (me) sound.play('gewonnen'); else if (inn) sound.play('verloren'); C.draw()
    if (inn || t.over || t.ueb) { ui.fast = false; return false }
    ui.fast = false; await sleep(S.set.flott ? 3400 : 2300); if (alive()) next(); return false
  }
  if (g.turn === 0 && ui.vor) { if (vorzug()) { ui.fast = false; C.draw(); await sleep(300); if (!alive()) return false; const m = ui.vor && vorzug(); if (m) { mine(m); return false } } ui.vor = null }
  if (g.turn === 0) { ui.fast = false; if (ui.rung !== g.hist[g.street].length + 9 * g.street + 99 * t.hand) { ui.rung = g.hist[g.street].length + 9 * g.street + 99 * t.hand; sound.buzz(12) } C.draw(); return false }
  const p = g.turn, k = many() ? .75 : 1; if (!ui.fast && turnTo(p)) { C.draw(); await sleep(SLIDE); if (!alive()) return false }
  ui.think = p; C.draw(); await sleep((g.folded[0] ? 550 : 850) * k); if (!alive()) return false
  const [a, to] = bot()(g, p); ui.think = null; apply(p, a, to); C.draw(); await sleep((g.folded[0] ? 250 : 450) * k); return alive()
}
// Vorgemerkter Zug: 'fold' schiebt oder steigt aus, 'call' gilt nur fuer genau diesen Einsatz
function vorzug() { const g = S.t.g, v = ui.vor, l = darf(g); return v.k === 'fold' ? (l.check ? 'call' : 'fold') : v.st === g.street && v.to === g.bet ? 'call' : null }
const vorDran = g => !g.folded[0] && !g.over && (g.turn > 0 || ui.vor) && g.stacks[0] > 0 && (!g.acted[0] || g.paid[0] < g.bet) && !ui.hold && !ui.note && ui.show >= g.board.length && (ui.from || ui.show)
function mine(a, to) {
  const g = S.t.g; if (!g || g.over || g.turn !== 0 || C.view() !== 'poker') return
  if (push(S.t) && a !== 'fold') [a, to] = alles(g)
  if (!S.t.ueb && !push(S.t) && ui.hilf?.key !== stelle()) try { const l = L.urteil(makeBot({ ...L.JUDGE, book: S.t.book }), g, 0, [a, to]).loss; if (zaehlt(S.t)) { S.t.q.s += l; S.t.q.n++ } if (S.t.m !== 'duell' || S.t.warm) L.learn(S.skill, l); L.learn(S.t.form = L.cleanForm(S.t.form), l); if (!S.t.warm && S.skill.n >= L.ENOUGH) S.known = true } catch (e) { console.error(e) }
  ui.raise = null; ui.sure = false; ui.vor = null; apply(0, a, to); go()
}
// Hilfe vom Lehrer, nur wenn man sie ruft: Lage ausrechnen, einmal je Entscheidung. Solche Zuege sagen nichts ueber das eigene Koennen
const stelle = () => [S.t.id, S.t.hand, S.t.g.street, S.t.g.hist[S.t.g.street].length].join('.')
const amZug = () => C.view() === 'poker' && !!S.t?.g && !S.t.g.over && S.t.g.turn === 0 && !ui.vor && !ui.hold && !ui.note && ui.show >= S.t.g.board.length && !!(ui.from || ui.show)
function hilfe() {
  if (!amZug()) return null
  return { fragen: zaehlt(S.t), alt: ui.hilf?.key === stelle() ? ui.hilf.x : null, rechne() {
    const t = S.t, g = t.g, p = push(t), l = darf(g), J = makeBot({ ...(p ? L.NUR : L.JUDGE), samples: 3000, book: Array.from(t.book, q => q && q.map(z => z.slice())) }), [a, to] = J(g, 0), nach = foes().filter(q => !g.folded[q] && !g.acted[q]).length, vorn = g.hist[0].some(e => e.a === 'call'), z = g.hist[g.street].findLast(e => e.a === 'raise')
    return { pot: E.pot(g), cost: l.check ? 0 : l.cost, push: p, eq: Math.round(100 * (J.last.eq ?? equity(g.hole[0], g.board, E.live(g), { samples: 2000 }))), wer: z?.p ? nameOf(z.p) : '', start: !p && !g.street && !g.raises && !l.check && nach ? { nach, q: Math.round(100 * rang(g.hole[0])), g: Math.round(100 * (vorn ? .3 : OFFEN[Math.min(4, nach)])) } : null,
      zug: a === 'fold' ? 'aussteigen' : p || (a === 'raise' && to >= l.max) ? 'All-in gehen' : a === 'call' ? l.check ? 'schieben' : 'mitgehen' : g.bet ? `auf ${geld(to)} erhöhen` : `${geld(to)} setzen` }
  } }
}
function next() { if (!S.t.done) return; if (S.t.over) return C.sheet(S.t.warm ? 'pready' : 'pend'); S.t.next = true; ui.res = null; go() }
function result() {
  const t = S.t, g = t.g, back = refund(g), net = g.won.map((x, p) => x - (p === back.p ? back.x : 0)), win = all().filter(p => net[p] > 0), top = Math.max(...win.map(p => g.val[p])), first = win.filter(p => g.val[p] === top), n = p => p ? nameOf(p) : 'Du'
  let title, text = [], cards = []
  if (first.length > 1) { title = 'Geteilter Topf'; text.push(`${first.map(n).join(' und ')} ${first.includes(0) ? 'bekommt' : 'bekommen'} je ${geld(net[first[0]])}.`) } else title = `${n(first[0])} gewinn${first[0] ? 't' : 'st'} ${geld(net[first[0]])}`
  if (g.shown) {
    cards = five([...g.hole[first[0]], ...g.board]); const lost = all().filter(p => !g.folded[p] && !win.includes(p)), vs = lost.includes(0) ? 0 : lost.sort((a, b) => g.val[b] - g.val[a])[0], a = handName(g.val[first[0]]), b = vs === undefined ? '' : handName(g.val[vs])
    text.push(vs === undefined ? a + '.' : a === b ? `${a}, die Beikarte entscheidet.` : `${a} schlägt ${b}.`)
    for (const p of win) if (!first.includes(p)) text.push(`${n(p)} ${p ? 'bekommt' : 'bekommst'} ${geld(net[p])} aus einem Nebentopf.`)
  } else text.push(first[0] ? 'Alle anderen sind ausgestiegen.' : 'Alle anderen steigen aus.')
  if (t.ueb) { const jetzt = g.won[0] - g.put[0], mal = x => `${x < 0 ? '−' : x ? '+' : ''}${geld(Math.abs(x))}${S.set.bb ? '' : '\u00a0Chips'}`; text.push(`Damals: ${mal(t.ueb.h.net)}. Jetzt: ${mal(jetzt)}.`); return { title, text: text.join(' '), cards, win } }
  if (offen(t)) { if (!t.over) for (const p of all()) if (t.stacks[p] < 500) text.push(`${n(p)} ${p ? 'bekommt' : 'bekommst'} neue Chips.`) }
  else for (const p of all()) if (t.before[p] > 0 && !t.stacks[p]) text.push(p ? `${n(p)} ist raus${!kopf(t) ? ` und auf Platz ${t.rank[p]}` : werfer(g, p).includes(0) ? ', ein Punkt für dich' : ''}.` : kopf(t) ? 'Du bist raus.' : `Du bist raus, Platz ${t.rank[0]}.`)
  for (const id of ui.news) text.push(`Neuer Erfolg: ${V.FEATS.find(f => f[0] === id)[1]}.`)
  return { title, text: text.join(' '), cards, win }
}

// ---------- Nach einer Pause, und eine Hand noch einmal ----------
const PAUSE = 60000
// Rueckblick nur, wenn in der laufenden Hand schon jemand etwas getan hat
export function wieder(seit) {
  const g = S.t?.g; if (!S.set.rueck || alt || !Number.isFinite(seit) || Date.now() - seit < PAUSE || C.view() !== 'poker' || C.offen() || !g || g.over || g.folded[0] || !GUIDE.vorgang(g, nameOf, geld)) return false
  C.sheet('pwieder'); return true
}
// Dieselben Karten ab der i-ten eigenen Entscheidung. Zaehlt nirgends mit, das echte Spiel wartet in alt
function nochmal(h, i) {
  stop(); alt ??= { t: S.t, view: C.view(), ui: { ...ui } }; const g = V.bis(h, i), n = g.n, lv = LOG.tours.find(x => x.id === h.t)?.lv, vor = alt.t
  S.t = { id: 'noch' + Date.now(), ...(h.m ? { m: h.m } : {}), ueb: { h, i }, namen: Array.isArray(h.nm) ? h.nm : namen(n - 1), start: h.s[0], low: h.s[0], warm: false, level: 'mittel', len: 12, x: vor?.id === h.t ? vor.x : L.weak(['leicht', 'mittel', 'schwer', 'auto'].includes(lv) ? lv : 'mittel', S.skill), stacks: h.s.slice(), before: h.s.slice(), button: h.b, hand: h.h, rank: zeros(n), outAt: zeros(n), ko: zeros(n), bilanz: 0, book: (h.bk || []).map(q => q && q.map(z => z.slice())), g, done: false, over: false }
  brain = null; Object.assign(ui, blank(), { show: g.board.length }); C.enter(); cache.clear(); go()
}
function zurueck() { if (!alt) return; run++; S.t = alt.t; const { hand, tour, merk, zuEnd } = ui; Object.assign(ui, blank(), alt.ui, { hand, tour, merk, zuEnd, hilf: null }); alt = null; brain = null; save() }

// ---------- Einsatzregler ----------
const unit = g => Math.max(5, g.sb >= 100 ? 50 : g.sb >= 50 ? 25 : g.sb >= 25 ? 10 : 5)
function amount(x) { const g = S.t.g, l = E.legal(g, 0); if (x >= 1000) return l.max; if (x <= 0) return l.min; const v = l.min * (l.max / l.min) ** (x / 1000), k = unit(g); return Math.max(l.min, Math.min(l.max, Math.round(v / k) * k)) }
const place = to => { const l = E.legal(S.t.g, 0); return l.max === l.min ? 1000 : Math.round(1000 * Math.log(to / l.min) / Math.log(l.max / l.min)) }
function preset(f) { const g = S.t.g, l = E.legal(g, 0); if (f === 'all') return l.max; const k = unit(g); return Math.max(l.min, Math.min(l.max, Math.round((g.bet + f * (E.pot(g) + l.cost)) / k) * k)) }
const stufen = d => { const g = S.t.g, l = E.legal(g, 0); setRaise(Math.max(l.min, Math.min(l.max, ui.raise + d * g.bb))) }
const setRaise = to => { ui.raise = to; ui.sure = false }
export const DO = {
  pfold: () => mine('fold'), pcall: () => { const g = S.t.g, l = darf(g); if (!push(S.t) && !l.check && l.cost >= g.stacks[0] && !ui.sure) { ui.sure = true; return } mine('call') },
  praise: () => { const l = E.legal(S.t.g, 0); if (l.min !== null) setRaise(l.min) }, pno: () => { ui.raise = null; ui.sure = false }, pplus: () => stufen(1), pminus: () => stufen(-1),
  pgo: () => { const l = E.legal(S.t.g, 0); if (ui.raise >= l.max && !ui.sure) { ui.sure = true; return } mine('raise', ui.raise) },
  pfast: () => { ui.fast = true; skip?.() }, pnext: () => next(),
  prank: () => C.sheet('prank'), phow: () => { ui.von = C.offen() === 'pwarm' ? 'pwarm' : null; C.sheet('phow') }, pnew: () => { if (running() && S.t.hand + !!S.t.g) C.sheet('pquit'); else if (needWarm()) C.sheet('pwarm'); else DO.pstart() },
  pmodi: () => C.sheet('pmodi'), pzurueck: () => C.sheet(ui.von || null),
  pstart: () => { stop(); newTournament(); C.enter(); cache.clear(); go() },
  presume: () => { stop(); probe = false; Object.assign(ui, blank()); brain = null; const g = S.t.g; if (g && !g.over) ui.show = g.board.length; if (g?.over) { ui.show = g.board.length; ui.open = g.shown } C.enter(); cache.clear(); wieder(S.t.um); go() },
  panalyse: () => { stop(); ui.hand = LOG.hands.at(-1); ui.tour = null; ui.merk = false; C.sheet('pana') }, plog: () => { study(); C.sheet('plog') }, ptour: () => C.sheet('ptour'), pend: () => C.sheet('pend'), ptable: () => { ui.zuEnd = C.offen() === 'pend'; const h = LOG.hands.findLast(x => x.t === S.t?.id); if (h) { study(); ui.tour = h.t; C.sheet('ptour') } }, pstats: () => C.sheet('stats'), pelo: () => { const o = C.offen(); ui.von = ['stats', 'pend'].includes(o) ? o : null; C.sheet('pelo') },
  pnoch: () => nochmal(S.t.ueb.h, S.t.ueb.i), pfertig: () => { const heim = alt?.view === 'start'; stop(); zurueck(); cache.clear(); if (heim) C.heim(); C.sheet('pana') },
  pstern: () => { const h = ui.hand; if (h.x) delete h.x; else h.x = 1; saveLog() }, ptisch: () => C.sheet('ptisch'),
  pagain: () => { S.known = false; save() },
  phelp: () => { S.set.help = !S.set.help; save() }
}
export function click(d) { // Knoepfe ohne data-do
  if (d.pre) { setRaise(preset(d.pre === 'all' ? 'all' : +d.pre)); return true }
  if (d.plvt) { const t = S.t; if (d.plvt === t.level) delete t.neu; else t.neu = d.plvt; save(); return true }
  if (d.plv) { S.set.level = d.plv; save(); return true }
  if (d.pfoes) { S.set.foes = +d.pfoes; probe = true; save(); return true }
  if (d.pmodus) { S.set.modus = d.pmodus; probe = true; save(); return true }
  if (d.page) { ui.page = +d.page; for (const q in ui.say) if (!sees(+q)) delete ui.say[q]; return true }
  if (d.ptg) { S.set[d.ptg] = !S.set[d.ptg]; cache.clear(); save(); return true }
  if (d.tempo) { S.set.flott = d.tempo === '2'; save(); return true }
  if (d.noch) { nochmal(ui.hand, +d.noch); return true }
  if (d.merk) { ui.hand = LOG.hands.find(h => h.x && `${h.t}.${h.h}` === d.merk); ui.tour = null; ui.merk = true; C.sheet('pana'); return true }
  if (d.tour) { ui.tour = +d.tour; C.sheet('ptour'); return true }
  if (d.hand) { ui.hand = LOG.hands.find(h => h.t === ui.tour && h.h === +d.hand); ui.merk = false; C.sheet('pana'); return true }
  if (d.vor) { const g = S.t.g; ui.vor = ui.vor?.k === d.vor ? null : { k: d.vor, st: g.street, to: g.bet }; return true }
  if (GUIDE.click(d)) return true
  if (d.plen) { S.set.len = +d.plen; save(); return true }
}
export function input(e) { if (e.target.id !== 'einsatz') return false; const sure = ui.sure; setRaise(amount(+e.target.value)); const g = S.t.g; e.target.style.setProperty('--p', e.target.value / 10 + '%'); $('#praise b').textContent = raiseText(); $('#praise small').textContent = keep(); if (ruhig()) $('#praise [data-do=pgo]').innerHTML = goText(); else $('#praise [data-do=pgo]').textContent = ui.raise >= E.legal(g, 0).max ? 'All-in' : 'Setzen'; if (sure) cache.delete('pbar'); return true }

// ---------- Anzeige ----------
const COL = ['#a33a2e', '#28604d', '#26415e', '#c08a1e', '#6b4a8a', '#a8552f', '#3f7f8c']
const chip = (f = COL[3]) => `<svg class="pchip" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${f}" stroke="#fbf5e6" stroke-width="1.5"/><circle cx="20" cy="20" r="15.5" fill="none" stroke="#fbf5e6" stroke-width="5" stroke-dasharray="8 8.23"/><circle cx="20" cy="20" r="10.500" fill="${f}" stroke="#fbf5e6" stroke-width="1.5"/></svg>`
const card = (c, w, cls = '', st = '') => `<div class="pk ${cls}" style="width:${w.toFixed(1)}px;${st}" role="img" aria-label="${c === null ? 'verdeckte Karte' : cardName(code(c))}">${cardFace(c === null ? '#' : code(c))}${cls.includes('wende') ? `<i class="rs">${cardFace('#')}</i>` : ''}</div>`
const cache = new Map(), part = (id, html, css = '') => { const el = $('#' + id), k = css + '|' + html; if (cache.get(id) === k) return; cache.set(id, k); el.style.cssText = css; el.innerHTML = html; if (id === 'pscene') keepTime(el) }
const btn = (d, t, c = '', off) => `<button class="btn ${c}" data-do="${d}" ${off ? 'disabled' : ''}>${t}</button>`
const regler = () => { const l = E.legal(S.t.g, 0), r = `<input id="einsatz" type="range" min="0" max="1000" value="${place(ui.raise)}" style="--p:${place(ui.raise) / 10}%" aria-label="Einsatz">`, k = (d, z, t, off) => `<button data-do="${d}" class="stufe" ${off ? 'disabled' : ''} aria-label="Ein Big Blind ${t}">${z}</button>`; return S.set.fein ? `<div class="regler">${k('pminus', '−', 'weniger', ui.raise <= l.min)}${r}${k('pplus', '+', 'mehr', ui.raise >= l.max)}</div>` : r }
const raiseText = () => { const g = S.t.g; return ui.raise >= E.legal(g, 0).max ? `All-in, ${geld(ui.raise)}` : (g.bet ? 'Erhöhen auf ' : 'Setzen: ') + geld(ui.raise) }
const keep = () => { const x = geld(S.t.g.stacks[0] + S.t.g.paid[0] - ui.raise); return ruhig() ? `${x} bleiben` : `du behältst ${x}` }
const goText = () => ui.sure ? 'Wirklich alles?' : ui.raise >= E.legal(S.t.g, 0).max ? `All-in<small>mit ${geld(ui.raise)}</small>` : `${S.t.g.bet ? 'Erhöhen' : 'Setzen'}<small>${S.t.g.bet ? 'auf ' : ''}${geld(ui.raise)}</small>`
function measure(high = 0) { // high: gemessene Hoehe der Knoepfe
  const { W, H, land, u, safe } = C.L(), help = S.set.help && !ui.res ? 34 * u : 0, big = ui.raise !== null
  if (land) {
    const sceneH = Math.max(112, H * .385), inn = W - safe.l - safe.r, cw = big || ui.res ? Math.min(380 * Math.max(1, u), inn * .43) : Math.min(300 * Math.max(1, u), inn * .37), hw = Math.min(92 * u, (H - safe.b - sceneH - 104 * u) / 1.5), bl = safe.l + 14 + hw * 1.95 + 14, br = safe.r + 12 + cw + 14
    const top = sceneH + 102 * u, bw = Math.min((W - bl - br - 24) / 5, (H - safe.b - top - help - 8) / 1.42, 78 * u)
    return { sceneH, k: Math.min(sceneH - 4, inn * .24), sx: (duo() ? [.16, .5, .84] : [.12, .5, .88]).map(f => safe.l + inn * f), hw, bw, hand: `left:${safe.l + 12}px;bottom:${safe.b + 8}px`, mid: `left:${bl}px;right:${br}px;top:${sceneH + 62 * u}px`, help: `left:${bl}px;right:${br}px;top:${top + bw * 1.42 + 6 * u}px`, bar: `right:${safe.r + 12}px;width:${cw}px;bottom:${safe.b + 10}px` }
  }
  const sceneH = safe.t + Math.max(104, Math.min(210, H * .22)), barH = Math.max(high, 60) + safe.b + 16, y1 = sceneH + 122 * u, y2 = H - barH - help, room = y2 - y1 - 50 * u, bw = Math.max(26, Math.min((W - 44) / 5, 74 * u, (room - 8) / 1.42 / 2.3)), hw = Math.max(36, Math.min(104 * u, (room - 8) / 1.45 - bw)), slack = Math.max(0, room - 1.42 * (bw + hw) - 8) / 3
  return { sceneH, k: Math.min(W * .34, sceneH - safe.t - 4, 190), sx: (duo() ? [.27, .5, .73] : [.175, .5, .825]).map(f => W * f), hw, bw, mid: `left:8px;right:8px;top:${y1 + slack}px`, hand: `left:0;right:0;top:${y1 + 42 * u + slack * 2 + bw * 1.42 + 8}px`, help: `left:8px;right:8px;bottom:${barH + 2}px`, bar: `left:12px;right:12px;bottom:${safe.b + 12}px` }
}
let eq = {}
const kopftext = (t, g) => t.ueb ? `Hand ${t.ueb.h.h} noch einmal` : t.warm ? `Einspielen ${t.hand + (t.done ? 0 : 1)}/${L.WARM}` : `Blinds ${g.sb}/${g.bb}${g.ante ? ` + ${g.ante}` : ''}${kopf(t) ? ` · ${t.ko[0]} ${t.ko[0] === 1 ? 'Punkt' : 'Punkte'}` : frei(t) && t.hand ? ` · Bilanz ${sgn(t.bilanz)}` : ''}`
// Hattest du in dieser Hand etwas zu entscheiden? Dann gibt es eine Analyse
const UEB = () => btn('pnoch', 'Noch einmal') + btn('pfertig', 'Zur Analyse', 'm')
const mineIn = () => S.t.g.hist.some(h => h.some(e => !e.p && e.a !== 'sb' && e.a !== 'bb'))
const mark = () => { const v = LOG.hands.at(-1)?.v, n = v?.filter(d => V.grade(d.loss)).length; return v ? `<small>${n ? `${n} ${n === 1 ? 'Tipp' : 'Tipps'}` : 'alles gut'}</small>` : '<small>…</small>' }
function chance(hole, board, n) { const k = [hole, board, n].join('|'); if (eq.k !== k) eq = { k, v: Math.round(100 * equity(hole, board, n, { samples: 1500 })) }; return eq.v }
export function draw() {
  const el = $('#poker'), on = C.view() === 'poker'; el.hidden = !on; if (!on) return
  const t = S.t, g = t.g; if (!g) return
  if (ruhig()) return ruhigerTisch(el)
  const { W, H, land, u, safe } = C.L(), paid = ui.hold || g.paid, stacks = g.stacks.map((x, p) => g.over && !ui.res ? x - g.won[p] : x), back = g.over ? refund(g) : { x: 0 }
  el.style.setProperty('--u', u); el.style.setProperty('--v', Math.max(.2, tempo())); el.dataset.land = land ? 1 : ''
  const me = !g.folded[0]; let bar = '', cols = '1fr'
  if (ui.res) bar = `<div class="pap pres"><h2>${ui.res.title}</h2><p>${ui.res.text}</p></div>${land ? '<div class="pzwei">' : ''}${t.ueb ? UEB() : `${mineIn() ? btn('panalyse', `Analyse${mark()}`) : ''}${btn('pnext', t.over ? (t.warm ? 'Weiter' : 'Zum Endstand') : land ? 'Weiter' : 'Nächste Hand', 'm')}`}${land ? '</div>' : ''}`, land ? cols = '1fr 32%' : (t.ueb || mineIn()) && (cols = '1fr 1.7fr')
  else if (g.turn === 0 && !ui.vor && !g.over && !ui.hold && ui.show >= g.board.length && !ui.note && (ui.from || ui.show)) {
    const l = darf(g), all = !l.check && l.cost >= g.stacks[0]
    if (ui.raise !== null && l.min !== null) bar = `<div id="praise"><div class="row2"><b>${raiseText()}</b><small>${keep()}</small><button data-do="pno" aria-label="Zurück">✕</button></div>${regler()}<div class="pset"><button data-pre=".5">½ Topf</button><button data-pre="1">Topf</button><button data-pre="all">All-in</button><button class="on" data-do="pgo">${ui.sure ? 'Wirklich alles?' : ui.raise >= l.max ? 'All-in' : 'Setzen'}</button></div></div>`
    else { const b = [l.check ? '' : btn('pfold', 'Aussteigen'), btn('pcall', l.check ? 'Schieben' : ui.sure ? 'Wirklich<br>alles?' : l.alles ? `All-in<small>${geld(l.call)}</small>` : `Mitgehen<small>${all ? 'All-in, ' : ''}${geld(l.cost)}</small>`, l.min === null ? 'm' : ''), l.min === null ? '' : btn('praise', `${g.bet ? 'Erhöhen' : 'Setzen'}<small>ab ${geld(l.min)}</small>`, 'm')].filter(Boolean); cols = `repeat(${b.length},1fr)`; bar = b.join('') }
  } else if (vorDran(g)) {
    const l = push(t) ? { check: false, cost: 1 / 0 } : E.legal(g, 0), on = k => ui.vor && ui.vor.k === k && (k === 'fold' || (ui.vor.st === g.street && ui.vor.to === g.bet)), b = (k, t) => `<button class="btn vor ${on(k) ? 'an' : ''}" data-vor="${k}" aria-pressed="${!!on(k)}"><i></i><span>${t}</span></button>`, both = l.check || l.cost < g.stacks[0]
    bar = b('fold', l.check ? 'Schieben,<br>sonst raus' : 'Aussteigen') + (both ? b('call', l.check ? 'Nur schieben' : `Mitgehen<small>${geld(l.cost)}</small>`) : ''); cols = both ? '1fr 1fr' : '1fr'
  } else if (!me && !g.over && !ui.fast) bar = btn('pfast', 'Vorspulen')
  part('pbar', bar, measure().bar + `;grid-template-columns:${cols}`); const q = measure($('#pbar').offsetHeight)
  const mood = p => ui.mood[p] || (ui.think === p ? 'denkt' : 'ruhig'), away = p => !g.dealt[p], out = p => g.folded[p] || (ui.res && !offen(t) && !t.stacks[p])
  // Austeilen: reihum ab links vom Geber, zwei Runden
  const deals = ui.from === 0 && !ui.show && !g.over, order = all().map(i => (g.button + 1 + i) % g.n).filter(p => g.dealt[p]), late = (p, j) => `--d:${j * order.length + order.indexOf(p)}`
  const d = q.sx[1] - q.sx[0], at = p => q.sx[0] + (duo() ? sitz(p) - 1 : p - 1) * d
  part('pscene', tischwand(W, q.sceneH) + `<div class="box" style="left:0;top:0;width:${W}px;height:${q.sceneH}px">${air()}</div>` + `<div class="pstrip">` + foes().map(p => `<div class="fig f-${IDS[p]} ${ui.think === p ? 'think' : ''} ${out(p) ? 'weg' : ''}" data-p="${p}" style="left:${at(p) - q.k / 2}px;top:${q.sceneH - q.k + 4}px;width:${q.k}px;height:${q.k}px">${who(IDS[p], mood(p))}</div>`).join('') + `</div><div class="rim" style="left:0;right:0;top:${q.sceneH - 5}px;height:32px"></div><div class="ppill" style="position:absolute;left:${safe.l + 10}px;top:${safe.t + 8}px">${kopftext(t, g)}</div><button class="menu" data-do="menu" aria-label="Menü" style="right:${safe.r + 10}px;top:${safe.t + 8}px"><i></i><i></i><i></i></button>`)
  const dealer = p => g.button === p ? '<b class="geber" title="Geber">G</b>' : ''
  wandel($('#pscene'), raum(), C.calm())
  part('pseats', '<div class="pstrip">' + foes().map(p => {
    const show = ui.open && !g.folded[p] && g.hole[p], hit = ui.res?.win.includes(p), w = (show ? (land ? 28 : 44) : 27) * u
    const cs = away(p) || g.folded[p] ? '' : show ? `<div class="pcs auf">${g.hole[p].map(c => card(c, w, ui.res && hit && ui.res.cards.length ? (ui.res.cards.includes(c) ? 'hell' : 'matt') : '')).join('')}</div>` : g.over && ui.res && !g.shown ? '' : `<div class="pcs zu">${[0, 1].map(j => card(null, w, deals ? 'gibt' : '', deals ? late(p, j) : '')).join('')}</div>`
    const info = away(p) ? `<div class="hand paus">${kopf(t) || t.ueb ? 'raus' : `Platz ${t.rank[p]}`}</div>` : g.folded[p] ? '<div class="hand paus">ausgestiegen</div>' : '', bet = !show && paid[p] && !ui.res ? `<div class="ppill pbet ${ui.hold ? 'zum' : ''}">${chip(COL[p])} ${geld(paid[p])}</div>` : ''
    return `<div class="pseat" data-p="${p}" style="left:${at(p)}px;top:${q.sceneH - 2}px"><div class="pl ${ui.think === p || (ui.res && hit) ? 'solo' : ''}">${nameOf(p)}</div><div class="ppill">${chip()} ${away(p) || (ui.res && !offen(t) && !stacks[p]) ? 'raus' : geld(stacks[p])}${dealer(p)}</div><div class="prow">${cs}${info}${bet}</div></div>`
  }).join('') + '</div>')
  // Der Streifen mit allen Gegnern gleitet; wer nicht an einem der drei Plaetze sitzt, ist ausgeblendet
  for (const x of el.querySelectorAll('.pstrip')) x.style.transform = `translateX(${(-shift() * d).toFixed(1)}px)`
  for (const x of el.querySelectorAll('.pstrip>[data-p]')) { const s = slot(+x.dataset.p); x.classList.toggle('fern', s < 1 || s > 3); if (x.className.startsWith('pseat')) x.classList.toggle('s2', s === 2 && !duo()) }
  // Kleine Koepfe: alle Gegner auf einen Blick, Antippen wechselt die Seite
  const wide = Math.min(W - 16, 520), hs = land ? Math.min(34 * u, (d - q.k) / 3 - 8) : Math.min(36 * u, ((wide - 132 * u) / 2 - 14) / 3), half = Math.ceil(foes().length / 2)
  part('pkopf', !many() || (ui.note && !land) ? '' : [foes().slice(0, half), foes().slice(half)].map((a, i) => `<button data-page="${i}" aria-label="${a.map(nameOf).join(', ')} zeigen"${land ? ` style="position:absolute;left:${q.sx[0] + d * (i + .5)}px;transform:translateX(-50%)"` : ''}>${a.map(p => `<i class="f-${IDS[p]} ${sees(p) ? 'da' : ''} ${ui.think === p || ui.res?.win.includes(p) ? 'dran' : ''} ${out(p) ? 'weg' : ''}" style="width:${hs.toFixed(1)}px;height:${hs.toFixed(1)}px">${who(IDS[p])}</i>`).join('')}</button>`).join(''), land ? `left:0;right:0;top:${q.sceneH - hs - 15}px` : `left:50%;width:${wide}px;margin-left:${-wide / 2}px;${q.mid.match(/top:[^;]*/)[0]};height:${34 * u}px`)
  const board = [0, 1, 2, 3, 4].map(i => i < ui.show ? card(g.board[i], q.bw, (i >= ui.from ? 'gibt wende ' : '') + (ui.res?.cards.length ? (ui.res.cards.includes(g.board[i]) ? 'hell' : 'matt') : ''), i >= ui.from ? `--d:${(i - ui.from) * 1.7}` : '') : `<div class="pslot" style="width:${q.bw}px;height:${q.bw * 1.42}px"></div>`).join('')
  part('ppot', `<div class="ppill ptopf">${ui.note || `${chip(COL[1])} Topf ${geld(E.pot(g) - back.x)}`}</div><div class="pboard">${board}</div>`, q.mid)
  const mw = ui.res?.win.includes(0) && ui.res.cards.length
  part('phand', `<div class="pown"><div class="ppill">${chip()} ${geld(stacks[0])}${dealer(0)}</div>${paid[0] && !ui.res ? `<div class="ppill pbet ${ui.hold ? 'zum' : ''}">${chip(COL[0])} ${geld(paid[0])}</div>` : ''}</div><div class="pcards ${me ? '' : 'aus'}">${g.hole[0].map((c, j) => card(c, q.hw, (deals ? 'gibt wende ' : '') + (mw ? (ui.res.cards.includes(c) ? 'hell' : 'matt') : ''), deals ? late(0, j) : '')).join('')}</div>`, q.hand)
  const bd = g.board.slice(0, ui.show), n = E.live(g)
  part('phelp', S.set.help && !ui.res && !deals ? `<span class="pap">${me ? helpText(g.hole[0], bd) + (ui.open || n < 2 || g.over ? '' : ` · Chance\u00a0${chance(g.hole[0], bd, n)}\u00a0%`) : 'Du bist ausgestiegen'}</span>` : '', q.help)
  flights(el)
  part('pbub', Object.entries(ui.say).filter(([p]) => sees(+p)).map(([q_, b]) => { const p = String(sitz(+q_)), x = q.sx[p - 1]; return `<div class="bub ${b.loud ? 'loud' : ''}" style="${land ? `top:${safe.t + 8}px` : `top:${Math.max(safe.t + 56 * u, q.sceneH - q.k * 1.02)}px`};${land && p !== '2' ? (p === '1' ? `left:${x + q.k * .3}px` : `right:${W - x + q.k * .3}px`) : +p === 3 ? `right:${W - x - q.k * .42}px` : +p === 1 ? `left:${x - q.k * .42}px` : `left:${x}px;translate:-50%`}">${b.t}</div>` }).join(''))
}

// ---------- Ruhiges Aussehen ----------
function ruhigerTisch(el) {
  const t = S.t, g = t.g, l = C.L(), { W, H, land } = l, n = g.n - 1, viele = n > 4, paid = ui.hold || g.paid, back = g.over ? refund(g) : { x: 0 }, bb = g.bb, me = !g.folded[0], blatt = !!ui.res || (ui.raise !== null && g.turn === 0 && !g.over)
  const stacks = g.stacks.map((x, p) => g.over && !ui.res ? x - g.won[p] : x), knopf = (d, a, small = '', c = 'n') => btn(d, a + (small ? `<small>${small}</small>` : ''), c), netto = p => g.won[p] - (p === back.p ? back.x : 0)
  el.style.setProperty('--v', Math.max(.2, tempo())); el.dataset.land = land ? 1 : ''; let bar = '', cols = '1fr'
  if (ui.res) {
    bar = `<div class="erg"><h2>${ui.res.title}</h2><p>${ui.res.text}${t.ueb || t.over || !stacks[0] ? '' : ` Du hast jetzt <b>${geld(stacks[0])} Chips</b>.`}</p></div><div class="kn ${t.ueb || mineIn() ? '' : 'eins'}">${t.ueb ? UEB() : `${mineIn() ? btn('panalyse', `Analyse${mark()}`) : ''}${btn('pnext', t.over ? (t.warm ? 'Weiter' : 'Zum Endstand') : 'Nächste Hand', 'm')}`}</div>`; if (land) cols = '1fr auto'
  } else if (g.turn === 0 && !ui.vor && !g.over && !ui.hold && ui.show >= g.board.length && !ui.note && (ui.from || ui.show)) {
    const q = darf(g), all = !q.check && q.cost >= g.stacks[0]
    if (blatt && q.min !== null) bar = `<div id="praise"><div class="row2"><button data-do="pno" class="zk" aria-label="Zurück"></button><b>${raiseText()}</b><small>${keep()}</small></div>${regler()}<div class="pset"><button class="btn" data-pre=".5">½ Topf</button><button class="btn" data-pre="1">Topf</button><button class="btn" data-pre="all">All-in</button><button class="btn m" data-do="pgo">${goText()}</button></div></div>`
    else { const b = [q.check ? '' : knopf('pfold', 'Raus'), q.check ? knopf('pcall', 'Schieben') : q.alles ? knopf('pcall', 'All-in', geld(q.call)) : knopf('pcall', ui.sure ? 'Wirklich alles?' : 'Mitgehen', ui.sure ? '' : (all ? 'All-in, ' : '') + geld(q.cost)), q.min === null ? '' : knopf('praise', g.bet ? 'Erhöhen' : 'Setzen', 'ab ' + geld(q.min))].filter(Boolean); cols = `repeat(${b.length},1fr)`; bar = b.join('') }
  } else if (vorDran(g)) {
    const q = push(t) ? { check: false, cost: 1 / 0 } : E.legal(g, 0), an = k => ui.vor && ui.vor.k === k && (k === 'fold' || (ui.vor.st === g.street && ui.vor.to === g.bet)), b = (k, x) => `<button class="btn vor ${an(k) ? 'an' : ''}" data-vor="${k}" aria-pressed="${!!an(k)}"><i></i><span>${x}</span></button>`, both = q.check || q.cost < g.stacks[0]
    bar = b('fold', q.check ? 'Schieben,<br>sonst raus' : 'Aussteigen') + (both ? b('call', q.check ? 'Nur schieben' : `Mitgehen ${geld(q.cost)}`) : ''); cols = both ? '1fr 1fr' : '1fr'
  } else if (!me && !g.over && !ui.fast) bar = btn('pfast', 'Vorspulen')
  const zeigt = foes().filter(p => ui.open && !g.folded[p] && g.hole[p]), mass = h => pokerMasse(l, n, h, blatt, zeigt.map(p => p - 1)), leer = !bar
  $('#pbar').classList.toggle('pan', blatt); part('pbar', bar, mass(60).bar + `;grid-template-columns:${cols}`)
  const hoch = $('#pbar').offsetHeight, q = mass(leer ? 56 * l.u : hoch), { u } = q, T = q.tisch, px = x => x.toFixed(1) + 'px'
  const deals = ui.from === 0 && !ui.show && !g.over, order = all().map(i => (g.button + 1 + i) % g.n).filter(p => g.dealt[p]), late = (p, j) => `--d:${j * order.length + order.indexOf(p)}`, win = p => ui.res?.win.includes(p), weg = p => !g.dealt[p]
  const leg = (cs, x, y, w, o = {}) => `<div class="leg ${o.zu ? 'zu' : ''}" style="left:${px(x)};top:${px(y)}">${cs.map((c, j) => card(c, w, `${o.cls || ''} ${ui.res?.cards.length && !ui.res.cards.includes(c) && o.zeig ? 'matt' : ''}`, `${j ? `margin-left:${px(w * (o.s ?? .06))};` : ''}${o.st ? o.st(j) : ''}`)).join('')}</div>`
  part('pscene', `<div class="kopfz" style="left:${px(q.kopf.l)};right:${px(q.kopf.r)};top:${px(q.kopf.t)}"><span>${kopftext(t, g)}</span>${GUIDE.amTisch() && amZug() ? `<button class="ghk" data-do="ghilfe" aria-label="${GUIDE.lehrer().name} um Hilfe bitten">${GUIDE.lehrer().bild}</button>` : ''}<button class="menu" data-do="menu" aria-label="Menü"><i></i><i></i></button></div>` + tisch(T.x, T.y, T.w, T.h, T.r, u))
  part('pseats', foes().map(p => {
    const s = q.sitz[p - 1], out = weg(p) || g.folded[p] || (ui.res && !offen(t) && !stacks[p]), da = !weg(p) && paid[p] && !ui.res && !zeigt.includes(p), an = win(p) || (!ui.res && !ui.hold && !g.over && (ui.think === p || g.turn === p))
    const sub = weg(p) ? kopf(t) || t.ueb ? 'raus' : `Platz ${t.rank[p]}` : ui.res && !offen(t) && !stacks[p] ? 'keine Chips' : g.folded[p] && !win(p) ? 'raus' : win(p) ? `<em>+${geld(netto(p))}</em>` : geld(stacks[p]) + (viele && da ? ` <em>· ${geld(paid[p])}</em>` : '')
    return schild(nameOf(p), s.x, s.y, sub, { p, u: l.u, rand: W, l: l.safe.l, r: l.safe.r, g: g.button === p, cls: `${an ? 'on' : out ? 'out' : ''} ${viele ? 'kl' : ''}` })
      + (da && !viele ? `<div class="be pbet ${ui.hold ? 'zum' : ''}" style="left:${px(s.bet[0])};top:${px(s.bet[1])}">${haeufchen(paid[p], bb)}${geld(paid[p])}</div>` : '')
      + (zeigt.includes(p) ? leg(g.hole[p], s.kx, s.ky, s.kw, { zeig: win(p), s: viele ? -.3 : .06, cls: 'auf', zu: g.folded[p] || (ui.res && !win(p)) }) : '')
      + (deals && g.dealt[p] ? `<div class="leg flug" style="left:${px(s.x)};top:${px(s.y)}">${[0, 1].map(j => card(null, 26 * u, 'gibt', `${j ? `margin-left:${px(-12 * u)};` : ''}${late(p, j)}`)).join('')}</div>` : '')
  }).join(''))
  // Topf waechst als Stapel; nach der Hand wandert er zu denen, die gewonnen haben
  const topf = E.pot(g) - back.x, art = q.stufe, brett = [0, 1, 2, 3, 4].map(i => i < ui.show ? card(g.board[i], q.bw, (i >= ui.from ? 'gibt wende ' : '') + (ui.res?.cards.length && !ui.res.cards.includes(g.board[i]) ? 'matt' : ''), i >= ui.from ? `--d:${(i - ui.from) * 1.7}` : '') : `<div class="pslot" style="width:${px(q.bw)};height:${px(q.bw * 1.42)}"></div>`).join('')
  part('ppot', (ui.res ? '' : `<div class="topf ptopf" style="left:${px(q.topf[0])};top:${px(q.topf[1])}">${ui.note ? '' : art === 2 ? stapel(topf, bb) : art ? stapel(topf, bb).replace('stk', 'stk s') : ''}<span>${ui.note || 'Topf ' + geld(topf)}</span></div>`) + `<div class="pboard" style="left:${px(q.brett[0])};top:${px(q.brett[1])};gap:${px(6 * u)}">${brett}</div>`)
  const rx = win(0) && !land ? 27 * u : 0, st = j => `rotate:${j ? 5 : -5}deg;${deals ? late(0, j) : ''}`
  part('phand', `<div class="pcards ${me && !(ui.res && g.shown && !win(0)) ? '' : 'zu'}">${leg(g.hole[0], q.hand[0] + rx, q.hand[1], q.hw, { zeig: win(0), s: -.14, st, cls: deals ? 'gibt wende' : '' })}</div>`
    + (paid[0] && !ui.res ? `<div class="be pbet ${ui.hold ? 'zum' : ''}" style="left:${px(q.ebet[0])};top:${px(q.ebet[1])}">${haeufchen(paid[0], bb)}${geld(paid[0])}</div>` : '')
    + (win(0) ? `<div class="topf vom" style="left:${px(q.plus[0])};top:${px(q.plus[1])};--dx:${px(q.topf[0] - q.plus[0])};--dy:${px(q.topf[1] - q.plus[1])}">${stapel(netto(0), bb).replace('stk', land || q.stufe < 2 || u < .95 ? 'stk s' : 'stk')}<span>+${geld(netto(0))}</span></div>` : ''))
  // Eigenes Schild mit Chips, darunter die Handhilfe
  const bd = g.board.slice(0, ui.show), live = E.live(g); let hilfe = ''
  if (!me) hilfe = 'Du bist ausgestiegen'
  else if (S.set.help && !deals) { let x = helpText(g.hole[0], bd); if (/möglich/.test(x) && /^Hohe Karte/.test(x)) x = x.replace(/^Hohe Karte [^,]+, /, ''); const c = ui.open || live < 2 || g.over ? '' : `${chance(g.hole[0], bd, live)}\u00a0%`; hilfe = x + (c ? (x.length < 26 ? ', Chance ' : ', ') + c : '') }
  part('phelp', q.eigen ? `<div class="own ${hilfe.length > 42 ? 'lang' : ''}" style="left:${px(q.eigen[0])};top:${px(q.eigen[1])}"><b class="${g.turn === 0 && !g.over && !ui.hold ? 'on' : ''}">Du · ${geld(stacks[0])}${g.button === 0 ? '<i class="g geber" title="Geber">G</i>' : ''}</b><span>${hilfe}</span></div>` : '')
  flights(el)
  part('pbub', Object.entries(ui.say).map(([p, b]) => { const s = q.sitz[p - 1], r = s.x > W / 2 + 90 * u, li = s.x < W / 2 - 90 * u; return `<div class="bub" style="top:${px(s.y + 17 * l.u)};${r ? `right:${px(Math.max(8, W - s.x - 44 * u))}` : li ? `left:${px(Math.max(8, s.x - 44 * u))}` : `left:${px(s.x)};translate:-50%`}">${b.t}</div>` }).join(''))
}
const punkte = () => num(Math.round(S.elo.r))
// Tisch, Zeilen, Knopf und Links fuer die Startseite
export function startTeile() {
  const t = S.t, on = running(), n = gegner(), fest = spielart().foes, zeile = (key, v, l, w, off) => `<button ${off ? 'disabled' : ''} data-${key}="${v}" aria-label="${l}: ${w}${off ? '' : ', antippen zum Ändern'}"><span>${l}</span><b class="lvl">${w}</b></button>`
  return {
    tisch: starttisch(on && !probe ? t.namen.map((x, i) => [x, t.rank[i + 1] > 0]) : S.namen.slice(0, n).map(x => [x]), [cardFace('HK'), cardFace('HQ')]).replace(/<\/div>$/, `<button class="wert" data-do="pelo" aria-label="Deine Wertung: ${punkte()}">Wertung <b>${punkte()}</b></button></div>`),
    zeilen: zeile('do', 'pmodi', 'Spiel', artname()) + zeile('pfoes', nach(FOES, S.set.foes), 'Gegner', fest ? `${n}, fest bei „${spielart().name}“` : n, fest) + zeile('plv', nach(Object.keys(LV), S.set.level), 'Stärke', LV[S.set.level]) + `<button data-do="guide" aria-label="Lernen: ${GUIDE.zeile()}"><span>Lernen</span><b class="lvl">${GUIDE.zeile()}</b></button>`,
    knopf: on ? `<div class="weiter">${btn('presume', `Weiterspielen<small>${t.warm ? 'Einspielen, ' : ''}Hand ${t.hand + (t.done ? 0 : 1)}${t.warm ? ` von ${L.WARM}` : ''}</small>`, 'm')}${btn('pnew', probe ? `Neu<small>${n} Gegner</small>` : 'Neu')}</div>` : btn('pnew', 'Poker spielen', 'm'),
    links: [['prank', 'Was schlägt was?'], ['looks', 'Aussehen'], ['phow', 'So geht’s']]
  }
}

// ---------- Startseite ----------
// Drei Felder zum Weitertippen, wie die Plaetze beim Skat
const nach = (a, x) => a[(a.findIndex(v => String(v) === String(x)) + 1) % a.length]
const artname = () => spielart().name + (spielart().lang ? `, ${LEN[S.set.len][0].toLowerCase()}` : '')
export const startHtml = () => { const t = S.t, feld = (key, v, b, span, wert, off) => `<button class="seat" ${off ? 'disabled' : ''} data-${key}="${v}" aria-label="${b} ${span}: ${wert}, antippen zum Ändern"><b>${b}</b><span>${span}</span><i class="lvl">${wert}</i></button>`
  return `<div class="seats">${spielart().foes ? feld('pfoes', S.set.foes, 'Gegner', 'fest', gegner(), 1) : feld('pfoes', nach(FOES, S.set.foes), 'Gegner', 'am Tisch', S.set.foes)}${feld('plv', nach(Object.keys(LV), S.set.level), 'Stärke', 'der Gegner', LV[S.set.level])}${feld('do', 'pmodi', 'Spiel', 'Art und Länge', spielart().name)}</div>
  <div class="spiele">${running() ? `<div class="weiter">${btn('presume', `Weiterspielen<small>${t.warm ? 'Einspielen, ' : ''}Hand ${t.hand + (t.done ? 0 : 1)}${t.warm ? ` von ${L.WARM}` : ''}</small>`, 'm')}${btn('pnew', 'Neu')}</div>` : btn('pnew', 'Poker spielen', 'm')}</div>
  <div class="two three" style="grid-template-columns:repeat(4,1fr)">${btn('guide', 'Lernen')}${btn('prank', 'Rangfolge')}${btn('looks', 'Aussehen')}${btn('phow', 'So geht’s')}</div>` }
export const fuss = () => running() ? 'Änderungen gelten ab dem nächsten Turnier.' : 'Nur Spielchips, kein Geld.'
export const neuRow = () => S.known && S.set.level === 'auto' && C.view() === 'start' ? `<button class="row" data-do="pagain"><span>Neu einspielen<small>Die Gegner schätzen dich vor dem nächsten Turnier neu ein</small></span></button>` : ''
export const statsHtml = () => {
  const s = S.stats, big = (n, t) => `<div><b>${n}</b>${t}</div>`, pc = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–'
  if (!s.n && !s.hands && !LOG.hands.length) return `<div class="pane dark"><h2>Statistik</h2><div>Hier steht nach deinem ersten Turnier, wie es läuft.</div>${btn('close', 'Zurück', 'm')}</div>`
  return `<div class="pane dark ${C.L().land ? 'wide' : ''}"><h2>Statistik</h2><div class="res ${C.L().land ? 'wide' : ''}"><div class="res"><div class="figs">${big(`${s.won} von ${s.n}`, 'Turnieren gewonnen')}${big(num(s.hands), 'Hände')}${big(pc(s.handsWon, s.hands), 'davon gewonnen')}${big(pc(s.played, s.hands), 'mitgespielt')}${big(pc(s.showWon, s.show), 'Aufdecken gewonnen')}${big(s.ko, 'Gegner rausgeworfen')}${big(num(s.pot), 'größter Topf')}${big(s.bluffs, s.bluffs === 1 ? 'Bluff gelungen' : 'Bluffs gelungen')}</div>${s.best ? `<div><div class="lab">Beste Hand</div><b>${handName(s.best)}</b></div>` : ''}<button class="row" data-do="pelo"><span>Wertung ${punkte()}<small>Wie stark du spielst, wie bei Elo</small></span><i class="pfeil"></i></button>${btn('plog', 'Verlauf und Analyse', 'm')}</div>
    <div><div class="lab">Erfolge: ${Object.keys(s.got).length} von ${V.FEATS.length}</div><div class="feats">${V.FEATS.map(([id, t, x]) => `<div class="${s.got[id] ? 'got' : ''}"><i>${s.got[id] ? '✓' : ''}</i><span><b>${t}</b><br>${x}</span></div>`).join('')}</div></div></div><div class="note" style="text-align:left">Einspielen zählt nicht mit. Alles bleibt nur auf diesem Gerät.</div>${btn('close', 'Zurück', 'm')}</div>`
}

// ---------- Verlauf und Analyse ----------
const day = d => new Date(d).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }), sgn = x => x < 0 ? '−' + num(-x) : x ? '+' + num(x) : '0'
const chips = x => `${sgn(x)}&nbsp;${Math.abs(x) === 1 ? 'Chip' : 'Chips'}`
const btn2 = i => ui.hand && `<button class="btn noch" data-noch="${i}">Ab hier nachspielen</button>`
const tag = l => `<span class="grade ${V.grade(l) > 1 ? 'bad' : ''}">${V.GRADE[V.grade(l)]}</span>`, blatt = cs => cs.map(c => `<i class="t${code(c)[0]}">${SYM[code(c)[0]]}${label(code(c))}</i>`).join(' ')
const wait = hs => hs.some(h => !h.v) ? '<div class="note" style="text-align:left">Einige Hände werden noch bewertet …</div>' : ''
const KX = new WeakMap(), kx = h => { let x = KX.get(h); if (x?.v !== h.v) KX.set(h, x = { h, v: h.v, art: 'poker', namen: h.s.slice(1).map((_, i) => nameIn(h.nm, i + 1)) }); return x }
const HIST = {
  plog() {
    const o = V.sum(LOG.hands), top = Math.max(1, ...Object.values(o.kinds).map(k => k.n)), ids = [...new Set(LOG.hands.slice(-V.MAX).map(h => h.t))].reverse(), sterne = LOG.hands.filter(h => h.x).reverse()
    const over = o.n < 15 ? `<div>Nach ein paar Händen steht hier, was dich am meisten kostet.</div>` : `<div class="figs"><div><b>${Math.round(100 * o.good / o.n)} %</b>gute Entscheidungen</div><div><b>${o.n}</b>bewertet</div></div>${o.worst ? `<div class="pap rev"><b>${V.KINDS[o.worst][0]}: Das kostet dich am meisten</b><p>${V.KINDS[o.worst][1]}</p></div><div class="bars parten">${Object.entries(o.kinds).sort((a, b) => b[1].n - a[1].n).map(([k, z]) => `<div><span>${V.KINDS[k][0]}</span><i><u style="width:${z.n / top * 100}%"></u></i><span>${z.n}×</span></div>`).join('')}</div>` : ''}`
    const list = ids.map(id => { const hs = LOG.hands.filter(h => h.t === id), t = LOG.tours.find(x => x.id === id), s = V.sum(hs), now = S.t?.id === id && !S.t.over
      return `<button data-tour="${id}"><span><b>${hs[0].w ? 'Einspielen' : t?.m === 'frei' ? `Freies Spiel ${sgn(t.b)}` : t?.ab ? 'Abgebrochen' : t ? `Platz ${t.r} von ${t.n}` : now ? 'Läuft noch' : 'Abgebrochen'}</b><small>${day(hs[0].d)}${t && !t.w ? `, ${MODI[t.m] && t.m !== 'turnier' ? MODI[t.m].name : LEN[t.len]?.[0]}, ${LVN[t.lv]}` : ''}${Number.isFinite(t?.e) ? `<br>Wertung ${sgn(t.e)}` : ''}</small></span><span class="rechts"><b>${s.n ? Math.round(100 * s.good / s.n) + ' % gut' : '–'}</b><small>${hs.length} ${hs.length === 1 ? 'Hand' : 'Hände'}</small></span></button>` }).join('')
    return `<div class="pane dark ${C.L().land ? 'wide' : ''}"><h2>Verlauf</h2>${over}${wait(LOG.hands)}${sterne.length ? `<div class="lab">Gemerkte Hände</div><div class="liste haende">${sterne.map(h => `<button data-merk="${h.t}.${h.h}"><span><b>${day(h.d)}</b><small class="blatt2">${blatt(V.replay(h).hole[0])}</small></span><span class="rechts"><b>${chips(h.net)}</b>${h.v?.length ? tag(Math.max(0, ...h.v.map(d => d.loss))) : ''}</span></button>`).join('')}</div>` : ''}${list ? `<div class="lab">Turniere</div><div class="liste">${list}</div><div class="note" style="text-align:left">Aufgehoben werden deine gemerkten und die letzten ${V.MAX} Hände, nur auf diesem Gerät.</div>` : ''}${btn('pstats', 'Zurück', 'm')}</div>`
  },
  ptour() {
    const hs = LOG.hands.filter(h => h.t === ui.tour).reverse(), t = LOG.tours.find(x => x.id === ui.tour), s = V.sum(hs)
    return `<div class="pane dark ${C.L().land ? 'wide' : ''}"><h2>${hs[0]?.w ? 'Einspielen' : t?.m === 'frei' ? 'Freies Spiel' : t?.ab ? 'Abgebrochen' : t ? `Platz ${t.r} von ${t.n}` : 'Turnier'}</h2><div style="font-weight:600">${s.n ? `${s.good} von ${s.n} Entscheidungen waren gut.` : 'Noch nichts bewertet.'}</div>${wait(hs)}<div class="liste haende">${hs.map(h => { const b = Math.max(0, ...(h.v || []).map(d => d.loss)); return `<button data-hand="${h.h}"><span><b>Hand ${h.h}${h.x ? ' <i class="stern" aria-label="gemerkt">★</i>' : ''}</b><small class="blatt2">${blatt(V.replay(h).hole[0])}</small></span><span class="rechts"><b>${chips(h.net)}</b>${h.v?.length ? tag(b) : '<small>nicht dran</small>'}</span></button>` }).join('')}</div>${btn(C.view() === 'poker' ? ui.zuEnd ? 'pend' : 'close' : 'plog', 'Zurück', 'm')}</div>`
  },
  pana() {
    const h = ui.hand, g = V.replay(h), v = h.v, n = p => nameIn(h.nm, p), bad = v?.filter(d => V.grade(d.loss)).length, one = (c, cls = '') => `<div class="${cls}">${cardFace(code(c))}</div>`
    let k = 0; const satz = e => `${n(e.p)} ${e.a === 'fold' ? (e.p ? 'steigt aus' : 'steigst aus') : e.a === 'check' ? (e.p ? 'schiebt' : 'schiebst') : e.a === 'call' ? (e.p ? 'geht mit' : 'gehst mit') : `${e.p ? 'setzt' : 'setzt'} ${num(e.to)}`}${e.allin ? ' (All-in)' : ''}`
    const teil = [0, 1, 2, 3].filter(s => g.hist[s].length || (s && g.board.length >= s + 2)).map(s => { const acts = g.hist[s].filter(e => e.a !== 'sb' && e.a !== 'bb'), mine = acts.filter(e => !e.p).map(() => v?.[k++]).filter(Boolean)
      return `<div class="pap rev"><div class="row2"><b>${['Vor dem Flop', 'Flop', 'Turn', 'River'][s]}</b>${mine.length ? tag(Math.max(...mine.map(d => d.loss))) : ''}</div>${s ? `<div class="cmp karten">${g.board.slice(0, s + 2).map((c, i) => one(c, i < s + 1 && s > 1 ? 'alt' : '')).join('')}</div>` : ''}<p class="lauf">${acts.length ? acts.map((e, i) => i ? satz(e).replace(/^Du /, 'du ') : satz(e)).join(', ') + '.' : 'Alle Chips sind schon drin.'}</p>${mine.filter(d => V.grade(d.loss)).map(d => `<div class="besser"><b>${V.zug(d.a, d.to, d)}</b> <span>→ besser: ${V.zug(d.b, d.bt, d)}</span><p>${tippbar(V.why(d), d.eq, v.indexOf(d))} ${tippbar(V.sturz(v[v.indexOf(d) - 1], d), v[v.indexOf(d) - 1]?.eq, v.indexOf(d) - 1)}</p>${KI.zurStelle(kx(h), v.indexOf(d))}${btn2(v.indexOf(d))}</div>`).join('')}</div>` }).join('')
    const auf = g.shown ? foesOf(g).filter(p => !g.folded[p]).map(p => `<div>${g.hole[p].map(c => cardFace(code(c))).join('')}<small>${n(p)}</small></div>`).join('') : ''
    return `<div class="pane dark ${C.L().land ? 'wide' : ''}"><h2>Hand ${h.h}: ${h.net > 0 ? 'gewonnen' : h.net < 0 ? 'verloren' : 'ausgeglichen'}, ${chips(h.net)}</h2><div class="paare"><div>${g.hole[0].map(c => cardFace(code(c))).join('')}<small>Du</small></div>${auf}</div><div style="font-weight:600">${!v ? 'Deine Züge werden bewertet …' : !v.length ? 'Du hattest hier nichts zu entscheiden.' : !bad ? 'Alles gut entschieden.' + (h.net < 0 ? ' Diesmal waren die Karten dagegen.' : '') : `${v.length - bad} von ${v.length} Entscheidungen waren gut.`}</div>${GUIDE.zurHand(h, bad)}<button class="row merk ${h.x ? 'on' : ''}" data-do="pstern" aria-pressed="${!!h.x}"><span>${h.x ? 'Gemerkt' : 'Hand merken'}<small>${h.x ? 'Steht im Verlauf ganz oben' : 'Dann findest du sie im Verlauf wieder'}</small></span><i class="stern">${h.x ? '★' : '☆'}</i></button><div class="revs">${teil}</div><div class="note" style="text-align:left">Bewertet mit dem, was du in dem Moment wissen konntest. Der Bot ist stark, aber nicht unfehlbar.</div>${v ? KI.unten(kx(h)) : ''}${ui.merk ? btn('plog', 'Zurück', 'm') : ui.tour ? btn('ptour', 'Zurück', 'm') : btn('close', 'Zurück', 'm')}</div>`
  }
}
// Verstecktes Notizbuch, fuenfmal auf den Tisch der Startseite tippen wie beim Skat
HIST.pnotes = () => {
  const t = running() ? S.t : null, s = S.skill, o = LOG.hands.length || S.known, x = lesen(LOG.hands, s, t?.level === 'auto' ? t.form : null), q = V.sum(LOG.hands), big = (n, w) => `<div><b>${n}</b>${w}</div>`, auto = L.weak('auto', s)
  if (!o) return `<div class="pane pap"><h2>Notizbuch</h2><div>Noch leer. Nach der ersten Runde Poker steht hier, wie du spielst.</div>${btn('close', 'Zurück', 'm')}</div>`
  return `<div class="pane pap ${C.L().land ? 'wide' : ''}"><h2>Notizbuch</h2><div>${LOG.hands.length} ${LOG.hands.length === 1 ? 'Hand' : 'Hände'} mitgeschrieben</div>
    <div class="figs">${big(x.niveau, 'dein Niveau')}${big(stufe(t ? t.x : L.weak(S.set.level, s)), t ? 'Gegner gerade' : 'Gegner als Nächstes')}${x.form === null ? big(stufe(auto), 'Automatisch') : big(x.form, 'du in diesem Turnier')}</div>
    <div class="note" style="text-align:left">100 ist volle Stärke. „Schwer“ spielt mit ${stufe(L.FIX.schwer)}, „Mittel“ mit ${stufe(L.FIX.mittel)}, „Leicht“ mit ${stufe(L.FIX.leicht)}. „Automatisch“ richtet sich nach deinem Niveau und bleibt meist etwas darunter, damit du gewinnen kannst. Nach Siegen wird es stärker, nach frühem Ausscheiden schwächer.</div>
    ${x.stil.length ? `<div><div class="lab">So spielst du</div><div class="marks">${x.stil.map(z => `<div><span>${z}</span></div>`).join('')}</div></div>` : ''}
    ${x.orte.length ? `<div><div class="lab">Deine Entscheidungen</div><div class="marks">${x.orte.map(z => `<div><span>${z.name}</span><em class="${z.mark === 'sitzt' ? 'good' : z.mark === 'meist gut' ? '' : 'bad'}">${z.mark}</em></div>`).join('')}${q.worst ? `<div><span>${V.KINDS[q.worst][0]}: ${V.KINDS[q.worst][1]}</span></div>` : ''}</div></div>` : '<div>Mehr steht hier nach ein paar bewerteten Händen.</div>'}
    ${KI.muster('poker', KI.fehlerPoker(LOG.hands))}
    ${btn('close', 'Zurück', 'm')}</div>`
}
// Prozentzahlen in der Analyse sind antippbar und erklaeren sich
const tippbar = (t, eq, i) => t.replace(`${eq} %`, `<button class="wort zahl" data-zahl="${i}" aria-label="${eq} Prozent, Erklärung öffnen">${eq} %</button>`)
export function zahl(i) {
  const h = ui.hand, d = h?.v?.[i]; if (!d || d.eq === null) return null
  let k = -1, roh = null, zuletzt = null, davor = 0; V.replay(h, g => { if (g.turn || ++k !== i) return; const e = g.hist[g.street].filter(x => x.a === 'raise'); roh = Math.round(100 * equity(g.hole[0], g.board, d.n + 1, { samples: 1500 })); zuletzt = e.at(-1) ?? null; davor = e.length })
  const n = zuletzt?.p ? nameIn(h.nm, zuletzt.p) : '', wer = d.n === 1 ? 'dein Gegner' : `deine ${d.n} Gegner`, p = []
  p.push(`Von 100 solchen Händen gewinnst du am Ende etwa ${d.eq}. Gerechnet wird gegen die Karten, die ${wer} nach allen bisherigen Einsätzen noch haben ${d.n === 1 ? 'könnte' : 'könnten'}.`)
  if (n && d.st) p.push(davor > 1 ? `<b>${n} hat erhöht.</b> Das ist selten ein Bluff. Meist steckt eine starke Hand dahinter, deshalb ist deine Chance kleiner.` : `<b>${n} hat als Erstes gesetzt.</b> Dabei wird öfter geblufft als bei einer Erhöhung. Schwache Hände bleiben also möglich.`)
  else if (n) p.push(`<b>${n} hat erhöht.</b> Vor dem Flop heißt das meist: gute Starthand.`)
  else p.push(`<b>${d.st ? 'Es hat noch niemand gesetzt.' : 'Es hat noch niemand erhöht.'}</b> Du weißt also wenig über die anderen Karten, auch schwache Hände sind noch dabei.`)
  if (Math.abs(roh - d.eq) >= 5) p.push(`Gegen beliebige Karten wären es ${roh} %. Der Unterschied kommt nur daher, wie die anderen gesetzt haben.`)
  if (d.cost) { const need = Math.ceil(100 * d.cost / (d.pot + d.cost)); p.push(`<b>Der Preis:</b> Mitgehen kostete ${num(d.cost)}, im Topf lagen ${num(d.pot)}. Das lohnt sich ab etwa ${need} %.`) }
  p.push('Die Zahl ist geschätzt und kann danebenliegen.'); return [`${d.eq} % Gewinnchance`, p.join('</p><p>')]
}
// Wertung mit Unsicherheit, Verlauf und Vergleich mit den Stufen der Bots
HIST.pelo = () => {
  const e = S.elo, u = Math.round(1.28 * W.unsicher(e) / 5) * 5, r = Math.round(e.r), l = e.h.at(-1), skala = [['Schwer', W.staerke(0)], ['Mittel', W.staerke(.5)], ['Leicht', W.staerke(1)]].map(([t, p]) => [`Gegner „${t}“`, Math.round(p / 10) * 10]), reihe = [...skala, ['Du', r, 1]].sort((a, b) => b[1] - a[1])
  const h = e.h.slice(-30), v = [...(e.h.length <= 30 ? [W.START] : []), ...h.map(x => x.r)], lo = Math.min(...v) - 10, hi = Math.max(...v) + 10, X = i => 6 + i / Math.max(1, v.length - 1) * 288, Y = p => 84 - (p - lo) / (hi - lo) * 74
  return `<div class="pane dark ${C.L().land ? 'wide' : ''}"><h2>Wertung</h2><div class="res ${C.L().land ? 'wide' : ''}"><div class="res"><div class="elo"><b>${num(r)}</b><span>${e.n ? `${e.n} ${e.n === 1 ? 'Turnier' : 'Turniere'} gewertet${W.vorlaeufig(e) ? ', noch vorläufig' : ''}<br>Wahrscheinlich liegst du zwischen ${num(r - u)} und ${num(r + u)}.` : 'Startwert. Nach dem ersten Turnier geht es los.'}</span></div>
    ${l ? `<div>Zuletzt <b>${sgn(l.v)}</b>: ${sgn(l.p)} für den Platz, ${sgn(l.g)} für deine Entscheidungen.</div>` : ''}${h.length > 1 ? `<div><svg viewBox="0 0 300 94" role="img" aria-label="Verlauf der Wertung"><polyline points="${v.map((p, i) => `${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--a)" stroke-width="2" stroke-linejoin="round"/><circle cx="294" cy="${Y(v.at(-1)).toFixed(1)}" r="4" fill="var(--a)"/></svg><div class="note" style="text-align:left">Deine letzten ${h.length} Turniere, von ${num(Math.min(...v))} bis ${num(Math.max(...v))}</div></div>` : ''}</div>
    <div class="res"><div class="board"><table>${reihe.map(([t, p, du]) => `<tr class="${du ? 'sum' : ''}"><td>${t}</td><td>${num(p)}</td></tr>`).join('')}</table></div>
    <div><b>Platz:</b> Je mehr Gegner du hinter dir lässt und je stärker sie sind, desto mehr Punkte.</div><div><b>Entscheidungen:</b> Gute Züge bringen Punkte, auch wenn die Karten dagegen waren. So zählt Glück weniger.</div><div><b>Sicherheit:</b> Am Anfang springt die Zahl stark, später bewegt sie sich langsamer. Blitzturniere sagen weniger aus und zählen von selbst weniger.</div><div><b>Was zählt:</b> „Turnier“ und „Blitz“, wenn du sie zu Ende spielst. Abbrechen kostet nichts, und ein Sieg bringt immer Punkte.</div></div></div>${btn('pzurueck', 'Zurück', 'm')}</div>`
}
const foesOf = g => upto(g.n).slice(1)

// ---------- Blaetter ----------
const seg = (o, now, key) => `<div class="seg">${o.map(([v, t]) => `<button class="${String(now) === String(v) ? 'on' : ''}" data-${key}="${v}">${t}</button>`).join('')}</div>`
const RANG = [['Royal Flush', 'ST SJ SQ SK SA'], ['Straight Flush', 'H5 H6 H7 H8 H9'], ['Vierling', 'C9 D9 H9 S9 HK'], ['Full House', 'CQ HQ SQ D7 S7'], ['Flush', 'D2 D6 D9 DJ DA'], ['Straße', 'C4 H5 S6 D7 C8'], ['Drilling', 'CJ HJ SJ D3 S9'], ['Zwei Paare', 'HA SA C8 D8 HQ'], ['Paar', 'CT HT S4 D7 CK'], ['Hohe Karte', 'SA HJ C8 D5 C2']]
const RANGS = () => `<div>Oben gewinnt. Es zählen immer die besten fünf Karten aus deinen zwei und den fünf auf dem Tisch.</div><div class="prang">${RANG.map(([t, c]) => `<div><b>${t}</b><span>${c.split(' ').map(x => `<i class="t${x[0]}">${SYM[x[0]]}${label(x)}</i>`).join('')}</span></div>`).join('')}</div>`
const HOW = `<div><b>Karten:</b> Du bekommst zwei verdeckte Karten. In die Mitte kommen nach und nach fünf offene für alle: erst drei, dann eine, dann noch eine.</div><div><b>Setzen:</b> Nach jedem Schritt gehst du mit, erhöhst oder steigst aus. Hat noch niemand gesetzt, kannst du kostenlos schieben.</div><div><b>Gewinnen:</b> Die beste Hand bekommt den Topf. Oder alle anderen steigen aus.</div><div><b>Blinds:</b> Zwei Spieler zahlen vor jeder Hand einen Pflichteinsatz. Er wandert reihum und steigt im Lauf des Turniers. „G“ markiert den Geber.</div><div><b>Chance:</b> So oft gewinnt deine Hand gegen zufällige Karten. Hat jemand hoch gesetzt, ist sie meist schlechter als angezeigt.</div><div><b>Schneller:</b> Ein Tipp auf den Tisch überspringt die Wartezeit.</div>`
export const SHEETS = {
  pwarm: () => `<div class="pane pap"><h2>Erst einspielen</h2><div>Die ersten ${L.WARM} Hände sind zum Kennenlernen: Die Gegner finden heraus, wie gut du spielst. Niemand scheidet aus, und es zählt noch nicht.</div><div>Danach beginnt das Turnier. ${spielart().text}</div>${btn('phow', 'So geht’s')}${btn('pstart', 'Einspielen', 'm')}${btn('close', 'Zurück')}</div>`,
  pready: () => `<div class="pane dark"><h2>Eingespielt!</h2><div>Die Gegner sind jetzt auf dich eingestellt. Jetzt geht es richtig los: ${spielart().name}. ${spielart().text}</div><div class="two">${btn('home', 'Startseite')}${btn('pstart', 'Los geht’s', 'm')}</div></div>`,
  philfe: () => { const t = S.t, left = t.len - t.hand % t.len; return `<div class="pane pap"><h2>Was schlägt was?</h2>${RANGS()}<h2>So geht’s</h2>${HOW}${KI.regel('poker')}${MODI[t.m] && t.m !== 'turnier' && !t.warm ? `<div><b>${MODI[t.m].name}:</b> ${MODI[t.m].text}</div>` : ''}<div><b>Gerade:</b> ${t.warm ? 'Einspielen, ' : ''}Hand ${t.hand + (t.done ? 0 : 1)}${t.warm ? ` von ${L.WARM}` : ''}. ${offen(t) ? 'Die Blinds bleiben gleich.' : stand(t) >= E.LEVELS.length - 1 ? 'Die Blinds steigen nicht mehr.' : `Die Blinds steigen in ${left} ${left === 1 ? 'Hand' : 'Händen'}.`} Gegner: ${LV[t.level]}.</div>${btn('close', 'Weiterspielen', 'm')}</div>` },
  prank: () => `<div class="pane pap"><h2>Was schlägt was?</h2>${RANGS()}${btn('close', 'Alles klar', 'm')}</div>`,
  phow: () => `<div class="pane dark"><h2>So geht’s</h2>${HOW}${btn('pzurueck', 'Alles klar', 'm')}</div>`,
  pquit: () => `<div class="pane dark"><h2>Neu anfangen?</h2><div>${S.t?.warm ? 'Die laufende Einspielrunde geht' : frei(S.t) ? `Das freie Spiel endet mit ${sgn(S.t.bilanz)} Chips und geht` : 'Das laufende Spiel geht'} dabei verloren.${zaehlt(S.t) ? ' Für deine Wertung zählt es nicht, Punkte verlierst du keine.' : ''}</div><div class="two">${btn('close', 'Abbrechen', 'm')}${btn('pstart', 'Neu starten', 'weg')}</div></div>`,
  pmodi: () => `<div class="pane dark ${C.L().land ? 'wide' : ''}"><h2>Spiel wählen</h2><div class="modi">${Object.entries(MODI).map(([k, m]) => `<button data-pmodus="${k}" class="${S.set.modus === k ? 'on' : ''}" aria-pressed="${S.set.modus === k}"><b>${m.name}</b><small>${m.text}</small></button>`).join('')}</div>${spielart().lang ? `<div><div class="lab">Länge: rund ${LEN[S.set.len][1]} Hände</div>${seg(Object.entries(LEN).filter(([k]) => +k !== BLITZ).map(([k, x]) => [k, x[0]]), S.set.len, 'plen')}</div>` : ''}<div class="note" style="text-align:left">Für deine Wertung zählen „Turnier“ und „Blitz“.</div>${btn('close', 'Fertig', 'm')}</div>`,
  ptisch: () => { const tg = (k, t, x) => `<button class="row ${S.set[k] ? 'on' : ''}" data-ptg="${k}" aria-pressed="${!!S.set[k]}"><span>${t}<small>${x}</small></span><i class="tg"></i></button>`; return `<div class="pane pap"><h2>Spieltisch</h2><div><div class="lab">Tempo der Gegner</div>${seg([[1, 'Normal'], [2, 'Schnell']], S.set.flott ? 2 : 1, 'tempo')}</div>${tg('fein', 'Plus und Minus', 'Einsatz um je einen Big Blind ändern')}${tg('bb', 'Chips in Big Blinds', 'Am Tisch steht „12 BB“ statt „1.200“')}${tg('rueck', 'Was war los?', 'Kurzer Rückblick nach einer Pause')}${btn('prefs', 'Zurück', 'm')}</div>` },
  pwieder: () => { const t = S.t, g = t.g; return `<div class="pane dark"><h2>Weiter geht’s</h2><div>${t.warm ? 'Einspielen, ' : ''}Hand ${t.hand + 1}. ${GUIDE.vorgang(g, nameOf, geld)}</div>${btn('close', 'Weiterspielen', 'm')}</div>` },
  pend: () => { const t = S.t, pl = t.pl || t.rank, x = kopf(t) && kopfPunkte(t.ko, t.rank), o = all().sort((a, b) => pl[a] - pl[b]), me = pl[0]; return `<div class="pane dark"><h2>${me === 1 ? 'Gewonnen!' : `Du bist ${PLACE[me]}`}</h2>${ruhig() ? '' : `<div class="trk pend">${foes().map(p => `<div>${who(IDS[p], pl[p] < me ? 'froh' : 'sauer', 'face')}</div>`).join('')}</div>`}<div class="board"><table>${o.map(p => `<tr class="${p ? '' : 'sum'}"><td>${pl[p]}. ${nameOf(p)}</td><td>${x ? `${x[p]} ${x[p] === 1 ? 'Punkt' : 'Punkte'}` : t.rank[p] === 1 ? 'alle Chips' : `raus in Hand ${t.outAt[p]}`}</td></tr>`).join('')}</table></div><div class="note">${t.hilfe ? 'Mit Hilfe gespielt, zählt nicht für die Wertung. ' : ''}${MODI[modus(t)].wert ? `${S.stats.won} von ${S.stats.n} ${S.stats.n === 1 ? 'Turnier' : 'Turnieren'} gewonnen. ` : `${MODI[modus(t)].name}, zählt nicht für die Wertung. `}Gegner: ${LV[t.level]}.</div>${t.wert ? `<button class="row" data-do="pelo"><span>Wertung ${num(t.wert.r)} <b class="plus">${sgn(t.wert.v)}</b><small>${sgn(t.wert.p)} für den Platz, ${sgn(t.wert.g)} für deine Entscheidungen</small></span><i class="pfeil"></i></button>` : ''}<div class="two">${btn('home', 'Startseite')}${btn('ptable', 'Alle Hände')}</div>${btn('pstart', 'Revanche', 'm')}</div>` },
  ...HIST, ...GUIDE.SHEETS
}
// Nur im laufenden Turnier; die Startseite legt die Staerke fuer das naechste fest
const lvRow = () => { const t = S.t; return C.view() !== 'poker' || !t || t.warm || t.over || t.ueb ? '' : `<div><div class="lab">Stärke der Gegner${t.neu ? ', gilt ab der nächsten Hand' : ''}</div><div class="pap" style="padding:3px">${seg(Object.entries(LV), t.neu || t.level, 'plvt')}</div>${(t.neu || t.level) === 'auto' ? '<div class="note" style="text-align:left">Automatisch passt sich nach jeder Hand etwas an dich an.</div>' : ''}</div>` }
export const helpRow = () => lvRow() + `<button class="row" data-do="ptisch"><span>Spieltisch<small>Tempo, Einsatz und Anzeige</small></span><i class="pfeil"></i></button>` + GUIDE.einstellung() + `<button class="row ${S.set.help ? 'on' : ''}" data-do="phelp" aria-pressed="${S.set.help}"><span>Handhilfe<small>Zeigt, was du hast, und deine Chance</small></span><i class="tg"></i></button>`
export const over = () => C.view() === 'poker' && !alt && !!S.t?.over && !!ui.res
export const kannHilfe = () => GUIDE.amTisch() && amZug() && [['ghilfe', `Tipp von ${GUIDE.lehrer().name}`]]
export function init(ctx) {
  C = ctx; restore(); Object.assign(DO, GUIDE.DO)
  GUIDE.init({ ...ctx, log: () => LOG, namen: () => S.namen, hilfe, geld, mitHilfe: () => { S.t.hilfe = 1; save() }, gemerkt: x => { ui.hilf = { key: stelle(), x } } })
}
export const unlearn = () => { S.skill = L.freshSkill(); S.known = false; save() }
export const forget = () => { cache.clear(); $('#pbar').className = '' }
