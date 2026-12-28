import { INK, svg, c, p, l, r, e, rand, id, lin, rad, pip, rueck } from './basis.js'
import { talk, nachrichten, plenum } from './raeume.js'
import { figur as F, kopf } from './kanzlerfiguren.js'
const MESS = '#e0ae45', MESS2 = '#94692a', GRUEN = '#24483d', ROT = '#b9322c', NACHT = '#1f3350'
export const name = 'Kanzlerrunde', satz = 'Berliner Hinterzimmer mit Blick auf die Kuppel'
export const farben = { tisch: '#83502d', tischRand: '#43240f', holz: '#5a331b', akzent: '#f4bd2f', akzentSchatten: '#9c6c0c', knopf: '#24483d', knopfSchatten: '#12281f', papier: '#fbf5e6', schriftAufTisch: '#fff3da', schriftAufPapier: '#2a211b', rot: '#c22b27', schwarz: '#20283a' }
export const schrift = { titel: 'Alfa Slab One', hand: 'Patrick Hand' }
// Spielweise haengt an den Plaetzen und bleibt gleich: mia zaehlt mit, otto mauert, lena reizt mutig
export const leute = { mia: ['Mutti', 'wartet ab und zählt mit'], otto: ['Käpt’n Olaf', 'mauert und weiß von nichts'], lena: ['Fritze', 'reizt gern hoch'] }
export const figur = F
// Maskottchen: ein rundlicher Adler mit Serviette, kein amtliches Wappen
export const tier = () => p('M64 176l-14 18h22ZM136 176l14 18h-22Z', '#e8a126') + p('M44 118q-34 4-38 44q18-2 24-10q2 14 12 22q14-10 18-30ZM156 118q34 4 38 44q-18-2-24-10q-2 14-12 22q-14-10-18-30Z', '#4a3126')
  + e(100, 138, 58, 50, '#6b4735') + l('M66 150q6 8 12 0M88 160q6 8 12 0M112 160q6 8 12 0M124 146q6 8 12 0M78 172q6 6 12 0M104 176q6 6 12 0', '#8d6249', 4)
  + p('M54 78q-2-54 46-54t46 54q2 36-14 46q-8-6-12 4q-10-8-20 2q-10-10-20-2q-4-10-12-4q-16-10-14-46Z', '#fff8ea') + p('M82 26q2-16 14-18q-2 8 4 10q6-12 18-8q-8 6-4 16Z', '#fff8ea')
  + l('M66 98q4 6 8 0M126 98q4 6 8 0M70 112q4 5 8 0M122 112q4 5 8 0', '#dccfb8', 3)
  + [76, 124].map(x => `<g class="auge">${e(x, 74, 11, 11, '#f6c63f')}${c(x, 75, 5.5, INK)}${c(x + 2, 72.500, 2, '#fff')}</g>`).join('') + l('M60 62l28 6M140 62l-28 6', '#4a3126', 6.5)
  + p('M82 88q18-14 36 0q2 14-10 18q-2 12-8 16q-6-4-8-16q-12-4-10-18Z', '#f0a92c') + l('M84 95q8 8 16 6q8 2 16-6', '#b0711a', 3) + p('M68 126q32 18 64 0l-8 16q-10 22-24 28q-14-6-24-28Z', ROT) + l('M74 134q26 12 52 0', '#f3d9b0', 2.5, 'stroke-dasharray="1 6"')
