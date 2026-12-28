// Prueft die Wertung (app/poker/wertung.js) an erfundenen Spielern mit bekannter Staerke. node poker/test/punkte.mjs <Spieler> <Turniere>
import * as W from '../../app/poker/wertung.js'
const M = +process.argv[2] || 1500, T = +process.argv[3] || 100; let s = 7; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()), gumbel = () => -Math.log(-Math.log(rnd() || 1e-9))
const gamma = a => { if (a < 1) return gamma(a + 1) * rnd() ** (1 / a); const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { const x = gauss(), v = (1 + c * x) ** 3; if (v > 0 && Math.log(rnd() || 1e-9) < .5 * x * x + d - d * v + d * Math.log(v)) return d * v } } // Fehler sind selten und gross, nie negativ
const k = Math.LN10 / W.SC
function lauf(name, { n = 3, zuege = 60, stil = 0, geg = null, stilSD = 60, sprung = 0, nurPlatz = false, blitz = false }) {
  const f = {}, sieg = [0, 0], unter = [0, 0], ab = []; let drin = 0, alle = 0, paar = [0, 0]; const ende = []
  for (let m = 0; m < M; m++) { let wahr = Math.max(640, Math.min(1200, 900 + 130 * gauss())), e = W.neu(); const st = stil + stilSD * gauss()
    for (let t = 1; t <= T; t++) { if (sprung && t === 51) wahr += sprung
      const g = geg ?? Math.max(660, Math.min(1150, e.r)), ich = k * wahr + gumbel(); let platz = 1; for (let j = 0; j < n; j++) if (k * g + gumbel() > ich) platz++
      const z = Math.max(4, Math.round(zuege * (platz === 1 ? 1.4 : .5 + .5 * rnd()))), l = Math.max(.001, W.erwartet(wahr + st) - (blitz ? W.BLITZ : 0)), form = z * (l / W.streu(l)) ** 2, v = gamma(form) * l / form; e = W.werten(e, { geg: g, n, platz, verschenkt: v, zuege: nurPlatz ? 0 : z, blitz }); const d = e.h.at(-1).v
      if (platz === 1) { sieg[0] += d < 0; sieg[1]++ } if (platz === n + 1) { unter[0] += d > 0; unter[1]++ } if (t > 20) ab.push(Math.abs(d))
      if ([5, 10, 20, 50, 100].includes(t)) (f[t] ??= []).push(e.r - wahr); if (t === T) { alle++; drin += Math.abs(e.r - wahr) <= 1.28 * W.unsicher(e); ende.push([e.r, wahr]) } } }
  for (let i = 0; i + 1 < ende.length; i += 2) { const [a, b] = ende.slice(i, i + 2); if (Math.abs(a[1] - b[1]) >= 100) { paar[1]++; paar[0] += (a[0] > b[0]) === (a[1] > b[1]) } }
  ab.sort((a, b) => a - b); console.log(name.padEnd(30), 'Fehler/Schiefe', Object.entries(f).map(([t, a]) => `${t}: ${Math.sqrt(a.reduce((x, y) => x + y * y, 0) / a.length).toFixed(0)}/${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(0)}`).join('  '), '| 80%-Spanne trifft', (100 * drin / alle).toFixed(0) + '%', '| 100 Punkte Abstand richtig', (100 * paar[0] / paar[1]).toFixed(0) + '%', '| Letzter gewinnt', (100 * unter[0] / unter[1]).toFixed(0) + '%', '| typisch ±' + ab[ab.length >> 1], '95% ±' + ab[ab.length * .95 | 0])
}
lauf('Normal, 3 Gegner', {}); lauf('nur Platz (klassisches Elo)', { nurPlatz: true }); lauf('6 Gegner', { n: 6 }); lauf('Blitz', { n: 2, zuege: 14, blitz: true }); lauf('immer Leicht', { geg: W.staerke(1) }); lauf('immer Schwer', { geg: 1150 }); lauf('Stil 120 unterschaetzt', { stil: -120, stilSD: 0 }); lauf('Stil 120 ueberschaetzt', { stil: 120, stilSD: 0 }); lauf('wird ab 50 um 150 besser', { sprung: 150 })
