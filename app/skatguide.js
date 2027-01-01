// Skat lernen: Lernweg, Erklaerseiten, Pruefungen, Stand und der Tipp am Tisch. Logik in skat/lernen.js, Texte in skat/lehrer.js, Bausteine aus guide.js
import * as Q from './skat/lernen.js'
import { KAPITEL, FALSCH, LOS, NAECHSTES, FERTIG, ENDE, RAT, STAND, FRAG, FERTIGSPIEL } from './skat/lehrer.js'
import { bild, btn, K, Ks, kopf, pt, balken, gd, zwei, zahlen } from './guide.js'
import { BASE, points, isTrump, matadors, winner, sortHand, legal, beats } from './engine.js'
import { memory, areaOf } from './rules-bot.js'
import { SYM, SUITNAME, label } from './art.js'
import * as KI from './ki/ui.js'

const KEY = 'stammtisch.skatguide', LEHRER = 'Ruth', WER = 'ruth'
let S = Q.sauber(null), C, ui = { k: 1, s: 0 }, F = null
export const state = () => S
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { /* dann ohne */ } }
export function init(ctx) { C = ctx; try { S = Q.sauber(JSON.parse(localStorage.getItem(KEY))) } catch (e) { S = Q.sauber(null) } }
const laden = async f => { try { F ??= (await import('./skat/fragen.js')).FRAGEN; f() } catch (e) { console.error(e) } C.draw() }
const innen = t => t.replace(/„/g, '‚').replace(/“/g, '‘'), sagt = t => `<div class="gsag">${bild(WER)}<p>„${innen(t)}“</p></div>`, eigen = () => Q.eigene(C.log(), S.fort), rat = () => Q.rat(S, C.teuer())
export const zeile = () => { const n = Q.dran(S).length, r = rat(); return n ? `${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} dran` : r.k ? KAPITEL[r.k].name : 'Fünf Minuten üben' }

