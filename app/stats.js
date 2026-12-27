// Statistik und Erfolge. Bleibt nur im Speicher dieses Geraets.
export const freshStats = () => ({ games: 0, solo: 0, soloWon: 0, def: 0, defWon: 0, kinds: {}, best: null, streak: 0, bestStreak: 0, matches: 0, matchWon: 0, got: {} })
export const FEATS = [
  ['solo', 'Erster Alleingang', 'Ein Spiel als Alleinspieler gewonnen'],
  ['halt', 'Dichtgehalten', 'Ein Spiel im Gegenspiel zu Fall gebracht'],
  ['grand', 'Großes Blatt', 'Einen Grand gewonnen'],
  ['hand', 'Blindes Vertrauen', 'Ein Handspiel gewonnen'],
  ['null', 'Null Problemo', 'Einen Null gewonnen'],
  ['schneider', 'Schnipp', 'Die Gegner Schneider gespielt'],
  ['schwarz', 'Rabenschwarz', 'Alle zehn Stiche gemacht'],
  ['ouvert', 'Offenes Visier', 'Ein Spiel Ouvert gewonnen'],
  ['serie', 'Lauf', 'Drei Alleinspiele in Folge gewonnen'],
  ['partie', 'Stammgast', 'Eine Partie gewonnen'],
  ['schwer', 'Schreck des Stammtischs', 'Eine Partie gegen zwei Gegner auf „Schwer“ gewonnen'],
  ['hundert', 'Hundert Blatt', '100 Spiele gespielt']
]
const NAME = { C: 'Kreuz', S: 'Pik', H: 'Herz', D: 'Karo', G: 'Grand', N: 'Null' }
// Unbekanntes und Kaputtes aus dem Speicher ausbuegeln
export function cleanStats(s) {
  const d = freshStats(); if (!s || typeof s !== 'object') return d
  for (const k in d) if (typeof d[k] === 'number' && Number.isFinite(s[k]) && s[k] >= 0) d[k] = s[k]
  for (const k in NAME) if (Array.isArray(s.kinds?.[k])) d.kinds[k] = [+s.kinds[k][0] || 0, +s.kinds[k][1] || 0]
  if (Number.isFinite(s.best?.value)) d.best = { value: s.best.value, name: String(s.best.name) }
  for (const [id] of FEATS) if (s.got?.[id]) d.got[id] = 1
  return d
}
const earn = (s, list) => list.filter(id => !s.got[id] && (s.got[id] = 1))
// Ein beendetes Spiel eintragen; liefert neu erreichte Erfolge
export function countGame(s, g) {
  const r = g.result, c = g.contract, me = g.declarer === 0, new_ = []
  s.games++
  if (r.k === 'R') return s.games >= 100 ? earn(s, ['hundert']) : []
  if (me) {
    const k = s.kinds[r.k] ??= [0, 0]; s.solo++; k[0]++
    if (r.won) {
      s.soloWon++; k[1]++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); new_.push('solo')
      if (r.value > (s.best?.value || 0)) s.best = { value: r.value, name: NAME[r.k] + (c.hand ? ' Hand' : '') + (c.ouvert ? ' Ouvert' : '') }
      if (r.k === 'G') new_.push('grand'); if (r.k === 'N') new_.push('null'); if (c.hand) new_.push('hand'); if (c.ouvert) new_.push('ouvert')
      if (r.schneider) new_.push('schneider'); if (r.schwarz) new_.push('schwarz'); if (s.streak >= 3) new_.push('serie')
    } else s.streak = 0
  } else { s.def++; if (!r.won) { s.defWon++; new_.push('halt') } }
  if (s.games >= 100) new_.push('hundert')
  return earn(s, new_)
}
export function countMatch(s, sum, levels) {
  s.matches++; if (sum[0] <= sum[1] || sum[0] <= sum[2]) return []
  s.matchWon++; return earn(s, ['partie', ...(levels.every(l => l === 'schwer') ? ['schwer'] : [])])
}
