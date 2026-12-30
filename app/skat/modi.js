// Spielarten beim Skat. lang: Laenge waehlbar, wert: zaehlt fuer Wertung und gewonnene Partien
import { listPoints } from '../engine.js'
export const MODI = {
  partie: { name: 'Partie', text: 'Eine feste Zahl Spiele, die meisten Punkte gewinnen.', lang: 1, wert: 1 },
  bier: { name: 'Bierlachs', text: 'Es gibt nur Minuspunkte. Wer zuerst bei −301 ist, hat verloren.' },
  ramsch: { name: 'Ramschrunde', text: 'Nur Ramsch, ohne Reizen. Wer die meisten Augen hat, bekommt sie als Minus.', lang: 1 }
}
export const GRENZE = -301, LAENGEN = [3, 12, 24, 36]
export const art = m => MODI[m?.art] ? m.art : 'partie' // Partien von frueher haben keine art
export const titel = m => art(m) === 'bier' ? `Spiel ${m.n}` : `Spiel ${m.n} von ${m.len}`
// Bierlachs: Gewinnt der Alleinspieler, schreiben die beiden anderen den Spielwert als Minus an. Verliert er, schreibt er doppelt an
export function punkte(m, r, declarer) {
  const s = listPoints(r, declarer, art(m) === 'bier' ? false : m.seeger); if (art(m) !== 'bier') return s
  const plus = s.findIndex(x => x > 0); return plus < 0 ? s : s.map((x, p) => p === plus ? 0 : -s[plus])
}
export const vorbei = m => art(m) === 'bier' ? m.sum.some(x => x <= GRENZE) : m.n >= m.len
