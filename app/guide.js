// Lernen mit Lehrer: Auswahl, Lernweg, Erklaerseiten, Pruefungen, Stand und Hilfe am Tisch. Logik in poker/lernen.js, Texte in poker/lehrer.js
import * as Q from './poker/lernen.js'
import { LEHRER, IDS, KAPITEL, FALSCH, wort, satz, grund, tipp, RATEN, RAT, LOS, NAECHSTES, FERTIG, ENDE, STAND, HAND } from './poker/lehrer.js'
import { rate, kind, S as SU, R as RA } from './poker/hand.js'
import { rang } from './poker/bot.js'
import { five, say } from './poker/worte.js'
import { sum } from './poker/verlauf.js'
import { cardFace, cardName } from './art.js'
import * as KI from './ki/ui.js'

const KEY = 'stammtisch.guide', num = x => x.toLocaleString('de-DE'), code = c => SU[c & 3].toUpperCase() + RA[c >> 2], C0 = t => RA.indexOf(t[1]) * 4 + SU.indexOf(t[0].toLowerCase())
let S = Q.frisch(), C, ui = { k: 1, s: 0 }, F = null, eigen = [], probiert = new Set()
export const state = () => S
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { /* dann ohne */ } }
export function init(ctx) { C = ctx; try { S = Q.sauber(JSON.parse(localStorage.getItem(KEY))) } catch (e) { S = Q.frisch() } }
const laden = async f => { try { F ??= (await import('./poker/fragen.js')).FRAGEN; f() } catch (e) { console.error(e); ui.weg = true } C.draw() }

// ---------- Lehrer ----------
const HAUT = { ruth: '#d9b79a', anton: '#c99a77', vera: '#e3c4a8', kolja: '#a9775a' }, T = '#1c2f29'
const KOPF = {
  ruth: (k, r, a, m) => `<circle cx="50" cy="16" r="10" fill="#c9d3ce"/><path d="M27 50c-3-22 9-31 23-31s26 9 23 31z" fill="#c9d3ce"/>${r('#8fb3a4')}${k}<path d="M31 42c1-13 9-19 19-19s18 6 19 19c-8-3-13-8-16-13-4 6-12 11-22 13z" fill="#c9d3ce"/>${a}<g fill="none" stroke="${T}" stroke-width="1.8"><circle cx="42" cy="46" r="7"/><circle cx="58" cy="46" r="7"/><path d="M49 45h2"/></g>${m('M43 59q7 5 14 0')}`,
  anton: (k, r, a) => `${r('#c9705c')}${k}<path d="M30 40c0-15 9-20 20-20s20 5 20 20l-4-7c-9 1-22 1-32 0z" fill="#4a3429"/><path d="M31 46c1 18 8 28 19 28s18-10 19-28c-3 8-6 10-10 10-5-3-13-3-18 0-4 0-7-2-10-10z" fill="#4a3429"/>${a}<path d="M45 61h10" stroke="${HAUT.anton}" stroke-width="2" stroke-linecap="round"/>`,
  vera: (k, r, a, m) => `<path d="M26 66c-4-30 4-47 24-47s28 17 24 47z" fill="#2b2430"/>${r('#e9d9a8')}${k}<path d="M31 44c0-15 8-21 19-21s19 6 19 21c-4-8-9-12-14-13-7 6-15 8-24 13z" fill="#2b2430"/>${a}<path d="M38 40q4-3 8-1M54 39q4-2 8 1" stroke="${T}" stroke-width="1.8" fill="none" stroke-linecap="round"/>${m('M44 60q7 3 12-1')}`,
  kolja: (k, r, a, m) => `${r('#5d7f9c')}${k}<path d="M29 37c0-12 9-19 22-19s22 6 22 17l6 4c-14 3-36 3-50-2z" fill="#6b7f78"/><path d="M29 37c14 5 36 5 50 2" stroke="#3e4f49" stroke-width="2.500" fill="none"/>${a}<path d="M38 41h8M54 41h8" stroke="${T}" stroke-width="2.200" stroke-linecap="round"/>${m('M44 60h12')}`
}
export const bild = (id, g = 48) => `<svg class="gpor" width="${g}" height="${g}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="var(--sf,#28493f)"/><g>${KOPF[id](`<path d="M50 24c13 0 19 9 19 21 0 14-8 25-19 25S31 59 31 45c0-12 6-21 19-21z" fill="${HAUT[id]}"/><path d="M43 62h14v18H43z" fill="${HAUT[id]}"/>`, c => `<path d="M14 102c2-18 16-25 29-26q7 6 14 0c13 1 27 8 29 26z" fill="${c}"/>`, `<g fill="${T}"><circle cx="42.500" cy="46" r="2"/><circle cx="57.500" cy="46" r="2"/></g>`, d => `<path d="${d}" fill="none" stroke="${T}" stroke-width="2" stroke-linecap="round"/>`)}</g></svg>`
const wer = () => S.wer || 'ruth', name = () => LEHRER[wer()].name, w = a => wort(wer(), a)
const sagt = t => `<div class="gsag">${bild(wer())}<p>„${t}“</p></div>`
export const lehrer = () => S.wer && { name: name(), bild: bild(S.wer, 34) }
export const amTisch = () => !!S.wer && S.tisch
// Zeile auf der Startseite
export const zeile = () => { if (!S.wer) return 'Lehrer aussuchen'; const n = Q.dran(S).length, r = Q.rat(S, sum(C.log().hands)); return n ? `${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} dran` : r.k ? KAPITEL[r.k].name : 'Fünf Minuten üben' }
export const einstellung = () => S.wer ? `<button class="row ${S.tisch ? 'on' : ''}" data-do="gtisch" aria-pressed="${S.tisch}"><span>${name()} am Tisch<small>Tipps auf Wunsch, wenn du dran bist</small></span><i class="tg"></i></button>` : ''