// ---------- Bausteine ----------
const k5 = s => s.split(' '), kt = c => `<i class="t${c[0]}">${SYM[c[0]]}${label(c)}</i>`, spiel = k => SUITNAME[k] + ('CSHD'.includes(k) ? ' ' + SYM[k] : ''), hand = (h, k) => sortHand(h, k), wer = (q, p) => p ? q.nm?.[p - 1] || C.namen()[p - 1] || 'Gegner ' + p : 'du', Wer = (q, p) => p ? wer(q, p) : 'Du'
const reihe = (cs, k, hell) => `<div class="sha ${cs.length > 7 && !C.stelle() ? 'v' : ''}" style="--n:${Math.ceil(cs.length / 2)}">${hand(cs, k).map(c => K(c, hell && !hell.includes(c) ? 'matt' : '')).join('')}</div>`
const stichbild = (q, t, sieg) => `<div class="sst">${t.map(([p, c]) => `<div class="${p === sieg ? 'on' : ''}">${K(c)}<b>${Wer(q, p)}</b></div>`).join('')}</div>`
const verlauf = (q, t, k) => { const o = []; for (let i = 0; i + 3 <= t.length; i += 3) { const s = t.slice(i, i + 3), w = winner(s, k); o.push(`<div><small>${i / 3 + 1}.</small>${s.map(([p, c]) => `<span class="${p === w ? 'on' : ''}">${kt(c)}</span>`).join('')}<small>${w ? 'an ' + wer(q, w) : 'an dich'}</small></div>`) } return o.length ? `<div class="sve">${o.join('')}</div>` : '' }
const BILD = {
  werte: () => `<div class="swe">${k5('HA HT HK HQ HJ H9 H8 H7').map((c, i) => `<div>${K(c)}<b>${[11, 10, 4, 3, 2, 0, 0, 0][i]}</b></div>`).join('')}</div><div class="gwort klein">Augen je Karte, in jeder Farbe gleich</div>`,
  trumpf: () => `${Ks(k5('CJ SJ HJ DJ'), 'mit')}<div class="sha">${k5('HA HT HK HQ H9 H8 H7').map(c => K(c)).join('')}</div><div class="gwort klein">Die Trümpfe, wenn Herz gespielt wird, von stark nach schwach</div>`,
  bedienen: () => `${stichbild({}, [[1, 'SA'], [2, 'S7'], [0, 'HJ']], 0)}<div class="gwort">Pik liegt. Du hast keins und stichst mit dem Buben.</div>`,
  grund: () => `<div class="sgr">${['D', 'H', 'S', 'C', 'G'].map(k => `<div class="t${k}"><b>${BASE[k]}</b><span>${spiel(k)}</span></div>`).join('')}<div><b>23</b><span>Null</span></div></div>`,
  spitzen: () => `<div class="sha">${k5('CJ SJ HA HT H9 H7').map(c => K(c)).join('')}</div>${zwei(['Mit 2', 'Kreuz- und Pik-Bube sind da, der Herz-Bube fehlt.'], ['Spiel 3', 'Zwei Spitzen und eins fürs Spielen.'])}<div class="gwort gross">3 × 10 (Herz) sind <em>30</em></div>`,
  lohnt: () => balken(C.TRUMPF.map(([n, p]) => [`${n} Trümpfe`, 1, p, p >= 67 ? 'gut' : '', p + ' %'])),
  leer: () => `${Ks(k5('D8 C9'), 'mit')}<div class="gwort">Karo und Kreuz hast du sonst nicht</div>${zwei(['Vorher', 'Du musst Karo und Kreuz bedienen.'], ['Nachher', 'Du kannst beide Farben stechen.', 'gut'])}`,
  zehn: () => `${Ks(k5('CT CQ'), 'mit')}${zwei(['Auf der Hand', 'Das Kreuz-Ass holt sie sich.', 'rot'], ['Gedrückt', '13 Augen gehören dir schon.', 'gut'])}`,
  behalten: () => `<div class="gwort">Behalten</div>${Ks(k5('CJ HJ SA ST DA'), 'kl')}<div class="gwort">Drücken</div>${Ks(k5('DQ C8'), 'kl')}<div class="gwort klein">Du spielst Pik</div>`,
  ziehen: () => balken([['Zusammen', 11, 100], ['Du hast', 7, 64, 'gut'], ['Die anderen', 4, 36], ['Nach einer Runde', 1, 18, '', 'nur noch etwa 2']]),
  reicht: () => `<div class="stz"><div style="flex:61"><b>61</b>reichen dir</div><div style="flex:59"><b>59</b>darfst du abgeben</div></div>`,
  platz: () => `${stichbild({}, [[1, 'DK'], [2, 'D9'], [0, 'DT']], 0)}<div class="gwort">Du bist Letzter, die Zehn ist sicher</div>`,
  schmieren: () => `${stichbild({}, [[1, 'SA'], [2, 'S8'], [0, 'ST']], 1)}<div class="gwort">${C.namen()[0]} ist dein Partner: Leg die Zehn dazu, das sind 21 Augen</div>`,
  sparen: () => `${stichbild({}, [[1, 'S9'], [2, 'SA'], [0, 'S7']], 2)}<div class="gwort">${C.namen()[1]} spielt allein: Gib nur die Sieben</div>`,
  team: () => `<div class="stz"><div style="flex:60"><b>60</b>reichen euch beiden</div><div style="flex:60"><b>60</b>sind für einen zu wenig</div></div>`,
  null: () => `<div class="swe">${k5('H7 H8 H9 HT HJ HQ HK HA').map(c => `<div>${K(c)}</div>`).join('')}</div><div class="gwort klein">Reihenfolge beim Null, von tief nach hoch</div>`,
  nullspiel: () => `${stichbild({}, [[1, 'CJ'], [2, 'CK'], [0, 'CQ']], 2)}<div class="gwort">Unter dem König bleiben und dabei die Dame loswerden</div>`,
  grand: () => `${Ks(k5('CJ SJ HA HT CA DA'), 'kl')}<div class="gwort">Mit 2, Spiel 3: 3 × 24 sind <em>72</em></div>`,
  elf: () => `<div class="gwort gross">11 − 6 deine − 3 gefallene = <em>2</em></div>${balken([['Deine', 6, 55, 'gut'], ['Schon gefallen', 3, 27], ['Noch draußen', 2, 18]])}`,
  zehner: () => `${Ks(k5('HA HT CK'), 'mit')}<div class="gwort gross">11 + 10 + 4 sind <em>25</em></div>`,
  fehl: () => `${stichbild({}, [[0, 'DA'], [1, 'D9'], [2, 'C7']], 0)}<div class="gwort">${C.namen()[1]} hat kein Karo mehr</div>`
}

