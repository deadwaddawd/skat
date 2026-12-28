// Karikaturen der Kanzlerrunde: gezeichnet auf 402 x 540, vier Gesichter (ruhig, froh, denkt, sauer). Satire, keine Fotos.
const at = (o, w) => o ? ` stroke="${o}" stroke-width="${w}" stroke-linejoin="round"` : ''
const p = (d, f, o, w = 5, x = '') => `<path d="${d}" fill="${f}"${at(o, w)} ${x}/>`, l = (d, s, w, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, el = (x, y, a, b, f, o, w, z = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${at(o, w)} ${z}/>`
const both = f => f + `<g transform="translate(402 0) scale(-1 1)">${f}</g>`
const S = '#f2c6a6', S1 = '#e3a886', S2 = '#c98468', HI = '#fbdcc4', H = '#b48a58', H1 = '#8c6539', H2 = '#d6b07a', H3 = '#6d4c2a'
// Augenpaar. Mitte links 165/174, rechts gespiegelt
function augen({ o, m, y, brau, bw = 6, by = 0, iris = '#6f9fb4' }) {
  const one = r => { const X = x => r ? 402 - x : x, P = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${X(+a).toFixed(1)} ${+b + y}`), up = m === 'denkt' && r
    const brow = { ruhig: 'M143 157Q160 146 184 154', froh: 'M141 151Q160 137 184 148', denkt: up ? 'M141 143Q160 128 185 141' : 'M143 159Q162 151 185 158', sauer: 'M141 147Q164 150 187 164' }[m], b = l(P(brow), brau, bw, `opacity=".9" transform="translate(0 ${by})"`)
    if (m === 'froh') return l(P('M144 180Q164 157 184 180'), o, 5) + l(P('M150 190Q165 183 180 190'), S2, 2.4) + b
    const d = { ruhig: [0, 0], denkt: [6, -4], sauer: [r ? -3 : 3, 1] }[m], cx = X(165) + d[0], cy = 174 + y + d[1], shape = P(m === 'denkt' ? 'M144 178C152 160 174 159 184 175C180 186 156 189 144 178Z' : 'M146 178C154 165 172 163 182 175C178 184 156 187 146 178Z')
    return '<g class="auge">' + p(shape, '#fffaf3') + `<circle cx="${cx}" cy="${cy}" r="7.4" fill="${iris}"/><circle cx="${cx}" cy="${cy}" r="3.5" fill="#22303a"/><circle cx="${cx + 2.4}" cy="${cy - 2.6}" r="1.8" fill="#fff"/>`
      + (m === 'sauer' ? p(P('M140 164L188 170L186 178Q164 169 143 176Z'), S1) + l(P('M142 173Q164 167 186 178'), o, 5) : p(P(m === 'denkt' ? 'M141 174C152 154 176 152 187 172C174 160 154 161 141 174Z' : 'M141 178C152 158 174 156 186 174C172 165 156 166 141 178Z'), S1) + l(P(m === 'denkt' ? 'M142 178C153 159 174 157 186 175' : 'M143 179C154 165 172 163 184 175'), o, 4.5)) + l(P('M148 187Q164 193 179 185'), S2, 1.8) + '</g>' + b }
  return one(0) + one(1) + (m === 'sauer' ? l(`M195 ${158 + y}v11M207 ${158 + y}v11`, S2, 3) : '')
}
// w: halbe Breite, y: Verschiebung
function mund({ o, m, y, w, lip }) {
  const L = 201 - w, Q = 201 + w, t = `translate(0 ${y})`
  return `<g transform="${t}">` + (m === 'froh' ? p(`M${L - 2} 240Q201 252 ${Q + 2} 240Q${Q - 6} 270 201 270Q${L + 6} 270 ${L - 2} 240Z`, '#7c2a2c', o, 4) + p(`M${L + 5} 244.5Q201 253 ${Q - 5} 244.5L${Q - 9} 252Q201 259 ${L + 9} 252Z`, '#fffaf3') + p(`M${L + 15} 264Q201 255 ${Q - 15} 264Q201 270 ${L + 15} 264Z`, '#d9736c') + l(`M${L - 7} 236q-3 5-1 9M${Q + 7} 236q3 5 1 9`, S2, 3)
    : m === 'denkt' ? p(`M${L + 12} 250Q196 243 ${Q - 2} 243Q${Q - 12} 255 ${L + 12} 250Z`, lip) + l(`M${L + 10} 251Q200 251 ${Q} 241`, o, 4) + l(`M${Q + 6} 235q4 5 1 11`, S2, 3)
    : m === 'sauer' ? p(`M${L} 260Q201 238 ${Q} 260Q201 258 ${L} 260Z`, lip) + l(`M${L - 2} 262Q${L + 14} 247 201 247Q${Q - 14} 247 ${Q + 2} 262`, o, 4.5) + l(`M${L - 5} 260q-5 7-3 15M${Q + 5} 260q5 7 3 15`, S2, 3.4)
    : p(`M${L} 247Q186 243 194 243Q201 246 208 243Q216 243 ${Q} 247Q${Q - 16} 259 201 259Q${L + 16} 259 ${L} 247Z`, lip) + l(`M${L - 3} 245Q184 250 201 251Q218 250 ${Q + 3} 245`, o, 4)) + '</g>'
}
function head({ o, w = 5, m = 'ruhig' }) {
  const k = o || S2
  return p('M224 40C160 18 102 52 90 112C82 154 92 200 112 234C124 254 136 262 150 262H254C268 262 280 252 290 234C308 202 320 154 311 110C300 60 268 34 224 40Z', H1, o, w)
  + el(119, 200, 11, 21, S1, o, w) + el(284, 200, 11, 21, S1, o, w)
  + p('M122 130C116 176 116 208 130 238C142 268 170 288 201 288C233 288 261 268 273 238C287 208 287 176 280 130C268 78 134 78 122 130Z', S, o, w)
  + `<g opacity=".5">` + p('M128 232C142 266 170 286 201 286C233 286 260 266 274 234C262 256 236 270 201 270C168 270 142 256 128 232Z', S1) + el(145, 218, 17, 12, '#ea9478') + el(258, 218, 17, 12, '#ea9478') + '</g>'
  + augen({ o, m, y: 0, brau: H1 }) + both(l('M138 176l-7-3M139 181l-7 2', S2, 1.8) + l('M147 193Q163 203 180 191', S2, 2.6, 'opacity=".8"'))
  // Nase rund und breit, Falten, Mund breit und schmal
  + l('M190 178Q187 196 184 206', S1, 4) + p('M181 214C180 202 190 200 201 200C212 200 222 202 221 214C220 223 212 221 208 225Q201 229 194 225C190 221 182 223 181 214Z', o ? '#efb795' : S1, null, 0, 'opacity=".75"') + l('M182 217Q184 223 192 221M220 217Q218 223 210 221M194 226Q201 230 208 226', k, o ? 3.6 : 3) + el(201, 208, 7, 5, HI)
  + both(l('M176 222Q162 232 160 246', S2, 2.8, 'opacity=".8"') + l('M160 256q-4 7-2 13', S2, 2.6, 'opacity=".7"'))
  + mund({ o, m, y: 0, w: 34, lip: '#c9665c' }) + l('M188 273Q201 278 214 273', S2, 2.4, 'opacity=".7"')
  // Haar vorn: Scheitel rechts, Pony in Fransen
  + p('M228 40C166 22 106 54 92 112C84 152 90 190 109 222C111 198 115 178 124 162C130 152 141 149 151 146L160 132L167 147C178 146 185 141 190 135L194 146C206 142 214 133 219 122L224 141L234 122L240 139C246 128 248 114 246 102C257 128 276 142 283 168C288 186 289 202 291 220C308 190 318 150 309 110C300 64 268 36 228 40Z', H, o, w)
  + p('M224 48C170 34 120 60 106 112C126 76 168 58 224 48Z', H2, null, 0, 'opacity=".8"') + p('M242 52C276 58 298 88 299 132C288 98 270 72 242 52Z', H2, null, 0, 'opacity=".65"')
  + l('M226 46C190 62 158 92 146 132M228 48C206 70 190 96 184 128M230 50C222 74 218 94 214 116M218 44C164 52 118 88 110 150M208 41C146 46 102 92 101 168M234 48C258 72 280 104 290 156M240 46C276 66 300 104 300 160M233 52C240 72 244 88 246 102', H3, 2.4, 'opacity=".55"')
}
const button = (y, o, r = 8) => `<circle cx="201" cy="${y}" r="${r}" fill="#fdf8ee"${at(o || '#c9b9a8', o ? 3 : 1.5)}/><path d="M198 ${y - 2}v4M204 ${y - 2}v4" stroke="#8c7a70" stroke-width="1.8"/>`
const chain = (y, w, d, n, a, b) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return `<rect x="-5" y="-3.4" width="10" height="6.8" rx="2.4" fill="${i % 3 ? a : b}" transform="translate(${(201 + t * w).toFixed(1)} ${(y + d * (1 - t * t)).toFixed(1)}) rotate(${(-t * 58).toFixed(0)})"/>` }).join('')
const R = '#d8312b', R1 = '#ab2023', R2 = '#ea5a4b', o = '#2a1a1c'
// Koerper mit angewinkelten Armen; n: Halsansatz
function body({ o, w = 5, c = R, c1 = R1, c2 = R2, buttons = [], arms = true }) {
  return p('M164 180H238V262L201 300L164 262Z', S1, o, w) + p('M170 226Q201 252 232 226V214H170Z', S2, null, 0, 'opacity=".45"')
  + p('M158 236C132 250 106 252 92 270C90 340 98 420 88 540H314C304 420 312 340 310 270C296 252 270 250 244 236L232 262Q216 292 201 312Q186 292 170 262Z', c, o, w) + p('M176 272Q201 286 226 272Q214 294 201 311Q188 294 176 272Z', '#fff8ec', o, w * .7) + l('M201 312V540', c1, 3) + l('M118 300C124 350 122 400 126 440M284 300C278 350 280 400 276 440', c1, 3, 'opacity=".6"') + l('M160 242Q178 290 200 318M242 242Q224 290 202 318', c1, 3.4)
  + buttons.map(y => button(y, o)).join('') + (!arms ? '' : both(p('M96 264C70 280 60 340 42 402C34 432 44 452 66 464L112 492L134 440L104 416C112 380 116 330 112 292Z', c, o, w) + l('M92 284C78 320 70 360 60 398', c2, 7, 'opacity=".7"') + l('M50 420Q62 420 74 412M56 434Q66 432 76 426', c1, 3.4) + l('M112 484L130 444', c1, 4)))
}
// Neue Haende: eine geschlossene Hand mit anliegenden Fingern, Daumen und Finger bilden eine klare Raute
function haende({ y, s = 1, o, w = 4.5, c = R, c1 = R1 }) {
  const hand = p('M82 -13C100 -16 114 -22 128 -31C146 -41 176 -45 194 -51C203 -53 205 -41 198 -37C184 -29 170 -20 159 -11C154 -6 154 -2 159 2C173 11 187 21 199 31C205 36 203 45 197 45C204 49 203 59 196 59C201 64 199 73 192 72C193 79 188 85 180 82C158 75 136 62 120 48C108 38 96 28 82 23Z', S, o, w)
    + p('M189 73C189 78 186 81 181 79C160 72 138 59 122 46C111 37 99 28 88 23C106 24 124 34 138 45C156 57 172 66 189 73Z', S1, null, 0, 'opacity=".7"')
    + l('M197 45C182 36 166 25 152 17M196 59C178 50 160 38 146 29M192 72C174 65 156 54 141 43', o, 3.2) + l('M112 -14C122 -19 130 -25 140 -29', HI, 5) + l('M187 -46Q195 -49 197 -45', HI, 4) + l('M141 -8Q146 -2 147 5M132 4Q138 9 139 16', S2, 2.4, 'opacity=".7"')
  return `<g transform="translate(${201 - 201 * s} ${y}) scale(${s})">${p('M201 -40L156 -5L201 34L246 -5Z', c)}${l('M201 -36V32', c1, 3)}${both(hand)}</g>`
}
const arm = both(p('M113 311C86 326 62 372 42 412C31 436 38 456 58 463L88 474Q97 448 90 422C104 394 116 364 124 336Z', R, o, 6) + l('M106 332C90 350 76 378 64 402', R2, 6, 'opacity=".8"') + l('M50 432Q62 434 72 428M54 446Q64 446 72 441', R1, 3.2) + p('M84 421L93 419Q101 446 93 475L83 472Q91 446 84 421Z', '#fff8ec', o, 3.6))
const bauch = c => `<g transform="translate(34 88) scale(.83 .84)">${body({ o, w: 6, arms: false, buttons: c ? [] : [346] }) + chain(262, 32, 20, 9, '#f1e7d6', '#b9a588')}</g>`
const figurA = m => (bauch(0) + `<g transform="translate(-12.06 -14) scale(1.06)">${head({ o, m })}</g>` + haende({ y: 440, s: .98, o }) + arm)
// ---------- C ----------
const G = '#82786c', G1 = '#544b42', G2 = '#a89e91', N = '#3c529c', N1 = '#26366f', N2 = '#5a73bf'
function kopfC(m) {
  const rim = `<ellipse cx="163" cy="180" rx="27" ry="25" fill="#fff" fill-opacity=".14" stroke="#1b1a20" stroke-width="4.8"/>`
  return both(el(120, 194, 17, 33, S, o, 5) + l('M113 180Q124 178 123 196Q121 210 116 212', S2, 3))
  + p('M122 118C121 170 127 214 141 248C149 282 170 304 201 304C232 304 253 282 261 248C275 214 281 170 280 118C276 58 246 34 201 34C156 34 126 58 122 118Z', S, o, 5)
  + p('M149 252C160 284 178 300 201 300C224 300 242 284 253 252C240 274 222 286 201 286C180 286 162 274 149 252Z', S1, null, 0, 'opacity=".55"') + both(p('M133 206C140 222 149 240 153 262C142 246 135 228 133 206Z', S1, null, 0, 'opacity=".9"') + el(152, 224, 13, 9, '#ea8f78', null, 0, 'opacity=".45"'))
  + l('M160 116Q201 106 242 116M158 131Q201 121 244 131', S2, 2.6, 'opacity=".55"') + (m === 'denkt' || m === 'sauer' ? l('M170 145Q201 137 232 145', S2, 2.6, 'opacity=".6"') : '') + el(172, 92, 15, 8, HI, null, 0, 'opacity=".9" transform="rotate(-18 172 92)"')
  + augen({ o, m, y: 5, brau: G1, bw: 5.5, by: m === 'sauer' ? -3 : -10, iris: '#77735f' })
  // Lange Nase mit Spitze nach unten, tiefe Falten, schiefes Laecheln
  + l('M191 186Q187 208 181 222', S1, 4.6) + p('M179 233C176 219 187 210 201 210C215 210 226 219 223 233C221 241 214 239 210 243Q201 252 192 243C188 239 181 241 179 233Z', '#efb090', null, 0, 'opacity=".9"') + l('M179 230Q179 240 189 238M223 230Q223 240 213 238M191 242Q201 253 211 242', o, 3.8) + el(201, 224, 7, 8, HI)
  + both(l('M174 234Q160 244 156 264', S2, 3.4, 'opacity=".9"') + l('M150 236Q148 248 151 260', S2, 2.6, 'opacity=".6"'))
  + (m === 'ruhig' ? p('M172 266Q202 266 232 257Q222 276 200 276Q182 275 172 266Z', '#c4746a') + l('M167 264Q200 273 236 254', o, 4.4) + l('M241 247q4 6 0 13', S2, 3.2) : mund({ o, m, y: m === 'sauer' ? 13 : 17, w: m === 'sauer' ? 26 : 31, lip: '#c4746a' })) + l('M190 293Q201 297 212 293', S2, 2.4, 'opacity=".7"')
  // Runde schwarze Hornbrille
  + both(rim + l('M137 172L121 168', '#1b1a20', 6)) + l('M189 172Q201 164 213 172', '#1b1a20', 6)
  // Kurz geschorenes Haar: grosse Ecken, in der Mitte eine kleine Insel
  + p('M119 176C106 122 116 34 201 30C286 34 296 122 283 176L275 166L277 152L272 146L275 130L269 124L270 108L262 102L261 88L252 84L249 72L240 70L234 60L224 60L222 72L216 72L213 84L206 82L201 90L196 82L189 84L186 72L180 72L178 60L168 60L162 70L153 72L150 84L141 88L140 102L132 108L133 124L127 130L130 146L125 152L127 166Z', G) + l('M121 178C106 122 116 34 201 30C286 34 296 122 281 178', o, 5)
  + both(p('M121 168C113 140 116 112 125 92C124 118 124 146 127 168Z', G2, null, 0, 'opacity=".9"') + l('M122 118l-1 9M126 100l-3 8M131 86l-4 8M139 72l-5 7M149 60l-6 6M161 50l-7 4M174 43l-7 3M121 138l0 9M123 156l1 8M130 100l-2 6M140 84l-4 6M154 64l-5 5M168 52l-6 3', G1, 2.6) + l('M190 40l-1 7M192 54l1 8M197 68l2 7M183 46l-3 5', G1, 2.6)) + l('M201 38v8M201 54v8', G1, 2.6)
}
const deckel = `<g transform="translate(246 424) rotate(-7)"><rect x="-47" y="-45" width="94" height="90" rx="15" fill="#f7ecd2" stroke="${o}" stroke-width="5"/><rect x="-38" y="-36" width="76" height="72" rx="9" fill="none" stroke="#c8963e" stroke-width="3"/><text y="-14" font-size="15" font-weight="700" text-anchor="middle" fill="#8c3b2a" font-family="Barlow Semi Condensed">STEUER</text>` + l('M-27-3H27M-27 9H12M-27 24Q-8 18 2 23T27 20', '#4a5a86', 3) + '</g>'
const figurC = m => (p('M166 262H236V330L201 366L166 330Z', S1, o, 6)
  + p('M150 306C122 320 84 322 66 344C46 372 40 450 36 546H366C362 450 356 372 336 344C318 322 280 320 252 306L201 420Z', N, o, 6) + p('M166 306L150 316L201 432L252 316L236 306L201 344Z', '#fffdf8', o, 4.5) + p('M166 300L150 314L176 352L201 336L226 352L252 314L236 300L201 334Z', '#fffdf8', o, 4.5) + p('M190 340L201 334L212 340L209 356L220 424L201 452L182 424L193 356Z', '#3b9bcb', o, 4.5) + l('M191 388L210 372M187 414L214 392M194 432L216 414', '#bfe3f3', 4, 'stroke-dasharray="1 7"')
  + p('M150 312L128 336L132 372L150 376L201 474L193 420ZM252 312L274 336L270 372L252 376L201 474L209 420Z', N2, o, 5) + l('M201 474V546', N1, 4) + `<circle cx="188" cy="502" r="6" fill="${N1}"/>` + l('M88 404C94 450 94 500 92 546', N1, 5) + l('M58 380C50 420 48 460 46 500', N2, 7, 'opacity=".7"') + p('M92 396L128 388L130 400L94 408Z', '#fffdf8', o, 3.6)
  // Arm mit Bierdeckel
  + p('M282 396C304 388 326 398 330 422C334 448 318 470 294 474C276 474 270 452 270 430Z', S, o, 5) + deckel + p('M322 446C312 440 304 430 292 424C280 418 270 414 263 419C258 425 263 432 271 435C282 440 288 452 300 462Z', S, o, 4.5) + l('M267 422Q273 421 278 425', HI, 4)
  + p('M336 344C362 372 380 424 384 470C384 498 364 512 342 506L290 484Q306 456 324 432L330 424Z', N, o, 6) + p('M284 478Q300 450 321 424L331 431Q311 458 295 487Z', '#fffdf8', o, 4) + l('M352 392C362 420 368 446 370 468', N2, 7, 'opacity=".7"') + l('M344 474Q352 470 356 462M334 466Q342 462 346 454', N1, 3.4)
  + `<g transform="translate(-18 -14) scale(1.09)">${kopfC(m)}</g>`)
