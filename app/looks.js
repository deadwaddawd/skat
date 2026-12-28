// Umschaltbare Designs. „ruhig“ (ruhig.js, ruhig.css) ist das normale Aussehen, alle anderen gibt es nur im Testmodus. „wirtshaus“ ist das Grunddesign aus art.js und style.css, die anderen zeichnen ihre eigenen Figuren, Karten und Raeume.
import * as nachtzug from './looks/nachtzug.js'
import * as gartenlaube from './looks/gartenlaube.js'
import * as waldlichtung from './looks/waldlichtung.js'
import * as kanzlerrunde from './looks/kanzlerrunde.js'
import { teile } from './looks/teile.js'
import { useLook, ruhigesBlatt } from './art.js'
import { FARBEN, farbCss } from './ruhig.js'
import { FIG, setTone } from './talk.js'
const PACKS = { nachtzug, gartenlaube, waldlichtung, kanzlerrunde }
export const LOOKS = [['wirtshaus', 'Wirtshaus', 'Mia, Otto und Lena'], ...Object.entries(PACKS).map(([k, p]) => [k, p.name, ['mia', 'otto', 'lena'].map(f => p.leute[f][0]).join(', ').replace(/, ([^,]*)$/, ' und $1')])]
const NAMES = { mia: 'Mia', otto: 'Otto', lena: 'Lena' }, EXTRA = {
  nachtzug: { hand: '#e2a07a', dunkel: '#54192a', tafel: '#14213c', rahmen: '#d9ab4e' },
  gartenlaube: { hand: '#edb394', dunkel: '#2f5f49', tafel: '#2f5a46', rahmen: '#c98f56' },
  waldlichtung: { hand: '#4c4a53', dunkel: '#3d2c30', tafel: '#2c2748', rahmen: '#7d5236' },
  kanzlerrunde: { hand: '#f2c6a6', dunkel: '#24483d', tafel: '#22332d', rahmen: '#a06a3a' }
}
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`, parts = {}
let now = ''
export const pack = k => PACKS[k] || null
export const ruhig = () => now === 'ruhig'
export function setLook(k, farbe) {
  if (k === 'ruhig' && !FARBEN[farbe]) farbe = 'gruen'
  if (k !== 'ruhig' && k !== 'wirtshaus' && !PACKS[k]) return false
  const neu = k !== now, P = PACKS[k], app = document.getElementById('app'), meta = c => { // ein frisches Element, weil das iPhone ein geaendertes nicht immer uebernimmt; dasselbe gilt fuer die Farbe hinter der Uhr
    const m = document.createElement('meta'); m.name = 'theme-color'; m.content = c; document.querySelector('meta[name=theme-color]')?.remove(); document.head.append(m)
    document.documentElement.style.backgroundColor = document.body.style.backgroundColor = c; try { localStorage.setItem('stammtisch.farbe', c) } catch {}
  }; let el = document.getElementById('look')
  if (!neu && k !== 'ruhig') return false
  now = k
  if (!el) { el = document.createElement('style'); el.id = 'look'; document.head.append(el) }
  app.dataset.look = k; document.getElementById('ruhigcss').media = k === 'ruhig' ? 'all' : 'not all'; ruhigesBlatt(k === 'ruhig')
  if (k === 'ruhig') { if (neu) { useLook(null); setTone(k) } el.textContent = farbCss(farbe); meta(FARBEN[farbe].bg); return neu }
  for (const f in FIG) FIG[f].name = P ? P.leute[f][0] : NAMES[f]
  setTone(k)
  if (!P) { useLook(null); el.textContent = ''; meta('#1a4437'); return true }
  const F = P.farben, X = EXTRA[k], T = parts[k] ??= teile(k, P), frame = (t, slice, w) => `border:0;background:none;box-shadow:none;border-image:${uri(T[t])} ${slice} fill/${w} stretch`
  useLook(P, T, X.hand)
  meta(F.tischRand)
  el.textContent = `:root{--t:${F.tisch};--t2:${F.tischRand};--w:${F.holz};--a:${F.akzent};--as:${F.akzentSchatten};--b:${F.knopf};--bs:${F.knopfSchatten};--red:${F.rot};--ink:${F.schriftAufPapier};--pap:${F.papier};--ft:"${P.schrift.titel}",serif;--fh:"${P.schrift.hand}",cursive;--sw:${F.schwarz};--rt:${F.rot};--dk:${X.dunkel};--sel:${F.knopf};--bd:${X.tafel};--bdr:${X.rahmen}}
#app{background:${uri(P.tisch(412, 915))} center/100% 100%}
@media (orientation:landscape){#app{background-image:${uri(P.tisch(915, 412))}}}
#start{background:radial-gradient(ellipse at 50% 70%,var(--t),var(--t2))}
.rim{background:${uri(P.tresen(412, 32))} center/auto 100%}
.btn{${frame('knopf', '22 40', '14px 24px')}}.btn.m{${frame('knopf-haupt-schlicht', '22 46', '16px 30px')}}.st .btn.m{border-image-source:${uri(T['knopf-haupt'])}}[data-eng="2"] .st .btn.m,.weiter .btn.m.m{border-image-source:${uri(T['knopf-haupt-schlicht'])}}
.btn:active,.btn.m:active{box-shadow:none}.btn:disabled{border-image:none;background:#0006;border-radius:13px;color:#fffd}
.pl,.pl.quiet{${frame('namensschild', '10 14', '7px 10px')};color:${F.schriftAufPapier}}.pl.solo{${frame('namensschild-spielt', '12 24', '7px 14px')};padding-inline:19px}
.menu{background:${uri(T.menue)} center/100% 100%;box-shadow:none}.menu i{display:none}`
  return true
}