// ---------- Fragen zeigen ----------
const kopfzeile = (q, r) => `${r.d ? wer(q, r.d) + ' spielt' : 'Du spielst'} ${spiel(r.k)}${r.x ? ' Hand' : ''}`
function antworten(q) {
  if (q.t === 'stich') return q.c.map(([p]) => [p, Wer(q, p)]); if (q.t === 'reizen') return [[0, 'Passen'], [1, '18 sagen']]
  if (q.t === 'drueck') return q.o.map((p, i) => [i, `<span class="gks">${p.map(c => K(c)).join('')}</span>`]); if (q.t === 'karte') return q.o.map((c, i) => [i, K(c)])
  return q.o.map((x, i) => [i, x])
}
const nenn = q => q.t === 'karte' ? Q.kname(q.o[q.a]) : q.t === 'drueck' ? q.o[q.a].map(Q.kname).join(' und ') : q.t === 'stich' ? Wer(q, q.a) : q.t === 'reizen' ? ['Passen', '18 sagen'][q.a] : q.t === 'zahl' ? `${q.o[q.a]} ${q.o[q.a] === 1 ? 'Trumpf' : 'Trümpfe'}` : `${q.o[q.a]}${q.t === 'wert' ? '' : ' Augen'}`
function frage(q) { // Bild, dann Karten und Frage
  if (q.t === 'stich') return [`<div class="gt"><div class="gp">${spiel(q.s)} wird gespielt</div>${stichbild(q, q.c)}</div>`, `<p class="dim">${Wer(q, q.c[0][0])} ${q.c[0][0] ? 'kommt' : 'kommst'} raus.</p><h2>Wer bekommt den Stich?</h2>`]
  if (q.t === 'augen') return [`<div class="gt">${Ks(q.c.map(x => x[1]), 'mit')}</div>`, '<h2>Wie viele Augen liegen hier?</h2>']
  if (q.t === 'wert') return [`<div class="gt flach">${reihe(q.h, q.s)}</div>`, `<h2>Was ist ${spiel(q.s)} mit diesem Blatt wert?</h2>`]
  if (q.t === 'reizen') return [`<div class="gt flach">${reihe(q.h, 'CSHD'.includes(q.g) ? q.g : null)}</div>`, '<p class="dim">Die zwei Karten im Skat kennst du noch nicht.</p><h2>Reizt du?</h2>']
  if (q.t === 'drueck') return [`<div class="gt flach">${reihe(q.h, q.g)}</div>`, `<p class="dim">Du spielst ${spiel(q.g)}.</p><h2>Welche zwei Karten drückst du?</h2>`]
  if (q.t === 'zahl' || q.t === 'stand') return [`<div class="gt flach"><div class="gp">${q.t === 'zahl' ? `Du spielst ${spiel(q.s)} aus der Hand` : `${Wer(q, q.d)} ${q.d ? 'spielt' : 'spielst'} ${spiel(q.s)}`}</div>${verlauf(q, q.c, q.s)}</div>`, `${q.h ? `<p class="dim">Deine Karten jetzt:</p>${reihe(q.h, q.s)}` : ''}<h2>${q.t === 'zahl' ? 'Wie viele Trümpfe fehlen noch?' : `Wie viele Augen ${q.d ? `hat ${wer(q, q.d)}` : 'hast du'} in diesen Stichen?`}</h2>`]
  const v = Q.lage(q.r); return [`<div class="gt flach"><div class="gp">${kopfzeile(q, q.r)}</div>${verlauf(q, q.r.t, q.r.k)}${v.trick.length ? stichbild(q, v.trick) : '<p class="dim">Du kommst raus.</p>'}</div>`, `${reihe(q.r.h, q.r.k)}<h2>Was spielst du?</h2>`]
}
const quote = (q, namen, was = 'So oft geht das Spiel für dich gut aus') => `<div><div class="lab">${was}</div>${balken(q.w.map((p, i) => [namen[i], 1, p, i === q.a ? 'gut' : '', p + ' %']).sort((a, b) => b[2] - a[2]))}</div>`
function loesung(q) { // Bild, Zahlen, Satz, geschaetzt?
  const e = points, aug = cs => cs.map(c => e([c])).join(' + ')
  if (q.t === 'stich') { const w = q.c.find(x => x[0] === q.a)[1], T = c => isTrump(c, q.s), n = q.c.filter(x => T(x[1])).length, l = q.c[0][1]; return [stichbild(q, q.c, q.a), '', T(w) ? n > 1 ? `${Q.kname(w)} ist der höchste Trumpf im Stich.` : `${Q.kname(w)} ist der einzige Trumpf und sticht alles andere.` : q.c.some(([, c]) => c !== l && c[0] !== l[0]) ? `${SUITNAME[l[0]]} liegt, und ${Q.kname(w)} ist die höchste Karte davon. Andere Farben zählen nicht.` : `${Q.kname(w)} ist die höchste Karte der Farbe.`] }
  if (q.t === 'augen') { const cs = q.c.map(x => x[1]); return [Ks(cs, 'mit'), `<div class="gwort gross">${aug(cs)} = <em>${q.o[q.a]}</em></div>`, 'Ass 11, Zehn 10, König 4, Dame 3, Bube 2. Alles darunter zählt nichts.'] }
  if (q.t === 'wert') { const m = matadors(q.h, q.s); return [reihe(q.h, q.s), `<div class="gwort gross">${m.mit ? 'Mit' : 'Ohne'} ${m.n}, Spiel ${m.n + 1}, mal ${BASE[q.s]} = <em>${q.o[q.a]}</em></div>`, m.mit ? `Du hast ${m.n === 1 ? 'den Kreuz-Buben, aber nicht den Pik-Buben' : `die ${m.n} höchsten Trümpfe`}. Eins kommt fürs Spielen dazu.` : `Dir ${m.n === 1 ? 'fehlt der Kreuz-Bube' : `fehlen die ${m.n} höchsten Trümpfe`}. Eins kommt fürs Spielen dazu.`] }
  if (q.t === 'reizen') { const n = q.h.filter(c => isTrump(c, q.g)).length, a = q.h.filter(c => c[1] === 'A' && !isTrump(c, q.g)).length; return [reihe(q.h, 'CSHD'.includes(q.g) ? q.g : null), balken([[`${spiel(q.g)}, mit einem Skat im Schnitt`, 1, q.w, q.a ? 'gut' : '', q.w + ' %'], ['Nötig', 1, 67, '', 'etwa 67 %']]), `${'NO'.includes(q.g) ? `Das trägt ${spiel(q.g)}.` : `Für ${SUITNAME[q.g]} hast du ${n} ${n === 1 ? 'Trumpf' : 'Trümpfe'} und ${a ? `${a} ${a === 1 ? 'Ass' : 'Asse'} daneben` : 'kein Ass daneben'}.`} ${q.a ? 'Das reicht, um mitzureizen.' : 'Das ist zu wenig, denn verlieren kostet doppelt.'}`, 1] }
  if (q.t === 'drueck') return [`<div class="gneb"><span class="gks mit">${q.o[q.a].map(c => K(c)).join('')}</span></div>`, quote(q, q.o.map(p => p.map(c => SYM[c[0]] + label(c)).join(' ')), 'So oft gewinnst du danach'), Q.warumDrueck(q.h, q.g, q.o[q.a]), 1]
  if (q.t === 'zahl') { const eig = q.h.filter(c => isTrump(c, q.s)).length, weg = 11 - eig - q.o[q.a]; return [verlauf(q, q.c, q.s), `<div class="gwort gross">11 − ${weg} − ${eig} = <em>${q.o[q.a]}</em></div>`, `${weg} ${weg === 1 ? 'Trumpf ist' : 'Trümpfe sind'} gefallen, ${eig} ${eig === 1 ? 'hast' : 'hast'} du noch. Was fehlt, haben die anderen, oder es liegt im Skat.`] }
  if (q.t === 'stand') { const s = []; for (let i = 0; i < q.c.length; i += 3) { const t = q.c.slice(i, i + 3); if (winner(t, q.s) === q.d) s.push(e(t.map(x => x[1]))) } return [verlauf(q, q.c, q.s), `<div class="gwort gross">${s.length > 1 ? s.join(' + ') + ' = ' : ''}<em>${q.o[q.a]}</em></div>`, `Nur ${q.d ? `die Stiche von ${wer(q, q.d)}` : 'deine Stiche'} zählen, die anderen kannst du weglassen.`] }
  const v = Q.lage(q.r), b = q.o[q.a]; return [`<div class="gneb">${v.trick.length ? stichbild(q, [...v.trick, [0, b]], winner([...v.trick, [0, b]], q.r.k)) : K(b, 'gross')}</div>`, q.w ? quote(q, q.o.map(Q.kname)) : '', Q.warum(v, b, q.o.find((c, i) => i !== q.a)), 1]
}

