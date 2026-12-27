// Ablauf, Anzeige und Bedienung. Regeln stehen in engine.js, Bot-Entscheidungen in ai.js (laufen im Worker).
import * as E from './engine.js'
import { who, beer, cup, fingers, cardFace, cardName, label, SYM, SUITNAME, suitIcon, wall, sign } from './art.js'
import { FIG, line, bidWord } from './talk.js'
import { LOOKS, setLook, pack } from './looks.js'
import { freshStats, cleanStats, FEATS, countGame, countMatch } from './stats.js'
import { freshNotes, cleanNotes, takeNotes, noteBid, niveau, temp, read } from './notes.js'
import { brain, ask, loadBrain } from './brain.js'

const $ = s => document.querySelector(s), app = $('#app'), KEY = 'stammtisch.v1'
const LEVELS = ['auto', 'leicht', 'mittel', 'schwer'], LNAME = { auto: 'Automatisch', leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }
const fresh = () => ({
  v: 1, opp: ['lena', 'otto'], level: { mia: 'auto', otto: 'auto', lena: 'auto' }, match: null, stats: freshStats(), notes: freshNotes(),
  set: { len: 12, seeger: false, four: false, help: true, eyes: false, calm: false, one: false, look: 'wirtshaus' }
})
let S = fresh()
const ui = { view: 'start', sel: [], kind: null, ann: {}, sheet: null, say: {}, mood: {}, hold: null, helpFor: null, help: null, busy: null }
let run = 0, wake = null

// ---------- Speichern ----------
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { /* dann ohne */ } }
function restore(raw) {
  if (!raw || raw.v !== 1) return
  const d = fresh(), s = { ...d, ...raw, set: { ...d.set, ...raw.set }, level: { ...d.level, ...raw.level } }
  if (!Array.isArray(s.opp) || s.opp.length !== 2 || s.opp.some(o => !FIG[o])) s.opp = d.opp
  for (const k in s.level) if (!LEVELS.includes(s.level[k])) s.level[k] = 'auto'
  if (s.match && !(s.match.g?.hands?.length === 3 && s.match.seats?.length === 3)) s.match = null
  if (!LOOKS.some(l => l[0] === s.set.look)) s.set.look = 'wirtshaus'
  s.stats = cleanStats(s.stats); s.notes = cleanNotes(s.notes); delete s.skill; S = s
}
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch (e) { return null } }

// ---------- Partie ----------
const M = () => S.match, G = () => S.match?.g
const nameOf = p => p === 0 ? 'Du' : FIG[M().seats[p]].name
const bot = p => {
  const id = M().seats[p], g = G(), role = g.contract && g.declarer === p ? 'solo' : 'def', k = M().skill
  if (S.level[id] !== 'auto') return { level: S.level[id], mut: FIG[id].mut, skill: 1, temp: 0 }
  // Automatisch: spielst du allein, zaehlt dein Niveau als Alleinspieler, sonst das im Gegenspiel. Dein Partner spielt etwas besser als der Gegner
  const mine = g.contract && g.declarer === 0 ? 'solo' : 'def', lv = Math.min(100, (k?.[mine] ?? 62) + (g.contract && g.declarer !== 0 && g.declarer !== p ? 12 : 0))
  return { level: 'auto', mut: FIG[id].mut, skill: lv / 100, temp: temp(lv, role) }
}
const needsNets = () => S.opp.some(o => S.level[o] === 'auto' || S.level[o] === 'schwer')
const leadRel = (g, p) => (g.fore - p + 3) % 3 // wer kommt heraus, vom Spieler aus gezaehlt
const relTop = (g, p) => [0, 1, 2].map(i => i ? g.bid.top[(p + i) % 3] : 0)

function newMatch() {
  S.match = { seats: [null, ...S.opp], len: S.set.len, seeger: S.set.seeger, skill: null, n: 0, rows: [], sum: [0, 0, 0], dealer: Math.floor(Math.random() * 3), g: null }
  nextGame()
}
function nextGame(again) {
  const m = M(); if (!again) { m.n++; m.dealer = (m.dealer + 1) % 3 }
  m.g = E.deal(m.dealer); m.lim = null; m.skill = { ...S.notes.bot } // gilt fuer das ganze Spiel
  Object.assign(ui, { sel: [], kind: null, ann: {}, sheet: null, say: {}, mood: {}, hold: null, helpFor: null, help: null, deal: true, an: null, news: [] })
  document.querySelector('.fox')?.remove(); clearCards(); save(); go()
}

// Warten, das ein Tipp auf den Tisch abkuerzt
let skip = null
const sleep = ms => new Promise(r => { const t = setTimeout(done, ms); function done() { clearTimeout(t); skip = null; r() } skip = done })
const calm = () => S.set.calm

function say(p, text, big) { ui.say[p] = { text, big }; bubbles(); clearTimeout(say['t' + p]); say['t' + p] = setTimeout(() => { delete ui.say[p]; bubbles() }, big ? 1900 : 2600) }
let quiet = 3
function chat(kind, p, chance = .4) { // hoechstens alle paar Zuege ein Spruch
  if (calm() || !p || --quiet > 0 || Math.random() > chance) return
  quiet = 4; say(p, line(kind, M().seats[p]))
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
    ui.sheet = 'result'; result(); draw(); study(); return false }
  if (g.phase === 'passed') {
    draw(); chat('neu', 1, 1); ui.busy = 'Alle passen, neu geben.'; draw(); await sleep(1700); ui.busy = null
    if (alive()) nextGame(true); return false
  }
  if (p === 0) {
    if (g.phase === 'bid') help()
    draw(); return false
  }
  const t0 = Date.now(), least = async ms => { const d = ms - (Date.now() - t0); if (d > 0) await sleep(d) }
  ui.think = p; draw()
  if (g.phase === 'bid') {
    const l = await limits(); await least(850); if (!alive()) return false
    const hear = g.bid.turn === 'hear', v = E.bidValue(g), yes = v <= l[p - 1]
    E.bidStep(g, yes); ui.think = null; say(p, yes ? (hear ? 'Ja.' : bidWord(v) + '?') : 'Passe.', true)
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
  const c = await ask('chooseCard', E.viewFor(g, p), bot(p)); await least(calm() ? 550 : 800); if (!alive()) return false
  ui.think = null; await put(p, c.card, alive); return alive()
}
const gameName = c => SUITNAME[c.k] + (c.hand ? ' Hand' : '') + (c.ouvert ? ' Ouvert' : c.schwarz ? ', Schwarz angesagt' : c.schneider ? ', Schneider angesagt' : '')
function announce(p) { say(p, gameName(G().contract) + '!', true) }

