// Genauer erklaeren mit Saetzen der App, dazu Fragen an Gemini, wenn ein Key eingetragen ist
import * as G from './gemini.js'
import * as T from './prompts.js'
import { GEDANKEN } from './skat.js'

let C; const ui = { text: {}, frage: {}, auf: {}, mehr: {} }
export function init(ctx) { C = ctx }
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), btn = (d, t, c = '', x = '') => `<button class="btn ${c}" data-ki="${d}" ${x}>${t}</button>`
const hash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) }
// Nur den eigenen Kasten neu zeichnen, damit eine offene Tastatur bleibt
const teil = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html }
const feld = (id, platz, knopf = 'Fragen') => `<form class="kif" data-kif="${id}"><input type="text" maxlength="200" data-kit="${id}" value="${esc(ui.text[id] || '')}" placeholder="${platz}" aria-label="${platz}" autocomplete="off" enterkeyhint="send"><button class="btn m" type="submit">${knopf}</button></form>`
const grund = e => ({ key: 'Der Key geht nicht. Schau in den Einstellungen unter „Gemini“ nach.', tag: 'Für heute ist das Limit erreicht.', limit: 'Gerade sind es zu viele Fragen. Versuch es in einer Minute noch mal.' })[e?.art] || 'Das hat nicht geklappt.'

// ---------- Analyse ----------
// x: { art: 'skat', g, an, namen } oder { art: 'poker', h, namen }
const kennung = x => x.k ??= 'spiel:' + hash(x.h ? 'p' + x.h.c.join() + x.h.a.join() : 's' + x.g.dealt.flat().join('') + x.g.trace.join())
const paket = x => { if (x.b === undefined) try { x.b = (x.h ? T.pokerAnalyse(x.h) : T.skatAnalyse(x.g, x.an)) || false } catch (e) { console.error(e); x.b = false } return x.b }
const blick = x => { const id = kennung(x); if (ui.id !== id) Object.assign(ui, { id, auf: {}, mehr: {} }); ui.x = x }
const absatz = ([a, l], namen) => `<p>${esc(T.tausch(a, namen))}</p><ul>${l.map(t => `<li>${esc(T.tausch(t, namen))}</li>`).join('')}</ul>`
const genau = i => { const x = ui.x, s = paket(x).st.find(s => s.i === i); return ui.mehr[i] ? `<div class="kig">${absatz(T.genauer(s, !!x.h), x.namen)}</div>` : btn('mehr', 'Genauer erklären', 'mehr', `data-i="${i}"`) }
// Unter dem kurzen Satz zu einer Stelle
export function zurStelle(x, i) { const b = paket(x); if (!b || !b.st.some(s => s.i === i)) return ''; blick(x); return `<div id="kist${i}">${genau(i)}</div>` }
const fragen = () => { const x = ui.x, b = paket(x); if (!b) return ''; const l = b.F.map(f => [f.frage, f.text]); if (b.vl.length) l.push([`Wie lief ${x.h ? 'die Hand' : 'das Spiel'}?`, b.vl.filter(z => !z.startsWith('Die erste Zahl')).join(' ')])
  return `<div class="lab">Fragen dazu</div>${l.map(([f, t], i) => `<div class="kiq"><button class="row" data-ki="auf" data-i="${i}" aria-expanded="${!!ui.auf[i]}"><span>${esc(f)}</span><i class="pfeil"></i></button>${ui.auf[i] ? `<p>${esc(T.tausch(t, x.namen))}</p>` : ''}</div>`).join('')}` }
const eigene = () => { const l = G.hole(ui.id)?.e || [], w = ui.frage[ui.id], x = ui.x; return `${l.map(q => `<div class="kiq"><b>${esc(T.tausch(q.f, x.namen))}</b><p>${esc(T.tausch(q.t, x.namen))}</p></div>`).join('')}${w ? `<div class="kiq" role="status"><b>${esc(w.f)}</b>${w.fakt ? `<p>${esc(T.tausch(w.fakt, x.namen))}</p>` : ''}${w.e ? `<p class="dim">${esc(w.e)}</p>${btn('nochmal', 'Nochmal')}` : '<p class="dim">Antwort kommt …</p>'}</div>` : ''}` }
export function unten(x) {
  blick(x); return `<div id="kimehr" class="ki">${fragen()}</div>${G.an() ? `<div id="kieigen" class="ki">${eigene()}</div>${(G.hole(ui.id)?.e || []).length >= 5 ? '' : `${feld('spiel', x.h ? 'Eigene Frage zu dieser Hand' : 'Eigene Frage zu diesem Spiel')}<div class="note" style="text-align:left">Darauf antwortet Gemini und kann sich irren.</div>`}` : ''}`
}
// Vor dem Senden die Namen am Tisch gegen die Ersatznamen tauschen
const hin = (t, namen) => { const l = namen.filter(Boolean); return l.length ? t.replace(new RegExp(`(?<![\\p{L}\\d])(${l.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(s?)(?![\\p{L}\\d])`, 'giu'), (m, n, s) => (T.LEUTE[namen.findIndex(x => x?.toLowerCase() === n.toLowerCase()) + 1] || n) + s) : t }
async function frageSpiel(text) {
  const x = ui.x, id = ui.id, f = hin(text, x.namen), a = G.hole(id) || {}, w = ui.frage[id] = { f: text, fakt: T.fakt({ ...x, text: f }) }, zeig = () => ui.id === id && teil('kieigen', eigene()); zeig()
  try {
    const b = T.eigene({ ...x, text: f, vorher: a.e || [] }), r = await G.frage(b); let t = r?.antwort
    if (!r?.geht && /Regelfrage/.test(t)) { const q = await regelAntwort(x.art, f); t = q.r.length ? q.t || T.regeln(x.art)[q.r[0]][1] : 'Dazu steht hier keine Regel.' } else if (T.einwand(t, `${b.daten} ${f}`)) { if (r?.geht !== false) throw G.fehler('antwort'); t = 'Das lässt sich aus diesem Spiel nicht beantworten.' }
    const n = G.hole(id) || {}; G.merke(id, { ...n, e: [...(n.e || []), { f, t: t.trim() }].slice(-5) }); delete ui.frage[id]
  } catch (e) { w.e = grund(e) } zeig()
}

