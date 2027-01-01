// Was an einer Stelle der Pokerhand zu sehen war, als fertige Saetze. Alles gerechnet, nichts geraten
import { pot } from '../poker/engine.js'
import { helpText } from '../poker/worte.js'
import { replay, bis, art, zug, sturz, GUT } from '../poker/verlauf.js'
import { und } from './skat.js'

const WERT = ['Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Bube', 'Dame', 'König', 'Ass'], FARBE = ['Kreuz', 'Karo', 'Herz', 'Pik'], f = x => x.toLocaleString('de-DE')
export const karte = c => `${FARBE[c & 3]}-${WERT[c >> 2]}`, STRASSE = ['Vor dem Flop', 'Flop', 'Turn', 'River']
const LEUTE = ['Du', 'Marta', 'Cem', 'Ida', 'Nuri', 'Tessa', 'Jonte', 'Romy', 'Veit']
export { zug } from '../poker/verlauf.js'
export { lage } from '../poker/lernen.js'
export const karten = h => { const g = replay(h); return [...g.hole[0], ...g.board].map(karte) }
export const leute = n => LEUTE.slice(0, n)

// [Satz, worauf man naechstes Mal achtet]
export const GEDANKEN = {
  preis: ['Mitgehen lohnt sich nur, wenn deine Chance mindestens so groß ist wie dein Anteil am Topf, nachdem du bezahlt hast.', 'Vor dem Mitgehen den Preis mit dem Topf vergleichen und erst dann auf die eigenen Karten schauen.'],
  spaeter: ['Nach dem Mitgehen kommen oft weitere Einsätze. Die Chance muss auch dafür reichen.', 'Fragen, was die nächste Runde noch kosten kann.'],
  vorn: ['Wer vorn liegt, setzt selbst. Dann bezahlen auch schwächere Hände.', 'Liegt deine Chance über der Hälfte, ist Setzen meist die erste Idee.'],
  druck: ['Mit einer schwachen Hand gewinnst du meist nur, wenn die anderen aussteigen. Das schafft ein Einsatz, Schieben nicht.', 'Fragen, ob die anderen auf einen Einsatz oft aussteigen würden.'],
  bessere: ['Ein Einsatz bringt wenig, wenn fast nur bessere Hände mitgehen.', 'Vor dem Setzen fragen, welche schwächere Hand hier bezahlen würde.'],
  schwach: ['Mit einer kleinen Chance riskierst du mit einem Einsatz viele Chips für wenig.', 'Mit einer kleinen Chance zuerst ans Aussteigen denken.'],
  mehr: ['Liegst du klar vorn, darf der Einsatz größer sein. Schwächere Hände bezahlen ihn oft trotzdem.', 'Den Einsatz am Topf messen und nicht an festen Zahlen.'],
  weniger: ['Ein kleinerer Einsatz erreicht oft dasselbe und riskiert weniger Chips.', 'Fragen, ob ein kleinerer Einsatz genauso gereicht hätte.'],
  start: ['Eine schwache Starthand verliert auf Dauer Chips, auch wenn der Einstieg billig aussieht.', 'Vor dem Flop zuerst die Starthand ansehen und dann den Preis.'],
  startstark: ['Mit einer starken Starthand machst du den Topf größer, solange du vorn liegst.', 'Starke Starthände lieber erhöhen als nur mitgehen.'],
  push: ['Mit wenigen Chips wartest du nicht auf die perfekte Hand. Die Blinds fressen den Stapel sonst auf.', 'Den eigenen Stapel in Big Blinds zählen.'],
  umsonst: ['Schieben kostet nichts. Aussteigen brauchst du erst, wenn jemand setzt.', 'Vor dem Aussteigen schauen, ob du umsonst dabeibleiben kannst.']
}
export const need = d => Math.ceil(100 * d.cost / (d.pot + d.cost))
export function gedanke(d, push) {
  const k = art(d), n = need(d), id = d.a === 'fold' && !d.cost ? 'umsonst' : push ? k === 'raus' ? 'push' : d.b === 'fold' ? d.eq === null ? 'start' : 'schwach' : null
    : d.eq === null ? d.b === 'fold' ? 'start' : null
      : k === 'lose' ? d.eq < n ? 'preis' : 'spaeter'
        : k === 'raus' ? d.b === 'raise' ? d.eq >= 50 ? 'vorn' : 'druck' : d.eq >= n ? 'preis' : null
          : k === 'brav' ? d.eq >= 50 ? !d.st && !d.up ? 'startstark' : 'vorn' : 'druck'
            : k === 'wild' ? d.b === 'fold' ? d.eq < Math.max(n, 40) ? 'schwach' : null : d.eq < 50 ? 'bessere' : null
              : d.bt > d.to ? d.eq >= 60 ? 'mehr' : null : 'weniger'
  return id && { id, satz: GEDANKEN[id][0], tipp: GEDANKEN[id][1] }
}
const aktion = (e, L) => `${L[e.p]} ${e.a === 'fold' ? e.p ? 'steigt aus' : 'steigst aus' : e.a === 'check' ? e.p ? 'schiebt' : 'schiebst' : e.a === 'call' ? e.p ? 'geht mit' : 'gehst mit' : `${e.p ? 'setzt' : 'setzt'} ${f(e.to)}`}${e.allin ? ' (All-in)' : ''}`
export const tatsachen = (h, i) => lageSaetze(bis(h, i), h.v[i], h.v[i - 1])
export function lageSaetze(g, d, davor) {
  const L = leute(g.n), o = [], n = need(d), ein = g.hist[g.street].findLast(e => e.a === 'raise'), fest = helpText(g.hole[0], g.board)
  o.push(`Deine Karten: ${und(g.hole[0].map(karte))}.${g.board.length ? ` In der Mitte: ${und(g.board.map(karte))}. Das ist: ${fest}.` : ''}`)
  o.push(d.n === 1 ? 'Eine andere Person war noch dabei.' : `${d.n} andere waren noch dabei.`)
  if (ein?.p) o.push(`${L[ein.p]} hatte ${g.raises > 1 || !g.street ? `auf ${f(ein.to)} erhöht` : `${f(ein.to)} gesetzt`}.`)
  o.push(d.cost ? `Im Topf lagen ${f(d.pot)}. Mitgehen kostete ${f(d.cost)}, dafür brauchst du ${n} %.` : `Im Topf lagen ${f(d.pot)}. Schieben kostete nichts.`)
  o.push(d.eq === null ? 'Die Starthand gehört zu den schwachen.' : `Deine Chance: etwa ${d.eq} %.`)
  if (!d.st) o.push(`Du hattest ${f(g.stacks[0])} Chips, der Big Blind war ${f(g.bb)}.`)
  const s = sturz(davor, d); if (s) o.push(s)
  return o
}
export function stelle(h, i) {
  const d = h.v[i], x = gedanke(d, h.m === 'push'); if (!x) return null
  return { i, loss: d.loss, ort: STRASSE[d.st], gespielt: zug(d.a, d.to, d), besser: zug(d.b, d.bt, d), ...x, tat: tatsachen(h, i) }
}
export const stellen = h => (h.v || []).map((d, i) => d.loss >= GUT ? stelle(h, i) : null).filter(Boolean).sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.i - b.i)
export function verlauf(h) {
  const g = replay(h), L = leute(g.n), o = []
  for (const s of [0, 1, 2, 3]) { const e = g.hist[s].filter(e => e.a !== 'sb' && e.a !== 'bb'); if (e.length) o.push(`${STRASSE[s]}${s ? ` (${und((s === 1 ? g.board.slice(0, 3) : [g.board[s + 1]]).map(karte))})` : ''}: ${e.map((x, i) => i ? aktion(x, L).replace(/^Du /, 'du ') : aktion(x, L)).join(', ')}.`) }
  o.push(`Im Topf lagen am Ende ${f(pot(g))} Chips. ${h.net > 0 ? `Du hast ${f(h.net)} gewonnen` : h.net < 0 ? `Du hast ${f(-h.net)} verloren` : 'Für dich ging es glatt auf'}.`)
  const auf = g.shown ? g.hole.map((c, p) => p && c && !g.folded[p] ? `${L[p]} hatte ${und(c.map(karte))}` : '').filter(Boolean) : []
  return { zeilen: o, gezeigt: auf.length ? und(auf) + '.' : '' }
}