async function put(p, c, alive) {
  const g = G(), lead = g.trick[0]?.[1], worth = E.points([c])
  const w = E.play(g, p, c); ui.sel = []
  if (lead && E.isTrump(c, g.contract.k) && !E.isTrump(lead, g.contract.k)) fx('stich', 520) // Trumpf sticht: der Tisch wackelt
  if (w === null) { draw(); return }
  const pot = E.points(g.last.cards.map(t => t[1])), solo = g.declarer
  ui.hold = g.last; const mine = q => (q === solo) === (w === solo)
  ui.mood = {}; for (const q of [1, 2]) if (pot >= 14) ui.mood[q] = mine(q) ? 'froh' : 'sauer'
  draw()
  if (solo === 0 && w !== 0 && pot >= 14) fx('zwinker', 900) // die Gegner zwinkern sich zu
  if (p && p !== w && p !== solo && w !== solo && worth >= 10) chat('schmieren', p, .7)
  else if (w && pot >= 13) chat('stich', w, .5)
  else for (const q of [1, 2]) if (!mine(q) && pot >= 14) chat('weg', q, .4)
  save(); await sleep(calm() ? 1100 : 1500)
  if (!alive()) return
  ui.hold = null; ui.mood = {}; ui.sweep = w; draw(); ui.sweep = null; await sleep(260)
}

function result() {
  const m = M(), g = m.g, r = g.result; if (m.rows.length >= m.n) return
  const s = E.listPoints(r, g.declarer, m.seeger); m.rows.push({ k: r.k, d: g.declarer, s, won: r.won }); m.sum = m.sum.map((x, i) => x + s[i])
  r.quotes = [1, 2].map(p => ({ who: m.seats[p], mood: (p === g.declarer) === r.won ? 'froh' : 'sauer', text: line(p === g.declarer ? (r.won ? 'gewonnen' : 'verloren') : r.won ? 'dagegen' : 'gehalten', m.seats[p]) }))
  ui.news = countGame(S.stats, g); save()
}
// Nach jedem Spiel schreibt Mia mit; die Analyse liegt dann auch gleich bereit
async function study() {
  const g = G(); if (brain.state !== 'ready' || ui.an) return
  ui.an = 'wait'
  try {
    const a = await ask('analyse', g), me = g.bid.log.filter(b => b[0] === 0), out = me.find(b => b[1] === 'passe')
    const lim = g.noted || !me.length ? null : await ask('limit', g.dealt[0], { level: 'schwer', lead: leadRel(g, 0) })
    if (!g.noted) { g.noted = true; takeNotes(S.notes, a, g); if (lim !== null) noteBid(S.notes, { top: g.bid.top[0], passedAt: out ? out[2] : null, limit: lim }); save() }
    if (G() !== g) return // schon das naechste Spiel: gemerkt ist es trotzdem
    ui.an = a
  } catch (e) { console.error(e); if (G() === g) ui.an = null }
  if (ui.sheet === 'review') draw()
}
function endMatch() {
  const m = M(); m.over = true
  ui.news = countMatch(S.stats, m.sum, m.seats.slice(1).map(o => S.level[o])); ui.sheet = 'final'; save(); draw()
}

// ---------- Kleine Momente ----------
function fx(cls, ms) { if (calm()) return; const el = $('#scene'); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(fx[cls]); fx[cls] = setTimeout(() => el.classList.remove(cls), ms) }
const still = () => calm() || matchMedia('(prefers-reduced-motion:reduce)').matches
function fox() { // der Fuchs tanzt bei Schneider oder Schwarz ueber den Tisch
  if (still()) return
  const el = document.createElement('div'); el.className = 'fox'; el.innerHTML = `<div>${who('fuchs')}</div>`; app.append(el); setTimeout(() => el.remove(), 3600)
}
// Karten fliegen in Gruppen zu den Mitspielern, der Skat bleibt kurz in der Mitte
function dealing() {
  if (still()) return
  const root = $('#cards'), w = 40 * L.u, from = { x: L.W / 2 - w / 2, y: L.H * .4 }
  const fly = (to, delay, stay) => { const el = document.createElement('div'); el.className = 'k'; el.style.width = w + 'px'; el.style.zIndex = 90; el.innerHTML = cardFace('#'); root.append(el)
    const a = `translate(${from.x}px,${from.y}px)`, b = `translate(${to.x - (stay ? 0 : w / 2)}px,${to.y - w * .7}px) rotate(${stay ? 0 : 160}deg) scale(${stay ? 1 : .7})`
    el.animate([{ transform: a, opacity: 0 }, { transform: a, opacity: 1, offset: .15 }, { transform: b, opacity: 1, offset: stay ? .4 : .85 }, { transform: b, opacity: stay ? 1 : 0, offset: stay ? .85 : 1 }, { transform: b, opacity: 0 }], { duration: stay ? 1500 : 420, delay, fill: 'both', easing: 'ease-out' }).finished.then(() => el.remove(), () => el.remove()) }
  ;[3, 4, 3].forEach((n, r) => { for (const p of [1, 2]) for (let i = 0; i < n; i++) fly(headAt(p), r * 260 + p * 60 + i * 28) })
  for (const i of [-1, 1]) fly({ x: L.W / 2 - w / 2 + i * w * .55, y: from.y + w * .7 }, 230, true)
}
// Wer lange ueberlegt, wird beobachtet: Otto trommelt, Mia rueckt die Brille, Lena wippt
let idle; const watch = () => { clearTimeout(idle); $('#scene').classList.remove('warten'); if (calm() || ui.view !== 'table' || ui.sheet) return; const g = G(), me = g && (g.turn === 0 || (g.phase === 'bid' && E.bidder(g) === 0)); if (me) idle = setTimeout(() => $('#scene').classList.add('warten'), 7000) }

// ---------- Zuege des Menschen ----------
function myBid(yes) { const g = G(); if (E.bidder(g) !== 0 || g.phase !== 'bid') return; E.bidStep(g, yes); save(); go() }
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
function myGame() {
  const g = G(), k = ui.kind; if (!k || (g.phase === 'discard' && ui.sel.length !== 2)) return
  E.declare(g, { k, ...ui.ann }, ui.sel); ui.sel = []; ui.neu = null; save(); go()
}
async function analyse() {
  const g = G(); ui.sheet = 'review'; if (ui.an) return
  draw(); if (brain.state !== 'ready') await loadBrain()
  if (G() !== g) return
  if (brain.state === 'ready') await study(); else ui.an = 'fail'
  draw(); if (ui.an === 'fail') ui.an = null
}
async function help() {
  const g = G(); if (!S.set.help || ui.helpFor === g) return
  ui.helpFor = g; ui.help = null
  if (brain.state === 'loading') await loadBrain()
  const v = await ask('limit', g.hands[0], { level: 'schwer', lead: leadRel(g, 0) }).catch(() => null)
  if (ui.helpFor === g) { ui.help = v; if (G() === g && g.phase === 'bid') draw() }
}

