// Das ruhige Aussehen: ein Tisch aus feinen Linien, Namensschilder statt Figuren, kleine Chipstapel. Farben und Formen stehen in ruhig.css
export const FARBEN = {
  gruen: { name: 'Grün', bg: '#1d3b33', tb: '#21443a', rim: '#587d70', tl: '#6f9588', ink: '#eef3ee', dim: '#a3bab0', a: '#e9d9a8', on: '#1c2f29', slot: '#416a5d', dk: '#294f44', sf: '#28493f', ln: '#587d7088', c2: '#c9705c', c3: '#8fb3a4', tief: '#0e211b' },
  blaugrau: { name: 'Blaugrau', bg: '#202329', tb: '#252930', rim: '#5a6372', tl: '#77818f', ink: '#edeff2', dim: '#9aa3af', a: '#9fc3e8', on: '#17202a', slot: '#434a56', dk: '#30353f', sf: '#30363f', ln: '#5a637288', c2: '#d98a7c', c3: '#7c8798', tief: '#0d0f13' },
  petrol: { name: 'Petrol', bg: '#12343f', tb: '#153b47', rim: '#5d8b97', tl: '#6f9ca8', ink: '#e6f1f2', dim: '#92b4bc', a: '#e6f1f2', on: '#12343f', slot: '#3f6b77', dk: '#1d4957', sf: '#1b4653', ln: '#5d8b9788', c2: '#e58f80', c3: '#6fa3b0', tief: '#071b22' }
}
export const farbCss = k => { const f = FARBEN[k]; return `:root{${Object.entries(f).filter(([n]) => n !== 'name').map(([n, v]) => `--${n}:${v}`).join(';')}}` }

// ---------- Namen ----------
const NAMEN = 'Alma Anton Aylin Cem Clara Elif Ella Emil Erik Felix Finn Frieda Hanna Hugo Ida Jakob Jonas Juna Kai Leila Lene Lisa Liv Luis Marta Max Milan Mira Nele Nora Oskar Paul Rosa Samir Selma Theo Tilda Timo Tom'.split(' ')
export function namen(n, ohne = []) { const a = NAMEN.filter(x => !ohne.includes(x)), o = []; while (o.length < n) o.push(a.splice(Math.random() * a.length | 0, 1)[0]); return o }
export const gutNamen = (a, n) => Array.isArray(a) && a.length === n && a.every(x => typeof x === 'string' && /^[A-Za-zÄÖÜäöüß]{2,9}$/.test(x))

// ---------- Bausteine ----------
const px = x => x.toFixed(1) + 'px'
export const tisch = (x, y, w, h, r, u) => `<div class="tisch" style="left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)};border-radius:${px(Math.min(r, h / 2.6))};--i:${px(9 * u)};--r:${px(Math.max(4, Math.min(r, h / 2.6) - 9 * u))}"></div>`
const breit = t => t.replace(/<[^>]+>/g, '').length
// Schild auf der Tischlinie, darunter Chips, Punkte oder ein Wort. rand: Breite des Bildschirms, damit nichts herausragt
export function schild(name, x, y, sub = '', o = {}) {
  const u = o.u || 1, half = (Math.max(name.length * 9 + 30, breit(sub) * 7.6 + 14) / 2 + (o.g ? 5 : 0)) * u + 3
  if (o.rand) x = Math.max((o.l || 0) + half, Math.min(o.rand - (o.r || 0) - half, x))
  return `<div class="tg ${o.cls || ''}" ${o.p ? `data-p="${o.p}"` : ''} style="left:${px(x)};top:${px(y)}"><b>${name}${o.g ? '<i class="g geber" title="Geber">G</i>' : ''}</b>${sub ? `<span>${sub}</span>` : ''}</div>`
}
// Chipstapel, der mit dem Betrag waechst: v in Einheiten von bb
const saeulen = a => a.map((n, i) => n ? `<div style="--k:var(--c${i + 1})">${'<i></i>'.repeat(n)}</div>` : '').join('')
export function stapel(v, bb) { const t = Math.max(1, Math.min(14, Math.round(1.9 * Math.log2(1 + v / bb)))), a = t < 3 ? 0 : Math.round(t * .4), c = t < 6 ? 0 : Math.max(1, Math.round(t * .13)); return `<div class="stk">${saeulen([a, t - a - c, c])}</div>` }
export const haeufchen = (v, bb) => `<div class="stk s">${saeulen([0, Math.max(1, Math.min(6, Math.floor(1 + Math.log2(1 + v / bb)))), 0])}</div>`

