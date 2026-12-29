// Verlauf: gespielte Haende merken, nachspielen und bewerten, dazu Statistik und Erfolge. Ohne Anzeige. Bleibt nur im Speicher dieses Geraets
import { start, act, legal, pot, live } from './engine.js'
import { rate, kind } from './hand.js'
import { makeBot } from './bot.js'
import { JUDGE, NUR, urteil } from './stufen.js'

// ---------- Haende ----------
export const MAX = 200, TOURS = 60, STERNE = 50
// Aeltere Haende fallen weg, ausser den gemerkten
export const kuerzen = hs => [...hs.slice(0, -MAX).filter(h => h.x).slice(-STERNE), ...hs.slice(-MAX)]
const URTEIL = 2 // hochzaehlen, wenn sich die Bewertung aendert: dann werden gemerkte Haende neu bewertet
export const freshLog = () => ({ v: 1, j: URTEIL, hands: [], tours: [] })
export function cleanLog(r) { const ok = a => Array.isArray(a) ? a : []; return { v: 1, j: URTEIL, hands: kuerzen(ok(r?.hands).filter(h => { try { if (r.j !== URTEIL) h.v = null; return !!replay(h).over } catch (e) { return false } })), tours: ok(r?.tours).filter(t => Number.isFinite(t?.id) && Number.isFinite(t.n)).slice(-TOURS) } }
// Eine Hand kurz gefasst: Stapel, Karten und Zuege reichen, um sie nachzuspielen. bk ist das Buch der Bots in diesem Moment
export const record = (t, g, nr) => ({ d: Date.now(), t: t.id, h: nr, w: t.warm ? 1 : 0, ...(t.m === 'push' ? { m: 'push' } : {}), s: t.before.slice(), b: g.button, sb: g.sb, an: g.ante, c: g.deck.slice(0, 2 * g.n + 5), a: g.hist.flat().filter(e => e.a !== 'sb' && e.a !== 'bb').map(e => e.a === 'fold' ? 'f' : e.a === 'raise' ? e.to : 'c'), bk: Array.from(t.book, q => q ? q.map(z => z.map(x => Math.round(x * 100) / 100)) : null), net: g.won[0] - g.put[0], v: null })
export function replay(r, on) {
  const g = start({ stacks: r.s, button: r.b, sb: r.sb, ante: r.an, deck: r.c })
  for (const x of r.a) { if (g.over) break; const m = x === 'f' ? ['fold'] : x === 'c' ? ['call'] : ['raise', x]; on?.(g, m); act(g, ...m) }
  return g
}

// Dieselbe Hand bis vor die i-te eigene Entscheidung
export function bis(r, i) {
  const g = start({ stacks: r.s, button: r.b, sb: r.sb, ante: r.an, deck: r.c }); let k = -1
  for (const x of r.a) { if (g.over || (g.turn === 0 && ++k === i)) break; act(g, ...(x === 'f' ? ['fold'] : x === 'c' ? ['call'] : ['raise', x])) }
  return g
}