// ---------- Anzeige ----------
let L = {}
function measure() {
  const W = app.clientWidth, H = app.clientHeight, cs = getComputedStyle(document.documentElement), px = n => { const d = document.createElement('i'); d.style.cssText = `position:absolute;width:var(${n})`; app.append(d); const v = d.offsetWidth; d.remove(); return v }
  const land = W > H * 1.05, safe = { t: px('--top'), b: px('--bot'), l: px('--lft'), r: px('--rgt') }
  const u = land ? Math.max(.72, Math.min(1.5, Math.min((W - safe.l - safe.r) / 860, H / 420))) : Math.max(.78, Math.min(1.5, Math.min(W / 412, H / 780)))
  document.documentElement.style.fontSize = 16 * Math.max(.86, u) + 'px'
  L = { W, H, land, u, safe }
}
function regions(n) { // n = Karten auf der Hand
  const { W, H, land, u, safe } = L, disc = ['discard', 'declare'].includes(G()?.phase) && G().turn === 0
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
  if (L.land) return { x: p === 1 ? L.safe.l + R.side / 2 : L.W - L.safe.r - R.side / 2, y: R.sceneH * .5 }
  return { x: p === 1 ? L.W * .17 : L.W * .83, y: R.sceneH * .6 }
}
function scene() {
  if (ui.view !== 'table') return
  const g = G(), m = M(), { W, land, safe } = L, h = R.sceneH, kb = Object.keys(FIG).find(f => !m.seats.includes(f))
  const now = g.phase === 'bid' ? E.bidder(g) : g.turn
  const tag = p => { const solo = g.declarer === p && g.contract; return `<div class="pl ${solo ? 'solo' : ''}" style="left:${headAt(p).x}px;top:${land ? h - 2 : h - 1}px">${nameOf(p)}<small>${solo ? 'spielt' : g.contract && g.declarer !== 0 && g.declarer !== p ? 'mit dir' : g.phase === 'bid' && g.dealer === p ? 'gibt' : ''}</small></div>`.replace('<small></small>', '') }
  const cls = p => ui.think === p ? 'think' : g.phase === 'bid' && g.bid.out[p] ? 'back' : now === p ? 'now' : ''
  const mood = p => ui.mood[p] || (ui.think === p ? 'denkt' : g.phase === 'bid' && !g.bid.out[p] ? 'froh' : 'ruhig')
  const fig = (id, x, y, s, c, md) => `<div class="fig f-${id} ${c}" style="${px({ left: x, top: y, width: s, height: s })}">${who(id, md)}</div>`
  const slate = `<div class="slate" style="left:${land ? safe.l + 10 : 9}px;top:${land ? h + 40 : safe.t + 8}px">Spiel ${m.n}/${m.len}</div>`
  const menu = `<button class="menu" data-do="menu" aria-label="Menü" style="right:${safe.r + 10}px;top:${land ? h + 38 : safe.t + 8}px"><i></i><i></i><i></i></button>`
  const thing = (id, x, y, s) => `<div class="thing" style="${px({ left: x, top: y - s * 1.2, width: s })}">${id === 'mia' ? cup() : beer()}</div>`, drum = (id, x, y, s) => id === 'otto' ? `<div class="drum" style="${px({ left: x, top: y, width: s })}">${fingers()}</div>` : ''
  let s
  if (land) {
    const box = (p, x) => { const w = R.side, k = Math.min(w, h - 16); return `<div class="box" style="${px({ left: x, top: 0, width: w, height: h })}">${wall(w, h)}${fig(m.seats[p], (w - k) / 2, h - k - 4, k, cls(p), mood(p))}</div><div class="rim" style="${px({ left: x, top: h - 8, width: w, height: 32 })}"></div>` + thing(m.seats[p], p === 1 ? x + w - k * .27 : x + 4, h - 3, k * .22) + drum(m.seats[p], x + w * (p === 1 ? .04 : .68), h - 14, k * .24) }
    s = box(1, safe.l) + box(2, W - safe.r - R.side) + tag(1) + tag(2)
  } else {
    const k = Math.min(W * .33, h - safe.t - 6, 190), kk = k * .74
    s = wall(W, h) + fig(kb, W / 2 - kk / 2, h - kk + 4, kk, '', 'ruhig') + fig(m.seats[1], W * .17 - k / 2, h - k + 5, k, cls(1), mood(1)) + fig(m.seats[2], W * .83 - k / 2, h - k + 5, k, cls(2), mood(2))
    s += `<div class="rim" style="left:0;right:0;top:${h - 5}px;height:32px"></div>` + thing(m.seats[1], W * .325, h, k * .2) + thing(m.seats[2], W * .63, h, k * .2) + [1, 2].map(p => drum(m.seats[p], p === 1 ? 3 : W - k * .24 - 3, h - 13, k * .24)).join('') + tag(1) + tag(2) + `<div class="pl quiet" style="left:50%;top:${h}px">${FIG[kb].name} schaut zu</div>`
  }
  const html = s + slate + menu; if (html !== HEAD.html) { $('#scene').innerHTML = HEAD.html = html }
}
function bubbles() {
  if (ui.view !== 'table') { $('#bubbles').innerHTML = ''; return }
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
  const rows = R.rows === 2 ? [H.slice(0, Math.ceil(H.length / 2)), H.slice(Math.ceil(H.length / 2))] : [H]
  rows.forEach((row, r) => {
    const span = R.handR - R.handL, n = row.length, stp = n > 1 ? Math.min((span - w) / (n - 1), w * (land ? .9 : .92)) : 0, x0 = R.handL + (span - w - stp * (n - 1)) / 2
    row.forEach((c, i) => {
      const t = i - (n - 1) / 2, sel = ui.sel.includes(c), y = R.handTop + (R.rows === 2 ? r * (R.handH - w * 1.42 - 6) : 6) + t * t * 1.1 * u
      want.set(c, { c, x: x0 + i * stp, y: y - (sel ? lift : 0), rot: t * (land ? .8 : 1.3), w, z: 20 + r * 12 + i, cls: 'mine' + (ok && !ok.includes(c) ? ' dim' : '') + (sel ? ' sel' : '') + (disc && ui.neu?.includes(c) && !sel ? ' neu' : ''), i: r * 5 + i })
    })
  })
  // Stich
  const mid = { x: W / 2, t: R.mid.t, b: L.H - R.mid.b }, open = g.contract?.ouvert && g.declarer !== 0 && g.phase === 'play', free = mid.b - mid.t - (land ? 58 : 60) * u - (open ? 62 * u : 0)
  const tw = land ? Math.min(free / 1.42 / 1.16, 128 * u) : Math.min(W * .295, free / 1.42 / 1.3, 170), top = mid.t + (land ? 30 : 32) * u + (open ? 62 * u : 0) + (land ? 0 : Math.max(0, free - tw * 1.42 * 1.4) * .5)
  const spot = { 1: land ? [-1.02, 0, -8] : [-.93, .02, -7], 2: land ? [1.02, 0, 8] : [.93, .02, 7], 0: land ? [0, .16, -1] : [0, free / tw / 1.42 > 1.45 ? .4 : .28, -1] }
  const tr = ui.hold ? ui.hold.cards : g.trick
  tr.forEach(([p, c], i) => { const s = spot[p]; want.set(c, { c, x: mid.x - tw / 2 + s[0] * tw, y: top + s[1] * tw * 1.42, rot: s[2], w: tw, z: 60 + i, cls: ui.hold && ui.hold.win === p ? 'win' : '', from: p }) })
  // Offene Karten beim Ouvert
  if (open) { const o = E.sortHand(g.hands[g.declarer], k), ow = 44 * u, st = Math.min(ow * .82, (W - R.mid.l - R.mid.r - ow) / 9); o.forEach((c, i) => want.set(c, { c, x: mid.x - (st * (o.length - 1) + ow) / 2 + i * st, y: mid.t + 30 * u, rot: 0, w: ow, z: 5 + i, cls: '', from: g.declarer })) }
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
  if (ui.deal) { ui.deal = false; if (g.phase === 'bid' && !g.bid.log.length) dealing() }
}

