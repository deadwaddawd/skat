import { INK, svg, c, p, l, r, e, rand, id, lin, rad, face, mouth, head, cheeks, pip, rueck } from './basis.js'
const GOLD = '#d9ab4e', GOLD2 = '#8f6723', WEIN = '#7a2134', NACHT = '#14213c'
export const name = 'Nachtzug', satz = 'Art déco bei Mondschein, Samt und Messing'
export const farben = { tisch: '#6b1f31', tischRand: '#3a101c', holz: '#4a2119', akzent: GOLD, akzentSchatten: GOLD2, knopf: '#1f3157', knopfSchatten: '#0f1a33', papier: '#f7efdd', schriftAufTisch: '#fbf0d9', schriftAufPapier: '#241a2b', rot: '#b3243a', schwarz: '#1a2440' }
export const schrift = { titel: 'Limelight', hand: 'Kalam' }
export const leute = { mia: ['Vera', 'Krimiautorin, beobachtet alles'], otto: ['Anton', 'Schaffner, geht auf Nummer sicher'], lena: ['Comtesse', 'reizt gern hoch'] }
export const figur = {
  // Vera: Topfhut, schwarzer Bob, Perlen
  mia: m => p('M46 116q-6-66 54-68t54 68q2 20-8 26q-14 4-22-6H76q-8 10-22 6q-10-6-8-26Z', '#1d1a26')
    + p('M30 200q2-42 48-52h44q46 10 48 52Z', '#24375f') + p('M78 146l22 34 22-34 10 6-32 48-32-48Z', '#f3e6cc') + p('M66 150l-14 10 30 40h12ZM134 150l14 10-30 40h-12Z', '#182747')
    + head('#f3c9a6', '#d79f7c', 38, 0)
    + p('M60 100q-4-28 8-36h64q12 8 8 36q-4-14-10-22q-30 8-60 0q-6 8-10 22Z', '#1d1a26') + p('M61 96q-10 24 6 34q-2-18 2-34ZM139 96q10 24-6 34q2-18-2-34Z', '#1d1a26')
    + p('M50 78q-4-56 50-58t50 58q-50 12-100 0Z', WEIN) + p('M46 82q-2-8 4-14q50 13 100 0q6 6 4 14q-54 14-108 0Z', '#5c1626') + p('M50 72q50 13 100 0v-7q-50 12-100 0Z', GOLD) + `<g transform="translate(136 62)">${p('M0 0q-14-14-4-26q8 8 4 26Zq0-20 14-22q2 14-14 22Zq16-8 22 4q-10 8-22-4Z', GOLD)}${c(0, 0, 4, '#f7e5b4')}</g>` + l('M62 40q10-14 30-15', '#a03a50', 4)
    + cheeks('#e08a72', 114) + face(m, { y: 98, bw: 2.6, lash: 1, iris: '#4f7f8f', up: 1 }) + l('M100 102q-5 9 1 10', '#c08462') + mouth(m, 122, '#a11f32')
    + l('M80 146q20 26 40 0', '#fff7e6', 6, 'stroke-dasharray=".1 7"') + c(127, 119, 1.8, '#5a2c22'),
  // Anton: Schirmmuetze, Koteletten, Trillerpfeife
  otto: m => p('M20 200q0-46 52-56h56q52 10 52 56Z', '#22365f') + p('M78 142l22 24 22-24 8 10-30 48-30-48Z', '#f5ead4') + p('M96 160h8l5 40H91Z', WEIN) + p('M70 146l-14 8 34 46h6ZM130 146l14 8-34 46h-6Z', '#182a4e') + l('M34 162l22-9M166 162l-22-9', GOLD, 7) + c(66, 184, 4, GOLD) + c(134, 184, 4, GOLD)
    + p('M84 118h32v34q-16 14-32 0Z', '#c47d5a') + c(54, 100, 10, '#e2a07a') + c(146, 100, 10, '#e2a07a') + p('M56 80q0-38 44-38t44 38v30q-4 34-44 34t-44-34Z', '#e2a07a') + p('M144 80v30q-4 34-44 34q32-14 32-60Z', '#c47d5a', 'opacity=".35"')
    + p('M54 78h10q2 26 4 34q4 14 16 16q-6 10-16 6q-14-8-14-30ZM146 78h-10q-2 26-4 34q-4 14-16 16q6 10 16 6q14-8 14-30Z', '#a9a49c') + l('M60 96q1 18 8 28M140 96q-1 18-8 28', '#8a857e', 2)
    + p('M44 54q4-32 56-34t56 34q-4 14-16 18H60q-12-4-16-18Z', '#22365f') + p('M56 64h88v14H56Z', WEIN) + l('M56 65h88M56 77h88', GOLD, 2.5) + p('M54 78q46-10 92 0q2 10-6 12q-40-12-80 0q-8-2-6-12Z', '#0f172b') + l('M64 83q36-8 72 0', '#3b4a6b', 2.5)
    + p('M100 40l5 9 10 1-7 7 2 10-10-5-10 5 2-10-7-7 10-1Z', GOLD) + l('M56 44q12-12 30-14', '#3d568a', 4)
    + cheeks('#cf5e48', 116) + face(m, { y: 101, brow: '#8a857e', bw: 6.5, dx: 20, up: -3 }) + p('M100 103q-12 14-7 19q7 5 14 0q5-5-7-19Z', '#cd8562') + mouth(m, 129)
    + l('M126 146q12 14 6 26', GOLD, 2.5) + r(122, 168, 20, 10, GOLD, 5) + c(127, 173, 6, GOLD) + c(127, 173, 2.4, GOLD2),
  // Comtesse: Turban mit Feder, Pelz, grosse Ohrringe
  lena: m => p('M118 34q34-40 52-20q8 22-34 38Z', '#2d6d70') + l('M124 40q22-22 42-24M136 30l4-14M148 23l6-10M140 34l18-2', '#6fb2ab', 2.5)
    + p('M40 200q0-36 42-50h36q42 14 42 50Z', '#2d6d70') + p('M80 140h40l-8 60H88Z', '#f0c39d')
    + `<g fill="#efe3d3">${[[42, 176, 20], [58, 160, 19], [76, 152, 15], [124, 152, 15], [142, 160, 19], [158, 176, 20], [38, 196, 20], [162, 196, 20], [70, 178, 14], [130, 178, 14], [66, 196, 13], [134, 196, 13]].map(q => c(q[0], q[1], q[2], '#efe3d3')).join('')}</g><g opacity=".5">${l('M36 172l6 10M52 154l5 11M66 168l4 11M148 154l-5 11M164 172l-6 10M134 168l-4 11M44 192l6 6M156 192l-6 6', '#b7a48f', 3)}</g>`
    + head('#f0c39d', '#cf9670', 38) + p('M60 88q-2 26-8 32q-6-10 0-34ZM140 88q2 26 8 32q6-10 0-34Z', '#6d2c1c') + l('M64 84q-8 18 2 26q6 2 5-4M136 84q8 18-2 26q-6 2-5-4', '#6d2c1c', 5)
    + p('M52 80q-6-54 50-56t46 56q-22-20-48-14t-48 14Z', '#b8862f') + p('M52 80q8-30 48-40q-12 18-2 27q-24 1-46 13ZM148 80q-6-28-48-40q18 14 10 27q22 2 38 13Z', '#d9ab4e') + l('M62 62q12-18 34-22M138 62q-10-14-28-20M72 32q14-8 34-6', '#f3d489', 2.5)
    + p('M100 34l11 14-11 16-11-16Z', '#2d6d70') + p('M100 34l11 14H89Z', '#58a39c') + l('M100 34l11 14-11 16-11-16Z', '#f7e5b4', 2.5)
    + cheeks('#dd6f62') + face(m, { y: 95, bw: 3, brow: '#6d2c1c', lash: 1, iris: '#4c8a62', up: 2 }) + (m === 'froh' ? '' : l('M72 84q9-5 17 0M111 84q9-5 17 0', '#4f9a92', 4, 'opacity=".55"')) + l('M98 101q-5 9 3 10', '#c78a66') + mouth(m, 122, '#b0182f')
    + `<g class="ohr">${[61, 139].map(x => c(x, 112, 4, GOLD) + p(`M${x} 114l8 14-8 12-8-12Z`, '#c22f46') + l(`M${x} 114l8 14-8 12-8-12Z`, GOLD, 2)).join('')}</g>`,
}
// Maskottchen: der Bordkater mit Pagenkaeppi
export const tier = () => p('M46 200q0-40 54-44q54 4 54 44Z', WEIN) + c(100, 172, 4.5, GOLD) + c(100, 190, 4.5, GOLD) + l('M72 164q28 12 56 0', GOLD, 4)
  + p('M44 104l-4-62 40 22h40l40-22-4 62q0 54-56 54t-56-54Z', '#23202e') + p('M52 74l-3-18 16 10ZM148 74l3-18-16 10Z', '#c9707b') + p('M62 132q14-14 38-2q24-12 38 2q-8 24-38 24t-38-24Z', '#f3ecdf')
  + [76, 124].map(x => `<g class="auge">${e(x, 104, 13, 12, '#f2c84f')}${e(x, 104, 4, 10, INK)}${c(x + 3, 99, 2.5, '#fff')}</g>`).join('') + p('M92 126h16l-8 9Z', '#c9707b') + l('M100 135v5q-6 8-14 3M100 140q6 8 14 3', INK, 3.2) + l('M34 122l26 6M34 138l26-2M166 122l-26 6M166 138l-26-2', '#f3ecdf', 2.4)
  + p('M70 62l6-32h48l6 32q-30 10-60 0Z', WEIN) + e(100, 30, 24, 6, '#94304a') + l('M71 58q29 10 58 0', GOLD, 5) + l('M78 56q0 0 0 0', GOLD)