// Glaskuppel und Parlament als Silhouette, u: halbe Breite, Grundlinie bei y
const parlament = (x, y, u) => { const s = u / 100, st = '#cdbb98', dk = '#9a8767', t = (a, b) => `<g transform="translate(${x} ${y}) scale(${s})">${a}${b}</g>`, fe = '#ffdf8c'
  let a = r(-100, -46, 200, 46, st) + r(-104, -50, 208, 6, dk) + [-100, 78].map(q => r(q - 4, -66, 30, 66, st) + r(q - 7, -70, 36, 6, dk) + r(q + 1, -58, 20, 4, dk)).join('')
  for (const q of [-66, -52, -38, 32, 46, 60]) a += r(q - 3, -38, 7, 15, fe, 2) + r(q - 3, -17, 7, 12, fe, 1)
  a += [-91, 91].map(q => r(q - 4, -46, 8, 16, fe, 3) + r(q - 4, -20, 8, 14, fe, 1)).join('')
  a += r(-27, -50, 54, 50, '#dccba8') + p('M-32 -50L0 -66L32 -50Z', '#e6d7b8') + p('M-32 -50h64v4h-64Z', dk) + [-22, -13, -4, 5, 14].map(q => r(q, -44, 5, 40, '#f4e8cd')).join('') + r(-32, -4, 64, 4, dk)
  let k = r(-31, -73, 62, 8, dk) + p('M-29 -73Q-29 -114 0 -118Q29 -114 29 -73Z', '#d7eef2', 'opacity=".9"') + p('M-10 -73L-3 -112H3L10 -73Z', '#ffe9ad') + l('M-20 -73Q-20 -106 0 -117M-10 -73Q-10 -106 0 -117M0 -73V-117M10 -73Q10 -106 0 -117M20 -73Q20 -106 0 -117M-28 -84H28M-26 -94H26M-20 -105H20', '#7e9ba6', 1.3) + l('M-29 -73Q-29 -114 0 -118Q29 -114 29 -73', '#f4fbfb', 2)
  return t(k, a) }