// ---------- B ----------
const D0 = '#22304f', D1 = '#131c33', D2 = '#3d5080', HG = '#8b8379'
function kopfB(m) {
  const eng = m === 'froh' ? '' : 'transform="translate(0 40) scale(1 .78)"'
  return both(el(115, 194, 19, 36, S, o, 5) + l('M107 178Q120 176 118 194Q116 212 110 214', S2, 3))
  + p('M117 122C116 172 121 214 133 246C145 284 170 304 201 304C232 304 257 284 269 246C281 214 286 172 285 122C284 56 246 26 201 26C156 26 118 56 117 122Z', S, o, 5)
  + p('M140 250C152 284 176 299 201 299C226 299 250 284 262 250C248 274 224 285 201 285C178 285 154 274 140 250Z', S1, null, 0, 'opacity=".55"') + both(el(148, 230, 16, 11, '#ea8f78', null, 0, 'opacity=".5"'))
  + el(170, 66, 24, 12, HI, null, 0, 'opacity=".9" transform="rotate(-20 170 66)"') + (m === 'ruhig' ? '' : l('M168 112Q201 104 234 112M164 127Q201 118 238 127', S2, 2.6, 'opacity=".55"'))
  // Haarkranz nur an den Seiten, oben ganz kahl
  + both(p('M119 172C107 130 114 88 139 58L146 66L142 78L145 88L137 98L139 112L131 122L133 136L127 146L128 160L124 172Z', HG) + p('M119 170C112 138 114 112 122 92L128 108L122 130L126 146Z', '#aaa297', null, 0, 'opacity=".9"') + l('M124 104l-2 8M130 88l-4 7M137 74l-5 6M131 102l-2 8M137 88l-4 6M121 124l0 8M121 142l1 8M126 132l-1 7', '#5d564d', 2.6) + l('M121 176C107 130 114 88 141 56', o, 5))
  + `<g ${eng}>${augen({ o, m, y: 4, brau: '#8f806c', bw: 6.5, by: m === 'sauer' ? 0 : -5, iris: '#6d8794' })}</g>`
  // Breite Nase, schmaler Mund mit feinem Grinsen
  + l('M212 186Q216 206 220 220', S1, 4.4) + p('M176 232C173 219 186 212 201 212C216 212 229 219 226 232C224 241 216 238 211 241Q201 249 191 241C186 238 178 241 176 232Z', '#efb090', null, 0, 'opacity=".9"') + l('M176 229Q176 240 187 237M226 229Q226 240 215 237M192 241Q201 248 210 241', o, 3.8) + el(201, 224, 8, 6, HI)
  + both(l('M170 236Q155 246 151 264', S2, 3.2, 'opacity=".85"')) + (m === 'ruhig' ? p('M172 264Q201 271 230 264Q218 275 201 275Q184 275 172 264Z', '#c4746a') + l('M160 259Q180 268 201 268Q222 268 243 257', o, 4.4) + l('M155 253q-4 6 0 12M248 251q4 6 0 12', S2, 3.2) : mund({ o, m, y: m === 'sauer' ? 12 : 15, w: m === 'sauer' ? 29 : 32, lip: '#c4746a' })) + l('M189 292Q201 296 213 292', S2, 2.4, 'opacity=".7"')
  // Augenklappe
  + l('M136 172L118 162M190 160Q240 142 284 122', '#17161c', 6) + p('M131 167C146 156 178 152 197 160C202 186 188 212 167 216C146 214 132 192 131 167Z', '#24232b', '#131217', 4.5) + l('M142 172Q164 163 186 167', '#55535f', 3.4) + l('M139 180C142 194 150 204 162 208', '#3d3b46', 2.4, 'stroke-dasharray="4 5"')
}
const griff = both(p('M84 440C84 426 96 420 110 422L140 426C150 428 150 440 141 442C150 446 148 457 139 457C146 462 142 471 134 470C138 476 133 483 126 481L98 478C86 474 82 458 84 440Z', S, o, 4.5) + l('M141 442L118 440M139 457L116 455M134 470L114 468', o, 3.2) + l('M98 430Q112 428 124 430', HI, 4.5))
const ordner = `<g transform="rotate(-2 201 460)"><rect x="100" y="368" width="202" height="190" rx="9" fill="#5b6472" stroke="${o}" stroke-width="6"/><path d="M103 378h23v176h-23Z" fill="#424955"/><path d="M127 371V552" stroke="${o}" stroke-width="3.5"/><rect x="138" y="377" width="152" height="42" rx="5" fill="#fffaf0" stroke="${o}" stroke-width="4"/><text x="214" y="409" font-size="31" font-weight="700" text-anchor="middle" fill="#8c2f2a" font-family="Barlow Semi Condensed" textLength="134" lengthAdjust="spacingAndGlyphs">CUM-EX</text><g transform="translate(-13 -40) rotate(7 214 512)"><rect x="188" y="484" width="54" height="52" rx="3" fill="#ffe066" stroke="${o}" stroke-width="3.6"/><text x="215" y="526" font-size="42" font-weight="700" text-anchor="middle" fill="#2b4a86" font-family="Patrick Hand">?</text></g></g>`
const figurB = m => (p('M160 262H242V340L201 380L160 340Z', S1, o, 6) + p('M170 330Q201 350 232 330V306H170Z', S2, null, 0, 'opacity=".4"')
  + p('M148 304C118 320 78 322 60 346C42 374 36 450 32 546H370C366 450 360 374 342 346C324 322 284 320 254 304L201 440Z', D0, o, 6) + p('M160 308L148 318L190 440H212L254 318L242 308L201 368Z', '#fffdf8', o, 4.5) + p('M160 298L144 312L172 358L201 366L176 326ZM242 298L258 312L230 358L201 366L226 326Z', '#fffdf8', o, 4.5) + l('M201 368V420', '#c9c2b4', 3)
  + p('M146 312L120 336L124 372L144 376L188 450L194 424ZM256 312L282 336L278 372L258 376L214 450L208 424Z', D2, o, 5)
  + ordner + both(p('M70 340C48 362 30 420 26 462C24 492 44 506 66 500L98 486Q86 456 92 424L84 420C92 398 98 380 100 360Z', D0, o, 6) + p('M88 420L98 419Q92 452 104 485L93 489Q81 454 88 420Z', '#fffdf8', o, 3.6) + l('M56 372C46 402 40 430 38 454', D2, 7, 'opacity=".7"') + l('M46 474Q58 474 66 468M52 486Q62 484 68 480', D1, 3.2)) + griff
  + `<g transform="translate(-18 -10) scale(1.09)">${kopfB(m)}</g>`)

// In das gemeinsame Feld von 200 x 200
const feld = f => m => `<g transform="translate(19.6 -2) scale(.4)">${f(m)}</g>`
export const figur = { mia: feld(figurA), otto: feld(figurB), lena: feld(figurC) }
export const kopf = () => head({ o, m: 'ruhig' })
export { p, l, el, both, augen, mund, S, S1, S2, HI, o }
