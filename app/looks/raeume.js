// Weitere Raeume fuer die Kanzlerrunde: Talkshow, Nachrichtenstudio, Plenarsaal. Frei nachempfunden, ohne echte Logos.
// Die Figuren sitzen bei 1/6, 1/2 und 5/6 der Breite; was man erkennen soll, steht oben oder in den zwei Luecken dazwischen
import { svg, c, p, l, r, e, rand, id, lin, rad, pip } from './basis.js'
const T = (x, y, s, f, t, a = '') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${f}" font-family="Barlow Semi Condensed, sans-serif" font-weight="700" ${a}>${t}</text>`
const mass = (w, h) => { const breit = w > 300; return { breit, u: Math.min(h / 165, w / (breit ? 390 : 130)), gx: breit ? [w * .335, w * .665] : [w * .16, w * .84] } }

// Spaetabends beim Talk: dunkles Studio, Leuchtwand, Lichtring, Publikum
export function talk(w, h) {
  const { breit, u, gx } = mass(w, h), g = id(), s = id(), q = rand(7), boden = h * .74
  let o = r(0, 0, w, h, `url(#${g})`)
  const n = Math.max(5, Math.round(w / (26 * u))), b = w / n
  for (let i = 0; i < n; i++) { const hoch = h * (.16 + q() * .1), warm = i % 4 === 1; o += r(i * b + 2, hoch, b - 4, boden - hoch, warm ? '#c9622a' : ['#1c4f8f', '#17407a', '#235fa6'][i % 3], 2, `opacity="${warm ? .8 : .75}"`)
    for (let j = 0; j < 5; j++) o += r(i * b + 2, hoch + (boden - hoch) * j / 5, b - 4, 1.4, '#0b1730', 0, 'opacity=".6"'); o += r(i * b + 4, hoch + 3, 2, boden - hoch - 6, '#fff', 1, 'opacity=".16"') }
  // Scheinwerfer unter der Decke
  o += r(0, h * .07, w, 3 * u, '#05080f'); for (let i = 0; i < (breit ? 6 : 3); i++) { const x = w * (i + .5) / (breit ? 6 : 3); o += p(`M${x - 5 * u} ${h * .07 + 12 * u}L${x - 34 * u} ${boden}H${x + 34 * u}L${x + 5 * u} ${h * .07 + 12 * u}Z`, `url(#${s})`) + r(x - 6 * u, h * .07, 12 * u, 13 * u, '#10151f', 3) + e(x, h * .07 + 13 * u, 6 * u, 2.4 * u, '#fff3cf') }
  // Publikum im Halbdunkel
  for (let z = 0; z < 2; z++) for (let i = -1; i < w / (17 * u) + 1; i++) { const x = (i + (z ? .5 : 0)) * 17 * u + q() * 3, y = boden - (14 - z * 13) * u; o += c(x, y, 5.6 * u, z ? '#0a1222' : '#16233f') + p(`M${x - 9 * u} ${y + 18 * u}q0-12 ${9 * u}-12t${9 * u} 12Z`, z ? '#0a1222' : '#16233f') }
  o += r(0, boden + 8 * u, w, h, '#0c1424') + r(0, boden + 8 * u, w, 2.5 * u, '#ff9a4d')
  // Leuchtschrift
  const schild = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">` + r(-39, -22, 78, 44, '#0a1222', 8, 'stroke="#ffb35c" stroke-width="2.6"') + T(0, -5, 13, '#ffd9a6', 'SPÄT BEI') + T(0, 15, 21, '#fff6e4', 'MARKUS', 'textLength="62" lengthAdjust="spacingAndGlyphs"') + '</g>'
  o += breit ? schild(gx[0], h * .38, u * .82) + `<g transform="translate(${gx[1]} ${h * .38}) scale(${u * .82})">` + c(0, 0, 25, '#0a1222', 'stroke="#ffb35c" stroke-width="2.6"') + p('M-16-9q0-6 6-6h20q6 0 6 6v9q0 6-6 6h-8l-9 8v-8h-3q-6 0-6-6Z', '#fff6e4') + [-7, 0, 7].map(x => c(x, -4.5, 2.1, '#c9622a')).join('') + '</g>' : schild(w / 2, h * .16, u * .8)
  return svg(w, h, `<defs>${lin(g, [[0, '#070c18'], [1, '#14284f']])}${lin(s, [[0, '#ffe9b8', .3], [1, '#ffe9b8', 0]])}</defs>${o}`)
}

