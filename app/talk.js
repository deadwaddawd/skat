// Sprueche. Das ruhige Aussehen nimmt nur den gemeinsamen Vorrat, jedes alte Design hat seinen eigenen Ton, dazu kommt ein gemeinsamer Vorrat. Nichts wiederholt sich, bevor alles dran war.
export const FIG = {
  mia: { name: 'Mia', art: 'zählt mit', mut: 0 },
  otto: { name: 'Otto', art: 'mauert gern', mut: -13 },
  lena: { name: 'Lena', art: 'reizt mutig', mut: 10 }
}
const ALL = {
  schmieren: 'Für uns.|Die nehmen wir mit.|Da liegt sie gut.|Gern geschehen.',
  stich: 'Danke schön.|Den nehm ich.|Schöner Stich.|So war das gedacht.',
  weg: 'Der tut weh.|Schade drum.|Das war teuer.|Na, warte.',
  gewonnen: 'Das hat Spaß gemacht.|Schönes Blatt, schönes Spiel.|Kann man so machen.|Gern noch mal.',
  verloren: 'Das ging daneben.|Kann passieren.|Abhaken, weiter.|Da war mehr drin.',
  dagegen: 'Stark!|Da war nichts zu machen.|Verdient.|Beim nächsten Mal aber.',
  gehalten: 'Hat gereicht!|Dicht gehalten.|Zu zweit geht mehr.|Gut aufgepasst.',
  neu: 'Neue Karten, bitte.|Dann eben noch mal.|Traut sich keiner?|Alle brav heute.|Mischen und weiter.|Das Blatt war auch nichts.|So zögerlich heute?',
  knapp: 'Puh, das war knapp!|Auf den letzten Drücker.|Haarscharf.|Da hab ich geschwitzt.|Mehr hätte ich nicht gebraucht.',
  kontra: 'Kontra!|Kontra, das seh ich anders.|Kontra! Das wird nichts.|Da sag ich Kontra.',
  re: 'Re!|Re, jetzt erst recht.|Dann eben Re!|Re. Ihr werdet sehen.',
  ramschGut: 'Glück gehabt.|Ich war’s nicht!|Immer schön wegducken.|Da bin ich fein raus.|Ganz unauffällig bleiben.',
  ramschSchlecht: 'Alles bei mir gelandet.|Wer hat mir das alles gegeben?|So viele wollte ich gar nicht.|Ramsch ist nichts für mich.|Na danke auch.',
  marsch: 'Alle zehn! Durchmarsch!|Einmal komplett durch!|Alles meins, und zwar mit Absicht.'
}
const OWN = {
  wirtshaus: {
    mia: { schmieren: 'Die zählt zehn mehr für uns.|Bitte, für dich.|Ist eingeplant.', stich: 'Das hatte ich erwartet.|Notiert.|Passt zu meiner Rechnung.', weg: 'Hm. Das stand anders in meinem Heft.|Ärgerlich.|Das rechne ich noch mal nach.', gewonnen: 'Einundsechzig hätten gereicht.|Aufgegangen.|Genau wie gerechnet.', verloren: 'Wo war die Zehn?|Da hab ich mich verzählt.|Den Fehler find ich noch.', dagegen: 'Gut gespielt.|Das war sauber kalkuliert.|Das schreib ich mir auf.', gehalten: 'Sauber gegengehalten.|Die Augen haben gestimmt.|Das ging sich aus.' },
    otto: { schmieren: 'Da, geschmiert.|Nimm mit!|Aber nicht verplempern.', stich: 'Meiner!|So geht das.|Her mit dem Zeug.', weg: 'Ach, geh mir weg.|Na toll.|Früher gab’s so was nicht.', gewonnen: 'Trumpf, Trumpf, Trumpf!|Hab ich doch gesagt.|Darauf ein Helles.', verloren: 'Hätt ich mal gemauert.|Bei den Karten auch kein Wunder.|Ich sag ja, lieber passen.', dagegen: 'Bei den Trümpfen auch kein Wunder.|Glück gehört dazu.|Das merk ich mir.', gehalten: 'Nicht an unserem Tisch!|So spielt man das zu zweit.|Hier wird nichts verschenkt.' },
    lena: { schmieren: 'Da hast du was Schönes!|Die gönn ich dir.|Hau weg!', stich: 'Meiner!|Her damit!|Jawoll!', weg: 'Autsch.|Das war meine Gute!|Frechheit!', gewonnen: 'Läuft bei mir!|Wer wagt, gewinnt.|Noch so eins!', verloren: 'Mist, zu mutig.|Nächstes Mal klappt’s.|War’s trotzdem wert.', dagegen: 'Nächstes Mal reiz ich höher!|Respekt!|Dir nehm ich das nächste ab.', gehalten: 'Erwischt!|Wir sind ein gutes Team.|Abklatschen!' }
  },
  nachtzug: {
    mia: { schmieren: 'Zuschlag bezahlt.|Einmal für unser Abteil.|Das Gepäck geht zu dir.', stich: 'Fahrplanmäßig.|Anschluss erreicht.|Pünktlich wie gedacht.', weg: 'Verspätung, notiert.|Das stand nicht im Fahrplan.|Umsteigen, bitte.', gewonnen: 'Ankunft auf die Minute.|Gut geplant ist halb gefahren.|Alles nach Plan.', verloren: 'Den Anschluss verpasst.|Falsches Gleis.|Da war die Weiche falsch.', dagegen: 'Erste Klasse gespielt.|Gute Reise mit den Punkten.|Saubere Verbindung.', gehalten: 'Endstation!|Signal auf Rot gestellt.|Hier ging es nicht weiter.' },
    otto: { schmieren: 'Fahrschein, bitte sehr.|Bitte einsteigen.|Das verlad ich bei dir.', stich: 'Die Karten, bitte!|Abgestempelt.|Zugestiegen.', weg: 'Das melde ich der Zentrale.|Schwarzfahrer!|Ohne gültigen Fahrschein, so was.', gewonnen: 'Zug ist durch!|Freie Fahrt gehabt.|Sicher ans Ziel, wie immer.', verloren: 'Notbremse, zu spät.|Ich hätte im Depot bleiben sollen.|Weichenstörung.', dagegen: 'Gültig, leider.|Da winke ich durch.|Kontrolliert und für gut befunden.', gehalten: 'Alles aussteigen!|Nicht in meinem Zug!|Fahrt beendet.' },
    lena: { schmieren: 'Ein kleines Präsent.|Behalten Sie den Rest.|Für Freunde nur das Beste.', stich: 'Wie reizend.|Das steht mir.|Charmant, danke.', weg: 'Mein Schmuck!|Wie unhöflich.|Das war ein Erbstück.', gewonnen: 'Champagner für alle!|Ich verliere nie. Fast nie.|Applaus, bitte.', verloren: 'Ich war abgelenkt, die Aussicht.|Vermögen kommen und gehen.|Wie überaus lästig.', dagegen: 'Bravo, meine Hochachtung.|Das hatte Stil.|Ich bin entzückt, beinahe.', gehalten: 'Ertappt, wie im Roman!|Ein Coup zu zweit.|Der Fall ist gelöst.' }
  },
  gartenlaube: {
    mia: { schmieren: 'Frisch geerntet, für uns.|Ab in deinen Korb.|Ein bisschen Dünger.', stich: 'Reif gepflückt.|Kommt in meinen Korb.|Das wächst und gedeiht.', weg: 'Schnecken im Salat!|Meine schöne Ernte.|Da war der Vogel schneller.', gewonnen: 'Gute Ernte!|Gut gegossen, gut gewachsen.|Das kommt auf den Kuchen.', verloren: 'Verhagelt.|Zu früh gepflanzt.|Nächste Saison wieder.', dagegen: 'Du hast den grünen Daumen.|Schön gewachsen, das Spiel.|Da kann ich noch was lernen.', gehalten: 'Unkraut gejätet!|Der Zaun hat gehalten.|Zusammen gärtnert es sich besser.' },
    otto: { schmieren: 'Leg ich dir auf den Grill.|Da, mit Senf.|Kannst du haben, Nachbar.', stich: 'Kommt auf den Rost.|Zack, vom Grill.|Meins, laut Satzung.', weg: 'Das verstößt gegen die Satzung.|Hinterm Zaun geklaut.|Und das vor meiner Laube.', gewonnen: 'Durch und saftig!|Ordnung im Beet, Ordnung im Blatt.|Vereinsmeister, sag ich nur.', verloren: 'Angebrannt.|Hätt ich mal die Hecke geschnitten.|Das bespreche ich im Vorstand.', dagegen: 'Muss man neidlos zugeben.|Sauber wie frisch gemäht.|Das kommt ins Protokoll.', gehalten: 'Betreten verboten!|Nicht in unserer Kolonie!|Hecke dicht, Spiel dicht.' },
    lena: { schmieren: 'Nimm noch ein Stück, Kind.|Selbst gebacken.|Greif zu, ist genug da.', stich: 'Das nehm ich mit heim.|Ei, wie schön!|Kommt ins Einmachglas.', weg: 'Na, so was!|Frech wie die Amseln.|Und das in meinem Alter.', gewonnen: 'Oma kann’s noch!|Dafür gibt’s Kuchen.|Fünfzig Jahre Übung.', verloren: 'Brille vergessen.|Ach je, der Kuchen brennt.|Zu viel Bowle.', dagegen: 'Du isst ja auch ordentlich.|Fein gemacht!|Da bin ich stolz drauf.', gehalten: 'Ätsch!|Vor Oma versteckt man nichts.|Hab ich dich!' }
  },
  waldlichtung: {
    mia: { schmieren: 'Weise angelegt.|Ein Federchen für dich.|Das trägt der Wind zu dir.', stich: 'Ich hab’s kommen sehen.|Lautlos geholt.|Nachts sieht man mehr.', weg: 'Huch.|Das entging mir.|Da hab ich wohl geblinzelt.', gewonnen: 'Steht alles in den Sternen.|Geduld, dann zugreifen.|Uhuu!', verloren: 'Selbst Eulen irren.|Es war zu hell zum Denken.|Darüber muss ich brüten.', dagegen: 'Klug gespielt.|Das wusste ich vorher.|Du siehst auch im Dunkeln gut.', gehalten: 'Vier Augen sehen mehr.|Aus dem Schatten geschnappt.|Der Wald sieht alles.' },
    otto: { schmieren: 'Aus dem Vorrat.|Grab’s gut ein.|Brumm. Da.', stich: 'Ab in den Bau.|Eingelagert.|Mein Revier.', weg: 'Grmpf.|Wer buddelt da in meinem Bau?|Mein Wintervorrat!', gewonnen: 'Gut gebuddelt.|Der Winter kann kommen.|Langsam, aber gründlich.', verloren: 'Ich leg mich wieder hin.|Hätt ich mal im Bau gelassen.|Zu früh geweckt.', dagegen: 'Brumm. Nicht übel.|Du gräbst tief.|Na gut, na gut.', gehalten: 'Raus aus meinem Revier!|Tunnel eingestürzt.|Dachse geben nicht nach.' },
    lena: { schmieren: 'Heimlich zugesteckt.|Psst, für dich.|Frisch stibitzt.', stich: 'Stibitzt!|Schwupps, meins.|Zu langsam!', weg: 'He, das wollte ich klauen!|Ausgetrickst, ich?|Wie gemein, wie gut.', gewonnen: 'Schlau wie ich!|Und keiner hat’s gemerkt.|Beute gemacht!', verloren: 'Die Trauben waren eh sauer.|Zu weit aus dem Bau gewagt.|Das war nur eine Finte.', dagegen: 'Du bist ja noch schlauer.|Von wem hast du das?|Den Trick merk ich mir.', gehalten: 'In die Falle getappt!|Umzingelt!|Rudelarbeit.' }
  },
  // Satire: alles frei erfunden, keine echten Zitate
  kanzlerrunde: {
    mia: { schmieren: 'Das legen wir in Ruhe dazu.|Ein Beitrag zur Koalition.|Bitte sehr, mit Augenmaß.', stich: 'Abgewartet und eingesammelt.|Das hat sich von allein erledigt.|Die Raute sitzt.', weg: 'Das nehme ich zur Kenntnis.|Da rutscht mir fast die Raute.|Das sitze ich aus.', gewonnen: 'Einfach ausgesessen.|Geduld schlägt Getöse.|Dafür gibt es Kartoffelsuppe.', verloren: 'Das vertagen wir.|Darüber schlafe ich eine Nacht. Oder sechzehn Jahre.|Rein physikalisch war das zu gewinnen.', dagegen: 'Das war sehr ordentlich.|Ich bin kurz beeindruckt.|Gut, dann regierst eben du.', gehalten: 'Große Koalition, kleiner Aufwand.|Zu zweit ausgesessen.|Dafür fand sich eine Mehrheit.' },
    otto: { schmieren: 'Lag da was? Ach so, von mir.|Nimm, ich vergesse es sowieso.|Leinen los, geht an dich.', stich: 'Welcher Stich? Keine Erinnerung.|Der lag plötzlich bei mir.|Ab in den Laderaum.', weg: 'Das ist mir entfallen.|War das meiner? Weiß ich nicht mehr.|Mann über Bord.', gewonnen: 'Gewonnen? Das müsste ich nachlesen.|Land in Sicht!|Ich juble. Innerlich.', verloren: 'An dieses Spiel erinnere ich mich nicht.|Auf Grund gelaufen.|Welches Spiel?', dagegen: 'Das merke ich mir. Vielleicht.|Stark. Wie war noch gleich der Name?|Dafür lüfte ich die Augenklappe.', gehalten: 'Alle Mann an Bord!|Das schreibe ich mir ausnahmsweise auf.|Kurs gehalten.' },
    lena: { schmieren: 'Das kannst du absetzen.|Kommt auf den Bierdeckel.|Eine Investition, keine Spende.', stich: 'Passt auf jeden Bierdeckel.|Rendite!|Endlich geht es vorwärts.', weg: 'Das war anders kalkuliert.|Dagegen lege ich Widerspruch ein.|Der stand mir netto zu!', gewonnen: 'Gewinn nach Steuern!|Im Sauerland läuten die Glocken.|Das kam mit Ansage.', verloren: 'Da war ich wohl zu früh oben.|Der Bierdeckel war zu klein.|Dann eben im zweiten Anlauf.', dagegen: 'Das ärgert mich. Netto wie brutto.|Beim nächsten Mal fliege ich höher.|Sauber gerechnet, leider.', gehalten: 'Antrag abgelehnt!|Kassensturz: reicht nicht.|Das Spiel ist abgewählt.' }
  }
}
let tone = 'wirtshaus', left = {}
export function setTone(k) { tone = k; left = {} }
const CARDY = /Tr[uü]mpf|Augen|Zehn|Einundsechzig/ // beim Null und beim Ramsch gibt es das so nicht
export function line(kind, who, k) {
  const id = tone + who + kind, all = [...(OWN[tone]?.[who]?.[kind]?.split('|') || []), ...ALL[kind].split('|')], ok = t => !('NR'.includes(k) && k && CARDY.test(t))
  let pool = (left[id] || []).filter(ok); if (!pool.length) pool = (left[id] = all.slice()).filter(ok)
  const t = pool[Math.floor(Math.random() * pool.length)]; left[id] = left[id].filter(x => x !== t); return t
}
const W = { 18: 'Achtzehn', 20: 'Zwanzig', 22: 'Zwo', 23: 'Drei', 24: 'Vier', 27: 'Sieben', 30: 'Dreißig', 33: 'Dreiunddreißig', 35: 'Fünf', 36: 'Sechs', 40: 'Vierzig' }
export const bidWord = v => W[v] || String(v)