// ---------- Pruefung ----------
// Alle Fehler einer Runde noch einmal am Stueck
export function pruefEnde(art, R) {
  const st = R?.g ? T.pruefung(R.q.map((q, i) => ({ q, w: R.g[i] })).filter(x => x.w !== undefined && x.w !== null && x.w !== x.q.a), art === 'poker') : []
  return st.length ? `<div class="ki"><div class="lab">Deine Fehler</div>${st.map(s => `<div class="kiq"><b>${esc(s.besser)}</b> <span class="dim">statt ${esc(s.gespielt)}</span><p>${esc(s.satz)}</p></div>`).join('')}</div>` : ''
}

// ---------- Muster im Notizbuch ----------
// fehler: [[Gedanke, Tipp, Beispiel, Kapitel], …]. Ab drei gleichen Gedanken steht er hier
export function muster(art, fehler) {
  const z = {}; for (const y of fehler) (z[y[0]] ??= []).push(y)
  const top = Object.values(z).filter(a => a.length > 2).sort((a, b) => b.length - a.length).slice(0, 2); if (!top.length) return ''
  return `<div class="ki"><div class="lab">Das wiederholt sich</div>${top.map(a => `<div class="kiq"><b>${esc(a[0][0])}</b><p>${esc(a[0][1])}</p><p class="dim">${a.length} von ${fehler.length} Fehlern, zuletzt: ${esc(a.at(-1)[2])}</p>${btn('ueben', 'Das üben', '', `data-${art === 'skat' ? 'sk' : 'gk'}="${a[0][3]}"`).replace('data-ki="ueben" ', '')}</div>`).join('')}</div>`
}
export const fehlerPoker = hs => hs.filter(h => h.v?.some(d => d.loss >= .05)).slice(-80).flatMap(h => (paket({ h }).st || []).map(s => [s.satz, s.tipp, `${s.ort}, ${s.gespielt} statt ${s.besser}`, T.kapPoker(s.ged)]))
export const fehlerSkat = x => (paket(x).st || []).map(s => [s.ged, `${s.gespielt} statt ${s.besser}`, s.kap])
export const musterSkat = f => muster('skat', f.filter(x => GEDANKEN[x[0]]).map(([g, b, k]) => [...GEDANKEN[g], b, k]))

// ---------- Regelfrage ----------
export const regel = art => G.an() ? `<div class="ki"><div class="lab">Regel nachfragen</div>${feld('regel-' + art, 'Zum Beispiel: ' + (art === 'skat' ? 'Muss ich stechen?' : 'Wann wird geteilt?'))}<div id="kiregel">${ui.regel?.art === art ? regelText() : ''}</div></div>` : ''
const regelText = () => { const r = ui.regel; return `<div class="kiq" role="status"><b>${esc(r.f)}</b>${r.a ? r.a.r.length ? `${r.a.t ? `<p>${esc(r.a.t)}</p>` : ''}${r.a.r.map(i => T.regeln(r.art)[i]).filter(Boolean).map(x => `<p class="dim">${esc(x[0])}: ${esc(x[1])}</p>`).join('')}` : '<p>Dazu steht hier keine Regel.</p>' : `<p class="dim">${r.e ? esc(r.e) : 'Antwort kommt …'}</p>${r.e ? btn('regelnochmal', 'Nochmal') : ''}`}</div>` }
async function regelAntwort(art, f) {
  const id = `regel:${art}:${hash(f.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim())}`, da = G.hole(id); if (da) return da
  const b = T.regel(art, f), x = await G.frage(b), r = [...new Set((x?.regeln || []).map(y => +String(y).slice(1) - 1))].filter(i => b.R[i]), a = { r, t: r.length && !T.einwand(x.antwort, `${r.map(i => b.R[i].join(' ')).join(' ')} ${f}`, { max: 300 }) ? x.antwort.trim() : '' }
  G.merke(id, a); return a
}
async function frageRegel(art, f) { const r = ui.regel = { art, f }; teil('kiregel', regelText()); try { r.a = await regelAntwort(art, f) } catch (e) { r.e = grund(e) } if (ui.regel === r) teil('kiregel', regelText()) }

