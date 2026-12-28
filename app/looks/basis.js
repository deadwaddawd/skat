// Gemeinsames Werkzeug. Figuren sind 200 x 200 und passen auf dieselben Plaetze wie in der App.
export const INK = '#2a1d1a'
export const svg = (w, h, b, a = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${a}>${b}</svg>`
export const c = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`
export const p = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`
export const l = (d, s, w = 3, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`
export const r = (x, y, w, h, f, rx = 0, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${o}/>`
export const e = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`
export function rand(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647 }
let n = 0; export const id = () => 'r' + n++
export const lin = (i, stops, v = 1) => `<linearGradient id="${i}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, k, a = 1]) => `<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
export const rad = (i, stops, at = '') => `<radialGradient id="${i}" ${at}>${stops.map(([o, k, a = 1]) => `<stop offset="${o}" stop-color="${k}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
// Augen und Brauen fuer vier Stimmungen: ruhig, froh, denkt, sauer
export function face(m, o = {}) {
  const y = o.y || 94, dx = o.dx || 19, k = o.brow || INK, w = o.bw || 4.5, L = 100 - dx, R = 100 + dx, rx = o.rx || 8, ry = o.ry || 8.5; let s = ''
  if (m === 'froh') s += l(`M${L - 8} ${y + 2}q8-10 16 0M${R - 8} ${y + 2}q8-10 16 0`, INK, 4.5)
  else { const px = m === 'denkt' ? 3 : 0, py = m === 'denkt' ? -3 : m === 'sauer' ? 1 : 0
    s += [L, R].map((x, i) => `<g class="auge">${e(x, y, rx, m === 'sauer' ? ry - 2 : ry, '#fffdf6')}${o.iris ? c(x + px, y + py, 5.8, o.iris) : ''}${c(x + px, y + py, o.iris ? 3.4 : 4.8, INK)}${c(x + px + 1.6, y + py - 1.8, 1.5, '#fff')}${o.lash ? l(i ? `M${x - 8} ${y - 6}q9-8 17 0l5-4` : `M${x + 8} ${y - 6}q-9-8-17 0l-5-4`, INK, 3) : ''}</g>`).join('') }
  if (o.brow !== null) { const b = { ruhig: [0, 0], froh: [-3, -3], denkt: [2, -7], sauer: [0, 0] }[m], by = y - 17 - (o.up || 0)
    s += m === 'sauer' ? l(`M${L - 10} ${by - 1}L${L + 9} ${by + 8}M${R + 10} ${by - 1}L${R - 9} ${by + 8}`, k, w) : l(`M${L - 10} ${by + 3 + b[0]}q9-7 19-1M${R - 9} ${by + 2 + b[1]}q10-6 19 1`, k, w) }
  return s
}
export const mouth = (m, y, k = '#8d2f2a') => ({ ruhig: l(`M89 ${y}q11 7 22 0`, k, 4), froh: p(`M84 ${y - 3}q16 5 32 0q-2 18-16 18t-16-18Z`, k) + p(`M87 ${y - 1}q13 4 26 0l-1.5 5q-11 3-23 0Z`, '#fffdf6'), denkt: l(`M91 ${y + 3}q8-5 17-1`, k, 4), sauer: l(`M88 ${y + 6}q12-9 24 0`, k, 4) })[m]
export const head = (s, sh, rx = 40, ears = 1) => p('M84 118h32v34q-16 14-32 0Z', sh) + (ears ? c(100 - rx, 98, 9, s) + c(100 + rx, 98, 9, s) : '') + p(`M${100 - rx} 82q0-42 ${rx}-42t${rx} 42v18q0 38-${rx} 38t-${rx}-38Z`, s) + p(`M${100 + rx} 82v18q0 38-${rx} 38q26-14 ${rx - 12}-56Z`, sh, 'opacity=".35"')
export const cheeks = (k, y = 112) => e(73, y, 9, 6, k, 'opacity=".55"') + e(127, y, 9, 6, k, 'opacity=".55"')
// ---------- Karten ----------
export const PFAD = { h: 'M12 21C5 15 2 11.5 2 7.8 2 4.8 4.3 3 6.8 3 9 3 11 4.3 12 6.4 13 4.3 15 3 17.2 3 19.7 3 22 4.8 22 7.8 22 11.5 19 15 12 21Z', d: 'M12 1.5 20 12 12 22.5 4 12Z', s: 'M12 1.5C15 6.5 21.5 9.5 21.5 14.2c0 4.5-5.8 5.8-8.3 2.3.2 2.5 1 4.3 2.8 6H8c1.800-1.700 2.600-3.500 2.800-6-2.500 3.500-8.300 2.200-8.300-2.300C2.500 9.500 9 6.500 12 1.500Z', c: 'M12 1.500a4.800 4.800 0 0 1 4.200 7.200 4.800 4.800 0 1 1-3 8.200c.2 2.200 1 4 2.800 5.600H8c1.800-1.600 2.600-3.400 2.800-5.600a4.800 4.800 0 1 1-3-8.200A4.800 4.800 0 0 1 12 1.500Z' }
const PIP = { 2: [[.5, 0], [.5, 1]], 3: [[.5, 0], [.5, .5], [.5, 1]], 4: [[0, 0], [1, 0], [0, 1], [1, 1]], 5: [[0, 0], [1, 0], [.5, .5], [0, 1], [1, 1]], 6: [[0, 0], [1, 0], [0, .5], [1, .5], [0, 1], [1, 1]], 7: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [0, 1], [1, 1]], 8: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [.5, .75], [0, 1], [1, 1]], 9: [[0, 0], [1, 0], [0, .33], [1, .33], [.5, .5], [0, .67], [1, .67], [0, 1], [1, 1]], 10: [[0, 0], [1, 0], [.5, .17], [0, .33], [1, .33], [0, .67], [1, .67], [.5, .83], [0, 1], [1, 1]] }
export const pip = (k, x, y, s, f) => `<path d="${PFAD[k]}" transform="translate(${x - s / 2} ${y - s / 2}) ${f ? `rotate(180 ${s / 2} ${s / 2})` : ''} scale(${s / 24})"/>`
// Aufbau wie in der App: grosse Ecke links, damit gefaecherte Karten lesbar bleiben
export function karte(P, k, w) {
  const f = 'hd'.includes(k) ? P.rot : P.schwarz
  let b = r(0, 0, 100, 142, P.papier, 9) + (P.rand ? P.rand() : '') + `<g class="s${k}" fill="${f}"><text x="19" y="37" text-anchor="middle" font-family="Barlow Semi Condensed, sans-serif" font-weight="700" font-size="${w === '10' ? 36 : 41}" letter-spacing="-2">${w}</text>${pip(k, 19, 55, 27)}`
  if (PIP[w]) { const s = +w > 8 ? 17 : 20; b += PIP[w].map(q => pip(k, 51 + q[0] * 32, 23 + q[1] * 96, s, q[1] > .5)).join('') }
  b += '</g>'
  if (w === 'A') b += P.ass(k, f)
  if ('KDB'.includes(w)) { const h = P.bild(w, k, f); b += `<g transform="translate(32 10) scale(.585)"><g>${h}</g><g transform="rotate(180 60 104)">${h}</g>${P.naht || ''}</g>` }
  return svg(100, 142, b)
}
export const rueck = (P, muster, mitte) => svg(100, 142, r(0, 0, 100, 142, P.papier, 9) + `<svg x="6" y="6" width="88" height="130" viewBox="0 0 88 130">${muster}</svg>` + r(6, 6, 88, 130, 'none', 5, `stroke="${P.linie}" stroke-width="2"`) + mitte)