// Zwischenwerte fuer drei gezeichnete Hoehen: 550, 660 und 797 bei 390 Breite
export const stufe = (h, a, b, c) => h <= 660 ? a + (b - a) * Math.max(0, (h - 550) / 110) : b + (c - b) * Math.min(1, (h - 660) / 137)

// ---------- Plaetze ----------
// Gegner im Uhrzeigersinn, von links unten nach rechts unten: L und R sind die Seiten, T die obere Kante
const HOCH = { 1: 'T', 2: 'L R', 3: 'L T R', 4: 'L t1 t2 R', 5: 'L2 L1 T R1 R2', 6: 'L2 L1 t1 t2 R1 R2' }
export const plaetze = n => HOCH[n].split(' ')
const START = { L: [2, 48], R: [98, 48], T: [50, 0], t1: [27, 0], t2: [73, 0], L1: [2, 29], R1: [98, 29], L2: [2, 66], R2: [98, 66] }
// Tisch der Startseite: Schilder und zwei Karten
export const starttisch = (leute, karten, skat) => { const p = skat ? ['t1', 't2'] : plaetze(leute.length)
  return `<div class="stisch"><div class="tisch"></div><div class="sk">${karten.join('')}</div>${leute.map(([n, aus], i) => `<div class="tg ${aus ? 'out' : ''}" style="left:${START[p[i]][0]}%;top:${START[p[i]][1]}%"><b>${n}</b></div>`).join('')}</div>` }

// Masse des Skattischs. Gerechnet wird mit 390 Breite (quer 800 x 368), u rechnet auf den Bildschirm um. disc: Druecken und Ansagen, dann ohne Tisch
const klemm = (x, a, b) => Math.max(a, Math.min(b, x))
function flaeche({ W, H, land, safe }) {
  const u = land ? klemm(Math.min((W - safe.l - safe.r) / 800, H / 368), .66, 1.5) : klemm(Math.min(W / 390, H / 560), .78, 1.5), h = H / u, st = safe.t / u, sb = safe.b / u
  const mx = land ? safe.l + (W - safe.l - safe.r) / 2 : W / 2, X = v => mx + (v - (land ? 400 : 195)) * u, ex = Math.max(0, h - (land ? 368 : 797))
  const top = land ? st + 14 : st + 2 + Math.max(0, stufe(h, -4, 0, 4)) + ex * .15
  return { u, h, st, sb, X, ex, top, kopf: { l: land ? Math.max(safe.l + 12, X(40)) : X(20), r: land ? Math.max(safe.r + 12, W - X(764)) : W - X(370), t: top * u } }
}
export function skatMasse(L, n, disc) {
  const F = flaeche(L), { u, h, sb, X, ex, top } = F, { W, H, land } = L, R = { ...F, land, disc, karte: [] }
  if (land) {
    const cw = disc ? 72 : 84, step = Math.min(disc ? 48 : 62, ((disc ? 562 : 570) - cw) / Math.max(1, n - 1)), cy = h - (disc ? 80 : 64) - sb * .6, x0 = (disc ? 314 : 310) - (step * (n - 1) + cw) / 2
    for (let i = 0; i < n; i++) R.karte.push([X(x0 + i * step), (cy - cw * .71) * u])
    const y = 44 + F.st + ex * .15, th = Math.min(340, 180 + ex * .45 - F.st * .6)
    Object.assign(R, { cw: cw * u, tisch: { x: X(180), y: y * u, w: 440 * u, h: th * u, r: 44 * u }, tag: { 0: [X(400), (y + th) * u], 1: [X(200), (y + 42) * u], 2: [X(600), (y + 42) * u] } })
    const tw = klemm(th * .32, 50, 100); R.tw = tw * u; R.spot = { 1: [X(286), (y + th * .52) * u], 2: [X(514), (y + th * .52) * u], 0: [X(400), (y + th * .635) * u] }
    R.mitte = (y + 12) * u; R.hin = (y + 39) * u; R.offen = { y: (y + 34) * u, w: Math.min(36, th * .2) * u }
    R.mid = disc ? { l: X(36), r: W - X(764), t: Math.max(F.st, 4) * u + 14 * u, b: 0 } : { l: X(260), r: W - X(540), t: (y + 6) * u, b: H - (y + th - 16) * u }
    R.bar = { r: W - X(764), w: 150 * u, b: (24 + sb * .4) * u }; R.tl = 56 * u; R.klein = false; if (disc) R.tisch = null
    return R
  }
  const bot = Math.max(sb + 6, stufe(h, 14, 18, 26) + ex * .1), bh = disc ? stufe(h, 50, 56, 58) : stufe(h, 50, 54, 54), bar = h - bot - bh
  R.bar = { l: X(18), r: W - X(372), b: bot * u, h: bh * u }; R.klein = h < 610
  const rows = n > 7 ? 2 : 1, a = rows === 2 ? Math.ceil(n / 2) : n, reihe = (m, y, w, off, breit) => { const s = Math.min(w * .88, (breit - w) / Math.max(1, m - 1)), x0 = 195 - (s * (m - 1) + w) / 2; for (let i = 0; i < m; i++) R.karte.push([X(x0 + i * s), y * u]) }
  if (disc) {
    const cw = stufe(h, 72, 76, 76), ch = cw * 1.42, t0 = top + stufe(h, 46, 50, 60), tiles = t0 + stufe(h, 34, 62, 68), tl = stufe(h, 52, 60, 72), von = tiles + 2 * tl + 8 + 54, bis = bar - 12, sp = Math.min(ch + 28, bis - von - 16 - ch - 2), y0 = von + 16 + Math.max(0, (bis - von - 16 - sp - ch) / 2)
    R.cw = cw * u; reihe(a, y0, cw, 0, 360); reihe(n - a, y0 + sp, cw, 0, 360); R.tl = tl * u; R.mid = { l: X(24), r: W - X(366), t: t0 * u, b: H - (y0 - 16) * u }; R.tisch = null; R.tag = { 0: [W / 2, H], 1: [X(104), top * u], 2: [X(286), top * u] }; R.tw = 60 * u; R.spot = {}
    return R
  }
  const cw = stufe(h, 74, 80, 80), ch = cw * 1.42, sp = stufe(h, 72, 94, 118) + Math.min(10, ex * .2), hh = sp + ch, hy = bar - 20 - hh
  let y = top + 44 + stufe(h, 10, 18, 24), th = hy - 37 - y; if (th > 380) { y += (th - 380) / 2; th = 380 }
  R.cw = cw * u; if (rows === 2) { reihe(a, hy, cw, 0, 360); reihe(n - a, hy + sp, cw, 0, 360) } else reihe(n, hy + (hh - ch) / 2, cw, 0, 362)
  R.tisch = { x: X(20), y: y * u, w: 350 * u, h: th * u, r: 56 * u }; R.tag = { 0: [W / 2, (y + th) * u], 1: [X(104), y * u], 2: [X(286), y * u] }
  const tw = klemm(th * .24, 48, 88); R.tw = tw * u; R.spot = { 1: [X(92), (y + th * .405) * u], 2: [X(298), (y + th * .405) * u], 0: [X(195), (y + th * .625) * u] }
  R.mitte = (y + stufe(h, 22, 30, 54)) * u; R.hin = (y + th - stufe(h, 40, 42, 48)) * u; R.offen = { y: (y + stufe(h, 40, 44, 50)) * u, w: stufe(h, 30, 34, 38) * u }
  R.mid = { l: X(28), r: W - X(362), t: (y + 34) * u, b: H - (y + th - 18) * u }
  return R
}

