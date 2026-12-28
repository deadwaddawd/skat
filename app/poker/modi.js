// Spielarten beim Poker. foes: feste Zahl Gegner; chips: Startstapel aller; ich: eigener Startstapel; ab: Blindstufe am Anfang; len: feste Haende je Blindstufe; wert: zaehlt fuer Wertung und Turnierstatistik
import { pots, legal } from './engine.js'
export const MODI = {
  turnier: { name: 'Turnier', text: 'Wer am Ende alle Chips hat, gewinnt.', lang: 1, wert: 1 },
  blitz: { name: 'Blitz', text: 'Zwei Gegner, wenig Chips, rund 15 Hände.', foes: 2, chips: 500, len: 4, wert: 1 },
  duell: { name: 'Duell', text: 'Nur du und eine andere Person.', foes: 1, len: 8 },
  kopf: { name: 'Kopfgeld', text: 'Ein Punkt für jeden, den du rauswirfst, zwei fürs Gewinnen. Die meisten Punkte zählen.', lang: 1 },
  push: { name: 'Alles oder nichts', text: 'Kleine Stapel, und es gibt nur All-in oder Aussteigen.', chips: 1000, ab: 3, len: 8 },
  auf: { name: 'Aufholjagd', text: 'Du startest mit 500 Chips, die anderen mit 1.500.', ich: 500, lang: 1 },
  frei: { name: 'Freies Spiel', text: 'Ohne Ende: Die Blinds bleiben gleich, und niemand scheidet aus.' }
}
export const modus = t => MODI[t?.m] ? t.m : t?.len === 4 ? 'blitz' : 'turnier' // Turniere von frueher haben kein m
export const offen = t => !!t.warm || t.m === 'frei' // niemand scheidet aus, Chips werden aufgefuellt
// Nur All-in oder Aussteigen: der eine Einsatz, der erlaubt ist
export const alles = g => { const l = legal(g); return l.min === null ? ['call'] : ['raise', l.max] }
// Wer hat p rausgeworfen? Alle, die den letzten Topf gewonnen haben, in dem p noch drin war
export function werfer(g, p) { const t = pots(g).filter(t => t.who.includes(p)).at(-1); if (!t || !g.shown) return []; const b = Math.max(...t.who.map(q => g.val[q])); return t.who.filter(q => q !== p && g.val[q] === b) }
export const punkte = (ko, rank) => ko.map((k, p) => k + (rank[p] === 1 ? 2 : 0))
// Platz nach Punkten, bei Gleichstand zaehlt, wer laenger dabei war
export const nachPunkten = (ko, rank) => { const x = punkte(ko, rank), o = [...x.keys()].sort((a, b) => x[b] - x[a] || rank[a] - rank[b]), r = []; o.forEach((p, i) => { r[p] = i + 1 }); return r }