// ---------- Ueben auf Wunsch ----------
export const wunsch = art => G.an() ? `<div class="ki"><div class="lab">In deinen Worten</div>${feld('wunsch-' + art, 'Was willst du üben?', 'Los')}<div id="kiwunsch" class="dim" role="status"></div></div>` : ''
async function frageWunsch(art, f) {
  teil('kiwunsch', 'Ich suche passende Aufgaben …')
  try { const r = await G.frage({ ...T.wunsch(art, f), denk: 'minimal' }); if (!T.THEMEN[art][r?.thema]) throw G.fehler('antwort'); if (r.thema === 'passt_nicht') return teil('kiwunsch', 'Dazu gibt es hier keine Aufgaben.'); ui.text['wunsch-' + art] = ''; if (document.getElementById('kiwunsch')) C.uebe(art, r) } catch (e) { teil('kiwunsch', esc(grund(e))) }
}

// ---------- Key ----------
export const zeile = () => `<button class="row" data-ki="key"><span>Gemini<small>${G.an() ? 'Beantwortet deine Fragen' : 'Eigene Fragen zu Spielen und Regeln stellen'}</small></span><i class="pfeil"></i></button>`
export const SHEETS = { kikey() { const s = G.stand(); return `<div class="pane dark"><h2>Gemini</h2>${G.an() ? `<div>Der Key ist auf diesem Gerät gespeichert. ${s.voll ? 'Für heute ist das Limit erreicht, morgen geht es weiter.' : `Heute ${s.n} ${s.n === 1 ? 'Anfrage' : 'Anfragen'}.`}</div><div>Fragen kannst du unter der Analyse, bei „So geht’s“ und bei „Gezielt üben“.</div><div class="note" style="text-align:left">An Google gehen das Spiel und deine Frage, die Namen am Tisch nicht. Schreib nichts Privates hinein: Im kostenlosen Tarif darf Google die Anfragen auswerten.</div>${btn('weg', 'Key löschen', 'weg')}` : `<div>Mit einem Key beantwortet Gemini deine Fragen zu Spielen und Regeln. Er ist kostenlos, du bekommst ihn bei Google AI Studio.</div><form class="kif" data-kif="key"><input type="password" data-kit="key" placeholder="Key einfügen" aria-label="Gemini-Key" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200"><button class="btn m" type="submit">Speichern</button></form><div id="kikey" role="status"></div><div class="note" style="text-align:left">Der Key bleibt auf diesem Gerät und geht nur an Google. In „Stand sichern“ steht er nicht.</div>`}<button class="btn m" data-do="prefs">Zurück</button></div>` } }

// ---------- Bedienung ----------
export function input(e) { const k = e.target.dataset?.kit; if (!k) return false; if (k !== 'key') ui.text[k] = e.target.value; return true }
export async function submit(e) {
  const f = e.target.closest?.('[data-kif]'); if (!f) return; e.preventDefault(); const k = f.dataset.kif, i = f.querySelector('input'), t = i.value.trim(); if (!t) return; i.blur()
  if (k === 'key') { const s = t.replace(/\s/g, ''); teil('kikey', 'Wird geprüft …'); try { await G.probe(s) } catch (e) { if (e.art !== 'limit' && e.art !== 'tag') return teil('kikey', e.art === 'key' ? 'Der Key geht nicht.' : 'Google ist gerade nicht zu erreichen. Versuch es gleich noch mal.') } i.value = ''; if (!G.setzeKey(s)) return teil('kikey', 'Der Key ließ sich nicht speichern.'); return C.offen() === 'kikey' && C.draw() }
  if (k.startsWith('wunsch-')) return frageWunsch(k.slice(7), t); if (k === 'spiel' && ui.frage[ui.id] && !ui.frage[ui.id].e) return; i.value = ui.text[k] = ''
  return k === 'spiel' ? frageSpiel(t) : frageRegel(k.slice(6), t)
}
export function click(d) {
  const k = d.ki; if (k === 'key') { C.sheet('kikey'); return C.draw() } if (k === 'weg') { G.setzeKey(''); leere(); return C.draw() }
  if (k === 'auf') { ui.auf[d.i] = !ui.auf[d.i]; return teil('kimehr', fragen()) } if (k === 'mehr') { ui.mehr[d.i] = 1; return teil('kist' + d.i, genau(+d.i)) }
  if (k === 'nochmal') { const f = ui.frage[ui.id]?.f; return f && frageSpiel(f) } if (k === 'regelnochmal') return frageRegel(ui.regel.art, ui.regel.f)
}
// Statistik zurueckgesetzt oder Key geloescht: gemerkte Antworten weg
export const leere = () => { ui.regel = null; ui.frage = {}; G.vergiss() }
