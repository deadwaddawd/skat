// Sprueche. Eine Figur wiederholt sich nie direkt.
export const FIG = {
  mia: { name: 'Mia', art: 'zählt mit', mut: 0 },
  otto: { name: 'Otto', art: 'mauert gern', mut: -10 },
  lena: { name: 'Lena', art: 'reizt mutig', mut: 10 }
}
const T = {
  schmieren: { mia: ['Die zählt zehn mehr für uns.', 'Bitte, für dich.'], otto: ['Da, geschmiert.', 'Nimm mit!'], lena: ['Da hast du was Schönes!', 'Die gönn ich dir.'] },
  stich: { mia: ['Das hatte ich erwartet.', 'Notiert.'], otto: ['Meiner!', 'So geht das.'], lena: ['Meiner!', 'Her damit!'] },
  weg: { mia: ['Hm. Zehn Augen weg.', 'Ärgerlich.'], otto: ['Ach, geh mir weg.', 'Na toll.'], lena: ['Autsch.', 'Das war meine Gute!'] },
  gewonnen: { mia: ['Einundsechzig hätten gereicht.', 'Aufgegangen.'], otto: ['Trumpf, Trumpf, Trumpf!', 'Hab ich doch gesagt.'], lena: ['Läuft bei mir!', 'Wer wagt, gewinnt.'] },
  verloren: { mia: ['Wo war die Zehn?', 'Da hab ich mich verzählt.'], otto: ['Hätt ich mal gemauert.', 'Bei den Karten auch kein Wunder.'], lena: ['Mist, zu mutig.', 'Nächstes Mal klappt’s.'] },
  dagegen: { mia: ['Gut gespielt.', 'Das war knapp kalkuliert.'], otto: ['Bei den Trümpfen auch kein Wunder.', 'Glück gehört dazu.'], lena: ['Nächstes Mal reiz ich höher!', 'Respekt!'] },
  gehalten: { mia: ['Sauber gegengehalten.', 'Die Augen haben gestimmt.'], otto: ['Nicht an unserem Tisch!', 'So spielt man das zu zweit.'], lena: ['Erwischt!', 'Wir sind ein gutes Team.'] },
  neu: { mia: ['Neue Karten, bitte.'], otto: ['Dann eben noch mal.'], lena: ['Traut sich keiner?'] }
}
const last = {}
export function line(kind, who) {
  const a = T[kind][who]; let i = Math.floor(Math.random() * a.length); if (a.length > 1 && last[who + kind] === i) i = (i + 1) % a.length
  last[who + kind] = i; return a[i]
}
const W = { 18: 'Achtzehn', 20: 'Zwanzig', 22: 'Zwo', 23: 'Drei', 24: 'Vier', 27: 'Sieben', 30: 'Dreißig', 33: 'Dreiunddreißig', 35: 'Fünf', 36: 'Sechs', 40: 'Vierzig' }
export const bidWord = v => W[v] || String(v)