// ---------- Bewerten ----------
// loss: verschenkter Anteil am Topf gegenueber dem besten Zug. Unter GUT gilt als gut, so klein ist auch die Messungenauigkeit (poker/test/urteil.mjs)
export const GUT = .05, grade = l => l < GUT ? 0 : l < .12 ? 1 : l < .25 ? 2 : 3, GRADE = ['gut', 'ungenau', 'Fehler', 'teuer']
export function analyse(r, opt = {}) {
  const J = makeBot({ ...(r.m === 'push' ? NUR : JUDGE), samples: 1200, ...opt, book: r.bk.map(q => q && q.map(z => z.slice())) }), out = []
  replay(r, (g, m) => { if (g.turn) return
    const l = legal(g, 0), { loss, win, eq } = urteil(J, g, 0, m)
    const d = { st: g.street, a: m[0], to: m[1] ?? 0, b: win.a, bt: win.to ?? 0, loss: Math.round(loss * 1000) / 1000, eq: eq === undefined ? null : Math.round(eq * 100), cost: l.cost, pot: pot(g), max: g.stacks[0] + g.paid[0], bet: g.bet, n: live(g) - 1, up: g.raises ? 1 : 0 }; out.push(d) })
  return out
}
// Art des Fehlers: wofuer steht er im Ueberblick?
export const KINDS = { lose: ['Zu oft dabei', 'Steig öfter aus, wenn deine Chance kleiner ist als der Preis fürs Mitgehen.'], raus: ['Zu früh raus', 'Bleib öfter dabei, wenn Mitgehen im Vergleich zum Topf wenig kostet.'], brav: ['Zu zaghaft', 'Setz öfter selbst, wenn du vorn liegst. Sonst sehen die anderen günstig weitere Karten.'], wild: ['Zu forsch', 'Setz weniger, wenn nur bessere Hände mitgehen würden.'], maß: ['Falsche Höhe', 'Die Idee stimmt oft, aber der Einsatz ist zu klein oder zu groß.'] }
export const art = d => d.a === 'fold' ? 'raus' : d.b === 'fold' ? (d.a === 'raise' ? 'wild' : 'lose') : d.b === 'raise' ? (d.a === 'raise' ? 'maß' : 'brav') : 'wild'
export const zug = (a, to, d) => a === 'fold' ? 'Aussteigen' : a === 'raise' ? (to >= d.max ? 'All-in' : `${d.bet ? 'Erhöhen auf' : 'Setzen:'} ${to.toLocaleString('de-DE')}`) : d.cost ? `Mitgehen, ${d.cost.toLocaleString('de-DE')}` : 'Schieben'
// Faellt die Chance in derselben Runde stark, liegt das am Einsatz der Gegner und nicht an den Karten
export const sturz = (vor, d) => vor && vor.st === d.st && vor.eq !== null && d.eq !== null && vor.eq - d.eq >= 15 ? `Vorher waren es etwa ${vor.eq} %. Wer so erhöht, hat aber fast immer eine starke Hand, deshalb sinkt deine Chance trotz gleicher Karten.` : ''
export function why(d) {
  const f = x => x.toLocaleString('de-DE'), need = Math.ceil(100 * d.cost / (d.pot + d.cost)), k = art(d)
  if (d.eq === null) return 'Diese Starthand ist zu schwach. Auf Dauer verliert sie Chips, auch wenn es wenig kostet.'
  if (k === 'lose') return d.eq < need ? `Im Topf lagen ${f(d.pot)}, du hast ${f(d.cost)} dafür bezahlt. Das lohnt sich ab ${need} % Gewinnchance, du hattest etwa ${d.eq} %.` : `Deine Chance war etwa ${d.eq} %. Das klingt genug, aber es kommen meist noch weitere Einsätze dazu.`
  if (k === 'raus') return d.b === 'raise' ? (d.eq >= 50 ? `Du warst mit etwa ${d.eq} % im Vorteil. Das war gut genug, um selbst zu setzen.` : `Deine Chance war etwa ${d.eq} %. Mit einem Einsatz hättest du oft alle zum Aussteigen gebracht.`) : d.eq >= need ? `Im Topf lagen ${f(d.pot)}, Mitgehen kostete ${f(d.cost)}. Dafür reichen ${need} % Gewinnchance, du hattest etwa ${d.eq} %.` : `Deine Chance war etwa ${d.eq} %, und der Preis dafür war günstig.`
  if (k === 'brav' && !d.st && !d.up) return `Das ist eine starke Starthand: etwa ${d.eq} % Chance bei ${d.n === 1 ? 'einem Gegner' : `${d.n} Gegnern`}. Ein Einsatz macht den Topf größer, solange du vorn liegst.`
  if (k === 'brav') return d.eq >= 50 ? `Du warst mit etwa ${d.eq} % im Vorteil. Bei einem Einsatz zahlen auch schwächere Hände mit.` : 'Bei einem Einsatz steigen hier viele aus. So gewinnst du den Topf öfter, auch ohne die beste Hand.'
  if (k === 'wild' && d.b === 'fold') return `Deine Chance war nur etwa ${d.eq} %. Dafür war der Einsatz zu teuer.`
  if (k === 'wild') return `Bei diesem Einsatz gehen vor allem bessere Hände mit. Deine Chance war etwa ${d.eq} %.`
  return d.bt > d.to ? 'Setzen war richtig, aber mehr hätte sich gelohnt.' : 'Setzen war richtig, aber weniger hätte gereicht.'
}
// Ueberblick ueber viele Haende
export function sum(hands) {
  const o = { n: 0, good: 0, kinds: {}, worst: null }; for (const h of hands) for (const d of h.v || []) { o.n++; if (d.loss < GUT) o.good++; else { const z = o.kinds[art(d)] ??= { n: 0, loss: 0 }; z.n++; z.loss += d.loss } }
  o.worst = Object.keys(o.kinds).sort((a, b) => o.kinds[b].loss - o.kinds[a].loss)[0] || null; return o
}
// Bluff: zuletzt selbst gesetzt, alle steigen aus, und die Chance war klein
export const bluff = r => { const d = r.v?.at(-1); return !!d && r.net > 0 && d.a === 'raise' && d.st > 0 && d.eq !== null && d.eq < 35 && !replay(r).shown }