// Nachrichten um acht: blaue Medienwand mit Weltkarte, Uhr und Laufband
const LAND = ['M8 20l10-7 18-3 12 4-6 8-9 3-3 9-8 3-3-7-9-4Z', 'M33 42l9 1 7 8-4 11-6 9-4-12-4-9Z', 'M74 16l9-6 9 2 2 7-7 6-10 1-5-4Z', 'M74 32l13-3 11 7-3 12-8 13-6-10-8-8Z', 'M97 12l16-6 26 3 9 7-8 9-6 9-9 2-5 9-6-10-10-4-7-9Z', 'M132 52l12-4 7 7-6 8-12-2Z', 'M52 5l10-3 5 5-8 6Z']
export function nachrichten(w, h) {
  const { breit, u, gx } = mass(w, h), g = id(), s = id(), wy = h * .1, wh = h * .58, kb = Math.min(w * .94, wh * 2.5)
  let o = r(0, 0, w, h, `url(#${g})`) + c(w / 2, h * .4, w * .42, `url(#${s})`)
  for (let i = 0; i < 9; i++) o += r(0, wy + wh * i / 9, w, 1, '#8fc4f2', 0, 'opacity=".2"')
  for (let i = 1; i < (breit ? 8 : 3); i++) o += r(w * i / (breit ? 8 : 3), 0, 1.2, h * .74, '#0a2a5c', 0, 'opacity=".5"')
  const k = kb / 160; o += `<g transform="translate(${w / 2 - 80 * k} ${wy + (wh - 74 * k * .8) / 2}) scale(${k} ${k * .8})" opacity=".8">` + LAND.map(d => p(d, '#7db8ee', 'stroke="#a9d3f8" stroke-width="1" stroke-linejoin="round"')).join('') + '</g>'
  o += l(`M${-w * .05} ${h * .5}Q${w * .5} ${h * .12} ${w * 1.05} ${h * .5}`, '#d6ecff', 2 * u, 'opacity=".45"') + l(`M${-w * .05} ${h * .58}Q${w * .5} ${h * .24} ${w * 1.05} ${h * .58}`, '#d6ecff', 1.2 * u, 'opacity=".35"')
  // Pult-Kante mit Laufband
  const y = h * .76; o += r(0, y, w, h, '#0c2a57') + r(0, y, w, 3 * u, '#cfe6fb') + r(0, y + 7 * u, w, 13 * u, '#f3f8fd') + r(0, y + 7 * u, w * .2, 13 * u, '#c8202b')
  for (let x = w * .25, i = 0; x < w; x += 24 * u, i++) o += `<g fill="${i % 2 ? '#c8202b' : '#1a2740'}">${pip('cshd'[[0, 2, 1, 3][i % 4]], x, y + 13.5 * u, 9 * u)}</g>`
  const uhr = (x, yy, z) => `<g transform="translate(${x} ${yy}) scale(${z})">` + c(0, 0, 25, '#f3f8fd', 'stroke="#0c2a57" stroke-width="4"') + [...Array(12)].map((_, i) => `<rect x="-1" y="-20.500" width="2" height="${i % 3 ? 3 : 5.5}" fill="#1a2740" transform="rotate(${i * 30})"/>`).join('') + l('M0 0L-10.500 6', '#1a2740', 3.6) + l('M0 2V-16', '#1a2740', 2.6) + l('M0 5V-17', '#c8202b', 1.2) + c(0, 0, 2.6, '#c8202b') + '</g>'
  const schild = (x, yy, z) => `<g transform="translate(${x} ${yy}) scale(${z})">` + r(-37, -21, 74, 27, '#f3f8fd', 4) + T(0, -1, 21, '#12386f', 'TAGES', 'letter-spacing="1"') + r(-37, 6, 74, 20, '#c8202b', 4) + T(0, 21.500, 16.500, '#fff', 'SHOW', 'letter-spacing="5"') + '</g>'
  o += breit ? schild(gx[0], h * .4, u * .8) + uhr(gx[1], h * .42, u * .88) : schild(w / 2, h * .15, u * .82)
  return svg(w, h, `<defs>${lin(g, [[0, '#0d2f66'], [.6, '#1f63b4'], [1, '#0d2f66']])}${rad(s, [[0, '#7fc0ff', .6], [1, '#7fc0ff', 0]])}</defs>${o}`)
}

