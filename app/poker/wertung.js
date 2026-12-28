// Punktewertung fuer Pokerturniere. Zwei Beobachtungen je Turnier: der Platz gegen Bots bekannter Staerke (paarweise wie bei Elo) und wie viel die eigenen Entscheidungen verschenkt haben.
// Geschaetzt werden zwei Werte mit Unsicherheit (Kalman-Filter, verwandt mit Glicko): r, die Staerke, und b, um wie viel der Bot den eigenen Stil dauerhaft falsch bewertet. Die Plaetze gleichen b mit der Zeit aus.
// Alle Zahlen sind gemessen: poker/test/wertung.mjs, Auswertung und Simulation in poker/test/punkte.mjs
export const SC = 1200, START = 900, SD0 = 150, STIL = 80, DRIFT = 9, SIEG = 3
// Staerke x der Bots (stufen.js) in Punkten
export const STUFEN = [[0, 1150], [.4, 1060], [.8, 925], [1.2, 815], [1.8, 760], [2.6, 640], [3.8, 565]]
// verschenkter Anteil am Topf je Entscheidung in Punkten
export const GUETE = [[.015, 1150], [.029, 1060], [.042, 925], [.053, 815], [.064, 760], [.073, 640], [.0835, 565]], BLITZ = .005 // im Blitz wird je Entscheidung so viel weniger verschenkt
export const streu = l => .04 + 1.4 * Math.min(.12, l) // Streuung einer einzelnen Entscheidung, waechst mit den Fehlern
const linie = (t, x) => { let i = 1; while (i < t.length - 1 && x > t[i][0]) i++; const [a, p] = t[i - 1], [b, q] = t[i]; return p + (x - a) / (b - a) * (q - p) }
const STEIL = 8800 // Punkte je verschenktem Anteil, im Mittel ueber alle Stufen
export const staerke = x => linie(STUFEN, Math.max(0, Math.min(STUFEN.at(-1)[0], x)))
export const guete = l => Math.max(400, Math.min(1300, linie(GUETE, l)))
export const erwartet = p => { const i = GUETE.findIndex(([, q]) => q <= p), j = i < 0 ? GUETE.length - 1 : Math.max(1, i), [a, u] = GUETE[j - 1], [b, v] = GUETE[j]; return Math.max(.002, a + (p - u) / (v - u) * (b - a)) } // Umkehrung von guete
export const chance = (r, o) => 1 / (1 + 10 ** ((o - r) / SC))
export const neu = () => ({ r: START, b: 0, p: [SD0 ** 2, 0, STIL ** 2], n: 0, h: [] })
export function sauber(e) {
  const z = Number.isFinite; if (!(e && z(e.r) && z(e.b) && Array.isArray(e.p) && e.p.length === 3 && e.p.every(z) && e.p[0] > 0 && e.p[2] > 0 && z(e.n))) return neu()
  return { r: e.r, b: e.b, p: e.p, n: e.n | 0, h: (Array.isArray(e.h) ? e.h : []).filter(x => z(x?.d) && z(x.r) && z(x.v)).slice(-60) }
}
// Abgebrochene Turniere (ab) wieder herausnehmen: Der Abzug kommt zurueck, die Kurve rueckt nach
export function ohneAbbruch(e, tours) {
  let s = e; for (const t of tours) if (t.ab && Number.isFinite(t.e)) { const i = s.h.findIndex(x => x.v === t.e); if (i < 0) continue; s = { ...s, r: s.r - t.e, n: Math.max(0, s.n - 1), h: s.h.filter((x, k) => k !== i).map((x, k) => k < i ? x : { ...x, r: x.r - t.e }) } }
  return s
}
export const unsicher = e => Math.sqrt(e.p[0])
export const vorlaeufig = e => unsicher(e) > 75
// geg: Staerke der Gegner in Punkten, n: wie viele, platz: 1 = gewonnen, verschenkt/zuege: Mittel und Anzahl der eigenen Entscheidungen
export function werten(e, { geg, n, platz, verschenkt, zuege, blitz }) {
  if (blitz) verschenkt += BLITZ
  let { r, b, p: [A, C, D] } = e; const alt = r; A += DRIFT ** 2
  const E = chance(r, geg), k = Math.LN10 / SC, I = n * E * (1 - E) * k * k, g = (n + 1 - platz - n * E) * k // Platz: ein gedachtes Duell gegen jeden Gegner
  { const S = 1 + A * I, d = g / S; r += A * d; b += C * d; const f = I / S; D -= C * C * f; C -= A * C * f; A -= A * A * f }
  const nachPlatz = r
  if (zuege > 0) { const v = (streu(erwartet(r + b)) * STEIL) ** 2 / zuege /* Gewicht aus der Erwartung, nicht aus dem Ergebnis: sonst zaehlt Glueck mehr als Pech */, S = A + 2 * C + D + v, d = (guete(verschenkt) - r - b) / S, x = A + C, y = C + D; r += x * d; b += y * d; A -= x * x / S; D -= y * y / S; C -= x * y / S }
  if (platz === 1) r = Math.max(r, alt + SIEG) // ein Sieg kostet nie Punkte
  const v = Math.round(r) - Math.round(alt), pl = Math.round(nachPlatz - alt)
  return { r, b, p: [A, C, D], n: e.n + 1, h: [...e.h, { d: Date.now(), r: Math.round(r), v, p: pl, g: v - pl }].slice(-60) }
}
