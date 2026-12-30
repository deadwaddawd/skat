// Fenster rund ums Skatspiel: Stich fuer Stich, Spielart, Spieltisch, Rueckblick nach einer Pause, Wertung
import * as E from '../engine.js'
import { cardFace, SUITNAME, SYM, label } from '../art.js'
import { MODI, LAENGEN, art, titel, GRENZE } from './modi.js'
import * as W from './wertung.js'
const btn = (d, t, c = '', off) => `<button class="btn ${c}" data-do="${d}" ${off ? 'disabled' : ''}>${t}</button>`, sgn = n => n < 0 ? '−' + -n : n ? '+' + n : '0', num = x => x.toLocaleString('de-DE')
export const stufe = m => !m || m.fit || m.loss <= 8 ? 0 : m.loss <= 20 ? 1 : m.loss <= 45 ? 2 : 3
const WORT = ['gut', 'ungenau', 'klarer Fehler', 'teuer']

// ---------- Stich fuer Stich ----------
// Lage vor dem n-ten Stich und was darin geschah
export function stich(g, n) {
  const k = g.contract.k, d = g.declarer, alle = d === 0 && !g.contract.hand ? [...g.dealt[0], ...g.found].filter(c => !g.skat.includes(c)) : g.dealt[0], t = g.trace.slice(3 * n - 3, 3 * n), weg = g.trace.slice(0, 3 * n - 3).filter(x => !x[0]).map(x => x[1]), pts = [d === 0 && k !== 'N' ? E.points(g.skat) : 0, 0]
  for (let i = 0; i < 3 * n; i += 3) { const s = g.trace.slice(i, i + 3); pts[E.winner(s, k) === d ? 0 : 1] += E.points(s.map(x => x[1])) }
  const h = E.sortHand(alle.filter(c => !weg.includes(c)), k), mein = t.findIndex(x => !x[0]); return { t, h, w: E.winner(t, k), augen: E.points(t.map(x => x[1])), pts, frei: E.legal(h, t.slice(0, mein), k).length > 1 }
}
export function stichblatt(g, a, n, nm, land) {
  const N = g.trace.length / 3, s = stich(g, n), m = a.moves.find(x => x.n === n), f = stufe(m), k = g.contract.k, mein = s.t.find(x => !x[0])[1], der = p => p ? nm(p) : 'dich'
  const zeig = E.sortHand(s.h, k).map(c => `<div class="${c === mein ? 'weg' : f && c === m.best ? 'top' : ''}">${cardFace(c)}</div>`).join('')
  return `<div class="pane dark ${land ? 'wide' : ''}"><h2>Stich für Stich</h2><div class="snr" role="tablist" aria-label="Stich">${Array.from({ length: N }, (_, i) => { const x = stufe(a.moves.find(y => y.n === i + 1)); return `<button data-stich="${i + 1}" role="tab" aria-selected="${i + 1 === n}" aria-label="Stich ${i + 1}${x ? ', ' + WORT[x] : ''}" class="${i + 1 === n ? 'on' : ''} ${x > 1 ? 'rot' : x ? 'gelb' : ''}">${i + 1}</button>` }).join('')}</div>
    <div class="res ${land ? 'wide' : ''}"><div class="res"><div class="sst">${s.t.map(([p, c]) => `<div class="${p === s.w ? 'on' : ''}">${cardFace(c)}<b>${nm(p)}</b></div>`).join('')}</div><div class="smi">Geht an ${der(s.w)}${k === 'N' ? '' : `, ${s.augen} ${s.augen === 1 ? 'Auge' : 'Augen'}<small>Danach steht es ${s.pts[0]} zu ${s.pts[1]}${g.declarer === 0 ? '' : `, ohne den Skat`}</small>`}</div></div>
    <div class="res"><div><div class="lab">Deine Karten davor</div><div class="sha ${s.h.length > 7 ? 'v' : ''}" style="--n:${Math.ceil(s.h.length / 2)}">${zeig}</div></div><div class="surt"><div class="row2"><b>${!s.frei ? 'Hier hattest du keine Wahl' : f ? `Besser: ${SYM[m.best[0]]} ${label(m.best)}` : 'Gut gespielt'}</b>${f ? `<span class="grade ${f > 1 ? 'bad' : ''}">${WORT[f]}</span>` : ''}</div>${f ? `<p>${m.why}</p>` : ''}</div></div></div>${btn('review', 'Zurück', 'm')}</div>`
}