const WUNSCH = [['Thema', [['Reizen', { thema: 'reizen' }], ['Drücken', { thema: 'druecken' }], ['Ausspielen', { thema: 'ausspielen' }], ['Karte zulegen', { thema: 'legen' }], ['Mitzählen', { thema: 'zaehlen' }]]], ['Spiel', [['Allein', { seite: 'allein', spiel: 'farbe' }], ['Gegen das Alleinspiel', { seite: 'gegenspiel', spiel: 'farbe' }], ['Grand', { spiel: 'grand' }], ['Null allein', { spiel: 'null', seite: 'allein' }], ['Gegen Null', { spiel: 'null', seite: 'gegenspiel' }]]]]
// ---------- Ansichten ----------
const DAUER = 'Fünf Minuten üben', zurueck = () => btn('close', C.view() === 'table' ? 'Zum Tisch' : 'Startseite')
// Das Fenster liegt ueber der Hand, darum steht sie noch einmal darin
const tischhand = () => { const s = C.stelle(); if (!s) return ''; const { g } = s, k = g.contract?.k, h = g.hands[0], r = reihe(h, k && k !== 'R' ? k : best(h)), ok = g.phase === 'play' ? legal(h, g.trick, k) : h; return ok.length === h.length ? r : reihe(h, k, ok) }
export const SHEETS = {
  sweg() {
    const r = rat(), neu = !Object.keys(S.kap).length
    return gd(`<div class="gtit"><h2>Dein Weg</h2></div><div class="gweg">${KAPITEL.slice(1).map((k, i) => { const n = i + 1, z = S.kap[n], ok = Q.geschafft(S, n); return `<button data-sk="${n}" class="${ok ? 'ok' : ''} ${r.k === n ? 'jetzt' : ''}"><i>${ok ? '✓' : n}</i><span><b>${k.name}</b><small>${r.k === n && r.art ? 'Für dich gerade am wichtigsten' : k.kurz}</small></span><em>${z?.best ? `${z.best}/10` : ''}</em></button>` }).join('')}</div>${sagt(r.art ? RAT[r.art] : !r.k ? FERTIG : neu ? LOS : NAECHSTES)}<div class="gfu">${btn(r.k ? 'skap' : 'smix', r.k ? `${neu ? 'Los mit' : 'Weiter mit'} Kapitel ${r.k}` : DAUER, 'm')}<div class="two">${btn('swunsch', 'Gezielt üben')}${btn('sstand', 'Dein Stand')}</div>${zurueck()}</div>`)
  },
  slekt() {
    const k = KAPITEL[ui.k], [t, b, x, l] = k.seiten[ui.s], auf = ui.s === k.seiten.length - 1
    return gd(`${kopf(k.name, '', 'sweg')}${pt(k.seiten.length, ui.s + 1)}<div class="gli"><h2>${t}</h2><p class="gtx">${x}</p></div><div class="gre">${BILD[b]()}</div>${sagt(l)}<div class="gfu ${auf ? '' : 'neben'}">${auf ? '' : btn('spruef', 'Prüfung')}${btn('sweiter', auf ? 'Zur Prüfung' : 'Weiter', 'm')}</div>`, 'lekt')
  },
  sfrage() {
    const R = S.runde; if (!R) return SHEETS.sweg(); const q = R.q[R.i], von = q.id && Number.isFinite(q.d) ? `<p class="gvon">Aus deinem Spiel vom ${new Date(q.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })}</p>` : ''
    const oben = `${kopf(R.k ? `Prüfung: ${KAPITEL[R.k].name}` : DAUER, `${R.i + 1} von ${R.q.length}`, 'sweg')}<div class="gpt">${R.q.map((_, i) => `<u class="${i < R.ok.length ? R.ok[i] ? 'on' : 'rot' : i === R.i ? 'da' : ''}"></u>`).join('')}</div>`
    if (R.w === null) { const [l, r] = frage(q), a = antworten(q), kk = ['karte', 'drueck'].includes(q.t); return gd(`${oben}<div class="gli">${von}${l}</div><div class="gre">${r}</div><div class="gan ${kk ? 'karten' : ''}" style="grid-template-columns:repeat(${a.length},1fr)">${a.map(([v, t]) => `<button class="btn n" data-sa="${v}" ${kk ? `aria-label="${[q.o[v]].flat().map(Q.kname).join(' und ')}"` : ''}>${t}</button>`).join('')}</div>`, 'frage') }
    const ok = R.w === q.a, [b, z, s, ca] = loesung(q)
    return gd(`${oben}<h2 class="gerg" role="status"><span class="${ok ? 'a' : 'rot'}">${ok ? 'Richtig:' : ca ? 'Besser:' : 'Richtig wäre:'}</span> ${nenn(q)}</h2><div class="gli">${b}${z}</div><div class="gre">${sagt((ok ? '' : FALSCH + ' ') + s)}${ca ? '<div class="note">Geschätzt von der Skat-KI. Sie ist stark, aber nicht unfehlbar.</div>' : ''}</div><div class="gfu">${btn('snext', R.i === R.q.length - 1 ? 'Zum Ergebnis' : 'Nächste Frage', 'm')}</div>`, 'loes')
  },
  swunsch: () => gd(`<h2>Gezielt üben</h2>${WUNSCH.map(([t, l]) => `<div><div class="lab">${t}</div><div class="kiw">${l.map(([n, x]) => `<button class="btn" data-sw='${JSON.stringify(x)}'>${n}</button>`).join('')}</div></div>`).join('')}${KI.wunsch('skat')}${btn('sweg', 'Zurück', 'm')}`),
  sende() {
    const e = ui.ende; if (!e) return SHEETS.sweg(); const ok = e.k && e.r >= Q.GESCHAFFT, f = e.n - e.r, r = rat()
    return gd(`<h2>${!e.k ? 'Fertig geübt' : ok ? `${KAPITEL[e.k].name} geschafft` : 'Noch nicht geschafft'}</h2><div class="gerb"><b>${e.r}</b><span>von ${e.n} richtig</span></div><div class="gpt">${e.ok.map(x => `<u class="${x ? 'on' : 'rot'}"></u>`).join('')}</div>${e.k && !ok ? `<p>Zum Bestehen brauchst du ${Q.GESCHAFFT}.</p>` : ''}${f ? `<p class="dim">${f === 1 ? 'Die falsche Frage kommt' : `Die ${f} falschen Fragen kommen`} morgen wieder.</p>` : ''}${sagt(ENDE[!e.k ? 'mix' : ok ? 'gut' : e.r >= 6 ? 'fast' : 'schwach'])}${KI.pruefEnde('skat', e.R)}<div class="gfu">${!e.k ? btn('sweg', 'Dein Weg', 'm') : ok ? r.k ? btn('skap', `Weiter mit Kapitel ${r.k}`, 'm') : btn('sweg', 'Dein Weg', 'm') : btn('sles', 'Erklärung lesen', 'm')}${e.k && !ok ? btn('spruef', 'Neue Prüfung') : ''}${e.k && (r.k || !ok) ? btn('sweg', 'Dein Weg') : !e.k ? zurueck() : ''}</div>`)
  },
  sstand() {
    const q = [1, 2, 3, 4, 5, 6, 7].map(k => [k, Q.quote(S, k)]), da = q.filter(x => x[1] !== null).sort((a, b) => b[1] - a[1]), n = Q.dran(S).length, sp = S.wdh.length - n, g = q.filter(([k]) => Q.geschafft(S, k)).length, ei = eigen().length
    return gd(`${kopf(g ? `${g} von 7 Kapiteln geschafft` : 'Noch kein Kapitel geschafft', '', 'sweg')}<h2>Dein Stand</h2>${balken(q.map(([k, p]) => [KAPITEL[k].name, 1, p ?? 0, p >= 80 ? 'gut' : '', p === null ? '–' : p + ' %']), 'eng')}<div class="note">Richtig in deinen letzten 20 Fragen je Kapitel</div><div class="gzl"><div><b>${n ? `${n} ${n === 1 ? 'Frage ist' : 'Fragen sind'} wieder dran` : 'Nichts zu wiederholen'}</b><small>${n ? 'Die hattest du neulich falsch.' : sp ? `${sp} ${sp === 1 ? 'kommt' : 'kommen'} in den nächsten Tagen wieder.` : 'Falsche Fragen kommen nach 1, 3 und 7 Tagen wieder.'}</small></div><div><b>${ei ? `${ei} ${ei === 1 ? 'Frage' : 'Fragen'} aus deinen Spielen` : 'Keine Fragen aus deinen Spielen'}</b><small>${ei ? 'Stellen, an denen eine andere Karte besser war.' : 'Nach deinen nächsten Spielen findet sich hier vielleicht etwas.'}</small></div></div>${sagt(STAND(da[0] && KAPITEL[da[0][0]].name, da[0] && KAPITEL[da.at(-1)[0]].name))}<div class="gfu">${btn('smix', S.runde && !S.runde.k ? 'Weiter üben' : DAUER, 'm')}</div>`)
  },
  stipp() {
    const x = ui.tipp; if (ui.fragt) return `<div class="pane dark"><h2>${LEHRER} fragen?</h2><div>Mit Hilfe zählt diese Partie nicht für deine Wertung. Alles andere läuft normal weiter.</div><div class="two">${btn('close', 'Abbrechen')}${btn('stja', 'Hilfe holen', 'm')}</div></div>`
    if (!x) return ''
    return `<div class="pane dark"><div class="gsag">${bild(WER, 52)}<div><b>${LEHRER}</b><p>„${x.n < 3 ? x.frage : x.zug || 'Einen Moment …'}“</p></div></div>${tischhand()}${x.n > 1 && x.zahlen ? zahlen(...x.zahlen) : ''}${pt(3, x.n)}<div class="${x.n < 3 ? 'two' : 'gfu'}">${x.n < 3 ? btn('stmehr', x.n < 2 ? 'Zahlen zeigen' : 'Zug zeigen') : ''}${btn('close', 'Weiterspielen', 'm')}</div></div>`
  }
}
// Unter der Spielanalyse: die teuerste Stelle und das passende Kapitel
export function zumSpiel(a) { const m = a.moves.filter(m => !m.fit).sort((x, y) => y.loss - x.loss)[0], d = a.drop, art = d && d.loss > 20 && d.loss > (m?.loss || 0) ? 'druecken' : m?.loss > 20 ? m.area : null, k = Q.GEBIET[art]; return !art ? (m?.loss || 0) <= 8 && (d?.loss || 0) <= 12 ? sagt(FERTIGSPIEL) : '' : `<button class="row" data-sk="${k}"><span>Üben: ${KAPITEL[k].name}<small>Kapitel ${k} bei ${LEHRER}</small></span><i class="pfeil"></i></button>` }

