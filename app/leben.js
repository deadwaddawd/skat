// Leben auf dem Bildschirm: Figuren reagieren aufs Antippen, in der Luft bewegt sich etwas, Karten und Chips fliegen. Das Aussehen steht in style.css unter „Leben“
const TRICKS = ['t-hops', 't-wipp', 't-nick', 't-schau']
let last = ''
// Welche Figur liegt unter dem Finger? Die Szenen selbst nehmen keine Tipps an, deshalb ueber die Flaeche
export function poke(x, y) {
  for (const el of document.querySelectorAll('.trio>div,#scene:not([hidden]) .fig,#poker:not([hidden]) .fig')) {
    const r = el.getBoundingClientRect(); if (!r.width || x < r.left + r.width * .12 || x > r.right - r.width * .12 || y < r.top + r.height * .08 || y > r.bottom) continue
    const t = TRICKS.filter(k => k !== last)[Math.random() * 3 | 0]; last = t; el.classList.remove(...TRICKS, 'zwinker'); void el.offsetWidth; el.classList.add(t, 'zwinker')
    clearTimeout(el._k); el._k = setTimeout(() => el.classList.remove(t, 'zwinker'), 900); return true
  }
}
// Kleine Teilchen vor der Wand: je Design Staub, Sterne, Blueten oder Gluehwuermchen
const AT = [[12, 62], [27, 30], [41, 74], [55, 22], [68, 58], [83, 36], [93, 70]]
export const air = () => `<div class="luft" aria-hidden="true">${AT.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('')}</div>`
// Nach dem Neuzeichnen laeuft das Atmen an derselben Stelle weiter
export const keepTime = el => el.style.setProperty('--z', -(performance.now() % 60000 | 0) + 'ms')
// Karten starten beim Geber, Einsaetze enden im Topf: Abstand messen und der Animation mitgeben
export function flights(root) {
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
  const go = (sel, to) => { const t = root.querySelector(to), l = root.querySelectorAll(sel); if (!t || !l.length) return; const [a, b] = mid(t), at = [...l].map(mid); l.forEach((e, i) => { e.dataset.f = 1; e.style.setProperty('--dx', (a - at[i][0]).toFixed(0) + 'px'); e.style.setProperty('--dy', (b - at[i][1]).toFixed(0) + 'px') }) }
  go('.gibt:not([data-f])', '.geber'); go('.zum:not([data-f])', '.ptopf')
}
// Raumwechsel: Nach dem Zeichnen liegt die alte Wand noch kurz ueber der neuen und blendet aus, auch wenn dazwischen neu gezeichnet wird
export function wandel(el, n, still) {
  const jetzt = performance.now(), da = [...el.querySelectorAll('.wall:not(.geht)')]
  if (el._raum !== undefined && el._raum !== n && !still && el._wand?.length === da.length) el._alt = { w: el._wand, t: jetzt }
  el._raum = n; el._wand = da; const a = el._alt; if (!a) return
  if (jetzt - a.t > 1100 || a.w.length !== da.length) { a.w.forEach(x => x.remove()); el._alt = null; return }
  a.w.forEach((x, i) => { if (x.previousElementSibling === da[i]) return; x.classList.add('geht'); x.style.animationDelay = `${a.t - jetzt}ms`; da[i].after(x) })
  clearTimeout(el._weg); el._weg = setTimeout(() => { a.w.forEach(x => x.remove()); if (el._alt === a) el._alt = null }, 1150 - (jetzt - a.t))
}