export function szene(w, h) {
  const g = id(), s = id(), k = id(), q = rand(7), nW = w > 300 ? 3 : 1, gw = w / nW, ww = gw * .74, wh = h * .56, y = h * .12; let d = lin(g, [[0, '#0d1730'], [.6, '#24416e'], [1, '#5b7f9c']]) + rad(s, [[0, '#ffd98c', .75], [1, '#ffd98c', 0]]), o = r(0, 0, w, h, '#4a2119')
  for (let i = 0; i < w; i += 13) o += r(i, 0, 1, h, '#5d2c20', 0, 'opacity=".6"')
  o += r(0, 0, w, h * .055, '#331510') + r(0, h * .055, w, 2, GOLD)
  for (let i = 0; i < nW; i++) {
    const x = i * gw + (gw - ww) / 2, R = Math.min(ww * .22, 26), ci = k + i, big = nW === 1 || i === 1
    d += `<clipPath id="${ci}"><rect x="${x}" y="${y}" width="${ww}" height="${wh}" rx="${R}"/></clipPath>`
    let b = r(x, y, ww, wh, `url(#${g})`)
    for (let j = 0; j < 16; j++) b += c(x + q() * ww, y + q() * wh * .55, .6 + q() * 1.1, '#fff6da', `opacity="${(.4 + q() * .6).toFixed(2)}"`)
    if (big) b += c(x + ww * .68, y + wh * .24, ww * .24, '#fff1c4', 'opacity=".13"') + c(x + ww * .68, y + wh * .24, ww * .125, '#fdf0c9') + c(x + ww * .64, y + wh * .21, ww * .025, '#e6d3a0') + c(x + ww * .71, y + wh * .27, ww * .035, '#e6d3a0')
    const H = (a, t, f) => p(`M${x} ${y + wh}V${y + wh * a}Q${x + ww * .28} ${y + wh * (a - t)} ${x + ww * .55} ${y + wh * a}T${x + ww} ${y + wh * (a - t * .4)}V${y + wh}Z`, f)
    b += H(.66, .26, '#34557c') + H(.78, .16 * (i % 2 ? 1 : -1), '#1e3658') + H(.9, .1, '#0f1d36')
    for (let j = 0; j < 3; j++) { const tx = x + ww * (.12 + q() * .76), ty = y + wh * .88; b += r(tx, ty, 2.4, 2.4, '#ffd98c') }
    b += p(`M${x + ww * .1} ${y}h${ww * .16}l${-ww * .3} ${wh}h${-ww * .16}Z`, '#fff', 'opacity=".07"')
    const cw = ww * .17
    b += [0, 1].map(z => { const a = z ? x + ww : x, v = z ? -1 : 1; return p(`M${a} ${y}h${v * cw * 1.5}q${-v * cw * .1} ${wh * .4} ${-v * cw * .9} ${wh * .56}q${v * cw * .5} ${wh * .2} ${v * cw * .3} ${wh * .46}H${a}Z`, WEIN) + l(`M${a + v * cw * .5} ${y}q${-v * 1} ${wh * .3} ${-v * cw * .2} ${wh * .55}M${a + v * cw} ${y}q0 ${wh * .3} ${-v * cw * .55} ${wh * .55}`, '#56121f', 1.6) + r(Math.min(a, a + v * cw * .72), y + wh * .55, cw * .72, 3.5, GOLD, 1.5) }).join('')
    o += `<g clip-path="url(#${ci})">${b}</g>` + r(x, y, ww, wh, 'none', R, `stroke="${GOLD2}" stroke-width="6"`) + r(x, y, ww, wh, 'none', R, `stroke="${GOLD}" stroke-width="3"`)
  }
  const py = y + wh + h * .07
  o += r(0, py, w, h, '#3a1812') + r(0, py, w, 3, GOLD) + r(0, py + 7, w, 1, GOLD2)
  for (let x = gw / 2; x < w + 40; x += nW === 1 ? w : gw / 2) { const R = Math.min(gw * .24, h - py - 12); for (const a of [-60, -40, -20, 0, 20, 40, 60]) o += l(`M${x} ${h}L${x + Math.sin(a * Math.PI / 180) * R} ${h - Math.cos(a * Math.PI / 180) * R}`, '#8f6723', 1.6, 'opacity=".55"') }
  const u = Math.min(wh, 110), ly = y + wh * .36
  for (const x of nW === 1 ? [] : [gw, gw * 2]) o += c(x, ly - u * .1, u * .55, `url(#${s})`) + r(x - 2, ly, 4, u * .26, GOLD) + p(`M${x - 10} ${ly + 3}l-5 ${-u * .24}q15-8 30 0l-5 ${u * .24}Z`, '#fbe3ae') + l(`M${x - 4} ${ly}l-2 ${-u * .2}M${x + 4} ${ly}l2 ${-u * .2}`, GOLD, 1.5) + r(x - 11, ly + 1, 22, 4, GOLD, 2)
  return svg(w, h, `<defs>${d}</defs>${o}`)
}
export function tisch(w, h) {
  const g = id(), m = Math.min(w, h) * .035, f = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})" opacity=".55">${[10, 28, 45, 62, 80].map(t => l(`M0 0L${Math.cos(t * Math.PI / 180) * 44} ${Math.sin(t * Math.PI / 180) * 44}`, GOLD, 1.4)).join('') + l('M50 0A50 50 0 0 1 0 50M32 0A32 32 0 0 1 0 32', GOLD, 1.4)}</g>`
  return svg(w, h, `<defs>${rad(g, [[0, '#8e3147'], [.6, '#6b1f31'], [1, '#3f121f']], 'cx=".5" cy=".42" r=".75"')}</defs>` + r(0, 0, w, h, `url(#${g})`) + r(m, m, w - 2 * m, h - 2 * m, 'none', 4, `stroke="${GOLD}" stroke-width="1.6" opacity=".6"`) + r(m + 5, m + 5, w - 2 * m - 10, h - 2 * m - 10, 'none', 2, `stroke="${GOLD}" stroke-width=".8" opacity=".45"`) + f(m, m, 0) + f(w - m, m, 90) + f(w - m, h - m, 180) + f(m, h - m, 270))
}
export const tresen = (w, h) => { const g = id(); return svg(w, h, `<defs>${lin(g, [[0, '#8a4a30'], [.2, '#6b3322'], [1, '#3a1812']])}</defs>` + r(0, 0, w, h, `url(#${g})`) + r(0, 0, w, 3, GOLD) + r(0, h - 6, w, 2, GOLD2) + [...Array(Math.ceil(w / 60))].map((_, i) => p(`M${i * 60 + 30} ${h * .35}l9 ${h * .18}-9 ${h * .18}-9-${h * .18}Z`, GOLD2, 'opacity=".7"')).join('')) }
// Karten: Herr mit Zylinder, Dame mit Stirnband, Page
const S = '#f3c9a6'
export function bild(w, k, f) {
  const B = GOLD, rot = 'hd'.includes(k), H = { h: '#b5702c', d: '#5a2c1c', s: '#23202e', c: '#6a4a2e' }[k]
  let o = [...Array(9)].map((_, i) => l(`M60 104L${60 + Math.sin((i - 4) * .34) * 110} ${104 - Math.cos((i - 4) * .34) * 98}`, B, 1.6, 'opacity=".45"')).join('')
  const eyes = c(52, 47, 2.4, INK) + c(68, 47, 2.4, INK) + l('M60 48q-3 6 1 6', '#c08462', 1.8), kopf = r(43, 28, 34, 40, S, 16)
  if (w === 'K') o += p('M12 104q2-32 34-38h28q32 6 34 38Z', f) + p('M46 66l14 24 14-24 7 6-21 32-21-32Z', '#fffaf0') + p('M60 76l-9-5v10ZM60 76l9-5v10Z', B) + p('M42 40v24h36V40Z', H) + kopf + eyes + l('M46 41q5-3 10 0M64 41q5-3 10 0', H, 2.6) + p('M43 52q4 6 17 4q13 2 17-4q2 22-17 22T43 52Z', H) + l('M55 60q5 3 10 0', '#a11f32', 2.2) + p('M41 30l-2-28h42l-2 28Z', f) + r(40, 21, 40, 6, B) + p('M30 29q30 9 60 0l2 5q-32 10-64 0Z', f) + c(70, 47, 7, 'none', `stroke="${B}" stroke-width="1.8"`) + l('M77 49q5 14 0 26', B, 1.2)
  if (w === 'D') o += p('M20 104q4-28 28-36h24q24 8 28 36Z', f) + p('M48 68q12 18 24 0l4 4q-16 26-32 0Z', S) + p('M33 60q-6-44 27-44t27 44q0 8-8 8H41q-8 0-8-8Z', H) + kopf + p('M41 46q2-20 19-20t19 20q-8-8-19-8t-19 8Z', H) + l('M41 38q19-9 38 0', B, 4.5) + p('M76 36q4-28 24-30q0 22-20 32Z', f) + l('M79 34q8-16 18-24', B, 1.6) + c(77, 37, 4, B) + eyes + l('M47 44l-4-2M73 44l4-2M47 41q5-3 9 0M64 41q5-3 9 0', H, 1.8) + p('M55 59q5 5 10 0q-5-3-10 0Z', '#a11f32') + l('M47 70q13 26 26 0M44 72q16 38 32 0', '#fff7e6', 3, 'stroke-dasharray=".1 4.6"')
  if (w === 'B') o += p('M16 104q2-30 32-36h24q30 6 32 36Z', f) + r(56, 68, 8, 36, B) + [74, 84, 94].map(y => c(46, y, 2.6, B) + c(74, y, 2.6, B)).join('') + l('M24 80l14-6M96 80l-14-6', B, 4) + r(46, 64, 28, 7, '#fffaf0', 2) + p('M41 34h38v18H41Z', H) + kopf + p('M42 42q8-10 36-6v-8H42Z', H) + eyes + l('M47 41q5-3 9-1M64 40q5-2 9 1', H, 2) + l('M54 60q6 4 12 0', '#a11f32', 2.2) + `<g transform="rotate(9 64 20)">${r(46, 10, 34, 19, f, 3)}${r(46, 23, 34, 5, B)}${c(63, 9, 3, B)}</g>` + l('M43 50q2 18 17 18t17-18', B, 1.4)
  return o
}
export const naht = `<path d="M8 104h104" stroke="#f7efdd" stroke-width="4"/><path d="M8 104h104" stroke="${GOLD}" stroke-width="1.6"/><path d="M60 98l6 6-6 6-6-6Z" fill="${GOLD}"/>`
export const rand_ = () => r(3, 3, 94, 136, 'none', 6.5, `stroke="${GOLD}" stroke-width="1"`)
export const ass = (k, f) => '<g transform="translate(65 84) scale(.82) translate(-65 -84)">' + [...Array(16)].map((_, i) => `<path d="M65 ${84 - 28}v-13" stroke="${GOLD}" stroke-width="${i % 2 ? 1.4 : 2.6}" stroke-linecap="round" transform="rotate(${i * 22.5} 65 84)"/>`).join('') + `</g><g class="s${k}" fill="${f}">${pip(k, 65, 84, 44)}</g>`
export const back = () => { let g = r(0, 0, 88, 130, NACHT); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const X = x * 22 + (y % 2 ? 11 : 0) + 11, Y = y * 18 + 18; g += [18, 13, 8].map((R, i) => `<path d="M${X - R * .61} ${Y}a${R * .61} ${R} 0 0 1 ${R * 1.22} 0" fill="${i === 0 ? '#1c2f55' : 'none'}" stroke="${GOLD}" stroke-width="${i ? .8 : 1.3}"/>`).join('') }
  return rueck({ papier: '#f7efdd', linie: GOLD }, g, c(50, 71, 27, WEIN, `stroke="${GOLD}" stroke-width="2.5"`) + `<svg x="27" y="45" width="46" height="46" viewBox="0 0 200 200">${tier()}</svg>`) }