// ---------- Tipp am Tisch ----------
// Drei Stufen: Frage, Zahlen, Zug. stelle ist fuer jede Entscheidung eindeutig, wer noch einmal oeffnet, sieht, was er schon weiss
const nT = (h, k) => h.filter(c => isTrump(c, k)).length, best = h => 'CSHD'.split('').sort((a, b) => nT(h, b) - nT(h, a) || h.filter(c => c[0] === b).length - h.filter(c => c[0] === a).length)[0]
function rechne() {
  const s = C.stelle(), { g, key } = s; if (ui.tipp?.key === key) return ui.tipp
  const h = g.hands[0], ph = g.phase, x = ui.tipp = { key, n: 1 }, zug = p => p.then(t => { x.zug = t }, () => { x.zug = 'Das kann ich gerade nicht ausrechnen' }).then(() => { if (C.offen() === 'stipp') C.draw() }), nam = y => SUITNAME[y.k] + (y.ouvert ? ' Ouvert' : ''), f = best(h)
  if (ph !== 'play') {
    x.frage = FRAG[ph]; x.zahlen = [[`Trümpfe bei ${SUITNAME[f]}`, nT(h, f)], ['Asse daneben', h.filter(c => c[1] === 'A' && c[0] !== f).length]]
    if (ph === 'bid') zug(C.ask('advice', g.dealt[0], { lead: s.lead }).then(a => { const w = Math.max(a?.skat?.bis || 0, a?.hand?.bis || 0), y = (a?.skat?.bis || 0) >= w ? a?.skat : a?.hand; return s.wert <= w ? `Ich würde ${s.wert} ${s.hoert ? 'halten' : 'sagen'}. Dein Blatt trägt bis ${w}${y?.k ? `, am ehesten mit ${nam(y)}` : ''}.` : w ? `Ich würde passen. Mehr als ${w} trägt dein Blatt nicht.` : 'Ich würde passen, das Blatt ist zu schwach.' }))
    else if (ph === 'pick') zug(C.ask('chooseHand', h, s.o).then(y => y ? `Ich würde aus der Hand spielen, und zwar ${nam(y)}.` : 'Ich würde den Skat aufnehmen.'))
    else if (ph === 'declare') zug(C.ask('chooseHand', h, { ...s.o, force: true }).then(y => `Ich würde ${nam(y || { k: 'G' })} ansagen.`))
    else zug(C.ask('chooseGame', h, s.o).then(y => `Ich würde ${y.drop.map(Q.kname).join(' und ')} drücken und ${nam(y)} spielen. ${Q.warumDrueck(h, y.k, y.drop)}`))
    return x
  }
  const v = s.v, k = v.contract.k, m = memory(v), pot = points(v.trick.map(t => t[1])), art = k === 'R' ? 'ramsch' : areaOf(v), T = m.out.filter(c => isTrump(c, k)).length; x.frage = legal(v.hand, v.trick, k).length < 2 ? 'Schau genau hin: Hast du überhaupt eine Wahl?' : FRAG[art]
  const lead = v.trick[0]?.[1], w = lead && winner(v.trick, k), top = lead && v.trick.find(t => t[0] === w)[1], ok = legal(v.hand, v.trick, k)
  x.zahlen = k === 'N' || k === 'R' ? lead ? [['Karten, die drunter bleiben', ok.filter(c => !beats(c, top, k, lead)).length], ['Karten, die den Stich nehmen', ok.filter(c => beats(c, top, k, lead)).length]] : [['Stiche bisher', v.trace.length / 3], ['Deine tiefen Karten', v.hand.filter(c => '789'.includes(c[1])).length]] : [['Trümpfe, die du nicht siehst', T], lead ? ['Augen im Stich', pot] : ['Augen des Alleinspielers', v.pts[0] + (v.skat ? points(v.skat) : 0)]]
  zug(C.ask('chooseCard', v, { level: 'schwer', temp: 0 }).then(({ card }) => `Ich würde ${Q.kname(card)} spielen. ${Q.warum(v, card)}`)); return x
}