const turm = (x, y, h) => p(`M${x - h * .022} ${y}L${x - h * .008} ${y - h * .72}h${h * .016}L${x + h * .022} ${y}Z`, '#6d7690') + c(x, y - h * .72, h * .06, '#8b94ad') + l(`M${x - h * .058} ${y - h * .72}h${h * .116}`, '#5a627d', h * .012) + l(`M${x} ${y - h * .77}V${y - h}`, '#8b94ad', h * .012) + c(x, y - h, h * .011, '#ff6b57')
export function szene(w, h) {
  const g = id(), s = id(), k = id(), breit = w > 300, hoch = h > 260, fw = breit ? w * (hoch ? .86 : .5) : w * .76, x = (w - fw) / 2, y = hoch ? h * .3 : h * .07, fh = hoch ? h * .4 : h * (breit ? .56 : .5), q = rand(5), by = y + fh * .93
  const d = lin(g, [[0, '#1f3157'], [.55, '#7a5a80'], [.85, '#e58c62'], [1, '#f7bd77']]) + rad(s, [[0, '#ffdc92', .7], [1, '#ffdc92', 0]]) + `<clipPath id="${k}"><rect x="${x}" y="${y}" width="${fw}" height="${fh}"/></clipPath>`
  let o = r(0, 0, w, h, GRUEN)
  for (let i = 6; i < w; i += 22) o += r(i, 0, 9, h, '#2b5548') + p(`M${i + 15.5} ${h * .1 + (i % 44 ? 16 : 0)}l3 5-3 5-3-5Z`, '#4b7a63')
  // Fenster
  let b = r(x, y, fw, fh, `url(#${g})`); for (let j = 0; j < 14; j++) b += c(x + q() * fw, y + q() * fh * .4, .5 + q(), '#fff3cf', `opacity="${(.3 + q() * .6).toFixed(2)}"`)
  b += e(x + fw * .2, y + fh * .52, fw * .16, fh * .03, '#f3a988', 'opacity=".6"') + e(x + fw * .8, y + fh * .4, fw * .13, fh * .025, '#c98a94', 'opacity=".6"')
  const u = Math.min(fw * (breit ? .3 : .44), fh * .72), mx = w / 2
  if (breit) b += turm(x + fw * .11, by, fh * .78)
  b += c(mx, by - u * .9, u * .95, `url(#${s})`) + parlament(mx, by, u)
  for (let j = 0; j < fw; j += 13) { const z = 5 + q() * 6; if (Math.abs(x + j - mx) > u * .98) b += c(x + j, by, z, '#273a3a') } b += r(x, by - 1, fw, fh, '#2f4a37')
  o += `<g clip-path="url(#${k})">${b}</g>` + p(`M${x + fw * .1} ${y}h${fw * .1}l${-fw * .16} ${fh}h${-fw * .04}V${y + fh * .4}Z`, '#fff', 'opacity=".08"')
  o += (breit ? [1 / 6, 5 / 6] : []).map(z => r(x + fw * z - 1.5, y, 3, fh, '#e9dcc0')).join('') + r(x - 3, y - 3, fw + 6, fh + 6, 'none', 2, 'stroke="#8f7650" stroke-width="7"') + r(x - 3, y - 3, fw + 6, fh + 6, 'none', 2, 'stroke="#e9dcc0" stroke-width="4"')
  // Vorhaenge mit Messingstange
  const vw = breit ? Math.min(fw * .11, 34) : fw * .13
  o += [0, 1].map(z => { const a = z ? x + fw + 8 : x - 8, v = z ? -1 : 1; return p(`M${a} ${y - 6}h${v * vw}q${v * 3} ${fh * .5} ${-v * vw * .55} ${fh * .72}q${v * vw * .2} ${fh * .2} ${v * vw * .3} ${fh * .34}H${a - v * 5}Z`, ROT) + l(`M${a + v * vw * .35} ${y - 4}q${v} ${fh * .4} ${-v * vw * .1} ${fh * .7}M${a + v * vw * .7} ${y - 4}q${v} ${fh * .4} ${-v * vw * .35} ${fh * .7}`, '#8d211f', 1.8) + r(Math.min(a - v * 2, a + v * vw * .5), y + fh * .68, vw * .5 + 2, 4, MESS, 2) }).join('')
  o += r(x - 16, y - 9, fw + 32, 4, MESS, 2) + c(x - 16, y - 7, 4.5, MESS) + c(x + fw + 16, y - 7, 4.5, MESS)
  // Holzpaneel
  const py = Math.max(y + fh + 9, h * .7); o += r(0, py, w, h, '#5a331b') + r(0, py, w, 4, '#8d5a34') + r(0, py + 5, w, 1.5, '#39200f')
  for (let i = 0; i < w; i += 52) o += r(i + 5, py + 12, 42, h, '#6b3f22', 2) + r(i + 5, py + 12, 42, h, 'none', 2, 'stroke="#43250f" stroke-width="1.500"')
  return svg(w, h, `<defs>${d}</defs>${o}`)
}
// Das Hinterzimmer ist Raum 0; die anderen kommen im Lauf des Abends dran
export const raeume = [szene, talk, nachrichten, plenum]
export function tisch(w, h) {
  const g = id(), n = Math.max(4, Math.round(w / 95)), pw = w / n, q = rand(11); let o = r(0, 0, w, h, '#83502d')
  for (let i = 0; i < n; i++) { o += r(i * pw, 0, pw, h, ['#8a5530', '#7d4b29', '#85522e', '#79482a'][i % 4]) + r(i * pw - .8, 0, 1.6, h, '#4f2c14')
    for (let j = 0; j < 5; j++) { const a = i * pw + pw * (.12 + j * .19), z = 3 + q() * 5; o += l(`M${a} 0C${a + z} ${h * .3} ${a - z} ${h * .6} ${a + z / 2} ${h}`, j % 2 ? '#9a6239' : '#6a3d20', 1.2, 'opacity=".5"') }
    const ky = h * (.12 + q() * .76), kx = (i + .5) * pw; o += e(kx, ky, 7, 13, '#663a1d', 'opacity=".55"') + e(kx, ky, 3, 7, '#4f2c14', 'opacity=".55"') }
  // Raender von Bierglaesern
  o += [[.14, .4, 24], [.86, .66, 22], [.79, .7, 22]].map(([a, b, R]) => c(w * a, h * b, R, 'none', 'stroke="#4a280f" stroke-width="3" opacity=".22"')).join('')
  return svg(w, h, `<defs>${rad(g, [[0, '#ffcf8a', .2], [.55, '#000', 0], [1, '#1e0d03', .6]], 'cx=".5" cy=".45" r=".78"')}</defs>` + o + r(0, 0, w, h, `url(#${g})`))
}
export const tresen = (w, h) => { const g = id(); return svg(w, h, `<defs>${lin(g, [[0, '#b0733f'], [.25, '#8a5530'], [1, '#4a280f']])}</defs>` + r(0, 0, w, h, `url(#${g})`) + r(0, 0, w, 3, '#d39a5c') + l(`M0 ${h * .45}Q${w * .25} ${h * .35} ${w * .5} ${h * .48}T${w} ${h * .42}M0 ${h * .7}Q${w * .3} ${h * .8} ${w * .6} ${h * .68}T${w} ${h * .74}`, '#5f361b', 1.4, 'opacity=".7"') + r(0, h - 5, w, 2, MESS2)) }
// Karten: Buergermeister mit Amtskette, Abgeordnete, Saaldiener. Die Kreuz-Dame kennt man.
const S = '#f3cba9'
export function bild(w, k, f) {
  const H = { h: '#b5702c', d: '#6a3420', s: '#2a2530', c: '#7c5a36' }[k], hell = 'hd'.includes(k) ? '#f3d9b0' : '#cfd9e6'
  let o = l('M8 26q8 8 0 16M112 26q-8 8 0 16', MESS, 1.6) + [...Array(12)].map((_, i) => { const a = Math.PI * (1 + i / 11); return `<path d="M0-4L1.200-1.200 4 0 1.200 1.200 0 4-1.200 1.200-4 0-1.200-1.200Z" fill="${MESS}" opacity=".8" transform="translate(${(60 + Math.cos(a) * 49).toFixed(1)} ${(52 + Math.sin(a) * 45).toFixed(1)})"/>` }).join('')
  const eyes = c(52, 46, 2.4, INK) + c(68, 46, 2.4, INK) + l('M60 47q-3 6 1 6', '#c98560', 1.8), kopf_ = c(42, 47, 4, S) + c(78, 47, 4, S) + r(43, 26, 34, 40, S, 16)
  if (w === 'K') o += p('M12 104q2-32 34-38h28q32 6 34 38Z', f) + p('M48 66l12 16 12-16 5 5-17 30-17-30Z', '#fffaf0') + p('M57 78h6l3 20-6 6-6-6Z', hell) + l('M32 72q28 44 56 0', MESS, 5, 'stroke-dasharray="1 6"') + c(60, 97, 6, MESS) + c(60, 97, 3, f) + kopf_ + p('M42 44q-3-18 8-22q-4 8-3 14ZM78 44q3-18-8-22q4 8 3 14Z', H) + eyes + l('M46 40q5-4 10-1M64 39q5-3 10 1', H, 3) + p('M46 55q6-5 14-2q8-3 14 2q-6 7-14 3q-8 4-14-3Z', H) + l('M56 61q4 2 8 0', '#a5322b', 2) + p('M38 24q22-9 44 0l2 4q-24-8-48 0Z', INK) + p('M44 23q0-17 16-17t16 17q-16-6-32 0Z', INK) + l('M44 21q16-6 32 0', MESS, 2.4)
  if (w === 'D' && k === 'c') o += p('M14 104q4-30 34-36h24q30 6 34 36Z', '#d8312b', `stroke="${INK}" stroke-width="1.500"`) + p('M50 66l10 17 10-17Z', '#fff8ec') + l('M48 68q12 18 24 0', '#e9dcc0', 3.4, 'stroke-dasharray=".1 4.500"') + l('M60 84V104', '#ab2023', 1.6) + p('M60 82l13 11-13 10-13-10Z', '#ab2023') + l('M34 95l24-13M86 95l-24-13M36 100l22 4M84 100l-22 4', S, 5) + `<g transform="translate(12.700 -1) scale(.235)">${kopf()}</g>`
  else if (w === 'D') o += p('M16 104q4-30 32-36h24q28 6 32 36Z', f) + p('M48 67l12 20 12-20Z', '#fffaf0') + p('M46 66l-8 8 22 28V88ZM74 66l8 8-22 28V88Z', hell) + p('M35 66q-6-46 25-46t25 46q-6 6-12 2V40H47v28q-6 4-12-2Z', H) + kopf_ + p('M42 46q0-22 18-22t18 22q-6-12-20-14q-8 10-16 14Z', H) + eyes + l('M47 40q5-3 9 0M64 40q5-3 9 0', H, 2) + p('M54 57q6 5 12 0q-6-3-12 0Z', '#b0362f') + c(42, 54, 2.6, MESS) + c(78, 54, 2.6, MESS) + c(36, 84, 5, MESS) + c(36, 84, 2.4, f)
  if (w === 'B') o += p('M14 104q2-30 32-36h28q30 6 32 36Z', f) + p('M50 67h20l-4 37H54Z', '#fffaf0') + p('M60 71l-11-6v12ZM60 71l11-6v12Z', INK) + [82, 92].map(y => c(60, y, 2, MESS)).join('') + p('M46 66l-9 9 15 29h5ZM74 66l9 9-15 29h-5Z', hell) + l('M22 82l12-5M98 82l-12-5', MESS, 4) + kopf_ + p('M42 42q-2-20 18-20t18 20q-8-2-12-9q-10 7-24 9Z', H) + eyes + l('M47 40q5-3 9-1M64 39q5-2 9 1', H, 2.2) + l('M54 58q6 4 12 0', '#a5322b', 2.2)
  return o
}
export const naht = `<path d="M8 104h104" stroke="#fbf5e6" stroke-width="4"/><path d="M8 104h104" stroke="${MESS}" stroke-width="1.600"/><path d="M60 99l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500Z" fill="${MESS}"/>`
export const rand_ = () => r(3, 3, 94, 136, 'none', 6.5, `stroke="${MESS}" stroke-width="1"`)
export const ass = (k, f) => l('M42 56Q42 34 65 32Q88 34 88 56M50 56Q52 38 65 32M80 56Q78 38 65 32M65 32V27', MESS, 1.6) + r(39, 56, 52, 3, MESS, 1) + r(39, 111, 52, 3, MESS, 1) + `<g class="s${k}" fill="${f}">${pip(k, 65, 85, 44)}</g>`
export const back = () => { let g = r(0, 0, 88, 130, NACHT); for (let y = 0; y < 10; y++) for (let x = 0; x < 6; x++) g += `<path d="M0-5L1.300-1.300 5 0 1.300 1.300 0 5-1.300 1.300-5 0-1.300-1.300Z" fill="${(x + y) % 2 ? MESS : '#37527a'}" transform="translate(${x * 17.6} ${y * 14.44})"/>`
  return rueck({ papier: '#fbf5e6', linie: MESS }, g, c(50, 71, 27, GRUEN, `stroke="${MESS}" stroke-width="2.500"`) + `<svg x="27" y="46" width="46" height="46" viewBox="0 0 200 200">${tier()}</svg>`) }