export const trunk = [
  () => svg(48, 60, l('M24 34v18', '#f3ecdf', 3) + e(24, 54, 13, 3.5, '#f3ecdf') + p('M4 8h40q-4 26-20 28Q8 34 4 8Z', '#fff', 'opacity=".35"') + p('M8 16h32q-5 18-16 19Q12 34 8 16Z', '#e9b04d') + l('M4 8q4 26 20 28q16-2 20-28', '#f3ecdf', 2) + c(36, 9, 6, '#c22f46') + l('M36 3q2-3 6-2', '#4f8a5a', 2) + c(20, 24, 1.4, '#fff3cf') + c(26, 20, 1.2, '#fff3cf')),
  () => svg(48, 60, l('M36 32q11-1 9 8t-13 6', GOLD, 4) + p('M8 24h28l-3 28H11Z', '#8a3a1f', 'opacity=".9"') + p('M8 24h28l-1 8H9Z', '#c9733a') + p('M6 34h32l-3 20H9Z', GOLD) + l('M14 36l2 16M22 36v16M30 36l-2 16', GOLD2, 2) + l('M7 20h30', '#fff', 1.5, 'opacity=".6"') + l('M16 14q-4-5 0-9M27 14q-4-5 0-9', '#fff', 2.4, 'opacity=".55" class="dampf"')) ]
