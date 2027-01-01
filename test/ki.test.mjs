// Gedanken, Tatsachen und die Pruefung der Antworten von Gemini
import assert from 'node:assert/strict'; import fs from 'node:fs'
const M = new Map(); let voll = false; globalThis.localStorage = { getItem: k => M.get(k) ?? null, setItem: (k, v) => { if (voll && v.length > 300) throw Error('voll'); M.set(k, String(v)) }, removeItem: k => M.delete(k) }
const E = await import('../app/engine.js'), AI = await import('../app/ai.js'), T = await import('../app/ki/prompts.js'), K = await import('../app/ki/skat.js'), G = await import('../app/ki/gemini.js'), S = await import('../app/skat/lernen.js'), Q = await import('../app/poker/lernen.js'), { playGame } = await import('../app/sim.js'), { FRAGEN } = await import('../app/skat/fragen.js'), { FRAGEN: PF } = await import('../app/poker/fragen.js'), { lesen } = await import('../app/sichern.js')
const A = new URL('../app/', import.meta.url); await AI.loadNets(async f => { const b = fs.readFileSync(new URL(f, A)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })
// Ganze Spiele: jede Stelle ist in sich stimmig und verraet keine fremden Karten
const t0 = Date.now(); let n = 0, mit = 0
for (let i = 0; Date.now() - t0 < 15000; i++) {
  const { raw: g } = await playGame({ lv: 55, bs: 70, bd: 70, wild: .25, seats: [null, 'lena', 'otto'], raw: true }, i % 3); if (g.contract.k === 'R') continue
  const an = AI.analyse(g), b = T.skatAnalyse(g, an); n++; if (!b) continue; mit++
  const alles = JSON.stringify([b.F, b.vl, b.st.map(s => [T.genauer(s, false), s.ort, s.gespielt, s.besser])]), fr = T.eigene({ g, an, text: 'Warum?' }); assert(!/undefined|NaN|\[object|Otto|Lena/.test(alles + fr.msg), alles); assert(b.F.length > 0 && b.F.length <= 3); assert(b.st.every(s => T.genauer(s, false)[1].length))
  for (const s of b.st) { assert(K.GEDANKEN[s.ged], s.ged); assert.notEqual(s.gespielt, s.besser); if (s.v) for (const t of s.tat) for (const p of [1, 2]) for (const c of g.dealt[p]) if (t.includes(S.kname(c)) && /hat |hält/.test(t) && !g.trace.slice(0, s.i).some(x => x[1] === c)) assert.fail('fremde Karte: ' + t) }
}
assert(n > 8 && mit > 2); console.log(n, 'Spiele,', mit, 'mit Stellen')
// Die Pruefung faengt ab, was nicht stimmt
const q = 'Stich 4 Kreuz-Zehn Kreuz-Sieben Im Stich: Pik-König. Mit Kreuz-Zehn sind es 14 Augen, mit Kreuz-Sieben 4 Augen.', o = {}
for (const [t, e] of [['Mit der Kreuz-Zehn liegen 14 Augen drin, mit der Kreuz-Sieben nur 4.', null], ['Mit der Herz Zehn liegen 14 Augen drin.', 'fremde Karte'], ['Mit der Kreuz-Zehn liegen 21 Augen drin.', 'fremde Zahl'], ['Mit der Kreuz-Zehn liegen elf Augen drin.', 'fremde Zahl'], ['Sonst hättest du das Spiel gewonnen, Kreuz-Zehn.', 'verboten'], ['<b>Kreuz-Zehn</b> kostet 14 Augen.', 'verboten'], ['x', 'leer'], ['Kreuz-Zehn '.repeat(60), 'zu lang']]) { const r = T.einwand(t, q, o); assert(e ? r?.startsWith(e) : r === null, `${t} -> ${r}`) }
assert.equal(T.tausch('Martas Karte, Cem passt, Ida geht', ['Cem', 'Ina']), 'Cems Karte, Ina passt, Ida geht')
// Speicher: Grenzen, voller Speicher, Loeschen, und der Key steht nie in der Sicherung
for (let i = 0; i < 70; i++) G.merke('spiel:' + i, { x: i }); assert.equal(G.hole('spiel:0'), null); assert.equal(G.hole('spiel:69').x, 69); assert.equal(G.alle('spiel').length, 60)
voll = true; G.merke('spiel:neu', { x: 1 }); assert(M.get('stammtisch-ki').length <= 300); voll = false; G.vergiss(); assert.equal(G.alle('spiel').length, 0)
G.setzeKey('geheim'); assert(G.an()); assert(![...M.keys()].some(k => /^stammtisch(\.[a-z0-9]+)*$/.test(k))); assert(!fs.readFileSync(new URL('sichern.js', A), 'utf8').includes('stammtisch-'))
// Anfragen: falscher Key, Limit, einmal wiederholen, abgeschnittene Antwort
const ant = (status, x) => ({ ok: status < 400, status, json: async () => x }), ok = t => ant(200, { choices: [{ finish_reason: 'stop', message: { content: t } }] }), F = { sys: 's', msg: 'm', schema: {} }, art = p => p.then(() => 'ok', e => e.art); let folge = []; globalThis.fetch = async () => folge.shift()
folge = [ant(400, [{ error: { message: 'Please pass a valid API key' } }])]; assert.equal(await art(G.frage(F)), 'key'); folge = [ant(503, {}), ok('{"a":1}')]; assert.deepEqual(await G.frage(F), { a: 1 }); folge = [ant(200, { choices: [{ finish_reason: 'length', message: { content: '{' } }] })]; assert.equal(await art(G.frage(F)), 'antwort')
folge = [ok('{}'), ok('{}'), ok('{}'), ok('{}'), ok('{}')]; const r = []; for (let i = 0; i < 6; i++) r.push(await art(G.frage(F))); assert(r.includes('limit')); assert(G.stand().n <= 12); G.setzeKey(''); assert.equal(await art(G.frage(F)), 'key')
// Gezielt ueben
for (const f of [{ thema: 'reizen' }, { thema: 'druecken' }, { thema: 'ausspielen' }, { thema: 'legen', spiel: 'grand' }, { thema: 'zaehlen' }, { spiel: 'null', seite: 'gegenspiel' }, { spiel: 'null', seite: 'allein' }, { spiel: 'farbe', seite: 'gegenspiel' }, {}, { thema: 'druecken', spiel: 'null' }]) { const s = S.frisch ? S.frisch() : Q.frisch(); S.auswahl(s, FRAGEN, f); assert(s.runde.q.length >= 8, JSON.stringify(f)); if (f.seite === 'gegenspiel' && f.spiel === 'null') assert(s.runde.q.every(q => q.r.d && q.r.k === 'N')); assert(s.runde.q.every(S.gut)) }
for (const thema of [...Object.keys(Q.THEMA), 'egal']) { const s = Q.frisch(); Q.auswahl(s, PF, { thema }); assert.equal(s.runde.q.length, 8) }
// Pruefungsfehler: aus jeder Kartenfrage wird eine Stelle oder gar nichts
{ let da = 0, k = 0; for (const q of FRAGEN.filter(q => ['karte', 'drueck'].includes(q.t))) { const b = T.pruefung([{ q, w: (q.a + 1) % q.o.length }], false); k++; if (b.length) { da++; const t = JSON.stringify(T.genauer(b[0], false)); assert(!/undefined|NaN/.test(t) && T.genauer(b[0], false)[1].length, t) } } let pd = 0; const z = PF.filter(q => q.t === 'zug'); for (const q of z) { const b = T.pruefung([{ q, w: Object.keys(q.v).find(a => a !== q.a) }], true); if (b.length) { pd++; const t = JSON.stringify(T.genauer(b[0], true)); assert(!/undefined|NaN/.test(t) && T.genauer(b[0], true)[1].length, t) } } console.log(`Pruefung: Skat ${da} von ${k}, Poker ${pd} von ${z.length} mit Gedanken`); assert(da > k * .5 && pd > z.length * .5) }
console.log('Gemini ok')
