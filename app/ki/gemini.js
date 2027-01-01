// Verbindung zu Gemini. Der Key bleibt auf diesem Geraet. Die Namen passen absichtlich nicht auf das Muster in sichern.js
const K = 'stammtisch-key', L = 'stammtisch-ki', MODELL = 'gemini-3.5-flash-lite', WO = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', TAG = 200, MIN = 8, WARTEN = 15000
const lies = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f } catch (e) { return f } }
export const key = () => { try { return localStorage.getItem(K) || '' } catch (e) { return '' } }
export function setzeKey(x) { try { x ? localStorage.setItem(K, x) : localStorage.removeItem(K); return true } catch (e) { return false } }
export const an = () => !!key()

// ---------- Speicher fuer Antworten ----------
// { v, t: {d, n, voll}, a: [[id, Zeit, Antwort], …] } Das Aelteste faellt zuerst weg
const GRENZE = { spiel: 60, regel: 20 }
let lager = null
const da = () => lager ??= (x => x?.v === 1 && Array.isArray(x.a) ? x : { v: 1, t: { d: '', n: 0 }, a: [] })(lies(L))
function sichere() { const s = da(); while (true) { try { localStorage.setItem(L, JSON.stringify(s)); return } catch (e) { if (!s.a.length) return; s.a.splice(0, Math.ceil(s.a.length / 4)) } } }
export const hole = id => da().a.find(x => x[0] === id)?.[2] ?? null
export function merke(id, w) { const s = da(), art = id.split(':')[0]; s.a = s.a.filter(x => x[0] !== id); if (w !== null) s.a.push([id, Date.now(), w]); const l = s.a.filter(x => x[0].startsWith(art + ':')), weg = new Set(l.slice(0, Math.max(0, l.length - (GRENZE[art] || 20)))); s.a = s.a.filter(x => !weg.has(x)); sichere() }
export function vergiss(ok = () => false) { const s = da(); s.a = s.a.filter(x => ok(x[0])); sichere() }
export const alle = art => da().a.filter(x => x[0].startsWith(art + ':')).map(x => [x[0], x[2]])

// ---------- Anfragen ----------
let zeiten = []
const heute = () => new Date().toDateString(), zahl = () => { const t = da().t; if (t.d !== heute()) Object.assign(t, { d: heute(), n: 0 }); return t }
export const stand = () => { const t = zahl(); return { n: t.n, voll: t.voll > Date.now() || t.n >= TAG } }
export const fehler = (art, m) => Object.assign(Error(m || art), { art })
const schlaf = ms => new Promise(r => setTimeout(r, ms))
export const koerper = ({ sys, msg, schema, denk = 'low', max = 2000 }) => ({ model: MODELL, max_tokens: max, reasoning_effort: denk, messages: [{ role: 'system', content: sys }, { role: 'user', content: msg }], response_format: { type: 'json_schema', json_schema: { name: 'antwort', strict: true, schema } } })
export async function frage({ sys, msg, schema, denk = 'low', max = 2000, k = key() }) {
  if (!k) throw fehler('key'); const t = zahl(), jetzt = Date.now(); if (t.voll > jetzt || t.n >= TAG) throw fehler('tag')
  zeiten = zeiten.filter(x => jetzt - x < 60000); if (zeiten.length >= MIN) throw fehler('limit')
  const body = JSON.stringify(koerper({ sys, msg, schema, denk, max }))
  for (let i = 0; ; i++) {
    zeiten.push(Date.now()); t.n++; sichere(); let r, x; const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), WARTEN)
    try { r = await fetch(WO, { method: 'POST', signal: ab.signal, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + k }, body }); x = await r.json().catch(() => null) } catch (e) { throw fehler('netz') } finally { clearTimeout(uhr) }
    if (r.ok) { const c = x?.choices?.[0]; if (c?.finish_reason !== 'stop') throw fehler('antwort', c?.finish_reason); try { return JSON.parse(c.message.content) } catch (e) { throw fehler('antwort') } }
    const txt = JSON.stringify(x || ''); if (r.status === 401 || r.status === 403 || /API_KEY_INVALID|API key/i.test(txt)) throw fehler('key')
    if (r.status === 429 && /PerDay|daily/i.test(txt)) { t.voll = Date.now() + 36e5; sichere(); throw fehler('tag') }
    if ((r.status === 429 || r.status >= 500) && !i) { await schlaf(4000); continue }
    throw fehler(r.status === 429 ? 'limit' : 'netz', String(r.status))
  }
}
// Kurze Probe beim Eintragen
export const probe = k => frage({ sys: 'Antworte nur mit ok.', msg: 'Bitte ok.', schema: { type: 'object', properties: { ok: { type: 'string' } }, required: ['ok'] }, denk: 'minimal', max: 200, k })
