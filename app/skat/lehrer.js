// Ruth erklaert Skat: Kapitel und alle Saetze. Bilder stehen in skatguide.js
export const KAPITEL = [null,
  { name: 'Kartenwerte', kurz: 'Augen, Trumpf und Stiche', seiten: [
    ['Was welche Karte zählt', 'werte', 'Im ganzen Spiel liegen 120 Augen. Wer allein spielt, braucht 61, den anderen beiden reichen 60.', 'Die Zehn zählt fast so viel wie das Ass, wird aber vom Ass geschlagen. Pass gut auf sie auf.'],
    ['Die Buben sind immer Trumpf', 'trumpf', 'Ganz oben steht der Kreuz-Bube, dann Pik, Herz und Karo. Danach kommt die Trumpffarbe ab dem Ass. Zusammen sind das elf Trümpfe.', 'Beim Grand sind nur die vier Buben Trumpf, beim Null gibt es gar keinen.'],
    ['Bedienen, stechen, abwerfen', 'bedienen', 'Hast du die Farbe, die liegt, musst du sie spielen. Sonst darfst du stechen oder etwas abwerfen.', 'Ein Bube gehört nie zu seiner Farbe. Der Herz-Bube ist Trumpf und kein Herz.']] },
  { name: 'Reizen', kurz: 'Was dein Blatt hergibt', seiten: [
    ['Jedes Spiel hat einen Grundwert', 'grund', 'Der Grundwert wird mit deinen Stufen malgenommen. Null zählt fest 23, aus der Hand oder offen mehr.', 'Diese Zahlen brauchst du in jedem Spiel. Nach ein paar Runden kannst du sie auswendig.'],
    ['Mit oder ohne', 'spitzen', 'Zähl die höchsten Trümpfe der Reihe nach, die du hast oder die dir alle fehlen. Dazu kommt eins fürs Spielen.', 'Fehlt dir der Kreuz-Bube, zählst du „ohne“. Das ist genauso viel wert wie „mit“.'],
    ['Lohnt es sich?', 'lohnt', 'So oft gewinnt dein bestes Farbspiel, je nachdem, wie viele Trümpfe du vor dem Skat hast.', 'Eine Niederlage kostet doppelt. Darum brauchst du mehr als eine Chance von halbe-halbe.']] },
  { name: 'Drücken', kurz: 'Welche zwei Karten weggehen', seiten: [
    ['Eine Farbe ganz loswerden', 'leer', 'Fehlt dir eine Farbe, kannst du sie stechen. Zwei einzelne kleine Karten sind deshalb oft die besten zum Drücken.', 'Schau nach Farben, von denen du nur eine oder zwei Karten hast.'],
    ['Die Zehn retten', 'zehn', 'Eine Zehn ohne Ass verlierst du leicht. Im Skat ist sie sicher und zählt für dich.', 'Gedrückte Augen gehören dir schon, bevor die erste Karte fällt.'],
    ['Was du behältst', 'behalten', 'Trümpfe und Asse bleiben fast immer auf der Hand. Sie bringen dir die Stiche.', 'Wenn du unsicher bist: erst die Trümpfe zählen, dann die schwächste Farbe suchen.']] },
  { name: 'Alleinspiel', kurz: 'Trumpf ziehen und 61 holen', seiten: [
    ['Erst Trumpf ziehen', 'ziehen', 'Jede Runde Trumpf nimmt den anderen bis zu zwei Trümpfe weg. Danach können sie deine Asse nicht mehr stechen.', 'Hast du sieben Trümpfe, haben die anderen höchstens vier. Das sind oft nur zwei oder drei Runden.'],
    ['Du musst nicht alles gewinnen', 'reicht', '61 Augen reichen. Einen Stich mit wenig Augen darfst du abgeben und den Trumpf sparen.', 'Frag dich bei jedem Stich: Was liegt drin, und was kostet mich mein Trumpf?'],
    ['Wer kommt noch?', 'platz', 'Als Letzter siehst du alles und nimmst den Stich so billig wie möglich. Als Zweiter kann der Letzte dich noch stechen.', 'Leg die Zehn am liebsten dann, wenn niemand mehr nach dir kommt.']] },
  { name: 'Gegenspiel', kurz: 'Zusammen gegen einen', seiten: [
    ['Schmieren', 'schmieren', 'Geht der Stich sicher an deinen Partner, leg viele Augen dazu.', 'Zehn und Ass sind im Stich des Partners am besten aufgehoben.'],
    ['Augen sparen', 'sparen', 'Geht der Stich an den Alleinspieler, leg die Karte mit den wenigsten Augen.', 'Jedes Auge, das du nicht verschenkst, fehlt am Ende vielleicht zu den 61.'],
    ['Als Team denken', 'team', 'Bring Asse früh, solange alle die Farbe noch haben. Spielt dein Partner eine Farbe an, spiel sie später nach.', 'Ihr zählt zusammen. Es ist egal, wer von euch beiden den Stich bekommt.']] },
  { name: 'Null und Grand', kurz: 'Zwei Spiele mit eigenen Regeln', seiten: [
    ['Null: kein einziger Stich', 'null', 'Es gibt keinen Trumpf, und die Zehn liegt unter dem Buben. Bekommst du einen Stich, hast du sofort verloren.', 'Tiefe Karten schützen die hohen. Sieben, Neun und Bube in einer Farbe sind ziemlich sicher.'],
    ['Null: hoch weg, tief behalten', 'nullspiel', 'Leg immer die höchste Karte, mit der du noch unter dem Stich bleibst. Kannst du nicht bedienen, wirf die gefährlichste ab.', 'Im Gegenspiel ist es ähnlich: hohe Karten früh loswerden und tief ausspielen.'],
    ['Grand: Asse und Buben', 'grand', 'Nur vier Trümpfe sind im Spiel, deshalb machen Asse und Zehnen fast immer ihren Stich.', 'Mit zwei Buben und mehreren Assen lohnt sich ein Blick auf den Grand. Er zählt 24 je Stufe.']] },
  { name: 'Augen zählen', kurz: 'Trümpfe und Punkte mitzählen', seiten: [
    ['Fang mit den Trümpfen an', 'elf', 'Elf gibt es. Zieh deine ab und danach jeden, der fällt. Was übrig bleibt, haben die anderen, oder er liegt im Skat.', 'Nur die Trümpfe zu zählen reicht am Anfang völlig.'],
    ['Augen in Zehnern', 'zehner', 'Ass und Zehn zusammen sind 21, zwei Volle also gut 20. Zähl nur eine Seite, die andere ergibt sich aus 120.', 'Zähl die Stiche des Alleinspielers. Bei 61 ist es für ihn geschafft.'],
    ['Merk dir, wer nicht bedient', 'fehl', 'Wer eine Farbe nicht bedient, hat sie nicht mehr. Beim nächsten Mal kann er stechen.', 'Achte besonders darauf, welche Farben dem Alleinspieler fehlen.']] }
]
export const FALSCH = 'Nicht schlimm. Schau noch einmal hin:'
export const LOS = 'Wir fangen ganz vorn an. Du brauchst nichts zu können.', NAECHSTES = 'Gut gemacht. Schau dir in Ruhe das nächste Kapitel an.', FERTIG = 'Du hast alles geschafft. Ab und zu fünf Minuten üben, dann bleibt es.'
export const ENDE = { gut: 'Geschafft! Das darfst du ruhig feiern.', fast: 'Fast! Lies noch einmal die Erklärung, dann klappt es.', schwach: 'Das war viel Neues. Wir gehen es Schritt für Schritt noch einmal durch.', mix: 'Schön, dass du drangeblieben bist.' }
export const RAT = {
  angriff: 'Beim Ausspielen verschenkst du am meisten. Das nehmen wir uns jetzt vor.', stechen: 'Bei der Frage, ob du einen Stich nimmst, geht dir am meisten verloren. Das üben wir.', druecken: 'Beim Drücken lässt du am meisten liegen. Das ist schnell gelernt.',
  ausspiel: 'Im Gegenspiel kostet dich das Ausspielen am meisten. Das schauen wir uns an.', schmieren: 'Deinem Partner fehlen öfter Augen von dir. Das üben wir.', sparen: 'Du verschenkst öfter Augen an den Alleinspieler. Das üben wir.', mitspiel: 'Im Gegenspiel lässt du am meisten liegen. Das nehmen wir uns vor.', null: 'Beim Null geht dir am meisten verloren. Das schauen wir uns an.'
}
export const STAND = (a, b) => !a ? 'Noch ist alles offen. Fang mit einem Kapitel an.' : a === b ? `Bei „${a}“ bist du auf einem guten Weg.` : `„${a}“ läuft gut. „${b}“ üben wir noch ein bisschen.`
// Fragen am Tisch, bevor es Zahlen und die Karte gibt
export const FRAG = {
  bid: 'Zähl deine Trümpfe und deine Asse. Gewinnst du damit öfter als jedes zweite Mal?', pick: 'Trägt dein Blatt schon allein, oder brauchst du die zwei Karten?', discard: 'In welcher Farbe hast du die meisten Trümpfe? Und welche andere Farbe wirst du ganz los?', declare: 'Mit welcher Farbe hast du die meisten Trümpfe?',
  angriff: 'Haben die anderen noch Trumpf? Und was passiert mit deinen Assen, wenn ja?', stechen: 'Was liegt im Stich, und was kostet es dich, ihn zu holen?', ausspiel: 'Welche Farbe hat der Alleinspieler wohl noch, und wo hat dein Partner etwas?', schmieren: 'Wem gehört dieser Stich, und was solltest du dann dazulegen?', sparen: 'Bekommst du den Stich noch? Wenn nicht, was gibst du am billigsten her?', mitspiel: 'Wer kommt nach dir noch dran, und wie viele Augen liegen schon?', null: 'Welche deiner Karten ist gerade am gefährlichsten?', ramsch: 'Kannst du unter dem Stich bleiben?'
}
export const FERTIGSPIEL = 'Dieses Spiel hast du gut gespielt.'