// ---------- Statistik und Erfolge ----------
export const FEATS = [['sieg', 'Alle Chips', 'Ein Turnier gewonnen'], ['blitz', 'Blitzschnell', 'Ein Blitzturnier gewonnen'], ['sechs', 'Volle Runde', 'Ein Turnier gegen sechs Gegner gewonnen'], ['schwer', 'Harte Schule', 'Ein Turnier auf „Schwer“ gewonnen'], ['serie', 'Hattrick', 'Drei Turniere in Folge gewonnen'], ['comeback', 'Stehaufmännchen', 'Gewonnen, obwohl nur noch ein Zehntel der Startchips da war'], ['bluff', 'Pokerface', 'Mit schwachen Karten alle zum Aussteigen gebracht'], ['doppel', 'Doppelschlag', 'Zwei Gegner in einer Hand rausgeworfen'], ['flush', 'Farbe bekannt', 'Mit einem Flush gewonnen'], ['full', 'Volles Haus', 'Mit einem Full House gewonnen'], ['vier', 'Viererbande', 'Mit einem Vierling gewonnen'], ['royal', 'Seltener Vogel', 'Mit einem Straight Flush gewonnen'], ['hundert', 'Sitzfleisch', '100 Hände gespielt']]
const NUM = ['n', 'won', 'hands', 'handsWon', 'played', 'show', 'showWon', 'best', 'pot', 'bluffs', 'streak', 'ko']
export const freshStats = () => ({ ...Object.fromEntries(NUM.map(k => [k, 0])), got: {} })
export function cleanStats(s) { const d = freshStats(); for (const k of NUM) if (Number.isFinite(s?.[k]) && s[k] >= 0) d[k] = s[k] | 0; for (const [id] of FEATS) if (s?.got?.[id]) d.got[id] = 1; return d }
const win = (s, ids) => ids.filter(id => !s.got[id] && (s.got[id] = 1))
export function countHand(s, g, outs) { // gibt neue Erfolge zurueck
  const net = g.won[0] - g.put[0], mine = g.folded[0] ? [] : g.board, top = Math.max(...g.put.filter((x, p) => p)), v = !g.folded[0] && g.board.length > 2 ? rate([...g.hole[0], ...mine]) : 0, k = v && kind(v) > kind(rate(g.board)) ? kind(v) : 0, id = []
  s.hands++; if (g.hist.some(h => h.some(e => !e.p && (e.a === 'call' || e.a === 'raise')))) s.played++
  if (g.shown && !g.folded[0]) { s.show++; if (net > 0) s.showWon++; s.best = Math.max(s.best, v) }
  if (net > 0) { s.handsWon++; s.pot = Math.max(s.pot, g.won[0] - Math.max(0, g.put[0] - top)); s.ko += outs; if (outs > 1) id.push('doppel'); if (k === 5) id.push('flush'); if (k === 6) id.push('full'); if (k === 7) id.push('vier'); if (k === 8) id.push('royal') }
  if (s.hands >= 100) id.push('hundert'); return win(s, id)
}
export function countTour(s, t) {
  const id = []; s.n++; if (t.rank[0] !== 1) { s.streak = 0; return [] }
  s.won++; s.streak++; id.push('sieg'); if (t.len === 4) id.push('blitz'); if (t.stacks.length === 7) id.push('sechs'); if (t.level === 'schwer' && !t.mix) id.push('schwer'); if (s.streak >= 3) id.push('serie'); if (t.low <= t.start / 10) id.push('comeback'); return win(s, id)
}
export const countBluff = s => { s.bluffs++; return win(s, ['bluff']) }
