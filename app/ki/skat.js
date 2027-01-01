// Was an einer Stelle zu sehen war, als fertige Saetze. Alles gerechnet, nichts geraten
import { PTS, NULL_ORDER, SUITS, isTrump, beats, winner, points } from '../engine.js'
import { situation, memory, maxims, egal } from '../rules-bot.js'
import { kname } from '../skat/lernen.js'

export const LEUTE = ['Du', 'Marta', 'Cem']
const FARBE = { C: 'Kreuz', S: 'Pik', H: 'Herz', D: 'Karo' }, eyes = c => PTS[c[1]], rang = c => NULL_ORDER.indexOf(c[1])
export const und = a => a.join(', ').replace(/, ([^,]*)$/, ' und $1')
const A = n => `${n} Auge${n === 1 ? '' : 'n'}`
export const SPIEL = { C: 'Kreuz ist Trumpf', S: 'Pik ist Trumpf', H: 'Herz ist Trumpf', D: 'Karo ist Trumpf', G: 'Grand: Nur die vier Buben sind Trumpf', N: 'Null: Es gibt keinen Trumpf, und wer allein spielt, darf keinen Stich bekommen' }

// ---------- Gedanken ----------
// [Satz, worauf man naechstes Mal achtet]. Reihenfolge = Rang, der erste passende gilt
export const GEDANKEN = {
  schmieren: ['Geht der Stich an den Partner, gehören Karten mit vielen Augen hinein.', 'Vor dem Legen schauen, wem der Stich gehört. Liegt dein Partner sicher vorn, kommt eine Zehn oder ein Ass dazu.'],
  zehnlos: ['Eine einzelne Zehn ohne Ass verlierst du leicht. Bist du sie los, kannst du diese Farbe stechen.', 'Kannst du nicht bedienen, schau nach einer einzelnen Zehn ohne Ass.'],
  holen: ['Ein Stich mit vielen Augen ist eine starke Karte wert.', 'Die Augen im Stich zählen, bevor du legst.'],
  heim: ['Karten mit vielen Augen bringst du heim, wenn niemand mehr drüber kann.', 'Legst du als Letzter und der Stich gehört dir, nimm die Karte mit den meisten Augen, die du nicht mehr brauchst.'],
  sparen: ['In einen verlorenen Stich gehören möglichst wenig Augen.', 'Erst fragen, wer den Stich bekommt. Ist er weg, die Karte mit den wenigsten Augen suchen.'],
  partner: ['Der Stich gehört euch schon. Deine starke Karte hebst du dir auf.', 'Vor dem Übernehmen schauen, ob dein Partner schon vorn liegt.'],
  lassen: ['Ein fast leerer Stich ist keinen Trumpf wert.', 'Die Augen im Stich zählen, bevor du einen Trumpf ausgibst.'],
  abwerfen: ['Wer eine Farbe los ist, kann sie beim nächsten Mal stechen.', 'Kannst du nicht bedienen, schau, welche Farbe du ganz loswerden kannst.'],
  letzter: ['Ist der letzte Trumpf der anderen weg, kann dich niemand mehr stechen, und deine übrigen Trümpfe gehören dir.', 'Die gefallenen Trümpfe mitzählen. Fehlt nur noch einer, holst du ihn mit einem höheren.'],
  hochziehen: ['Ein Trumpf, den keiner überbieten kann, holt den anderen Trümpfe ab, und du bleibst am Spiel.', 'Vor dem Ausspielen schauen, ob dein höchster Trumpf noch geschlagen werden kann.'],
  ziehen: ['Jeder gefallene Trumpf kann dich später nicht mehr stechen.', 'Vor dem Ausspielen zählen, wie viele Trümpfe die anderen noch haben können.'],
  locken: ['Mit einem kleinen Trumpf lockst du die hohen der anderen heraus und behältst deine starken.', 'Kann dein Trumpf sowieso geschlagen werden, nimm einen kleinen.'],
  gleichstark: ['Sind zwei Trümpfe gleich stark, nimm den mit mehr Augen, wenn der Stich wohl dir gehört.', 'Schauen, welche Karten draußen deine Trümpfe überhaupt noch schlagen.'],
  behalten: ['Den Trumpf, den keiner schlägt, hebst du dir für die letzten Trümpfe der anderen auf.', 'Den höchsten Trumpf erst ausgeben, wenn ein kleinerer nicht reicht.'],
  klein: ['Reicht eine kleine Karte für den Stich, behältst du die starke für später.', 'Legst du als Letzter, such die kleinste Karte, die noch gewinnt.'],
  trumpfsparen: ['Was in einer Farbe keiner überbieten kann, bringt Augen, solange die anderen bedienen müssen. Den Trumpf hebst du dir auf.', 'Vor dem Trumpfziehen schauen, ob eine hohe Karte in einer Farbe jetzt schon durchkommt.'],
  ass: ['Die höchste Karte einer Farbe spielst du früh, bevor jemand sie stechen kann.', 'Vor dem Ausspielen schauen, in welcher Farbe du die höchste Karte hast.'],
  zehnhalten: ['Eine Zehn spielst du nicht aus, solange das Ass der Farbe noch draußen ist.', 'Vor dem Ausspielen einer Zehn fragen, ob das Ass schon gefallen ist.'],
  staerker: ['Kommt noch jemand nach dir, hält eine höhere Karte den Stich eher.', 'Schauen, wer nach dir noch legt und was deine Karte noch schlagen kann.'],
  stark: ['Mit einem starken Trumpf behältst du den Stich eher. Einen schwachen übernehmen die anderen leicht.', 'Vor dem Trumpfziehen zählen, welche Trümpfe deinen noch schlagen.'],
  nehmen: ['Mit dem Stich holst du die Augen und bestimmst, was als Nächstes ausgespielt wird.', 'Kannst du einen Stich übernehmen, frag dich, ob du jetzt ausspielen willst.'],
  trumpfhalten: ['Jeder Trumpf, den du behältst, kann dich später wieder ans Spiel bringen.', 'Vor dem Ausspielen zählen, wie viele Trümpfe dir danach noch bleiben.'],
  risiko: ['Kann die Karte leicht geschlagen werden, spielst du eine mit wenig Augen aus.', 'Vor dem Ausspielen fragen, was passiert, wenn die Karte geschlagen wird.'],
  unsicher: ['Das Alleinspiel legt noch nach dir. Solange der Stich nicht sicher ist, legst du wenig Augen dazu.', 'Schauen, ob das Alleinspiel in diesem Stich schon gelegt hat.'],
  sicher: ['Haben die anderen keinen Trumpf mehr, gewinnt die höchste Karte einer Farbe den Stich.', 'Sind alle Trümpfe weg, zuerst die Karten spielen, die niemand überbieten kann.'],
  nachspielen: ['Hat dein Partner eine Farbe gebracht, spielst du sie meist nach.', 'Merken, welche Farbe dein Partner zuerst gebracht hat.'],
  nulltief: ['Beim Null spielst du tief aus, damit andere drüber müssen.', 'Beim Ausspielen eine Karte suchen, unter der kaum noch jemand bleiben kann.'],
  nullunter: ['Wer allein Null spielt, bleibt unter der höchsten Karte im Stich.', 'Erst schauen, welche Karte oben liegt, dann eine darunter suchen.'],
  nullpasst: ['Bleibst du sowieso drunter, nimm deine höchste passende Karte. Die tiefen brauchst du später.', 'Unter der liegenden Karte die höchste nehmen, die noch passt.'],
  nullabwurf: ['Kannst du nicht bedienen, wirst du eine hohe Karte los, die dir sonst einen Stich bringen kann.', 'Beim Abwerfen die Farbe suchen, in der dir die tiefen Karten fehlen.'],
  nulllassen: ['Liegt die Karte vom Alleinspiel oben, bleibst du drunter: Ein einziger Stich, und der Null ist verloren.', 'Zuerst schauen, ob das Alleinspiel gerade oben liegt.'],
  nullhoch: ['Gegen Null wirst du hohe Karten früh los. Die tiefen brauchst du, um das Alleinspiel in den Stich zu zwingen.', 'Ist der Stich für euch ungefährlich, die höchste Karte weglegen.']
}
const RANG = Object.keys(GEDANKEN)
const schutz = (v, m, k) => v.hand.some(c => !isTrump(c, k) && eyes(c) >= 10 && m.master(c))