const btn = (d, t, c = '', off) => `<button class="btn ${c}" data-do="${d}" ${off ? 'disabled' : ''}>${t}</button>`
const sym = k => suitIcon(k)
function middle() {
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
      s += `<div class="pap help"><b>${ui.helpFor !== g || h === null ? 'Reizhilfe rechnet …' : h ? `Dein Blatt trägt bis ${h}` : 'Reizhilfe: lieber passen'}</b>${small && !land ? '' : `<div>${list.map(([k, x]) => `<span>${SUITNAME[k]}<i style="${k === 'H' || k === 'D' ? 'color:var(--rt)' : ''}">${x}</i></span>`).join('')}</div>`}</div>`
    }
    bar.push(btn('pass', 'Passen', '', !on), btn('bid', on ? (ask ? `Ja, ${v} halte ich` : `${v} sagen`) : 'Moment …', 'm', !on))
  } else if (g.phase === 'pick' && me) {
    s = `<h2>Du spielst!</h2><div>Gereizt bis ${g.bid.value}. Skat aufnehmen, oder gleich aus der Hand spielen?</div><div class="mini gap">${`<div class="c" style="width:${small ? 50 : 66}px">${cardFace('#')}</div>`.repeat(2)}</div>`
    bar.push(btn('hand', 'Hand spielen'), btn('take', 'Skat aufnehmen', 'm'))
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
    const eyes = S.set.eyes && c.k !== 'N' ? ` · Augen ${g.pts[0] + (g.declarer === 0 && !c.hand ? E.points(g.skat) : 0)} : ${g.pts[1]}` : ''
    s = `<div class="chip">${g.declarer === 0 ? 'Du spielst' : nameOf(g.declarer) + ' spielt'} ${gameName(c)} ${'GN'.includes(c.k) ? '' : sym(c.k)} · Stiche ${g.tricks[0]} : ${g.tricks[1]}${eyes}</div>`
    const lead = l && E.isTrump(l[1], c.k) ? 'Trumpf' : l && SUITNAME[l[1][0]], ok = on && l ? E.legal(g.hands[0], g.trick, c.k) : []
    s += `<div class="hand" style="font-size:1.3rem;text-shadow:0 1px 3px #0009">${ui.hold ? `Stich geht an ${ui.hold.win ? nameOf(ui.hold.win) : 'dich'}` : on ? (l ? (ok.length < g.hands[0].length || ok.every(x => E.isTrump(x, c.k) === E.isTrump(l[1], c.k) && (E.isTrump(x, c.k) || x[0] === l[1][0])) ? `${lead} liegt, du musst bedienen` : `${lead} liegt, du hast freie Wahl`) : 'Du kommst raus') : ''}</div>`
    const x = ui.sel[0]
    bar.push(btn('last', 'Letzter<br>Stich', '', !g.last), btn('play', x ? `${SYM[x[0]]} ${label(x)} spielen` : on ? 'Karte wählen' : ui.hold ? 'Weiter' : 'Moment …', 'm', !(on && x) && !ui.hold))
  } else if (g.phase !== 'passed') s = `<div class="hand" style="font-size:1.6rem">${nameOf(g.turn)} ${g.phase === 'pick' ? 'bekommt das Spiel' : 'drückt zwei Karten'} …</div>`
  if (el.innerHTML !== s) el.innerHTML = s
  const b = $('#bar'), p = R.bar; b.style.cssText = land ? `right:${p.r}px;width:${p.w}px;bottom:${p.b}px` : `left:${p.l}px;right:${p.r}px;bottom:${p.b}px;grid-template-columns:${bar.length > 1 ? '30% 1fr' : '1fr'}`
  b.innerHTML = bar.join('')
}