// ---------- Bausteine ----------
const btn = (d, t, c = '') => `<button class="btn ${c}" data-do="${d}">${t}</button>`, K = (c, cls = '') => `<div class="gc ${cls}" role="img" aria-label="${cardName(typeof c === 'string' ? c : code(c))}">${cardFace(typeof c === 'string' ? c : code(c))}</div>`
const Ks = (cs, cls = '', hell) => `<div class="gks ${cls}">${cs.map(c => K(c, hell && !hell.includes(c) ? 'matt' : '')).join('')}</div>`, leer = n => '<div class="gc leer"></div>'.repeat(n)
const kopf = (l, r, zu = 'gweg') => `<div class="gkopf"><span>${l}</span><span>${r}</span><button class="gx" data-do="${zu}" aria-label="Schließen"></button></div>`, pt = (n, i) => `<div class="gpt">${Array.from({ length: n }, (_, j) => `<u class="${j < i ? 'on' : ''}"></u>`).join('')}</div>`
const balken = (a, cls = '') => `<div class="gbk ${cls}">${a.map(([t, v, p, c = '', z = v]) => `<div class="${c}"><span>${t}</span><b>${z}</b></div><s class="${c}"><u style="width:${Math.max(0, Math.min(100, p))}%"></u></s>`).join('')}</div>`
const fest = h => h.replace(/(\d) %/g, '$1\u00a0%'), gd = (h, cls = '') => `<div class="pane dark gd ${cls} ${C.L().land ? 'quer wide' : ''}">${fest(h)}</div>`
const foe = (q, p) => q.nm?.[p - 1] || C.namen()[p - 1] || 'Gegner ' + p
// Reihe der Plaetze: n kommen noch nach dir. Der Geber sitzt vor den beiden Blinds
const plaetze = n => `<div class="gpl" role="img" aria-label="${n === 1 ? 'Einer kommt' : n + ' kommen'} noch nach dir">${[5, 4, 3, 2, 1, 0].map(i => `<div class="${i > n ? 'aus' : i === n ? 'du' : ''}"><i>${i === n ? 'Du' : i > n ? 'raus' : ''}</i><small>${['BB', 'SB', 'G'][i] || ''}</small></div>`).join('')}</div>`