function passt(id, b, c, v, s, m) {
  const { k, solo, pos } = s, T = x => isTrump(x, k), last = pos === 2, null_ = k === 'N', nimmt = x => !pos || winner([...v.trick, [v.me, x]], k) === v.me
  const pot = points(v.trick.map(t => t[1])), outT = null_ ? [] : m.out.filter(T), hoeher = x => m.out.filter(o => m.kind(o) === m.kind(x) && beats(o, x, k, x)), gleich = hoeher(b).join() === hoeher(c).join()
  const folgt = x => pos && m.kind(x) === m.kind(s.lead), neben = f => v.hand.filter(x => x[0] === f && !T(x)).length, draussen = f => m.out.filter(x => !T(x) && x[0] === f).length
  const gegner = solo ? [1, 2] : [v.declarer], frei = f => !gegner.some(p => m.empty[p].has(f)), b1 = T(b), c1 = T(c)
  if (null_) {
    const h = rang(b) - rang(c), oben = !solo && s.cur === v.declarer
    return { nulltief: !pos && h < 0 && hoeher(b).length > 0, nullunter: solo && pos && nimmt(c) && !nimmt(b), nullpasst: solo && pos && folgt(b) && folgt(c) && !nimmt(b) && !nimmt(c) && h > 0, nullabwurf: solo && pos && !folgt(b) && h > 0,
      nulllassen: oben && nimmt(c) && !nimmt(b), nullhoch: !solo && pos && !s.declTo && h > 0 && !(oben && nimmt(b)) }[id] || false
  }
  switch (id) {
    case 'schmieren': { if (solo || !pos || s.cur !== s.mate || b1 || eyes(b) < 4 || eyes(b) <= eyes(c) || nimmt(b) && !nimmt(c)) return false; const x = maxims(v); return last || x?.name === 'schmieren' }
    case 'zehnlos': return solo && pos > 0 && b[1] === 'T' && !b1 && !folgt(b) && neben(b[0]) === 1 && m.out.includes(b[0] + 'A')
    case 'holen': return pos > 0 && nimmt(b) && !nimmt(c) && pot >= 8 && s.cur !== s.mate
    case 'heim': return last && nimmt(b) && nimmt(c) && eyes(b) > eyes(c)
    case 'sparen': return (last || solo && pos) && !nimmt(b) && !nimmt(c) && s.cur !== s.mate && eyes(b) < eyes(c)
    case 'partner': return last && !solo && s.cur === s.mate && nimmt(c) && !nimmt(b)
    case 'lassen': return (last || solo && pos) && c1 && nimmt(c) && !nimmt(b) && s.cur !== s.mate && pot + eyes(b) <= 4
    case 'abwerfen': return pos > 0 && !nimmt(b) && !b1 && !folgt(b) && eyes(b) < 10 && neben(b[0]) === 1 && v.hand.some(x => T(x) && x !== b) && (T(c) || neben(c[0]) > 1)
    case 'letzter': return solo && !pos && b1 && !c1 && outT.length === 1 && !hoeher(b).length
    case 'hochziehen': return solo && !pos && b1 && outT.length > 0 && !hoeher(b).length && (!c1 || hoeher(c).length > 0)
    case 'ziehen': return solo && !pos && b1 && !c1 && outT.length > 0
    case 'locken': return solo && !pos && b1 && c1 && hoeher(b).length > 0 && beats(c, b, k, b) && eyes(b) <= eyes(c)
    case 'gleichstark': return pos === 1 && b1 && c1 && nimmt(b) && nimmt(c) && gleich && eyes(b) > eyes(c)
    case 'behalten': return pos === 1 && b1 && c1 && nimmt(b) && !hoeher(c).length && hoeher(b).length > 0
    case 'klein': return last && nimmt(b) && nimmt(c) && eyes(b) <= eyes(c) && (b1 === c1 ? beats(c, b, k, b) : c1)
    case 'trumpfsparen': return solo && !pos && !b1 && c1 && outT.length > 0 && !hoeher(b).length && eyes(b) >= 10 && draussen(b[0]) > 1 && frei(b[0])
    case 'ass': return !pos && !b1 && !c1 && outT.length > 0 && !hoeher(b).length && eyes(b) >= 10 && hoeher(c).length > 0 && draussen(b[0]) > 1 && frei(b[0])
    case 'zehnhalten': return !pos && c[1] === 'T' && !c1 && m.out.includes(c[0] + 'A') && !(b[1] === 'T' && !b1 && m.out.includes(b[0] + 'A'))
    case 'staerker': return pos === 1 && nimmt(b) && nimmt(c) && hoeher(b).length < hoeher(c).length && (b1 || !c1)
    case 'stark': return solo && !pos && b1 && c1 && outT.length > 0 && hoeher(b).length < hoeher(c).length
    case 'nehmen': return pos > 0 && nimmt(b) && !nimmt(c) && s.cur !== s.mate
    case 'trumpfhalten': return !pos && c1 && !b1
    case 'risiko': return !pos && !b1 && !c1 && hoeher(c).length > 0 && eyes(c) >= 3 && eyes(b) < eyes(c)
    case 'unsicher': return !solo && pos === 1 && s.declTo && !nimmt(b) && !nimmt(c) && eyes(b) < eyes(c)
    case 'sicher': return !pos && !outT.length && !hoeher(b).length && hoeher(c).length > 0
    case 'nachspielen': { if (solo || pos) return false; const x = maxims(v); return x?.name === 'nachspielen' && x.cards.includes(b) && !x.cards.includes(c) }
  }
  return false
}
// Der Gedanke muss auch fuer jede fast gleich gute Karte stimmen
export function gedanke(v, best, card, nahe = []) {
  const s = situation(v), m = memory(v), id = RANG.find(i => [best, ...nahe].every(b => passt(i, b, card, v, s, m))); if (!id) return null
  return { id, satz: id === 'ziehen' && schutz(v, m, s.k) ? 'Trumpf ziehen schützt deine hohen Karten: Wer Trumpf hat, muss ihn zugeben, und was gefallen ist, sticht nicht mehr.' : GEDANKEN[id][0], tipp: GEDANKEN[id][1] }
}
// ---------- Tatsachen ----------
const wer = (p, v) => LEUTE[p] + (v.declarer === 0 ? '' : p === v.declarer ? ' (Alleinspiel)' : ' (dein Partner)')
export function tatsachen(v, best, card, nahe = []) {
  const s = situation(v), m = memory(v), { k, pos } = s, N = k === 'N', T = c => isTrump(c, k), last = pos === 2, o = [], nimmt = c => winner([...v.trick, [v.me, c]], k) === v.me
  const outT = N ? [] : m.out.filter(T), hoeher = c => m.out.filter(x => m.kind(x) === m.kind(c) && beats(x, c, k, c)), aug = c => N ? '' : `${A(eyes(c))}, `
  if (!pos) o.push('Du spielst aus. Nach dir legen noch beide.')
  else {
    const pot = points(v.trick.map(t => t[1])), w = wer(s.cur, v), sum = c => A(pot + eyes(c)), nb = nimmt(best), nc = nimmt(card), B = kname(best), C = kname(card)
    o.push(`Im Stich: ${und(v.trick.map(([p, c]) => `${kname(c)} von ${wer(p, v)}`))}${N ? '' : `, zusammen ${A(pot)}`}. Vorn liegt ${w}.`)
    if (!v.hand.some(c => m.kind(c) === m.kind(s.lead))) o.push('Du kannst nicht bedienen.')
    o.push(last ? 'Du legst als Letzter, danach kommt niemand mehr.' : `Nach dir legt noch ${wer([0, 1, 2].find(p => p !== v.me && p !== v.trick[0][0]), v)}.`)
    const x = (c, t) => N ? `Mit ${kname(c)} ${t}.` : `Mit ${kname(c)} ${t}, darin ${sum(c)}.`
    if (last) o.push(nb && nc ? (N ? 'Beide Karten nehmen den Stich.' : `Beide Karten nehmen den Stich. Mit ${C} sind es ${sum(card)}, mit ${B} ${sum(best)}, in beiden Fällen für dich.`) : !nb && !nc ? (N ? `Der Stich geht mit beiden Karten an ${w}.` : `Der Stich geht mit beiden Karten an ${w}. Mit ${C} sind es ${sum(card)}, mit ${B} ${sum(best)}.`) : `${x(nb ? best : card, 'nimmst du den Stich')} ${x(nb ? card : best, `geht er an ${w}`)}`)
    else o.push(nb === nc ? nb ? 'Beide Karten liegen erst einmal vorn.' : 'Keine der beiden Karten übernimmt den Stich.' : `${nb ? B : C} liegt erst einmal vorn, ${nb ? C : B} nicht.`)
  }
  if (!N) {
    const n = v.hand.filter(T).length; o.push(`Trumpf: Du hast ${n || 'keinen'}, ${outT.length ? `${outT.length} ${outT.length === 1 ? 'ist' : 'sind'} noch nicht gefallen${outT.length < 5 ? ` (${und(outT.map(kname))})` : ''}` : 'bei den anderen ist keiner mehr'}.`)
    if (!v.skat && outT.length) o.push('Zwei der ungesehenen Karten liegen im Skat.')
  }
  for (const c of [card, best]) {
    const x = hoeher(c), rest = m.out.filter(y => m.kind(y) === m.kind(c)).length, f = T(c) && !N ? 'Trumpf' : FARBE[c[0]], art = !N && T(c) && m.kind(card) !== m.kind(best) ? 'Trumpf, ' : ''
    o.push(`${kname(c)}: ${art}${aug(c)}${x.length ? `höher ${x.length === 1 ? 'ist noch' : 'sind noch'} ${x.length > 4 ? `${x.length} Karten` : und(x.map(kname))}` : rest ? `die höchste Karte, die in ${f} noch da ist` : `in ${f} hat sonst niemand mehr eine Karte`}.${!x.length && !T(c) && !last && outT.length ? ' Mit Trumpf kann sie gestochen werden.' : ''}`)
  }
  for (const p of [1, 2]) for (const q of m.empty[p]) if (q === 'T' ? !N && outT.length : [card, best].some(c => m.kind(c) === q)) o.push(`${wer(p, v)} hat ${q === 'T' ? 'keinen Trumpf' : `kein ${FARBE[q]}`} mehr.`)
  const einzeln = !N && pos && !T(best) && m.kind(best) !== m.kind(s.lead) && v.hand.filter(c => m.kind(c) === m.kind(best)).length === 1; if (einzeln) o.push(`${kname(best)} ist deine einzige Karte in ${FARBE[best[0]]}.`)
  if (nahe.length) o.push(`Fast genauso gut: ${und(nahe.map(kname))}.`)
  return o
}

