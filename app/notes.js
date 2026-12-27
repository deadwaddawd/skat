// Verstecktes Notizbuch: Niveau 0 bis 100, Schwaechen und die passende Staerke der Gegner. Bleibt auf dem Geraet.
// Je Bereich: [gewichtete Entscheidungen, gewichtete klare Fehler, Entscheidungen insgesamt]. Altes verblasst, damit Fortschritt zaehlt.
export const AREAS = {
  angriff: ['Ausspielen als Alleinspieler', 'Oft hilft: erst Trumpf ziehen, dann die Asse.'],
  stechen: ['Stechen und Abwerfen', 'Nicht jeden Stich nehmen, kleine Stiche darf der Gegner haben.'],
  druecken: ['Drücken und Ansagen', 'Kurze Farben ganz wegdrücken und blanke Zehnen in Sicherheit bringen.'],
  ausspiel: ['Ausspiel im Gegenspiel', 'Asse früh bringen und die Farbe des Partners nachspielen.'],
  schmieren: ['Schmieren', 'Wenn der Stich sicher an den Partner geht, gehören Zehn oder Ass dazu.'],
  sparen: ['Augen sparen', 'Ist der Stich verloren, die Karte mit den wenigsten Augen legen.'],
  mitspiel: ['Stiche im Gegenspiel', 'Überlegen, wer im Stich noch nach dir kommt.'],
  null: ['Null', 'Als Alleinspieler unten bleiben, im Gegenspiel die hohen Karten loswerden.']
}
const KEEP = .985
// ---------- Die Skala ----------
// Mensch und Bots werden mit demselben Mass gemessen: verschenkte Netz-Punkte je Karte (test/calibrate.mjs).
// 100 = verschenkt nichts, 0 = legt blind irgendeine erlaubte Karte
const BLIND = { solo: 11.3, def: 4.28 }, START = 60, ROLES = ['solo', 'def'], CAP = 40
const scale = (loss, role) => 100 * (1 - Math.sqrt(Math.min(1, loss / BLIND[role])))
// Niveau -> wie locker ein Bot mit dieser Rolle waehlt
const TEMP = {
  solo: [[100, 0], [79, 2], [73, 4], [59, 7], [54, 11], [43, 16], [35, 24], [25, 40], [18, 80]],
  def: [[100, 0], [74, 2], [60, 4], [52, 7], [46, 11], [37, 16], [35, 24], [31, 40], [17, 80]]
}
export function temp(level, role) {
  const t = TEMP[role]; if (level >= 100) return 0
  for (let i = 1; i < t.length; i++) if (level >= t[i][0]) { const [a, x] = t[i - 1], [b, y] = t[i]; return y + (x - y) * (level - b) / (a - b) }
  return 80
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
// Geschaetztes Niveau. Startet bei 60 und zaehlt nach und nach nur noch, was wirklich gespielt wurde
export function niveau(s, role) {
  if (!role) return Math.round((niveau(s, 'solo') + niveau(s, 'def')) / 2)
  const prior = BLIND[role] * (1 - START / 100) ** 2, [n, loss] = s.r[role]
  const w = 25 * Math.max(.02, 1 - n / 100)
  return Math.round(scale((loss + prior * w) / (n + w), role))
}
// Nach jedem Spiel: Gegner nah ans Niveau ruecken, einen Hauch darueber. Der Schwung sorgt fuer Spannung:
// nach Niederlagen lassen sie nach, nach Siegen ziehen sie an. Hoechstens 6 Punkte je Spiel, damit es niemand merkt
export function tune(s, g) {
  const me = g.declarer === 0, won = g.result.won === me
  s.mood = clamp(s.mood * .9 + (me ? (won ? 1 : -3) : (won ? 1.6 : -.4)), -10, 10)
  for (const r of ROLES) s.bot[r] = +clamp(clamp((niveau(s) + niveau(s, r)) / 2 + 2 + s.mood, 15, 100), s.bot[r] - 6, s.bot[r] + 6).toFixed(1)
}
export const freshNotes = () => ({ v: 1, games: 0, a: {}, bid: { brav: 0, passt: 0, mutig: 0 }, r: { solo: [0, 0], def: [0, 0] }, mood: 0, bot: { solo: START + 2, def: START + 2 } })
export function cleanNotes(s) {
  const d = freshNotes(); if (!s || s.v !== 1) return d
  const num = x => Number.isFinite(x) && x >= 0 ? x : 0
  d.games = num(s.games); for (const k in d.bid) d.bid[k] = num(s.bid?.[k])
  for (const k in AREAS) if (Array.isArray(s.a?.[k])) { const [n, b, t] = s.a[k].map(num); d.a[k] = [n, Math.min(n, b), t || 0] }
  for (const r of ROLES) {
    if (Array.isArray(s.r?.[r])) { const [n, l] = s.r[r].map(num); d.r[r] = [n, Math.min(l || 0, n * CAP)] }
    if (Number.isFinite(s.bot?.[r])) d.bot[r] = clamp(s.bot[r], 15, 100)
  }
  if (Number.isFinite(s.mood)) d.mood = clamp(s.mood, -10, 10)
  return d
}
// Ergebnis der Spielanalyse eintragen
export function takeNotes(s, an, g) {
  s.games++
  const put = (k, bad) => { const a = s.a[k] ??= [0, 0, 0]; a[0] = a[0] * KEEP + 1; a[1] = a[1] * KEEP + (bad ? 1 : 0); a[2]++ }
  for (const m of an.moves) { put(m.area, m.loss > 20 && !m.fit); const r = s.r[g.declarer === 0 ? 'solo' : 'def']; r[0] = r[0] * .992 + 1; r[1] = r[1] * .992 + (m.fit ? 0 : Math.min(CAP, m.loss)) }
  if (an.drop) put('druecken', an.drop.loss > 40)
  tune(s, g)
}
// Hat der Mensch passend gereizt? top: hoechstes eigenes Gebot, passedAt: Gebot, bei dem er ausstieg (oder null), limit: was die Skat-KI mitgeht
export function noteBid(s, { top, passedAt, limit }) {
  s.bid[top > limit ? 'mutig' : passedAt && passedAt <= limit ? 'brav' : 'passt']++
}
export function read(s) {
  const list = Object.entries(AREAS) // Druecken: eine grosse Entscheidung statt vieler kleiner, darum milder
   .filter(([k]) => s.a[k]?.[2] >= 8).map(([k, [name, tip]]) => { const [n, b, total] = s.a[k], r = b / n / (k === 'druecken' ? 4 : 1); return { k, name, tip, total, r, mark: r < .02 ? 'sitzt' : r < .06 ? 'meist gut' : 'hier noch üben' } }).sort((a, b) => a.r - b.r)
  const { brav, passt, mutig } = s.bid, n = brav + passt + mutig
  const bid = n < 6 ? null : mutig / n > .3 && mutig > brav ? 'Reizt gern höher, als das Blatt trägt.' : brav / n > .3 ? 'Passt oft, obwohl das Blatt noch mehr hergibt.' : 'Reizt passend zum Blatt.'
  return { list, bid }
}