// Plenarsaal: helle Wand, ein rundlicher Fantasie-Adler (kein amtliches Wappen), Fahnen, blaue Sitzreihen
const adler = p('M0-40q9 0 10 9l9 4-10 4q2 6 8 6q22-4 34-22q5 10 2 18l9-3q-1 10-7 15l7 1q-5 9-13 11l5 4q-9 6-20 4q-6 10-14 14l8 15-10-3-6 10-12 8-12-8-6-10-10 3 8-15q-8-4-14-14q-11 2-20-4l5-4q-8-2-13-11l7-1q-6-5-7-15l9 3q-3-8 2-18q12 18 34 22q8 0 8-6q-4-6-1-12q3-5 9-5Z', '#8f9aa3') + c(3, -31, 1.900, '#f1efe8') + l('M-14 4q4 4 8 0M6 4q4 4 8 0M-4 13q4 4 8 0M-30-8q6 6 14 5M30-8q-6 6-14 5M-28 1q7 5 14 3M28 1q-7 5-14 3', '#c9d0d4', 1.800)
export function plenum(w, h) {
  const { breit, u, gx } = mass(w, h), g = id(), m = w / 2, sitz = h * .6
  let o = r(0, 0, w, h, `url(#${g})`); const n = Math.max(4, Math.round(w / (30 * u))), b = w / n
  for (let i = 0; i <= n; i++) o += r(i * b - .8, 0, 1.6, sitz, '#b9b5a8', 0, 'opacity=".7"') + r(i * b + 2, 0, b * .3, sitz, '#fff', 0, 'opacity=".22"')
  for (let i = 0; i < (breit ? 5 : 2); i++) { const x = w * (i + .5) / (breit ? 5 : 2); o += r(x - 16 * u, h * .025, 32 * u, 4 * u, '#fffbe8', 2) }
  // Adler gross genug, dass die Fluegel hinter der mittleren Figur hervorschauen
  const k = breit ? Math.min(w * .0037, h * .0098) : u * 1.12; o += `<g transform="translate(${m} ${breit ? h * .34 : h * .27}) scale(${k} ${k * .84})">${adler}</g>`
  // Fahnen
  const fahne = (x, f, z) => l(`M${x} ${h * .15}V${sitz + 8 * u}`, '#8a6a34', 2.600 * u) + c(x, h * .15, 3 * u, '#e0ae45') + `<g transform="translate(${x} ${h * .175}) scale(${z * u} ${u})">${f}</g>`
  const D = p('M0 0q9 4 18 0l2 56q-10 5-20 0Z', '#e8b630') + p('M0 0q9 4 18 0l1.400 38q-10 5-19.400 0Z', '#c8202b') + p('M0 0q9 4 18 0l.7 19q-9 5-18.700 0Z', '#23222b'), E = p('M0 0q9 4 18 0l2 56q-10 5-20 0Z', '#1f4aa0') + [...Array(8)].map((_, i) => c(9.500 + Math.cos(i * Math.PI / 4) * 6, 27 + Math.sin(i * Math.PI / 4) * 7, 1.300, '#ffd94a')).join('')
  o += breit ? fahne(gx[0] + 13 * u, D, -1) + fahne(gx[1] - 13 * u, E, 1) : ''
  // Regierungsbank und Sitzreihen
  o += r(0, sitz, w, h, '#d8d3c4') + r(0, sitz, w, 3 * u, '#f7f4ea')
  for (let z = 0; z < 3; z++) { const s = (.8 + z * .16) * u, y = sitz + (5 + z * 15) * u, d = 25 * s; for (let i = -1; i < w / d + 1; i++) { const x = (i + (z % 2 ? .5 : 0)) * d; o += r(x + 1.5 * s, y, 22 * s, 26 * s, '#4b5bb0', 6 * s) + r(x + 4 * s, y + 3 * s, 17 * s, 5 * s, '#7886d0', 2.5 * s) } o += r(0, y + 13 * u, w, 5 * u, '#a9a390') + r(0, y + 13 * u, w, 1.2 * u, '#efeadb') }
  return svg(w, h, `<defs>${lin(g, [[0, '#f0ede2'], [1, '#cfccc0']])}</defs>${o}`)
}