// ---------- Spielart und Spieltisch ----------
export const modi = (o, land, laeuft) => `<div class="pane dark ${land ? 'wide' : ''}"><h2>Spiel wählen</h2><div class="modi">${Object.entries(MODI).map(([k, m]) => `<button data-sart="${k}" class="${o.art === k ? 'on' : ''}" aria-pressed="${o.art === k}"><b>${m.name}</b><small>${m.text}</small></button>`).join('')}</div>${MODI[o.art].lang ? `<div><div class="lab">Länge</div><div class="pap" style="padding:3px"><div class="seg">${LAENGEN.map(n => `<button class="${o.len === n ? 'on' : ''}" data-set="len" data-val="${n}">${n}${n === 36 ? ' Spiele' : ''}</button>`).join('')}</div></div></div>` : ''}<div class="note" style="text-align:left">${laeuft ? 'Gilt ab der nächsten Partie. ' : ''}Für deine Wertung zählt nur „Partie“.</div>${btn('close', 'Fertig', 'm')}</div>`
export function tisch(o) {
  const tg = (key, t, x) => `<button class="row ${o[key] ? 'on' : ''}" data-set="${key}" data-val="${!o[key]}" aria-pressed="${!!o[key]}"><span>${t}<small>${x}</small></span><i class="tg"></i></button>`
  return `<div class="pane pap"><h2>Spieltisch</h2><div><div class="lab">Tempo der Gegner</div><div class="seg">${[[false, 'Normal'], [true, 'Schnell']].map(([v, t]) => `<button class="${!!o.flott === v ? 'on' : ''}" data-set="flott" data-val="${v}">${t}</button>`).join('')}</div></div>${tg('eyes', 'Augen mitzählen', 'Zeigt den Stand während des Spiels')}${tg('one', 'Ein Tipp genügt', 'Karte fliegt sofort auf den Tisch')}${tg('rueck', 'Was war los?', 'Kurzer Rückblick nach einer Pause')}${btn('prefs', 'Zurück', 'm')}</div>`
}

// ---------- Nach einer Pause ----------
export const PAUSE = 60000
export function rueckblick(m, nm, augen) {
  const g = m.g, c = g.contract, b = g.bid, p = g.phase === 'bid' ? E.bidder(g) : g.turn, z = [], kt = x => `<i class="t${x[0]}">${SYM[x[0]]}${label(x)}</i>`
  if (c) {
    if (c.k === 'R') z.push(`Ihr spielt Ramsch. Du hast ${g.won[0] ? g.won[0] === 1 ? 'einen Stich' : g.won[0] + ' Stiche' : 'noch keinen Stich'}.`)
    else z.push(`${g.declarer ? nm(g.declarer) + ' spielt' : 'Du spielst'} <b>${SUITNAME[c.k]}${c.hand ? ' Hand' : ''}${c.ouvert ? ' Ouvert' : ''}</b>, gereizt bis ${b.value}${g.contra ? g.contra > 1 ? ', mit Kontra und Re' : ', mit Kontra' : ''}. ${g.declarer ? `${nm(3 - g.declarer)} spielt mit dir.` : ''}`, `Stiche ${g.tricks[0]} zu ${g.tricks[1]}${augen ? `, ${augen}` : ''}.`)
    if (g.last) z.push(`Der letzte Stich ging an ${g.last.win ? nm(g.last.win) : 'dich'}: ${g.last.cards.map(x => kt(x[1])).join(' ')}`)
    if (g.trick.length) z.push(`Jetzt liegt: ${g.trick.map(([q, x]) => `${kt(x)} von ${q ? nm(q) : 'dir'}`).join(', ')}`)
  } else if (g.phase === 'bid') { z.push(b.value || b.log.length ? `Ihr seid beim Reizen, gerade geht es um ${E.bidValue(g)}.` : 'Das Reizen beginnt gerade.'); const aus = [1, 2].filter(q => b.out[q]); if (aus.length) z.push(`${aus.map(nm).join(' und ')} ${aus.length > 1 ? 'haben' : 'hat'} gepasst.`) }
  else z.push(p === 0 ? `Du hast das Reizen mit ${b.value} gewonnen${g.phase === 'discard' ? ' und den Skat aufgenommen' : ''}.` : `${nm(p)} hat das Reizen mit ${b.value} gewonnen.`)
  if (p === 0) z.push(g.phase === 'bid' ? b.turn === 'hear' ? `Hältst du ${E.bidValue(g)}?` : `Sagst du ${E.bidValue(g)}?` : g.phase === 'play' ? g.trick.length ? 'Du bist dran.' : 'Du kommst raus.' : 'Du bist dran.')
  return `<div class="pane dark"><h2>Weiter geht’s</h2><div>${titel(m)}${m.rows.length ? `. Stand: ${[0, 1, 2].map(q => `${nm(q)} ${String(m.sum[q]).replace('-', '−')}`).join(', ')}` : ''}.</div>${z.map(x => `<div>${x}</div>`).join('')}${btn('close', 'Weiterspielen', 'm')}</div>`
}

