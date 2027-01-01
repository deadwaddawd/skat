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
  solo: [[100, 0], [80, 2], [71, 4], [62, 7], [56, 11], [50, 16], [44, 24], [40, 40], [35, 80], [24, 130], [12, 200], [0, 300]],
  def: [[100, 0], [74, 2], [62, 4], [55, 7], [48, 11], [43, 16], [38, 24], [34, 40], [28, 80], [20, 130], [10, 200], [0, 300]]
}
export function temp(level, role) {
  const t = TEMP[role]; if (level >= 100) return 0
  for (let i = 1; i < t.length; i++) if (level >= t[i][0]) { const [a, x] = t[i - 1], [b, y] = t[i]; return y + (x - y) * (level - b) / (a - b) }
  return 300
}
// Einstellungen eines Gegners auf „Automatisch“. lv: Zielstaerke, solo: spielt er allein?
// Unter 50 reizen die Gegner ausserdem mutiger und verlieren so oefter
export const bold = lv => clamp(50 - lv, 0, 40)
export const opponent = (lv, solo, mut) => ({ level: 'auto', skill: clamp(lv / 100, 0, 1), temp: temp(clamp(lv, 0, 100), solo ? 'solo' : 'def'), mut: mut + bold(lv) })
// Dein Partner im Gegenspiel spielt immer etwas besser als der Alleinspieler. Bei Anfaengern deutlich besser, damit zusammen etwas geht
export const partner = lv => Math.min(100, lv + 12 + Math.max(0, 50 - lv) * .9)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
// Feste Stufen: Staerke der Gegner [wenn du allein spielst, wenn du im Gegenspiel bist], ohne Anpassung. Gemessen mit test/ziele.mjs. „Schwer“ ist ungebremst
export const FIXED = { leicht: [14, 6], mittel: [50, 36] }
// Ein Gegner auf fester Stufe. duSolo: spielst du allein, solo: spielt er allein, mate: ist er dein Partner. rule: Ersatzregeln, solange die Skat-KI fehlt
export function fixed(stufe, { duSolo, solo, mate, mut }) {
  if (!FIXED[stufe]) return { level: stufe, mut, skill: 1, temp: 0 }
  const lv = FIXED[stufe][duSolo ? 0 : 1]; return { ...opponent(mate ? partner(lv) : lv, solo, mut), rule: stufe }
}
// Geschaetztes Niveau. Startet bei 60 und zaehlt nach und nach nur noch, was wirklich gespielt wurde
export function niveau(s, role) {
  if (!role) return Math.round((niveau(s, 'solo') + niveau(s, 'def')) / 2)
  const prior = BLIND[role] * (1 - START / 100) ** 2, [n, loss] = s.r[role]
  const w = 9 * Math.max(.02, 1 - n / 70)
  return Math.round(scale((loss + prior * w) / (n + w), role))
}
// Niveau -> Staerke der Gegner [wenn du allein spielst, wenn du im Gegenspiel bist]. Gemessen mit test/ziele.mjs auf diese Ziele:
// 40-45 % der 12er-Partien, 75-85 % der Alleinspiele, 25-35 % der Gegenspiele, in 28-35 % der Spiele selbst Alleinspieler
const AIM = [[0, 0, 0], [15, 14, 6], [30, 36, 25], [50, 54, 40], [70, 74, 46], [90, 86, 47], [100, 92, 48]]
export function aim(n, role) {
  const j = role === 'solo' ? 1 : 2, i = Math.max(1, AIM.findIndex(a => a[0] >= n)), a = AIM[i - 1], b = AIM[i]
  return a[j] + (b[j] - a[j]) * (clamp(n, 0, 100) - a[0]) / (b[0] - a[0])
}
// Nach jedem Spiel: Gegner auf die Zielstaerke ruecken. Der Schwung sorgt fuer Spannung:
// nach Niederlagen lassen sie nach, nach Siegen ziehen sie an. Ruhe ist bei 8 von 10 gewonnenen Alleinspielen und
// 3 von 10 gewonnenen Gegenspielen. Am Anfang geht es schnell (14 runter, 10 rauf je Spiel), spaeter hoechstens 6, damit es niemand merkt
export function tune(s, g) {
  const me = g.declarer === 0, won = g.result.won === me
  const k = me ? 'solo' : 'def'; s.mood[k] = clamp(s.mood[k] * .95 + (me ? (won ? 1.1 : -4.4) : (won ? 3.5 : -1.5)), -14, 14)
  for (const r of ROLES) s.bot[r] = +clamp(clamp(aim((niveau(s) + niveau(s, r)) / 2, r) + s.mood[r], 0, 100), s.bot[r] - (s.games <= 10 ? 14 : 6), s.bot[r] + (s.games <= 10 ? 10 : 6)).toFixed(1)
}
export const freshNotes = () => ({ v: 1, games: 0, a: {}, bid: { brav: 0, passt: 0, mutig: 0 }, r: { solo: [0, 0], def: [0, 0] }, mood: { solo: -5, def: -8 }, bot: { solo: 36, def: 18 } })
export function cleanNotes(s) {
  const d = freshNotes(); if (!s || s.v !== 1) return d
  const num = x => Number.isFinite(x) && x >= 0 ? x : 0
  if (Array.isArray(s.f)) d.f = s.f.filter(x => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && x[2] >= 1 && x[2] <= 7).slice(-60)
  d.games = num(s.games); for (const k in d.bid) d.bid[k] = num(s.bid?.[k])
  for (const k in AREAS) if (Array.isArray(s.a?.[k])) { const [n, b, t, l] = s.a[k].map(num); d.a[k] = [n, Math.min(n, b), t || 0, l || 0] }
  for (const r of ROLES) {
    if (Array.isArray(s.r?.[r])) { const [n, l] = s.r[r].map(num); d.r[r] = [n, Math.min(l || 0, n * CAP)] }
    if (Number.isFinite(s.bot?.[r])) d.bot[r] = clamp(s.bot[r], 0, 100)
    const x = typeof s.mood === 'number' ? s.mood : s.mood?.[r]; if (Number.isFinite(x)) d.mood[r] = clamp(x, -14, 14)
  }
  if (Array.isArray(s.p)) d.p = s.p.filter(x => x && ['d', 'n', 'r', 'g', 'z'].every(k => Number.isFinite(x[k])) && x.z > 0).slice(-12)
  return d
}
// Ergebnis der Spielanalyse eintragen
export function takeNotes(s, an, g) {
  s.games++
  // vierte Zahl: was in diesem Bereich insgesamt verschenkt wurde. Sie verblasst in allen Bereichen gleich, damit sie vergleichbar bleiben
  for (const k in s.a) s.a[k][3] = (s.a[k][3] || 0) * .97
  const put = (k, bad, loss) => { const a = s.a[k] ??= [0, 0, 0, 0]; a[0] = a[0] * KEEP + 1; a[1] = a[1] * KEEP + (bad ? 1 : 0); a[2]++; a[3] = (a[3] || 0) + Math.min(CAP, Math.max(0, loss)) }
  for (const m of an.moves) { put(m.area, m.loss > 20 && !m.fit, m.fit ? 0 : m.loss); const r = s.r[g.declarer === 0 ? 'solo' : 'def']; r[0] = r[0] * .992 + 1; r[1] = r[1] * .992 + (m.fit ? 0 : Math.min(CAP, m.loss)) }
  if (an.drop) put('druecken', an.drop.loss > 40, an.drop.loss)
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
  const alle = Object.keys(AREAS).map(k => [k, s.a[k]?.[3] || 0]), ges = alle.reduce((x, y) => x + y[1], 0), teuer = s.games >= 5 && ges > 60 ? alle.map(([k, x]) => [k, 100 * x / ges]).filter(x => x[1] >= 5).sort((x, y) => y[1] - x[1]) : []
  return { list, bid, teuer } // teuer: Anteil am insgesamt Verschenkten
}
