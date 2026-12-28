// Haende in Worten, Ziehmoeglichkeiten und die fuenf Karten, die zaehlen
import { rate, kind } from './hand.js'
const ONE = ['Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Bube', 'Dame', 'König', 'Ass']
const MANY = ['Zweier', 'Dreier', 'Vierer', 'Fünfer', 'Sechser', 'Siebener', 'Achter', 'Neuner', 'Zehner', 'Buben', 'Damen', 'Könige', 'Asse']
const hi = m => 31 - Math.clz32(m)
export function say(v) {
  const k = kind(v), r = v & 0xfffff, a = r >> 13, b = r >> 4 & 15
  return [() => `Hohe Karte ${ONE[hi(r)]}`, () => `Paar ${MANY[a]}`, () => `Zwei Paare, ${MANY[r >> 8 & 15]} und ${MANY[b]}`, () => `Drilling ${MANY[a]}`, () => `Straße bis ${ONE[r]}`, () => `Flush, ${ONE[hi(r)]} hoch`, () => `Full House, ${MANY[b]} und ${MANY[r & 15]}`, () => `Vierling ${MANY[a]}`, () => r === 12 ? 'Royal Flush' : `Straight Flush bis ${ONE[r]}`][k]()
}
// Was hat der Spieler gerade? hole: zwei Karten, board: 0 bis 5
export function helpText(hole, board) {
  const [a, b] = [...hole].sort((x, y) => y - x)
  if (!board.length) return a >> 2 === b >> 2 ? `Paar ${MANY[a >> 2]}` : `${ONE[a >> 2]} und ${ONE[b >> 2]}${(a & 3) === (b & 3) ? ', gleiche Farbe' : ''}`
  const all = [...hole, ...board], v = rate(all), t = say(v), k = kind(v), open = k > 0 && board.length > 2 && say(rate(board)) === t; let fl = 0, st = 0
  if (board.length < 5) for (let c = 0; c < 52; c++) if (!all.includes(c)) { const n = kind(rate([...all, c])), o = kind(rate([...board, c])); if (n > k && n > o) { if (n === 5 || n === 8) fl++; else if (n === 4) st++ } }
  const chance = k < 5 && fl >= 7 ? 'Flush' : k < 4 && st >= 6 ? 'Straße' : ''
  return t + (open ? ' (liegt für alle)' : '') + (chance ? `, ${chance} möglich` : '')
}
export function five(cards) { // die beste Auswahl von fuenf Karten
  const v = rate(cards), n = cards.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x = cards.filter((_, k) => k !== i && k !== j); if (rate(x) === v) return x } return cards
}