// ---------- Wertung ----------
export function wertung(e, land) {
  const u = Math.round(1.28 * W.unsicher(e) / 5) * 5, r = Math.round(e.r), l = e.h.at(-1), reihe = [...['Schwer', 'Mittel', 'Leicht'].map((t, i) => [`Gegner „${t}“`, Math.round(W.STUFEN[2 - i][1] / 10) * 10]), ['Du', r, 1]].sort((a, b) => b[1] - a[1])
  const h = e.h.slice(-30), v = [...(e.h.length <= 30 ? [W.START] : []), ...h.map(x => x.r)], lo = Math.min(...v) - 10, hi = Math.max(...v) + 10, X = i => 6 + i / Math.max(1, v.length - 1) * 288, Y = p => 84 - (p - lo) / (hi - lo) * 74
  return `<div class="pane dark ${land ? 'wide' : ''}"><h2>Wertung</h2><div class="res ${land ? 'wide' : ''}"><div class="res"><div class="elo"><b>${num(r)}</b><span>${e.n ? `${e.n} ${e.n === 1 ? 'Partie' : 'Partien'} gewertet${W.vorlaeufig(e) ? ', noch vorläufig' : ''}<br>Wahrscheinlich liegst du zwischen ${num(r - u)} und ${num(r + u)}.` : 'Startwert. Nach der ersten Partie geht es los.'}</span></div>
    ${l ? `<div>Zuletzt <b>${sgn(l.v)}</b>: ${sgn(l.p)} für das Ergebnis, ${sgn(l.g)} für deine Entscheidungen.</div>` : ''}${h.length > 1 ? `<div><svg viewBox="0 0 300 94" role="img" aria-label="Verlauf der Wertung"><polyline points="${v.map((p, i) => `${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--a)" stroke-width="2" stroke-linejoin="round"/><circle cx="294" cy="${Y(v.at(-1)).toFixed(1)}" r="4" fill="var(--a)"/></svg><div class="note" style="text-align:left">Deine letzten ${h.length} Partien, von ${num(Math.min(...v))} bis ${num(Math.max(...v))}</div></div>` : ''}</div>
    <div class="res"><div class="board"><table>${reihe.map(([t, p, du]) => `<tr class="${du ? 'sum' : ''}"><td>${t}</td><td>${num(p)}</td></tr>`).join('')}</table></div><div><b>Ergebnis:</b> Es zählt, wen du am Ende hinter dir lässt und wie stark die beiden waren. Lange Partien sagen mehr aus als kurze.</div><div><b>Entscheidungen:</b> Gute Karten bringen Punkte, auch wenn du die Partie verlierst. So zählt Glück weniger.</div><div><b>Was zählt:</b> Partien, die du ohne Hilfe zu Ende spielst. Abbrechen kostet nichts, und ein Sieg bringt immer Punkte.</div></div></div>${btn('szurueck', 'Zurück', 'm')}</div>`
}
export { art, GRENZE }