export { btn, K, Ks, kopf, pt, balken, gd, zahlen } // auch fuer Skat
// ---------- Bilder der Erklaerseiten ----------
const c5 = s => s.split(' ').map(C0), HAEUF = [['Straight Flush', .03], ['Vierling', .2], ['Full House', 2.6], ['Flush', 3], ['Straße', 4.6], ['Drilling', 4.8], ['Zwei Paare', 23.5], ['Paar', 43.8], ['Hohe Karte', 17.4]]
const topf = (a, b) => `<div class="gtopf"><div style="flex:${a}">${num(a)}<small>im Topf</small></div><div class="a" style="flex:${b}">${num(b)}<small>von dir</small></div></div>`, skala = (p, l, r) => `<div class="gsk"><b style="left:${p}%">${p} %</b><i style="left:${p}%"></i><div style="background:linear-gradient(90deg,var(--c2,#c9705c) ${p}%,var(--c3,#8fb3a4) ${p}%)"></div><span>${l}</span><span>${r}</span></div>`
export const zwei = (a, b) => `<div class="gzw">${[a, b].map(([t, x, c = '']) => `<div class="${c}"><b>${t}</b><span>${x}</span></div>`).join('')}</div>`
const BILD = {
  karten: () => { const h = c5('HA H9'), b = c5('HK H7 C2 S5 H4'), z = five([...h, ...b]); return `${Ks(h, 'gr', z)}${Ks(b, '', z)}<div class="gwort">Flush in Herz: Diese fünf zählen</div>` },
  runden: () => { const b = c5('HK H7 C2 S5 H4'); return `<div class="grun">${[['Vor dem Flop', 0], ['Flop', 3], ['Turn', 4], ['River', 5]].map(([t, n]) => `<span>${t}</span><div class="gks kl">${b.slice(0, n).map(c => K(c)).join('')}${leer(5 - n)}</div>`).join('')}</div>` },
  rang: () => balken(HAEUF.map(([t, p], i) => [t, p, p / 44 * 100, '', i < 2 ? 'fast nie' : `${Math.round(p)} %`]), 'eng'),
  tafel: () => { const r = [...RA].reverse(); return `<div class="gtaf" role="img" aria-label="Tafel aller Starthände, die besten 20 Prozent sind hell">${r.flatMap((a, i) => r.map((b, j) => { const s = i < j, h = [RA.indexOf(i < j ? a : b) * 4, RA.indexOf(i < j ? b : a) * 4 + (s ? 0 : 1)]; return `<i class="${rang(h) >= .8 ? 'on' : ''}">${(i === j ? a + a : s ? a + b : b + a).replace(/[QJT]/g, x => ({ Q: 'D', J: 'B', T: '10' })[x])}</i>` })).join('')}</div><div class="gwort klein">Rechts oben: beide Karten in gleicher Farbe</div>` },
  stark: () => `<div class="gst">${[['HA SA', 85], ['HA SK', 65], ['HA HK', 67], ['S9 S8', 51], ['D7 C2', 35]].map(([h, p]) => `${Ks(c5(h), 'mini')}<s><u style="width:${p}%"></u></s><b>${p} %</b>`).join('')}</div><div class="gwort klein">So oft gewinnt die Hand gegen eine beliebige andere</div>`,
  heben: () => `${plaetze(3)}<div class="gwort klein">G ist der Geber. Small Blind (SB) und Big Blind (BB) zahlen vor jeder Hand einen Pflichteinsatz.</div>${balken([['Big Blind', 20, 33], ['Du erhöhst auf', 60, 100, 'gut']])}`,
  topf: () => `${topf(190, 60)}<div class="gwort gross">60 von 250 sind <em>24 %</em></div>`,
  grenze: () => skala(24, 'zu teuer', 'lohnt sich') + balken([['Nötig', 24, 24, '', '24 %'], ['Deine Chance', 35, 35, 'gut', '35 %']]),
  schaetzen: () => `<div class="gneb">${Ks(c5('HA H9'), 'kl')}${Ks(c5('HK H7 C2'), 'kl')}</div><div class="gwort">Diese neun machen den Flush</div>${Ks(c5('HQ HJ HT H8 H6 H5 H4 H3 H2'), 'neun')}${zwei(['9 × 4 = 36 %', 'zwei Karten kommen noch'], ['9 × 2 = 18 %', 'eine Karte kommt noch'])}`,
  zwei: () => `<div class="gwort gross">Du setzt</div>${zwei(['Schwächere gehen mit', 'Du gewinnst mehr.', 'gut'], ['Bessere steigen aus', 'Du gewinnst trotzdem.', 'gut'])}${zwei(['Nur Bessere gehen mit', 'Du verlierst mehr.', 'rot'], ['Schwächere steigen aus', 'Sie hätten eh verloren.', 'rot'])}`,
  vorn: () => `<div class="gneb">${Ks(c5('HK SK'), 'kl')}${Ks(c5('D9 C5 S2'), 'kl')}</div><div class="gwort klein">Gegen zwei Leute mit beliebigen Karten</div>${balken([['Du gewinnst', 70, 70, 'gut', '70 %'], ['Jemand anders', 30, 30, '', '30 %']])}`,
  hoehe: () => `<div class="gwort">Im Topf liegen 200</div><div class="gho"><i style="flex:25"></i><i class="on" style="flex:25">100 bis 150</i><i style="flex:50"></i><span style="left:0">zu klein</span><span style="right:0">ganzer Topf und mehr</span></div>`,
  platz: () => `<svg viewBox="0 0 320 190" class="gov" role="img" aria-label="Tisch mit sechs Plätzen, der Geber ist als Letzter dran"><rect x="40" y="34" width="240" height="122" rx="56" fill="var(--tb,#21443a)" stroke="var(--tl,#6f9588)" stroke-width="1.5"/>${[[250, 40, 1], [288, 95, 2], [250, 150, 3], [70, 150, 4], [32, 95, 5], [70, 40, 6]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="21" fill="${n === 6 ? 'var(--a,#e9d9a8)' : 'var(--bg,#1d3b33)'}" stroke="var(--tl,#6f9588)" stroke-width="1.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="600" fill="${n === 6 ? 'var(--on,#1c2f29)' : 'currentColor'}">${n}.</text>`).join('')}<circle cx="93" cy="24" r="10" fill="currentColor"/><text x="93" y="28.500" text-anchor="middle" font-size="12" font-weight="700" fill="var(--bg,#1d3b33)">G</text><text x="160" y="90" text-anchor="middle" font-size="15" fill="currentColor">So geht es</text><text x="160" y="110" text-anchor="middle" font-size="15" fill="currentColor">nach dem Flop reihum</text></svg>`,
  anteil: () => balken([[4, 22], [3, 32], [2, 50], [1, 80]].map(([n, p]) => [`${n === 1 ? 'einer kommt' : n + ' kommen'} noch${n === 2 ? ' (Geber)' : ''}`, p, p, n === 2 ? 'gut' : '', p + ' %'])),
  gleich: () => `${plaetze(4)}<div class="gwort"><b class="rot">Raus</b></div>${Ks(c5('HQ S8'), 'mit')}<div class="gwort"><b class="a">Erhöhen</b></div>${plaetze(2)}`,
  zeichen: () => balken([['Schieben', 1, 15, '', 'sagt wenig'], ['Mitgehen', 1, 38, '', 'mittel'], ['Setzen', 1, 60, '', 'eher stark'], ['Erhöhen', 1, 95, 'gut', 'fast immer stark']]),
  sinkt: () => `<div class="gneb">${Ks(c5('CT DT'), 'kl')}${Ks(c5('HK S8 C4'), 'kl')}</div>${balken([['Gegen beliebige Karten', 74, 74, '', '74 %'], ['Nach einer Erhöhung', 24, 24, 'gut', '24 %']])}`,
  bluff: () => `<div class="gge"><span></span><small>Flop</small><small>Turn</small><small>River</small>${[['Stark', ['setzt', 'setzt', 'setzt']], ['Eher Bluff', ['schiebt', 'schiebt', 'setzt viel']]].map(([t, a], i) => `<b>${t}</b>${a.map(x => `<i class="${/setzt/.test(x) ? i ? 'rot' : 'on' : ''}">${x}</i>`).join('')}`).join('')}</div>`,
  bb: () => `<div class="gwort gross">1.000 Chips, Blinds 50/100</div><div class="gbl">${'<i>100</i>'.repeat(10)}</div><div class="gwort">sind nur <em>10 Big Blinds</em></div>`,
  push: () => `<div class="gho drei"><i class="on" style="flex:10">unter 10</i><i style="flex:10">10 bis 20</i><i style="flex:16">über 20</i></div><div class="gho3"><b>All-in oder raus</b><span>vorsichtig</span><span>normal spielen</span></div>`,
  erst: () => `<div class="gwort">Du gehst zuerst All-in</div>${zwei(['Alle steigen aus', 'Du gewinnst die Blinds.', 'gut'], ['Jemand geht mit', 'Die bessere Hand gewinnt.'])}<div class="gwort">Du gehst ein All-in mit</div><div class="gzw eins"><div class="rot"><b>Es wird immer aufgedeckt</b><span>Die bessere Hand gewinnt.</span></div></div>`
}

// ---------- Fragen zeigen ----------
// Was ist bisher passiert? In ganzen Saetzen, ohne die, die nur ausgestiegen sind
export function vorgang(g, foe, num) {
  const t = []; for (let st = 0; st <= g.street; st++) { const H = g.hist[st].filter(e => !['sb', 'bb', 'fold'].includes(e.a)), ort = ['Vor dem Flop', 'Am Flop', 'Am Turn', 'Am River'][st]; if (!H.length) continue
    if (H.every(e => e.a === 'check')) { t.push(`${ort} ${H.length === 1 && H[0].p ? `hat ${foe(H[0].p)} geschoben` : 'haben alle geschoben'}.`); continue }
    let bet = !st; const x = H.map(e => { const n = e.p ? foe(e.p) : 'du', v = e.p ? 0 : 1, s = e.a === 'raise' ? `${n} ${e.allin ? v ? 'gehst All-in mit ' : 'geht All-in mit ' : bet ? v ? 'erhöhst auf ' : 'erhöht auf ' : v ? 'setzt ' : 'setzt '}${num(e.to)}` : e.a === 'check' ? `${n} ${v ? 'schiebst' : 'schiebt'}` : `${n} ${v ? 'gehst mit' : 'geht mit'}`; if (e.a === 'raise') bet = true; return s }); t.push(`${ort}: ${x.join(', ')}.`) }
  return t.join(' ')
}
function vorher(q, g) {
  return vorgang(g, p => foe(q, p), num) || (q.r.a.length ? 'Alle vor dir sind ausgestiegen.' : 'Du bist als Erster dran.')
}
const tischbild = (q, g) => { const d = [...Array(g.n).keys()].filter(p => p && !g.folded[p]); return `<div class="gt"><div class="gn">${d.map(p => `<span class="${p === q.raus ? 'on' : ''}"><b>${foe(q, p)}</b><small>${g.paid[p] ? (g.stacks[p] ? '' : 'All-in ') + num(g.paid[p]) : num(g.stacks[p])}</small></span>`).join('')}</div><div class="gp">Topf ${num(q.pot)}</div><div class="gks">${g.board.map(c => K(c)).join('')}${leer(5 - g.board.length)}</div></div>` }
const zugname = (a, q, g) => a === 'fold' ? ['Raus'] : a === 'call' ? q.cost ? [g.stacks[0] <= q.cost ? 'All-in mit' : 'Mitgehen', num(q.cost)] : ['Schieben'] : q.nur || q.to >= g.stacks[0] + g.paid[0] ? ['All-in', num(g.stacks[0] + g.paid[0])] : [g.bet ? 'Erhöhen' : 'Setzen', (g.bet ? 'auf ' : '') + num(q.to)]
const ARTEN = ['Hohe Karte', 'Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush']
// Antworten als [Wert, Text, klein]
function antworten(q) {
  if (q.t === 'wer') return [[0, 'Du'], [1, foe(q, 1)], [2, 'Geteilt']]
  if (q.t === 'was') return q.o.map((k, i) => [i, ARTEN[k]])
  if (q.t === 'preis') return q.o.map((p, i) => [i, `ab ${p} %`])
  if (q.t === 'lesen') return q.o.map((p, i) => [i, `etwa ${p} %`])
  if (q.t === 'start') return [[0, 'Raus'], [1, 'Erhöhen', 'auf 60']]
  const g = Q.lage(q.r); return Object.keys(q.v).map(a => { const [t, s] = zugname(a, q, g); return [a, t, s] })
}
function frage(q) { // links das Bild, rechts Karten und Frage
  if (q.t === 'wer') return [`<div class="gt"><div class="gn"><span><b>${foe(q, 1)}</b></span></div>${Ks(q.h[1])}<div class="gks brett">${q.b.map(c => K(c)).join('')}</div>${Ks(q.h[0])}<div class="gdu">Du</div></div>`, '<h2>Wer gewinnt den Topf?</h2>']
  if (q.t === 'was') return [`<div class="gt"><div class="gp">In der Mitte</div>${Ks(q.b)}</div>`, `${Ks(q.h, 'gr')}<h2>Was hast du?</h2>`]
  if (q.t === 'preis') return [`<div class="gt">${topf(q.pot, q.cost).replace('von dir', 'Mitgehen')}</div>`, `<p class="dim">${foe(q, 1)} hat gesetzt. Im Topf liegen ${num(q.pot)}, Mitgehen kostet ${num(q.cost)}.</p><h2>Ab welcher Gewinnchance lohnt es sich?</h2>`]
  if (q.t === 'start') return [`<div class="gt flach">${plaetze(q.n)}</div>`, `<p class="dim">${q.n === 1 ? 'Einer kommt' : `${['', '', 'Zwei', 'Drei', 'Vier'][q.n]} kommen`} noch nach dir${q.n < 5 ? ', die anderen sind raus' : ''}. Blinds 10/20.</p>${Ks(q.h, 'gr')}<h2>Was machst du?</h2>`]
  const g = Q.lage(q.r), bb = 2 * q.r.sb; return [tischbild(q, g), `<p class="dim">${vorher(q, g)} Du hast ${num(g.stacks[0])}${q.nur ? ` bei Blinds ${q.r.sb}/${bb}` : ''}.</p>${Ks(g.hole[0], 'gr')}<h2>${q.t === 'lesen' ? 'Wie oft gewinnst du hier noch?' : 'Was machst du?'}</h2>`]
}
const zahlen = (a, b) => `<div class="gz"><div><span>${a[0]}</span><b>${a[1]}</b></div><div><span>${b[0]}</span><b>${b[1]}</b></div></div>`
function loesung(q) { // [Bild, Zahlen, Satz, geschaetzt?]
  if (q.t === 'wer') { const v = q.h.map(h => rate([...q.b, ...h])), sieg = q.a === 1 ? 1 : 0, z = five([...q.b, ...q.h[sieg]]), n = v.map(say), a = n[sieg], b = n[1 - sieg]
    return [`<div class="gneb">${Ks(q.h[sieg], '', z)}${Ks(q.b, 'kl', z)}</div>`, balken([[sieg ? foe(q, 1) : 'Du', 1, 0, 'nur gut', a], [sieg ? 'Du' : foe(q, 1), 1, 0, 'nur', b]]), q.a === 2 ? satz(wer(), 'geteilt') : kind(v[0]) === kind(v[1]) ? satz(wer(), 'gleichart', a === b ? { a: a + ' mit höherer Beikarte', b } : { a, b }) : satz(wer(), 'wer', { a, b })] }
  if (q.t === 'was') { const a = [...q.b, ...q.h], z = five(a); return [`<div class="gneb">${Ks(q.h, '', z)}${Ks(q.b, 'kl', z)}</div>`, '', satz(wer(), 'was', { a: say(rate(a)) })] }
  if (q.t === 'preis') return ['', `${topf(q.pot, q.cost)}<div class="gwort gross">${num(q.cost)} von ${num(q.pot + q.cost)} sind <em>${q.o[q.a]} %</em></div>`, satz(wer(), 'preis', { c: q.cost, t: q.pot, n: q.o[q.a] })]
  if (q.t === 'start') { const g = Math.round(100 * Q.OFFEN[q.n]), x = { q: q.q, g, nach: q.n === 1 ? 'einer' : ['', '', 'zwei', 'drei', 'vier'][q.n] }; return [`<div class="gneb">${Ks(q.h)}${plaetze(q.n)}</div>`, `<div class="grg"><b style="--x:${q.q}%">deine Hand</b><i style="left:${q.q}%"></i><div style="background:linear-gradient(90deg,var(--rim,#587d70) ${100 - g}%,var(--a,#e9d9a8) ${100 - g}%)"></div><span>schwache Hände</span><span>die besten ${g} %</span></div>`, satz(wer(), q.a ? 'hebe' : 'weg', x), 1] }
  const g = Q.lage(q.r), oben = `<div class="gneb">${Ks(g.hole[0])}${g.board.length ? Ks(g.board, 'kl') : ''}</div>`, n = Q.noetig(q.cost, q.pot), x = { e: q.eq, r: q.roh, n, up: q.up, wer: q.raus ? foe(q, q.raus) : 'Jemand', bb: Math.round((g.stacks[0] + g.paid[0]) / g.bb), cost: q.cost, b: g.bb }
  if (q.t === 'lesen') return [oben, balken([['Gegen beliebige Karten', 1, q.roh, '', q.roh + ' %'], [`Nach dem Einsatz von ${x.wer}`, 1, q.eq, 'gut', q.eq + ' %']]), satz(wer(), 'lesen', x), 1]
  const m = Math.max(...Object.values(q.v).map(Math.abs), 1), z = Object.entries(q.v).sort((a, b) => b[1] - a[1]).map(([a, v]) => { const [t, s] = zugname(a, q, g); return [t === 'Raus' ? 'Aussteigen' : `${t} ${s || ''}`, v, Math.abs(v) / m * 100, a === q.a ? 'gut' : v < 0 ? 'rot' : '', v > 0 ? '+' + num(v) : v < 0 ? '−' + num(-v) : '0'] })
  return [oben, `<div><div class="lab">So viele Chips bringt jeder Zug im Schnitt</div>${balken(z)}</div>${q.cost && q.a !== 'raise' ? zahlen(['Nötig', n + ' %'], ['Deine Chance', q.eq + ' %']) : ''}`, satz(wer(), grund(q), x), 1]
}
const nenn = q => { const a = antworten(q).find(a => a[0] === q.a); return `${a[1]}${a[2] ? ' ' + a[2] : ''}` }

// ---------- Ansichten ----------
export const SHEETS = {
  gwahl: () => gd(`<h2>Wer soll dir helfen?</h2><div class="gle">${IDS.map(i => `<button data-gl="${i}" class="${wer() === i ? 'on' : ''}" aria-pressed="${wer() === i}">${bild(i, 68)}<span><b>${LEHRER[i].name}</b><small>${LEHRER[i].text}</small></span></button>`).join('')}</div><div class="gpr"><small>So klingt ${name()}:</small><p>„${LEHRER[wer()].probe}“</p></div><div class="gfu">${btn('glos', `Mit ${name()} lernen`, 'm')}${btn('close', 'Zurück')}</div>`),
  gweg() {
    const u = sum(C.log().hands), r = Q.rat(S, u), neu = !Object.keys(S.kap).length, l = r.art ? w(RAT[r.art]) : !r.k ? w(FERTIG) : neu ? w(LOS) : w(NAECHSTES)
    return gd(`<div class="gtit"><h2>Dein Weg</h2><button class="gwe" data-do="gwahl" aria-label="${name()}, Lehrer wechseln">${bild(wer(), 46)}</button></div><div class="gweg">${KAPITEL.slice(1).map((k, i) => { const n = i + 1, z = S.kap[n], ok = Q.geschafft(S, n); return `<button data-gk="${n}" class="${ok ? 'ok' : ''} ${r.k === n ? 'jetzt' : ''}"><i>${ok ? '✓' : n}</i><span><b>${k.name}</b><small>${r.k === n && r.art ? 'Für dich gerade am wichtigsten' : k.kurz}</small></span><em>${z?.best ? `${z.best}/10` : ''}</em></button>` }).join('')}</div>${sagt(l)}<div class="gfu">${btn(r.k ? 'gkap' : 'gmix', r.k ? `${neu ? 'Los mit' : 'Weiter mit'} Kapitel ${r.k}` : 'Fünf Minuten üben', 'm')}<div class="two">${btn('gwunsch', 'Gezielt üben')}${btn('gstand', 'Dein Stand')}</div>${btn('close', C.view() === 'poker' ? 'Zum Tisch' : 'Startseite')}</div>`)
  },
  glekt() {
    const k = KAPITEL[ui.k], [t, b, x, l] = k.seiten[ui.s], auf = ui.s === k.seiten.length - 1
    return gd(`${kopf(k.name, '')}${pt(k.seiten.length, ui.s + 1)}<div class="gli"><h2>${t}</h2><p class="gtx">${x}</p></div><div class="gre">${BILD[b]()}</div>${sagt(w(l))}<div class="gfu ${auf ? '' : 'neben'}">${auf ? '' : btn('gpruef', 'Prüfung')}${btn('gweiter', auf ? 'Zur Prüfung' : 'Weiter', 'm')}</div>`, 'lekt')
  },
  gfrage() {
    const R = S.runde; if (!R) return SHEETS.gweg(); const q = R.q[R.i], n = R.k ? `Prüfung: ${KAPITEL[R.k].name}` : 'Fünf Minuten üben', auf = R.i === R.q.length - 1, von = q.id && Number.isFinite(q.d) ? `<p class="gvon">Aus deiner Hand vom ${new Date(q.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}</p>` : ''
    const oben = `${kopf(n, `${R.i + 1} von ${R.q.length}`)}<div class="gpt">${R.q.map((_, i) => `<u class="${i < R.ok.length ? R.ok[i] ? 'on' : 'rot' : i === R.i ? 'da' : ''}"></u>`).join('')}</div>`
    if (R.w === null) { const [l, r] = frage(q), a = antworten(q); return gd(`${oben}<div class="gli">${von}${l}</div><div class="gre">${r}</div><div class="gan" style="grid-template-columns:repeat(${a.length},1fr)">${a.map(([v, t, s]) => `<button class="btn n" data-ga="${v}">${t}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`, 'frage') }
    const ok = R.w === q.a, [b, z, s, ca] = loesung(q)
    return gd(`${oben}<h2 class="gerg" role="status"><span class="${ok ? 'a' : 'rot'}">${ok ? 'Richtig:' : ['zug', 'start'].includes(q.t) ? 'Besser:' : 'Richtig wäre:'}</span> ${nenn(q)}</h2><div class="gli">${b}${z}</div><div class="gre">${sagt((ok ? '' : w(FALSCH) + ' ') + s)}${ca ? '<div class="note">Geschätzt von unserem Bot. Er ist stark, aber nicht unfehlbar.</div>' : ''}</div><div class="gfu">${btn('gnext', auf ? 'Zum Ergebnis' : 'Nächste Frage', 'm')}</div>`, 'loes')
  },
  gwunsch: () => gd(`<h2>Gezielt üben</h2><div class="kiw">${Object.entries(Q.THEMA).map(([t, k]) => `<button class="btn" data-gw="${t}">${KAPITEL[k].name}</button>`).join('')}</div>${KI.wunsch('poker')}${btn('gweg', 'Zurück', 'm')}`),
  gende() {
    const e = ui.ende; if (!e) return SHEETS.gweg(); const ok = e.k && e.r >= Q.GESCHAFFT, f = e.n - e.r, r = Q.rat(S, sum(C.log().hands)), t = !e.k ? 'mix' : ok ? 'gut' : e.r >= 6 ? 'fast' : 'schwach'
    return gd(`<h2>${!e.k ? 'Fertig geübt' : ok ? `${KAPITEL[e.k].name} geschafft` : 'Noch nicht geschafft'}</h2><div class="gerb"><b>${e.r}</b><span>von ${e.n} richtig</span></div><div class="gpt">${e.ok.map(x => `<u class="${x ? 'on' : 'rot'}"></u>`).join('')}</div>${e.k && !ok ? `<p>Zum Bestehen brauchst du ${Q.GESCHAFFT}.</p>` : ''}${f ? `<p class="dim">${f === 1 ? 'Die falsche Frage kommt' : `Die ${f} falschen Fragen kommen`} morgen wieder.</p>` : ''}${sagt(w(ENDE[t]))}${KI.pruefEnde('poker', e.R)}<div class="gfu">${!e.k ? btn('gweg', 'Dein Weg', 'm') : ok ? r.k ? btn('gkap', `Weiter mit Kapitel ${r.k}`, 'm') : btn('gweg', 'Dein Weg', 'm') : btn('gles', 'Erklärung lesen', 'm')}${e.k && !ok ? btn('gpruef', 'Neue Prüfung') : ''}${e.k ? btn('gweg', 'Dein Weg') : btn('close', C.view() === 'poker' ? 'Zum Tisch' : 'Startseite')}</div>`)
  },
  gstand() {
    const q = [1, 2, 3, 4, 5, 6, 7].map(k => [k, Q.quote(S, k)]), da = q.filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]), n = Q.dran(S).length, sp = S.wdh.length - n, g = [1, 2, 3, 4, 5, 6, 7].filter(k => Q.geschafft(S, k)).length
    return gd(`${kopf(g ? `${g} von 7 Kapiteln geschafft` : 'Noch kein Kapitel geschafft', '')}<h2>Dein Stand</h2>${balken(q.map(([k, p]) => [KAPITEL[k].name, 1, p ?? 0, p >= 80 ? 'gut' : '', p === null ? '–' : p + ' %']), 'eng')}<div class="note">Richtig in deinen letzten 20 Fragen je Kapitel</div><div class="gzl"><div><b>${n ? `${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} wieder dran` : 'Nichts zu wiederholen'}</b><small>${n ? 'Die hattest du neulich falsch.' : sp ? `${sp} ${sp === 1 ? 'kommt' : 'kommen'} in den nächsten Tagen wieder.` : 'Falsche Fragen kommen nach 1, 3 und 7 Tagen wieder.'}</small></div><div><b>${eigen.length ? `${eigen.length} ${eigen.length === 1 ? 'Frage' : 'Fragen'} aus deinen Händen` : 'Keine Fragen aus deinen Händen'}</b><small>${eigen.length ? 'Stellen, die dich Chips gekostet haben.' : 'Nach deinen nächsten Turnieren findet sich hier vielleicht etwas.'}</small></div></div>${sagt(da.length ? w(STAND.da)(KAPITEL[da[0][0]].name, KAPITEL[da.at(-1)[0]].name) : w(STAND.neu))}<div class="gfu">${btn('gmix', S.runde && !S.runde.k ? 'Weiter üben' : 'Fünf Minuten üben', 'm')}</div>`)
  },
  ghilfe() {
    const h = C.hilfe(); if (!h) return ''; const x = ui.tipp
    if (h.fragen) return `<div class="pane dark"><h2>${name()} fragen?</h2><div>Mit Hilfe zählt dieses Turnier nicht für deine Wertung. Alles andere läuft normal weiter.</div><div class="two">${btn('close', 'Abbrechen')}${btn('ghja', 'Hilfe holen', 'm')}</div></div>`
    if (!x) return ''
    const st = x.start, z = st ? zahlen(['Besser als … aller Hände', `${st.q} %`], ['Hier lohnen sich die besten', `${st.g} %`]) : x.cost && !x.push ? zahlen(['Nötig', Q.noetig(x.cost, x.pot) + ' %'], ['Deine Chance', `etwa ${x.eq} %`]) : zahlen(['Im Topf', C.geld(x.pot)], ['Deine Chance', `etwa ${x.eq} %`])
    return `<div class="pane dark"><div class="gsag">${bild(wer(), 52)}<div><b>${name()}</b><p>„${x.n < 3 ? x.frage : RATEN[IDS.indexOf(wer())](x.zug)}“</p></div></div>${x.n > 1 ? z : ''}${pt(3, x.n)}<div class="${x.n < 3 ? 'two' : 'gfu'}">${x.n < 3 ? btn('ghmehr', x.n < 2 ? 'Zahlen zeigen' : 'Zug zeigen') : ''}${btn('close', 'Weiterspielen', 'm')}</div></div>`
  }
}
// Unter der Handanalyse: die teuerste Stelle in den Worten des Lehrers
export function zurHand(h, schwach) { if (!S.wer || !h.v?.length || h.m) return ''; const d = h.v.reduce((a, b) => b.loss > a.loss ? b : a), k = Q.art(d); return d.loss < .05 ? sagt(w(HAND.gut)) : schwach && d.loss >= .12 ? `${sagt(w(RAT[k]))}<button class="row" data-gk="${Q.PASST[k]}"><span>Üben: ${KAPITEL[Q.PASST[k]].name}<small>Kapitel ${Q.PASST[k]} bei ${name()}</small></span><i class="pfeil"></i></button>` : '' }

