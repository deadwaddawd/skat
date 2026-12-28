// Symbol und Name auf dem Startbildschirm. Das Handy liest beides beim Hinzufuegen aus der Seite; fuers Manifest setzt sw.js die Werte ein
import { FARBEN } from './ruhig.js'
export const SYMBOLE = { fuchs: ['Fuchs', 'icon'], gruen: ['Grün', 'gruen'], blaugrau: ['Blaugrau', 'blaugrau'], petrol: ['Petrol', 'petrol'], pik: ['Pik', 'pik'], chip: ['Chip', 'chip'] }
export const NAME = 'Poker', WERK = 'blaugrau', LANG = 14
export const sauber = t => typeof t === 'string' ? t.normalize('NFC').replace(/[^\p{L}\p{N} .,!?&+'’\-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, LANG) : ''
export const nameVon = o => sauber(o.titel).trim() || NAME
export const symbolVon = o => Object.hasOwn(SYMBOLE, o.zeichen) ? o.zeichen : WERK
export const bild = (k, g = 192) => `icons/${SYMBOLE[k][1]}-${g}.png`
export const alsText = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const werte = o => new URLSearchParams({ symbol: symbolVon(o), name: nameVon(o), farbe: o.farbe })
export function anwenden(o) {
  const k = symbolVon(o), n = nameVon(o), eigen = k !== WERK || n !== NAME || o.farbe !== 'gruen', setz = (sel, a, v) => { const e = document.querySelector(sel); if (e && e.getAttribute(a) !== v) e.setAttribute(a, v) }
  setz('link[rel=icon]', 'href', bild(k)); setz('link[rel=apple-touch-icon]', 'href', bild(k)); setz('meta[name=apple-mobile-web-app-title]', 'content', n)
  setz('link[rel=manifest]', 'href', 'manifest.webmanifest' + (eigen ? '?' + werte(o) : '')); document.title = n === NAME ? 'Poker und Skat' : n
}
// Link, der die Auswahl mitbringt: Auf dem iPhone hat die App auf dem Startbildschirm einen anderen Speicher als Safari
export const link = o => location.origin + location.pathname + '#' + werte(o)
export function ausLink() {
  const q = new URLSearchParams(location.hash.slice(1)); if (!q.has('symbol')) return null
  try { history.replaceState(history.state, '', location.pathname + location.search) } catch (e) { /* egal */ }
  return { zeichen: symbolVon({ zeichen: q.get('symbol') }), titel: sauber(q.get('name')), ...(FARBEN[q.get('farbe')] ? { farbe: q.get('farbe') } : {}) }
}
export const fest = () => navigator.standalone === true || ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode: ${m})`).matches && !document.fullscreenElement)
export const apfel = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// Manche iPhones legen die App unter Uhrzeit und Akku, melden den Platz dafuer aber mit 0. Dann gilt die Hoehe, die zu dieser Bildschirmgroesse gehoert
const UHR = { 956: 62, 932: 59, 926: 47, 912: 68, 896: 48, 874: 62, 852: 59, 844: 47, 812: 50, 736: 20, 667: 20, 568: 20 }
export function uhrPlatz(gemeldet, hoch, aus) {
  if (!apfel() || !fest() || !hoch || gemeldet > 0 || aus) return 0
  const lang = Math.max(screen.width, screen.height); return UHR[lang] ?? (lang > 960 ? 24 : lang >= 780 ? 54 : 20)
}