// ---------- Druecken und Ansage ----------
const neben = (a, f, k) => a.filter(c => c[0] === f && !isTrump(c, k))
export function druecken(h, d, k) {
  const o = [], mine = d.mine, rest = a => h.filter(c => !a.includes(c)), leer = a => SUITS.filter(f => neben(h, f, k).length && !neben(rest(a), f, k).length)
  const aug = a => A(points(a)), n = x => h.filter(c => isTrump(c, x)).length
  if (d.k !== k || d.ouvert) {
    if (k === 'N' || d.k === 'N') return null; const a = n(k), b = n(d.k), G = d.k === 'G' || k === 'G'
    if (G || b <= a) return null // Ob Grand oder Farbe, haengt an zu vielem zugleich
    return { id: 'ansage', gespielt: FARBE[k], besser: FARBE[d.k], satz: 'Je mehr Trümpfe du hast, desto länger behältst du das Spiel in der Hand.', tipp: 'Vor der Ansage für jede Farbe die Trümpfe zählen, Buben eingerechnet.', tat: [`Mit ${FARBE[k]} hättest du von deinen zwölf Karten ${a} Trümpfe, mit ${FARBE[d.k]} ${b}.`, `${FARBE[k]} zählt je Stufe ${{ D: 9, H: 10, S: 11, C: 12 }[k]}, ${FARBE[d.k]} ${{ D: 9, H: 10, S: 11, C: 12 }[d.k]}.`] }
  }
  if (k === 'N') return null
  const lm = leer(mine), lb = leer(d.drop), neu = lb.filter(f => !lm.includes(f)), zehn = d.drop.find(c => c[1] === 'T' && !mine.includes(c) && !isTrump(c, k) && !h.includes(c[0] + 'A')), tr = mine.filter(c => isTrump(c, k))
  const x = tr.length && !d.drop.some(c => isTrump(c, k)) ? ['drucktrumpf', 'Trümpfe behältst du. Mit ihnen machst du Stiche und ziehst den anderen ihre ab.', 'Vor dem Drücken die Trümpfe zur Seite legen, sie bleiben.'] : zehn ? ['druckzehn', 'Eine Zehn ohne Ass verlierst du im Spiel leicht. Im Skat zählt sie sicher für dich.', 'Beim Drücken nach Zehnen schauen, zu denen dir das Ass fehlt.'] : neu.length ? ['druckleer', 'Drückst du eine Farbe ganz weg, kannst du sie gleich stechen.', 'Beim Drücken nach einer kurzen Farbe suchen, die ganz wegkann.'] : null
  if (!x) return null
  o.push(`Dein Drücken: ${aug(mine)} im Skat. Besseres Drücken: ${aug(d.drop)} im Skat.`)
  o.push(lm.length ? `Nach deinem Drücken hattest du kein ${und(lm.map(f => FARBE[f]))} mehr.` : 'Nach deinem Drücken war keine Farbe ganz weg.'); o.push(lb.length ? `Nach dem besseren Drücken hättest du kein ${und(lb.map(f => FARBE[f]))} mehr.` : 'Auch nach dem besseren Drücken wäre keine Farbe ganz weg.')
  if (zehn) o.push(`${FARBE[zehn[0]]}-Ass war nicht bei dir.`); if (tr.length) o.push(`${und(tr.map(kname))} ${tr.length > 1 ? 'sind' : 'ist'} Trumpf.`)
  return { id: x[0], gespielt: und(mine.map(kname)), besser: und(d.drop.map(kname)), satz: x[1], tipp: x[2], tat: o }
}