export const LOB = q => q?.n ? `${Math.round(100 * q.gut / q.n)} % gute Entscheidungen` : 'Nur nach dem Ergebnis gewertet'
// ---------- Ablauf ----------
const auf = k => C.sheet(k), hoch = () => { const e = document.querySelector('#sheet'); if (e) e.scrollTop = 0 }
const pruef = k => laden(() => { if (S.runde?.k !== k || ui.neu) Q.pruefung(S, k, F); ui.neu = false; save(); auf('sfrage'); hoch() })
const lies = k => { ui.k = k; ui.s = 0; Q.kap(S, k).gelesen = true; save(); auf('slekt') }
const kapitel = k => { ui.k = k; S.runde?.k === k ? pruef(k) : lies(k) }
export const uebe = x => laden(() => { Q.auswahl(S, F, x); save(); auf('sfrage'); hoch() })
export const amZug = () => !!C.stelle()
export const DO = {
  slernen: () => auf('sweg'), sweg: () => auf('sweg'), sstand: () => auf('sstand'), skap: () => kapitel(rat().k || 1), sles: () => lies(ui.ende?.k || ui.k), spruef: () => { if (C.offen() === 'sende') { ui.k = ui.ende.k; ui.neu = true } pruef(ui.k) },
  sweiter: () => { if (ui.s + 1 >= KAPITEL[ui.k].seiten.length) return pruef(ui.k); ui.s++; hoch() },
  snext: () => { const R = S.runde; if (!R) return; if (!Q.weiter(S)) { ui.ende = { k: R.k, r: R.ok.reduce((a, b) => a + b, 0), n: R.q.length, ok: R.ok }; S.runde = null; auf('sende'); ui.ende.R = R } save(); hoch() },
  swunsch: () => auf('swunsch'),
  smix: () => laden(() => { if (!S.runde || S.runde.k) Q.mischung(S, F, eigen()); save(); auf('sfrage'); hoch() }),
  stipp: () => { if (!C.stelle()) return; ui.fragt = C.fragt(); if (!ui.fragt) { C.mitHilfe(); rechne() } auf('stipp') }, stja: () => { ui.fragt = false; C.mitHilfe(); rechne() }, stmehr: () => { ui.tipp.n = Math.min(3, ui.tipp.n + 1) }
}
export function click(d) {
  if (d.sk) { kapitel(+d.sk); return true }
  if (d.sw) { uebe(JSON.parse(d.sw)); return true }
  if (d.sa !== undefined) { const R = S.runde; if (R && R.w === null) { Q.antwort(S, +d.sa); save(); hoch() } return true }
}