// Masse des Pokertischs. n: Gegner, hoch: gemessene Hoehe der Knoepfe, blatt: unten liegt ein Blatt (Erhoehen, Ergebnis), offen: Karten liegen offen
export function pokerMasse(L, n, hoch, blatt, offen) {
  const F = flaeche(L), { u, h, sb, X, ex, top } = F, { W, H, land } = L, viele = n > 4, sitz = [], Y = v => v * u, setz = (x, y, bet, kx, ky, kw) => sitz.push({ x: X(x), y: Y(y), bet: [X(bet[0]), Y(bet[1])], kx: X(kx), ky: Y(ky), kw: kw * u })
  if (land) {
    const y = 48 + F.st + ex * .1, th = Math.min(420, 222 + ex * .5), bot = 20 + sb * .4, bar = blatt ? h - hoch / u : h - bot - hoch / u
    const oben = viele ? (n === 5 ? [250, 400, 550] : [235, 345, 455, 565]) : n === 4 ? [270, 530] : n === 3 ? [270] : []
    if (n === 1) setz(400, y, [300, y + 17], 500, y + 40, 40); else {
    setz(viele ? 138 : 136, y + (viele ? 78 : 64), [226, y + 76], viele ? 138 : 232, y + (viele ? 133 : 74), viele ? 30 : 40); oben.forEach((x, i) => setz(x, y, [x + (x > 400 ? -76 : 76), y + 17], viele ? x : x + (x > 400 ? -52 : 52), y + 62, 34)); setz(664, y + (viele ? 78 : 64), [574, y + 76], viele ? 664 : 568, y + (viele ? 133 : 74), viele ? 30 : 40) }
    const bw = 58, by = Math.min(y + (viele ? 128 : 142) + ex * .2, (blatt ? bar : h) - 8 - bw * .71), bx = viele ? 460 : 400
    return { ...F, land, sitz, bw: bw * u, brett: [X(bx), Y(by)], topf: viele ? [X(240), Y(y + 116)] : [X(400), Y(by - bw * .71 - 17)], stufe: viele ? (offen.length ? 0 : 1) : by - bw * .71 - 30 - y > 34 ? 1 : 0, hw: 88 * u, hand: [X(146), Y(h - 106 - sb * .4)], eigen: blatt ? null : [X(334), Y(h - 54 - sb * .4)], ebet: viele ? [X(268), Y(y + 151)] : [X(160), Y(y + 126)], plus: viele ? [X(268), Y(y + 158)] : [X(160), Y(y + 126)],
      tisch: { x: X(116), y: Y(y), w: Y(568), h: Y(th), r: Y(48) }, bar: blatt ? `left:${X(250)}px;right:${W - X(780)}px;bottom:0;padding-bottom:${Y(14 + sb * .6)}px` : `left:${X(436)}px;right:${W - X(764)}px;bottom:${Y(bot)}px` }
  }
  const y = top + 44 + stufe(h, 10, 18, 24), bot = Math.max(sb + 6, stufe(h, 14, 18, 34)), bar = blatt ? h - hoch / u : h - bot - hoch / u, ey = bar - 44, yb = blatt ? bar - 12 : ey - 24, Z = yb - y
  const s1 = n === 2 ? 58 : stufe(h, 62, 78, 86), a1 = stufe(h, 56, 68, 72), a2 = stufe(h, 112, 132, 140), kw = viele ? 34 : 42
  for (const k of plaetze(n)) {
    const links = k[0] === 'L', yy = y + (k.length > 1 ? (k[1] === '1' ? a1 : a2) : s1)
    if (k === 'T') setz(195, y, [195, y + 54], 195, y + 40 + kw * .71, kw); else if (k[0] === 't') { const x = k === 't1' ? 127 : 263; setz(x, y, [x, y + 54], viele ? x + (x < 195 ? 39 : -39) : x, y + 40 + kw * .71, kw) }
    else setz(links ? 46 : 344, yy, [links ? 62 : 328, yy + 56], viele ? (links ? 122 : 268) : links ? 148 : 242, yy + 10, kw)
  }
  const oben = offen.some(i => sitz[i].y === Y(y)), rand = offen.some(i => sitz[i].y !== Y(y)), tief = viele ? a2 + 36 : s1 + (rand ? 46 : 70) // tief: bis hier reichen die seitlichen Plaetze samt Einsatz
  const a = Math.max(oben ? 44 + kw * 1.42 + 8 : n === 2 ? 40 : viele ? 46 : 72, rand && !viele ? s1 + 45 : 0); let f = 1.15, art = rand ? 0 : 2, bw, hw, frei, ab // ueber 1 nur, wenn reichlich Platz bleibt; dann liegt der eigene Einsatz vor der Hand statt daneben
  for (;;) { bw = Math.min(62, 58 * f); hw = blatt ? 98 * Math.min(1, f) : 108 * f; ab = Math.max(a + [26, 62, 80][art], tief - 6); frei = Z - ab - bw * 1.42 - hw * 1.52; if (frei >= (f > 1 ? 72 : 22) || f < .5) break; if (f <= 1 && art && ab > tief) art--; else f -= .03 }
  const vorn = f > 1 && !blatt, g2 = vorn ? Math.max(34, frei / 3) : Math.max(4, frei / 3), g = vorn ? (frei - g2) / 2 : g2, by = y + ab + g + bw * .71, py = y + a + [26, 62, 80][art] - 13 + (ab - a - [26, 62, 80][art] + g) * .55, hy = by + bw * .71 + g2 + hw * .76
  return { ...F, land, sitz, bw: bw * u, brett: [W / 2, Y(by)], topf: [W / 2, Y(py)], stufe: art, hw: hw * u, hand: [W / 2, Y(hy)], eigen: blatt ? null : [W / 2, Y(ey)], ebet: vorn ? [W / 2, Y(by + bw * .71 + g2 / 2 - 1)] : [X(52), Y(hy - hw * .55)], plus: [X(64), Y(hy + 6)],
    tisch: { x: X(20), y: Y(y), w: Y(350), h: Y(Math.min(hy + hw * .3, (blatt ? bar - 8 : ey - 24)) - y), r: Y(56) }, bar: blatt ? `left:0;right:0;bottom:0;padding:${Y(18)}px ${X(20)}px ${Y(Math.max(sb + 8, stufe(h, 14, 18, 30)))}px` : `left:${X(18)}px;right:${X(18)}px;bottom:${Y(bot)}px` }
}