// ---------- Verlauf ----------
export function verlauf(g) {
  const k = g.contract.k, d = g.declarer, o = [], st = [], r = g.result, solo = d === 0 ? 'dich' : LEUTE[d]; let a = [points(g.contract.hand || k === 'N' ? [] : g.skat), 0], wann = 0
  for (let i = 0; i + 3 <= g.trace.length; i += 3) { const t = g.trace.slice(i, i + 3), w = winner(t, k), n = points(t.map(x => x[1])); a[w === d ? 0 : 1] += n; st.push({ n: i / 3 + 1, w, aug: n, a: a.slice() }); if (!wann && (k === 'N' ? w === d : a[0] > 60 || a[1] > 59)) wann = i / 3 + 1 }
  if (!st.length) return null
  if (k === 'N') return { zeilen: [wann ? `In Stich ${wann} ging der Stich an ${solo}. Damit war der Null verloren.` : `In ${st.length} Stichen ging keiner an ${solo}. Damit war der Null gewonnen.`], wann, entschieden: wann ? `In Stich ${wann}, denn beim Null verliert schon ein einziger Stich.` : 'Erst am Ende, denn beim Null kann jeder Stich noch verlieren.' }
  const stand = x => d === 0 ? `${x[0]} zu ${x[1]} für dich und gegen die anderen` : `${x[1]} zu ${x[0]} für euch und gegen ${LEUTE[d]}`, kurz = x => d === 0 ? `${x[0]} zu ${x[1]}` : `${x[1]} zu ${x[0]}`, an = p => p === 0 ? 'dich' : LEUTE[p]
  o.push(`Die erste Zahl ist immer ${d === 0 ? 'deine, die zweite die der anderen' : `eure, die zweite die von ${LEUTE[d]}`}.`)
  const teil = [3, 6].filter(n => st.length > n).map(n => `nach Stich ${n} ${kurz(st[n - 1].a)}`); if (r) { const e = r.eyes; teil.push(`am Ende ${d === 0 ? `${e[0]} zu ${e[1]}` : `${e[1]} zu ${e[0]}`}`) } o.push(`Stand: ${teil.join(', ')}.`)
  const top = st.slice().sort((x, y) => y.aug - x.aug).slice(0, 2).sort((x, y) => x.n - y.n); o.push(`Die meisten Augen: ${und(top.map(x => `Stich ${x.n} mit ${x.aug} an ${an(x.w)}`))}.`)
  let ent
  if (r?.over) ent = `${d === 0 ? 'Du hattest' : `${LEUTE[d]} hatte`} ${r.eyes[0]} Augen, aber das Spiel war weniger wert als das Gebot von ${r.bid}. Damit war es verloren.`
  else if (r?.won === false && r.eyes[0] > 60) ent = 'Die 61 Augen waren da, aber die Ansage wurde nicht erfüllt.'
  else if (wann) { const x = st[wann - 1]; ent = `In Stich ${wann}: Da hatte${x.a[0] > 60 ? d === 0 ? 'st du' : ` ${LEUTE[d]}` : d === 0 ? 'n die anderen' : 't ihr'} mit ${x.a[0] > 60 ? x.a[0] : x.a[1]} Augen genug.` }
  if (ent) o.push(ent.startsWith('In Stich') ? `Entschieden war es ${ent.replace(/^In/, 'in').replace(': Da', ', da')}` : ent)
  return { zeilen: o, wann, entschieden: ent || null }
}