export const trunk = [
  // Pils mit Krone und Bierdeckel
  () => svg(48, 60, p('M4 53h40l-3 5H7Z', '#efe3c8') + l('M7 58h34', '#b9a98a', 1.5) + r(20, 42, 8, 9, '#dfeef0') + e(24, 52, 11, 3, '#dfeef0') + p('M8 14h32q2 20-9 28H17Q6 34 8 14Z', '#eab23a') + l('M14 22q0 10 4 15', '#fbe08a', 3) + p('M6 16q-3-8 6-9q4-6 12-4q8-3 12 3q9 1 6 10q-4 4-8 1q-5 4-10 0q-5 4-10 0q-5 3-8-1Z', '#fffaf0')),
  // Kaffeetasse auf Untertasse
  () => svg(48, 60, l('M17 20q-4-5 0-9t0-7M27 20q-4-5 0-9t0-7', '#fff', 2.4, 'opacity=".55" class="dampf"') + l('M36 30q9-1 8 6t-11 7', '#fbf5e6', 3.6) + p('M6 26h32q0 18-9 24H15Q6 44 6 26Z', '#fbf5e6') + e(22, 26, 16, 3.4, '#5a331b') + l('M8 35q14 5 28 0', ROT, 3) + e(22, 53, 20, 4, '#eadfc8') + e(22, 52, 13, 2, '#cfc1a3')) ]
