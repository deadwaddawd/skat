// Stand als Datei sichern und wieder laden: alles, was die App auf diesem Geraet gespeichert hat. Es geht an keinen Server
const MARKE = 'poker-und-skat', PASST = /^stammtisch(\.[a-z0-9]+)*$/
const alle = () => Object.keys(localStorage).filter(k => PASST.test(k))
export function packen(version) { return JSON.stringify({ art: MARKE, v: version, d: Date.now(), stand: Object.fromEntries(alle().map(k => [k, localStorage.getItem(k)])) }) }
const dateiname = () => { const d = new Date(), z = x => String(x).padStart(2, '0'); return `Poker-Stand-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.txt` }
// Auf dem Handy ueber „Teilen“, dort liegt auch „In Dateien sichern“. Sonst als Download. Liefert, was passiert ist
export async function sichern(version) {
  const f = new File([packen(version)], dateiname(), { type: 'text/plain' })
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return 'geteilt' } catch (e) { if (e.name === 'AbortError') return 'abgebrochen' }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'geladen'
}
// Texte aus einer fremden Datei duerfen nichts enthalten, was als Seiteninhalt gelesen wird
const rein = x => typeof x === 'string' ? x.replace(/[<>"`]/g, '') : Array.isArray(x) ? x.map(rein) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== '__proto__').map(([k, v]) => [rein(k), rein(v)])) : x
// Prueft eine Datei. Liefert { d, stand, turniere, haende, wertung } oder null
export function lesen(text) {
  try {
    const x = JSON.parse(text); if (x?.art !== MARKE || !x.stand || typeof x.stand !== 'object') return null; const stand = {}
    for (const [k, t] of Object.entries(x.stand)) if (PASST.test(k) && typeof t === 'string') { let v; try { v = JSON.parse(t) } catch (e) { if (/^[#a-z0-9(), .%-]*$/i.test(t)) stand[k] = t; continue } stand[k] = JSON.stringify(rein(v)) }
    const main = JSON.parse(stand['stammtisch.v1'] || 'null'), p = JSON.parse(stand['stammtisch.poker'] || 'null'), l = JSON.parse(stand['stammtisch.poker.log'] || 'null'); if (main?.v !== 1 && p?.v !== 1) return null
    const n = v => Number.isFinite(v) ? v : 0; return { d: Number.isFinite(x.d) ? x.d : null, stand, turniere: n(p?.stats?.n), haende: Array.isArray(l?.hands) ? l.hands.length : 0, wertung: Number.isFinite(p?.elo?.r) ? Math.round(p.elo.r) : null }
  } catch (e) { return null }
}
// Ersetzt den Stand. Passt etwas nicht in den Speicher, bleibt der alte
export function einspielen(stand) {
  const alt = Object.fromEntries(alle().map(k => [k, localStorage.getItem(k)])), setze = o => { for (const k of alle()) localStorage.removeItem(k); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v) }
  try { setze(stand); return true } catch (e) { setze(alt); return false }
}