function start() {
  const el = $('#start'); el.hidden = ui.view !== 'start'; if (el.hidden) return
  const { W, H, land } = L, sideways = land && H <= 560, w = sideways ? W * .46 : W, h = sideways ? H : Math.max(Math.min(H * .43, 400), Math.min(H - 520 * L.u, 560)), fw = Math.min(w, 560) / 3, m = M()
  const kb = Object.keys(FIG).find(f => !S.opp.includes(f)), order = [S.opp[0], kb, S.opp[1]]
  const load = needsNets() ? brain.state === 'loading' ? `<div><div class="note" style="margin-bottom:5px">Die Skat-KI wird geladen: ${Math.round(brain.progress * 100)} %</div><div class="meter"><i style="width:${brain.progress * 100}%"></i></div></div>` : brain.state === 'failed' ? '<div class="note">Die Skat-KI ließ sich nicht laden. Bis dahin spielen alle auf „Mittel“. <button data-do="reload" style="text-decoration:underline;min-height:44px">Noch mal laden</button></div>' : '' : ''
  const top = el.scrollTop
  el.innerHTML = `<div class="room" style="height:${h}px">${wall(w, h)}${sign()}<div class="trio" style="top:${h - fw * 1.02 - 30}px">${order.map((f, i) => `<div style="transform:scale(${i === 1 ? .82 : 1.05});transform-origin:50% 100%">${who(f, i === 1 ? 'ruhig' : 'froh')}</div>`).join('')}</div><div class="rim" style="left:0;right:0;bottom:0;height:38px"></div>${order.map((f, i) => `<div class="pl" style="left:${w / 2 + (i - 1) * fw}px;bottom:6px">${FIG[f].name}</div>`).join('')}</div>
  <div class="st"><div class="seats">${order.map((f, i) => `<div class="${i === 1 ? 'seat off' : 'seat'}"><button data-swap="${f}" style="width:100%;min-height:44px" aria-label="${FIG[f].name} ${i === 1 ? 'an den Tisch holen' : 'zuschauen lassen'}"><b>${i === 1 ? 'schaut zu' : FIG[f].name}</b><span>${i === 1 ? 'an den Tisch holen' : FIG[f].art}</span></button>${i === 1 ? '' : `<button class="lvl" data-lvl="${f}">${LNAME[S.level[f]]}</button>`}</div>`).join('')}</div>
  ${m && !m.over ? btn('resume', `Weiterspielen, Spiel ${m.n} von ${m.len}`, 'm') : btn('new', 'Skat spielen', 'm')}
  <div class="two">${m && !m.over ? btn('new', 'Neue Partie') : btn('how', 'Bedienung')}${btn('rules', 'Hausregeln')}${btn('stats', 'Statistik')}${btn('looks', 'Design')}</div>${load}
  <div class="note">${S.set.len} Spiele, Rommé folgt später. <button data-do="about" style="text-decoration:underline;min-height:44px">Über das Spiel</button>${install ? '<br><button data-do="install" style="text-decoration:underline;min-height:44px">Auf den Startbildschirm legen</button>' : ''}</div></div>`
  el.scrollTop = top
}