// ---------- Ablauf ----------
// Fragen aus eigenen Haenden suchen, immer eine auf einmal, damit nichts ruckelt
function sammeln() {
  clearTimeout(sammeln.k); if (eigen.length >= 8 || !['gweg', 'gstand', 'gfrage', 'glekt', 'gwahl'].includes(C.offen())) return
  const x = Q.stellen(C.log().hands, S.fort).find(x => !probiert.has(x.id)); if (!x) return; probiert.add(x.id)
  try { const q = Q.eigene(x); if (q) { eigen.push(q); if (C.offen() === 'gstand') C.draw() } } catch (e) { console.error(e) } sammeln.k = setTimeout(sammeln, 120)
}
const auf = k => { C.sheet(k); clearTimeout(sammeln.k); sammeln.k = setTimeout(sammeln, 500) }, hoch = () => { const e = document.querySelector('#sheet'); if (e) e.scrollTop = 0 }
const pruef = k => laden(() => { if (S.runde?.k !== k || ui.neu) Q.pruefung(S, k, F); ui.neu = false; save(); auf('gfrage'); hoch() })
const lies = k => { ui.k = k; ui.s = 0; Q.kap(S, k).gelesen = true; save(); auf('glekt') }
export const uebe = x => laden(() => { Q.auswahl(S, F, x); save(); auf('gfrage'); hoch() })
const kapitel = k => { ui.k = k; if (S.runde?.k === k || (wer() === 'kolja' && !Q.kap(S, k).gelesen)) return pruef(k); lies(k) }
export const DO = {
  guide: () => auf(S.wer ? 'gweg' : 'gwahl'), gwahl: () => auf('gwahl'), glos: () => { S.wer ??= 'ruth'; save(); auf('gweg') }, gweg: () => auf('gweg'), gstand: () => auf('gstand'),
  gkap: () => kapitel(Q.rat(S, sum(C.log().hands)).k || 1), gles: () => lies(ui.ende?.k || ui.k), gpruef: () => { if (C.offen() === 'gende') { ui.k = ui.ende.k; ui.neu = true } pruef(ui.k) },
  gweiter: () => { if (ui.s + 1 >= KAPITEL[ui.k].seiten.length) return pruef(ui.k); ui.s++; hoch() },
  gnext: () => { const R = S.runde; if (!Q.weiter(S)) { ui.ende = { k: R.k, r: R.ok.reduce((a, b) => a + b, 0), n: R.q.length, ok: R.ok }; S.runde = null; auf('gende'); ui.ende.R = R } save(); hoch() },
  gwunsch: () => auf('gwunsch'),
  gmix: () => laden(() => { if (!S.runde || S.runde.k) { Q.mischung(S, F, eigen); eigen = eigen.filter(q => !S.runde.q.includes(q)) } save(); auf('gfrage'); hoch() }),
  gtisch: () => { S.tisch = !S.tisch; save() },
  ghilfe: () => { ui.tipp = null; const h = C.hilfe(); if (!h) return; if (!h.fragen) tippen(h); C.sheet('ghilfe') }, ghja: () => { C.mitHilfe(); tippen(C.hilfe()) }, ghmehr: () => { ui.tipp.n = Math.min(3, ui.tipp.n + 1); C.gemerkt(ui.tipp) }
}
// Drei Stufen je Entscheidung: Frage, Zahlen, Zug. Wer dieselbe Stelle noch einmal oeffnet, sieht, was er schon weiss
function tippen(h) { const x = h.alt || h.rechne(); if (!h.alt) { x.n = 1; x.frage = tipp(wer(), x.push ? 'push' : x.start ? 'start' : x.cost ? 'preis' : 'frei', { c: C.geld(x.cost), t: C.geld(x.pot), wer: x.wer, nach: x.start?.nach }); C.gemerkt(x) } ui.tipp = x }
export function click(d) {
  if (d.gl) { S.wer = d.gl; save(); return true }
  if (d.gk) { kapitel(+d.gk); return true }
  if (d.gw) { uebe({ thema: d.gw }); return true }
  if (d.ga !== undefined) { const R = S.runde, q = R?.q[R.i]; if (!R || R.w !== null) return true; Q.antwort(S, q.t === 'zug' ? d.ga : +d.ga); save(); hoch(); return true }
}