// ---------- Blaetter: Menue, Regeln, Abrechnung ----------
const mini = (cs, gap) => `<div class="mini on-paper ${gap ? 'gap' : ''}">${cs.map(c => `<div class="c">${cardFace(c)}</div>`).join('')}</div>`
const nm = p => p ? nameOf(p) : 'Du', sgn = n => n < 0 ? '−' + -n : String(n)
function board(rows) {
  const m = M(), r = m.rows.slice(-rows)
  return `<div class="board"><table><tr><th>Spiel</th>${[0, 1, 2].map(p => `<th>${nm(p)}</th>`).join('')}</tr>${r.map((x, i) => `<tr><td>${m.rows.length - r.length + i + 1} ${SUITNAME[x.k]}</td>${x.s.map(v => `<td>${v ? sgn(v) : ''}</td>`).join('')}</tr>`).join('')}<tr class="sum"><td>Stand</td>${m.sum.map(v => `<td>${sgn(v)}</td>`).join('')}</tr></table></div>`
}
const news = () => (ui.news || []).map(id => `<div class="news"><i>✓</i><span>Neuer Erfolg: <b>${FEATS.find(f => f[0] === id)[1]}</b></span></div>`).join('')
const SHEETS = {
  menu: () => `<div class="pane dark"><h2>Kurze Pause</h2>${btn('close', 'Weiterspielen', 'm')}<div class="two">${btn('score', 'Spielstand')}${btn('rules', 'Hausregeln')}${btn('stats', 'Statistik')}${btn('looks', 'Design')}${btn('full', 'Vollbild')}${btn('how', 'Bedienung')}</div>${btn('home', 'Zur Startseite')}<div class="note">Der Stand ist gespeichert, du kannst jederzeit weiterspielen.</div></div>`,
  score: () => `<div class="pane dark"><h2>Spielstand</h2>${M().rows.length ? board(36) : '<div>Noch ist kein Spiel zu Ende.</div>'}${btn('close', 'Zurück', 'm')}</div>`,
  how: () => `<div class="pane dark"><h2>So geht’s</h2><div><b>Reizen:</b> „Ja“ hält das Gebot, „Passen“ steigt aus.</div><div><b>Drücken:</b> Zwei Karten antippen, dann das Spiel wählen.</div><div><b>Ausspielen:</b> Antippen hebt die Karte, ein zweiter Tipp spielt sie. Dunkle Karten darfst du gerade nicht legen.</div><div><b>Schneller:</b> Ein Tipp auf den Tisch überspringt die Wartezeit.</div><div><b>Drehen:</b> Du kannst das Handy jederzeit drehen.</div>${btn('close', 'Alles klar', 'm')}</div>`,
  about: () => `<div class="pane dark"><h2>Über das Spiel</h2><div>Das Spiel läuft ganz auf deinem Gerät. Karten, Züge und Spielstand verlassen es nicht.</div><div>Gegner auf „Automatisch“ merken sich, wie du spielst, und stellen sich auf dich ein. Auch das bleibt nur hier. <button data-do="tear" style="text-decoration:underline;min-height:44px">Gemerktes löschen</button></div><div>Die Gegner auf „Schwer“ und „Automatisch“ nutzen SkatZero, eine freie Skat-KI von Jimboom7 (MIT-Lizenz). „Automatisch“ passt sich dir an.</div><div>Alle Bots kennen nur ihre eigene Hand, das Reizen und die gespielten Karten.</div><a href="LICENSES.txt" style="color:#ffe3a0;padding:10px 0">Lizenztexte</a>${btn('close', 'Zurück', 'm')}</div>`,
  rules() {
    const o = S.set, seg = (l, key, a) => `<div><div class="lab">${l}</div><div class="seg">${a.map(([v, t]) => `<button class="${o[key] === v ? 'on' : ''}" data-set="${key}" data-val='${JSON.stringify(v)}'>${t}</button>`).join('')}</div></div>`
    const tg = (l, n, key) => `<button class="row ${o[key] ? 'on' : ''}" data-set="${key}" data-val="${!o[key]}" aria-pressed="${o[key]}"><span>${l}<small>${n}</small></span><i class="tg"></i></button>`
    return `<div class="pane pap"><div><h2>Hausregeln</h2><div class="hand" style="color:var(--red)">An diesem Tisch gilt:</div></div>${seg('Länge der Partie', 'len', [[3, '3'], [12, '12'], [24, '24'], [36, '36 Spiele']])}${seg('Abrechnung', 'seeger', [[false, 'Einfach'], [true, 'Seeger-Fabian']])}${M() && !M().over ? '<div style="color:#6b5038">Länge und Abrechnung gelten ab der nächsten Partie.</div>' : ''}${seg('Blatt', 'four', [[false, 'Zweifarbig'], [true, 'Vierfarbig']])}${tg('Reizhilfe', 'Zeigt, wie weit dein Blatt trägt', 'help')}${tg('Augen mitzählen', 'Zeigt den Stand während des Spiels', 'eyes')}${tg('Ein Tipp genügt', 'Karte fliegt sofort auf den Tisch', 'one')}${tg('Ruhiger Modus', 'Ohne Sprüche und Wackeln', 'calm')}${btn('close', 'Fertig', 'm')}</div>`
  },
  last() { const l = G().last; return `<div class="pane dark"><h2>Letzter Stich</h2><div class="trk">${l.cards.map(([p, c]) => `<div>${cardFace(c)}${nm(p)}</div>`).join('')}</div><div>Ging an ${l.win ? nameOf(l.win) : 'dich'}: ${E.points(l.cards.map(t => t[1]))} Augen.</div>${btn('close', 'Zurück', 'm')}</div>` },
  quit: () => `<div class="pane dark"><h2>Neue Partie?</h2><div>Die laufende Partie geht dabei verloren.</div><div class="two">${btn('close', 'Abbrechen')}${btn('fresh', 'Neu anfangen', 'm')}</div></div>`,
  wait: () => `<div class="pane dark"><h2>Gleich geht’s los</h2><div>Beim ersten Mal lädt die Skat-KI einmalig rund 23 MB: ${Math.round(brain.progress * 100)} %</div><div class="meter"><i style="width:${brain.progress * 100}%"></i></div>${btn('nowait', 'Sofort anfangen, erst mal auf „Mittel“')}</div>`,
  hands() { const g = G(); return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Alle Karten</h2><div class="hands">${[0, 1, 2].map(p => `<div><div class="lab">${nm(p)}</div>${mini(E.sortHand(g.dealt[p], g.contract.k))}</div>`).join('')}<div style="display:flex;gap:26px;flex-wrap:wrap"><div><div class="lab">Skat vom Geben</div>${mini(g.contract.hand ? g.skat : g.found, 1)}</div>${g.contract.hand ? '' : `<div><div class="lab">Gedrückt</div>${mini(g.skat, 1)}</div>`}</div></div>${btn('result', 'Zurück', 'm')}</div>` },
  result() {
    const g = G(), m = M(), r = g.result, d = g.declarer, you = d === 0, name = SUITNAME[r.k], good = r.won === you
    const head = r.over ? `${you ? 'Du hast' : nameOf(d) + ' hat'} überreizt` : you ? `${name} ${r.won ? 'gewonnen!' : 'verloren'}` : r.won ? `${nameOf(d)} gewinnt ${name}` : `${name} zu Fall gebracht!`
    const sub = r.k === 'N' ? (r.won ? 'Kein einziger Stich, genau richtig.' : `Ein Stich ging an ${you ? 'dich' : nameOf(d)}.`) : `${r.eyes[0]} zu ${r.eyes[1]} Augen${r.schwarz ? ', das ist Schwarz' : r.schneider ? ', das ist Schneider' : ''}.` + (r.over ? ` Der Spielwert reicht nicht für ${r.bid}.` : '')
    let calc = r.k === 'N' ? `<p>${r.parts[0][0]} zählt fest ${r.parts[0][1]}</p>` : `<p>${r.parts.map(([t, n], i) => i ? `${t} ${n}` : t).join(', ')}</p><div>${r.over ? `Nötig wären ${r.value} gewesen` : `${r.factor} mal ${r.base} für ${name}`}</div>`
    if (!r.won) calc += `<div>Verloren zählt doppelt minus</div>`
    if (m.seeger) calc += `<div>Seeger-Fabian: ${r.won ? '50 dazu' : '50 ab, je 40 für die Gegner'}</div>`
    const left = `<div class="res"><div><h2>${head}</h2><div style="font-weight:600;font-size:1.05rem;margin-top:5px">${sub}</div></div><div class="pap calc"><div><span class="hand" style="color:var(--red)">So wird gerechnet</span>${calc}</div><strong style="${r.won ? '' : 'color:var(--red)'}">${sgn(r.score)}</strong></div><div class="quotes">${(r.quotes || []).map(q => `<div class="quote">${who(q.who, q.mood, 'face')}<p>„${q.text}“</p></div>`).join('')}</div></div>`
    return `<div class="pane dark wide"><div class="res ${L.land ? 'wide' : ''}">${left}<div class="res">${board(L.land ? 3 : 5)}${news()}<div class="two">${btn('hands', 'Alle Karten')}${btn('review', 'Spielanalyse')}</div><div style="display:grid">${btn('next', m.n >= m.len ? 'Endstand' : `Spiel ${m.n + 1} geben`, 'm')}</div></div></div></div>`
  },
  review() {
    const a = ui.an, back = btn('result', 'Zurück', 'm')
    if (a === 'wait' || !a) return `<div class="pane dark"><h2>Spielanalyse</h2><div>${brain.state === 'loading' ? `Die Skat-KI wird geladen: ${Math.round(brain.progress * 100)} %` : 'Die Skat-KI schaut sich deine Karten an …'}</div>${back}</div>`
    if (a === 'fail') return `<div class="pane dark"><h2>Spielanalyse</h2><div>Die Skat-KI ließ sich gerade nicht laden. Versuch es später noch mal.</div>${back}</div>`
    const miss = a.moves.filter(m => m.loss > 8 && !m.fit).sort((x, y) => y.loss - x.loss).slice(0, 3).sort((x, y) => x.n - y.n), good = a.moves.filter(m => m.loss <= 8 || m.fit).length, d = a.drop, dropBad = d && d.loss > 12, all = a.moves.length + (d ? 1 : 0), fine = good + (d && !dropBad ? 1 : 0)
    const grade = l => l > 45 ? ['teuer', 'bad'] : l > 20 ? ['klarer Fehler', 'bad'] : ['ungenau', ''], tag = l => { const [t, c] = grade(l); return `<span class="grade ${c}">${t}</span>` }
    const one = (c, t, cls = '') => `<div class="${cls}">${cardFace(c)}<small>${t}</small></div>`, chosen = `${SUITNAME[G().contract.k]}${G().contract.ouvert ? ' Ouvert' : ''}`, better = d && SUITNAME[d.k] + (d.ouvert ? ' Ouvert' : '')
    const items = miss.map(m => `<div class="pap rev"><div class="row2"><b>Stich ${m.n}</b>${tag(m.loss)}</div><div class="cmp">${m.trick.map(([p, c]) => one(c, nm(p), 'lay')).join('')}${m.trick.length ? '<i></i>' : ''}${one(m.card, 'gespielt')}${one(m.best, 'besser', 'top')}</div><p>${m.why}</p></div>`)
    if (dropBad) items.unshift(`<div class="pap rev"><div class="row2"><b>${better === chosen ? 'Drücken' : 'Ansage'}</b>${tag(d.loss)}</div><div class="cmp">${d.mine.map(c => one(c, 'gedrückt')).join('')}<i></i>${d.drop.map(c => one(c, 'besser', 'top')).join('')}</div><p>${better === chosen ? `Für ${chosen} waren das die besseren zwei Karten.` : `Statt ${chosen} war ${better} hier aussichtsreicher.`}</p></div>`)
    const head = !items.length ? 'Kein klarer Fehler dabei. Stark gespielt!' : `${fine} von ${all} Entscheidungen waren gut.`
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Spielanalyse</h2><div style="font-weight:600">${head}</div>${items.length ? `<div class="revs">${items.join('')}</div>` : ''}<div class="note" style="text-align:left">Die Skat-KI bewertet nur mit dem, was du in dem Moment wissen konntest. Sie ist stark, aber nicht unfehlbar.</div>${back}</div>`
  },
  stats() {
    const s = S.stats, pc = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–', big = (n, t) => `<div><b>${n}</b>${t}</div>`
    if (!s.games) return `<div class="pane dark"><h2>Statistik</h2><div>Hier steht nach deinem ersten Spiel, wie es läuft.</div>${btn('close', 'Zurück', 'm')}</div>`
    const kinds = ['G', 'C', 'S', 'H', 'D', 'N'].filter(k => s.kinds[k]?.[0])
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>Statistik</h2><div class="res ${L.land ? 'wide' : ''}"><div class="res"><div class="figs">${big(s.games, 'Spiele')}${big(pc(s.soloWon, s.solo), 'als Alleinspieler gewonnen')}${big(pc(s.defWon, s.def), 'im Gegenspiel gehalten')}${big(s.bestStreak, 'längste Serie')}${big(`${s.matchWon} von ${s.matches}`, 'Partien gewonnen')}${big(s.best ? s.best.value : '–', s.best ? 'bestes Spiel: ' + s.best.name : 'bestes Spiel')}</div>
      ${kinds.length ? `<div class="bars">${kinds.map(k => { const [n, w] = s.kinds[k]; return `<div><span>${SUITNAME[k]}</span><i><u style="width:${w / n * 100}%"></u></i><span>${w} von ${n}</span></div>` }).join('')}</div>` : ''}</div>
      <div><div class="lab">Erfolge: ${Object.keys(s.got).length} von ${FEATS.length}</div><div class="feats">${FEATS.map(([id, t, x]) => `<div class="${s.got[id] ? 'got' : ''}"><i>${s.got[id] ? '✓' : ''}</i><span><b>${t}</b><br>${x}</span></div>`).join('')}</div></div></div>
      <div class="note" style="text-align:left">Alles bleibt nur auf diesem Gerät.</div>${btn('close', 'Zurück', 'm')}<button data-do="wipe" class="note" style="text-decoration:underline;min-height:44px">Statistik zurücksetzen</button></div>`
  },
  // Versteckt: fuenfmal auf die Figuren der Startseite tippen
  notes() {
    const s = S.notes, { list, bid } = read(s), big = (n, t) => `<div><b style="color:var(--red)">${n}</b>${t}</div>`
    return `<div class="pane pap ${L.land ? 'wide' : ''}"><div><h2>Notizbuch</h2><div class="hand" style="color:var(--red);margin-top:3px">${s.games ? `${s.games} ${s.games === 1 ? 'Spiel' : 'Spiele'} mitgeschrieben` : 'Noch leer'}</div></div>
      <div class="figs">${big(niveau(s), 'Niveau')}${big(niveau(s, 'solo'), 'als Alleinspieler')}${big(niveau(s, 'def'), 'im Gegenspiel')}${big(Math.round((s.bot.solo + s.bot.def) / 2), 'Gegner jetzt')}${big(Math.round(s.bot.solo), 'wenn du allein spielst')}${big(Math.round(s.bot.def), 'wenn du Gegenspieler bist')}</div>
      <div class="marks">${list.map(a => `<div><span>${a.name}</span><em class="${a.r >= .06 ? 'bad' : a.r < .02 ? 'good' : ''}">${a.mark}</em></div>`).join('')}${bid ? `<div><span>${bid}</span></div>` : ''}</div>${btn('close', 'Zurück', 'm')}</div>`
  },
  looks: () => `<div class="pane dark"><h2>Design</h2><div class="looks">${LOOKS.map(([k, t, x]) => { const P = pack(k); return `<button class="look ${S.set.look === k ? 'on' : ''}" data-set="look" data-val='"${k}"' aria-pressed="${S.set.look === k}"><div class="bild">${wall(320, 150, P)}<div>${['lena', 'mia', 'otto'].map(f => who(f, 'froh', '', '', P)).join('')}</div></div><b>${t}</b><small>${x}</small></button>` }).join('')}</div>${btn('close', 'Fertig', 'm')}</div>`,
  tear: () => `<div class="pane dark"><h2>Gemerktes löschen?</h2><div>Die Gegner lernen dich dann neu kennen. Spielstand und Statistik bleiben.</div><div class="two">${btn('about', 'Abbrechen')}${btn('torn', 'Löschen', 'm')}</div></div>`,
  wipe: () => `<div class="pane dark"><h2>Wirklich zurücksetzen?</h2><div>Alle Zahlen und Erfolge gehen verloren. Die laufende Partie bleibt.</div><div class="two">${btn('stats', 'Abbrechen')}${btn('wiped', 'Zurücksetzen', 'm')}</div></div>`,
  final() {
    const m = M(), o = [0, 1, 2].sort((a, b) => m.sum[b] - m.sum[a]), win = o[0]
    return `<div class="pane dark ${L.land ? 'wide' : ''}"><h2>${win === 0 ? 'Du gewinnst die Partie!' : `${nameOf(win)} gewinnt die Partie`}</h2><div class="res ${L.land ? 'wide' : ''}"><div class="trk">${[1, 2].map(p => `<div style="width:40%;max-width:150px">${who(m.seats[p], o.indexOf(p) < o.indexOf(0) ? 'froh' : 'sauer', 'face')}</div>`).join('')}</div>${board(L.land ? 3 : 6)}</div>${news()}<div class="two">${btn('home', 'Startseite')}${btn('fresh', 'Noch eine Partie', 'm')}</div></div>`
  }
}
function sheet() { const el = $('#sheet'), html = ui.sheet ? SHEETS[ui.sheet]() : ''; el.hidden = !html; if (el._h !== html) { const t = el._n === ui.sheet ? el.scrollTop : 0; el.innerHTML = el._h = html; el._n = ui.sheet; el.scrollTop = t } }

function draw() {
  app.classList.toggle('four', S.set.four); app.classList.toggle('calm', S.set.calm)
  start(); const t = ui.view === 'table'; for (const id of ['#scene', '#mid', '#bar', '#cards']) $(id).hidden = !t
  if (t) { cards(); scene(); middle() }
  bubbles(); sheet(); watch()
}
let install = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (ui.view === 'start') draw() })
addEventListener('appinstalled', () => { install = null; draw() })

// ---------- Knoepfe ----------
async function full() {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }) } catch (e) { /* iPhone oder eingebettet: geht nicht */ }
}
async function awake() { try { wake = await navigator.wakeLock.request('screen') } catch (e) { wake = null } }
const enter = () => { full(); awake(); try { if (!history.state?.table) history.pushState({ table: 1 }, '') } catch (e) { /* egal */ } }
function begin(fn) { enter(); if (needsNets() && brain.state === 'loading') { ui.sheet = 'wait'; ui.after = fn; draw() } else { ui.sheet = null; fn() } }
const DO = {
  menu: () => { ui.sheet = 'menu' }, score: () => { ui.sheet = 'score' }, how: () => { ui.sheet = 'how' }, about: () => { ui.sheet = 'about' }, rules: () => { ui.sheet = 'rules' }, last: () => { ui.sheet = 'last' },
  hands: () => { ui.sheet = 'hands' }, result: () => { ui.sheet = 'result' }, full: () => { full(); ui.sheet = null },
  close: () => { ui.sheet = ui.view === 'table' && G()?.phase === 'done' ? (M().over ? 'final' : 'result') : null },
  home: () => { run++; ui.view = 'start'; ui.sheet = null; ui.say = {}; ui.think = null; ui.hold = null; clearCards(); if (M()?.over) S.match = null; save(); wake?.release?.().catch(() => {}) },
  new: () => { if (M() && !M().over) ui.sheet = 'quit'; else begin(newMatch) }, fresh: () => begin(newMatch), resume: () => begin(() => { ui.deal = true; go() }),
  notes: () => { ui.sheet = 'notes' }, looks: () => { ui.sheet = 'looks' }, tear: () => { ui.sheet = 'tear' }, torn: () => { S.notes = freshNotes(); save(); ui.sheet = 'about' },
  review: () => { analyse() }, stats: () => { ui.sheet = 'stats' }, wipe: () => { ui.sheet = 'wipe' }, wiped: () => { S.stats = freshStats(); save(); ui.sheet = 'stats' }, install: () => { install?.prompt(); install = null },
  nowait: () => { const f = ui.after; ui.after = null; ui.sheet = null; f?.() }, reload: () => loadBrain(),
  pass: () => myBid(false), bid: () => myBid(true), take: () => pickup(false), hand: () => pickup(true), declare: myGame,
  play: () => { if (ui.hold) return skip?.(); if (ui.sel[0]) myCard(ui.sel[0]) },
  next: () => { M().n >= M().len ? endMatch() : nextGame() }
}
let taps = 0, tapAt = 0
app.addEventListener('click', e => {
  const b = e.target.closest('button, a'), d = b?.dataset || {}
  if (b?.disabled || b?.tagName === 'A') return
  if (!b && e.target.closest('.trio')) { taps = Date.now() - tapAt < 700 ? taps + 1 : 1; tapAt = Date.now(); if (taps === 5) { taps = 0; ui.sheet = 'notes'; draw() } return }
  if (d.do) { DO[d.do](); return draw() }
  if (d.card) return ui.hold ? skip?.() : tapCard(d.card)
  if (d.kind) { ui.kind = d.kind; ui.ann = {}; if (d.kind === 'N' && !E.canNull(G(), false)) ui.ann.ouvert = true; return draw() }
  if (d.opt) { ui.ann[d.opt] = !ui.ann[d.opt]; if (d.opt === 'ouvert' && ui.ann.ouvert && ui.kind !== 'N') ui.ann.schneider = ui.ann.schwarz = true; if (d.opt === 'schwarz' && ui.ann.schwarz) ui.ann.schneider = true; if (d.opt === 'schneider' && !ui.ann.schneider) ui.ann.schwarz = ui.ann.ouvert = false; if (d.opt === 'schwarz' && !ui.ann.schwarz) ui.ann.ouvert = false; return draw() }
  if (d.set) { S.set[d.set] = JSON.parse(d.val); if (d.set === 'help') ui.helpFor = null; if (d.set === 'look' && setLook(S.set.look)) { ui.say = {}; clearCards() } save(); if (d.set === 'help' && G()?.phase === 'bid' && ui.view === 'table') help(); return draw() }
  if (d.lvl) { S.level[d.lvl] = LEVELS[(LEVELS.indexOf(S.level[d.lvl]) + 1) % 4]; save(); if (needsNets()) loadBrain(); return draw() }
  if (d.swap) { // Zuschauer kommt an den Tisch, dafuer steht jemand auf
    if (M() && !M().over) { ui.sheet = 'locked'; return draw() }
    const kb = Object.keys(FIG).find(f => !S.opp.includes(f)); if (d.swap === kb) S.opp = [S.opp[1], kb]; else S.opp = S.opp.map(o => o === d.swap ? kb : o); save(); return draw()
  }
  if (e.target.id === 'sheet') { if (['menu', 'score', 'stats', 'notes', 'looks', 'how', 'about', 'rules', 'last', 'quit', 'locked'].includes(ui.sheet)) { DO.close(); draw() } return }
  if (!e.target.closest('#start, #sheet')) skip?.()
})
SHEETS.locked = () => `<div class="pane dark"><h2>Erst fertig spielen</h2><div>In der laufenden Partie bleiben die Plätze besetzt. Mit „Neue Partie“ kannst du danach tauschen.</div>${btn('close', 'Alles klar', 'm')}</div>`
// Zurueck-Geste: erst ein offenes Blatt schliessen, dann das Menue zeigen, statt das Spiel zu verlassen
addEventListener('popstate', () => { if (ui.view !== 'table') return; ui.sheet && ui.sheet !== 'menu' ? DO.close() : ui.sheet = ui.sheet ? null : 'menu'; try { history.pushState({ table: 1 }, '') } catch (e) { /* egal */ } draw() })
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ui.view === 'table') awake() })
let rz; const resized = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measure(); draw() }) }
new ResizeObserver(resized).observe(app); addEventListener('orientationchange', resized)
brain.onchange = () => {
  if (brain.state !== 'loading' && ui.sheet === 'wait') { const f = ui.after; ui.after = null; ui.sheet = null; f?.() }
  if (ui.view === 'start' || ui.sheet === 'wait' || ui.sheet === 'review') draw()
}

function boot(hot) {
  restore(hot?.S || load()); setLook(S.set.look)
  if (M()?.lim && !Array.isArray(M().lim)) M().lim = null
  window.claude?.hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)) }))
  navigator.storage?.persist?.().catch(() => {}) // bittet den Browser, Notizen und Stand nicht aufzuraeumen
  measure(); draw(); if (needsNets()) offline().then(loadBrain); else offline()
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
window.stammtisch = { state: () => S, ui } // fuer Tests
