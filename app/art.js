// Gezeichnete Figuren, Karten und Wirtshaus. Alles eigene SVG-Grafik.
// ---------- Gesichter ----------
import { karte } from './looks/basis.js'
import { GAESTE } from './looks/gaeste.js'
const INK='#2a1d1a'
function face(m,o={}){const y=o.y||94,dx=o.dx||19,c=o.brow||INK,w=o.bw||4.5,e=[]
 const L=100-dx,R=100+dx
 if(m=='froh')e.push(`<path d="M${L-8} ${y+2}q8-10 16 0M${R-8} ${y+2}q8-10 16 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`)
 else{const px=m=='denkt'?3:0,py=m=='denkt'?-3:m=='sauer'?1:0
  e.push([L,R].map(x=>`<g class="auge"><ellipse cx="${x}" cy="${y}" rx="8" ry="${m=='sauer'?6.5:8.5}" fill="#fffdf6"/><circle cx="${x+px}" cy="${y+py}" r="4.800" fill="${INK}"/><circle cx="${x+px+1.6}" cy="${y+py-1.8}" r="1.500" fill="#fff"/></g>`).join(''))}
 const b={ruhig:[0,0],froh:[-3,-3],denkt:[2,-7],sauer:[0,0]}[m],by=y-17
 e.push(m=='sauer'?`<path d="M${L-10} ${by-1}L${L+9} ${by+8}M${R+10} ${by-1}L${R-9} ${by+8}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`:`<path d="M${L-10} ${by+3+b[0]}q9-7 19-1M${R-9} ${by+2+b[1]}q10-6 19 1" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`)
 return e.join('')}
const mouth=(m,y,col='#8d2f2a')=>({ruhig:`<path d="M89 ${y}q11 7 22 0" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`,froh:`<path d="M84 ${y-3}q16 5 32 0q-2 18-16 18t-16-18Z" fill="${col}"/><path d="M87 ${y-1}q13 4 26 0l-1.500 5q-11 3-23 0Z" fill="#fffdf6"/>`,denkt:`<path d="M91 ${y+3}q8-5 17-1" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`,sauer:`<path d="M88 ${y+6}q12-9 24 0" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`}[m])
const head=(s,sh,rx=40)=>`<path d="M84 118h32v34q-16 14-32 0Z" fill="${sh}"/><circle cx="${100-rx}" cy="98" r="9" fill="${s}"/><circle cx="${100+rx}" cy="98" r="9" fill="${s}"/><path d="M${100-rx} 82q0-42 ${rx}-42t${rx} 42v18q0 ${38}-${rx} ${38}t-${rx}-${38}Z" fill="${s}"/>`
const cheeks=(c,y=112)=>`<ellipse cx="73" cy="${y}" rx="9" ry="6" fill="${c}" opacity=".55"/><ellipse cx="127" cy="${y}" rx="9" ry="6" fill="${c}" opacity=".55"/>`
const CH={
mia:m=>`<path d="M52 92q-6-64 48-64t48 64q4 26 6 44q-20 8-30-4H76q-10 12-30 4q2-18 6-44Z" fill="#2c2233"/>
 <path d="M34 200q2-46 46-54h40q44 8 46 54Z" fill="#d99a2b"/><path d="M80 136h40v20q-20 10-40 0Z" fill="#c1831d"/><path d="M80 143q20 8 40 0M80 150q20 8 40 0" stroke="#a96f14" stroke-width="2" fill="none"/><path d="M58 200v-22M142 200v-22" stroke="#b97c1a" stroke-width="3"/>
 ${head('#f0bd95','#d99c74',38).replace(/<path d="M84 118.*?\/>/,'')}
 <path d="M61 88q-2-46 39-48t40 48q-8-20-24-26q-20 14-46 8q-7 6-9 18Z" fill="#3a2d44"/><path d="M70 50q30-18 62 2" stroke="#c4473a" stroke-width="7" fill="none" stroke-linecap="round"/>
 ${cheeks('#e27d62')}${face(m,{y:97,bw:3.5})}<path d="M100 101q-5 10 1 11" stroke="#c98560" stroke-width="3" fill="none" stroke-linecap="round"/>
 <g class="brille" fill="#ffffff22" stroke="#7b2f26" stroke-width="3.500"><circle cx="81" cy="97" r="14.500"/><circle cx="119" cy="97" r="14.500"/></g><path class="brille" d="M95.500 96q4.500-4 9 0" stroke="#7b2f26" stroke-width="3.500" fill="none"/>${mouth(m,122)}`,
otto:m=>`<path d="M22 200q0-50 54-58h48q54 8 54 58Z" fill="#efe4cc"/><path d="M66 200l8-56 12-2-4 58ZM134 200l-8-56-12-2 4 58Z" fill="#a43a2c"/><path d="M80 142l20 20 20-20-6-6H86Z" fill="#fffaf0"/>
 ${head('#eeb08c','#d38e69',43)}<path d="M56 92q-2-10 2-18l8 2v22ZM144 92q2-10-2-18l-8 2v22Z" fill="#e9e4da"/>
 <path d="M50 70q0-44 52-44t50 40q-4 5-12 5H56Z" fill="#5c6b4a"/><path d="M46 72q16-14 58-13t52 7q4 9-6 10q-46-7-96 5q-11 0-8-9Z" fill="#46533a"/><path d="M70 36q26-10 58 2M62 50q34-12 78 2" stroke="#6f7f5a" stroke-width="2.500" fill="none"/><circle cx="102" cy="26" r="4" fill="#46533a"/>
 ${cheeks('#d8553f',114)}${face(m,{y:97,brow:'#efeae0',bw:8,dx:20})}
 ${m=='froh'?mouth(m,131):''}<ellipse cx="100" cy="110" rx="12" ry="10" fill="#dd7a5c"/><ellipse cx="96" cy="107" rx="3.500" ry="2.500" fill="#f3ab90"/>
 <path d="M100 118q-10-6-22 2q-10 8-22 2q4 16 22 15q14 0 22-9q8 9 22 9q18 1 22-15q-12 6-22-2q-12-8-22-2Z" fill="#f7f3ea"/><path d="M100 122v6M84 124q-6 6-14 6M116 124q6 6 14 6" stroke="#d8d0c0" stroke-width="2" fill="none"/>${m=='sauer'?'<path d="M92 142q8-5 16 0" stroke="#8d2f2a" stroke-width="3.500" fill="none" stroke-linecap="round"/>':''}`,
lena:m=>`<g fill="#b8431f">${[[54,70,22],[70,44,22],[100,34,24],[130,44,22],[147,70,22],[150,100,20],[50,100,20],[46,126,17],[154,126,17],[58,146,13],[142,146,13]].map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}"/>`).join('')}</g>
 <path d="M32 200q2-46 50-54h36q48 8 50 54Z" fill="#1d7a72"/><path d="M82 146l18 26 18-26v54H82Z" fill="#f6e3c3"/><path d="M82 146l-12 6 22 48h8v-28ZM118 146l12 6-22 48h-8v-28Z" fill="#16635d"/>
 ${head('#f7cba8','#e0a37d',38)}
 <g fill="#cf5427">${[[70,58,15],[88,46,15],[108,45,15],[128,56,15],[62,76,10],[138,76,10]].map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}"/>`).join('')}</g><g fill="none" stroke="#e67540" stroke-width="3" stroke-linecap="round"><path d="M66 52q6-7 12-3M88 38q8-5 14 1M116 46q8-2 11 5M46 92q-2 9 5 13M150 90q5 8-1 14"/></g>
 ${cheeks('#ec8064')}<g fill="#c8794f"><circle cx="70" cy="106" r="1.600"/><circle cx="76" cy="110" r="1.600"/><circle cx="80" cy="105" r="1.600"/><circle cx="121" cy="105" r="1.600"/><circle cx="125" cy="110" r="1.600"/><circle cx="131" cy="106" r="1.600"/></g>
 ${face(m,{y:93,brow:'#9a3617'})}<path d="M97 100q-4 9 4 10" stroke="#d08c65" stroke-width="3" fill="none" stroke-linecap="round"/>${mouth(m,121,'#b3352c')}
 <g class="ohr" fill="#f2bd3d"><circle cx="61" cy="116" r="6"/><circle cx="139" cy="116" r="6"/></g>`,
fuchs:()=>`<path d="M100 60Q52 66 34 24q-20 14-14 44q-12 0-8 12" fill="#6b3f95"/><path d="M100 60q48 6 66-36q20 14 14 44q12 0 8 12" fill="#e2a62e"/><circle cx="13" cy="82" r="8" fill="#f7e2a0"/><circle cx="187" cy="82" r="8" fill="#f7e2a0"/>
 <path d="M52 200q4-34 48-40q44 6 48 40Z" fill="#6b3f95"/><path d="M100 160q44 6 48 40h-48Z" fill="#e2a62e"/>
 <path d="M50 96L42 46l36 22ZM150 96l8-50-36 22Z" fill="#d9632b"/><path d="M54 84l-5-26 20 13ZM146 84l5-26-20 13Z" fill="#3a2320"/>
 <path d="M46 104q4-46 54-46t54 46q-10 26-34 42q-12 16-20 16t-20-16q-24-16-34-42Z" fill="#e0702f"/>
 <path d="M46 104q22 0 38 18q10 10 16 10t16-10q16-18 38-18q-10 26-34 42q-12 16-20 16t-20-16q-24-16-34-42Z" fill="#fff4e2"/>
 <path d="M66 100q9-10 18 1M116 101q9-11 18-1" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M90 143q10-6 20 0q-2 10-10 11q-8-1-10-11Z" fill="${INK}"/>
 <path d="M56 78q44-34 88 0l-4 9q-40-28-80 0Z" fill="#f7e2a0"/><g fill="#c4473a"><circle cx="76" cy="75" r="4"/><circle cx="100" cy="69" r="4"/><circle cx="124" cy="75" r="4"/></g>
 <path d="M160 200l-14-34 14-6 12 40" fill="#e0702f" opacity="0"/>`}
// Anderes Design: Figuren, Karten und Raum kommen dann aus looks/
let Q=null,QT=null,QH='',cache={}
export function useLook(p,t,h){Q=p;QT=t;QH=h;cache={}}
const keep=(k,f)=>cache[k]??=f()
// Gaeste: gast0 bis gast2, nur beim Poker mit mehr als drei Gegnern
const look=()=>document.getElementById('app')?.dataset.look
export const gast=n=>(GAESTE[look()]||GAESTE.wirtshaus)[n]
const pic=(P,n,m)=>n.startsWith('gast')?gast(+n[4])[1](m):P?(n==='fuchs'?P.tier():P.figur[n](m)):CH[n](m)
export const who=(n,m='ruhig',s='',st='',P=Q)=>`<svg viewBox="0 0 200 200" class="${s}" style="${st}">${pic(P,n,m)}</svg>`
// ---------- Bildkarten: oben Figur, unten gespiegelt ----------
function court(r,k){const red='hd'.includes(k),A=red?'#c42b27':'#26415e',B='#e4aa33',S='#f6cfae',H={h:'#c98a35',d:'#8c4a22',s:'#2e2630',c:'#6a4327'}[k]
 const coat=`<path d="M14 104q2-34 34-40h24q32 6 34 40Z" fill="${A}"/><path d="M48 64l12 14 12-14 6 40H42Z" fill="${B}"/><path d="M60 78v26" stroke="${A}" stroke-width="2.500"/><g fill="${A}"><circle cx="52" cy="90" r="2.500"/><circle cx="68" cy="90" r="2.500"/></g><path d="M18 92q8 6 20 5M102 92q-8 6-20 5" stroke="${B}" stroke-width="4" fill="none"/>`
 const eyes=`<circle cx="52" cy="45" r="2.300" fill="${INK}"/><circle cx="68" cy="45" r="2.300" fill="${INK}"/><path d="M47 39q5-3 9 0M64 39q5-3 9 0" stroke="${H}" stroke-width="2.200" fill="none"/><path d="M60 46q-3 6 1 6" stroke="#c98560" stroke-width="1.800" fill="none"/>`
 const lip=`<path d="M55 57q5 3 10 0" stroke="#a5322b" stroke-width="2.200" fill="none" stroke-linecap="round"/>`
 let f
 if(r=='K')f=`<path d="M37 40q-4 26 8 32h30q12-6 8-32Z" fill="${H}"/><rect x="42" y="28" width="36" height="36" rx="16" fill="${S}"/>${eyes}<path d="M42 50q8 2 18 2t18-2q2 26-18 30Q40 76 42 50Z" fill="${H}"/>${lip}<path d="M38 32l-4-22 13 10 13-15 13 15 13-10-4 22Z" fill="${B}"/><path d="M38 32h44v-5H38Z" fill="${A}"/><circle cx="60" cy="8" r="3.500" fill="${A}"/>`
 if(r=='D')f=`<path d="M34 46q-2-28 26-28t26 28q0 20 8 28q-14 6-22-4H48q-8 10-22 4q8-8 8-28Z" fill="${H}"/><rect x="43" y="27" width="34" height="39" rx="17" fill="${S}"/>${eyes}<path d="M42 42q2-16 18-16t18 16q-10-3-18-11q-8 8-18 11Z" fill="${H}"/><circle cx="49" cy="53" r="3" fill="#e98c74" opacity=".7"/><circle cx="71" cy="53" r="3" fill="#e98c74" opacity=".7"/>${lip}<path d="M43 22l-1-12 9 6 9-10 9 10 9-6-1 12q-17-6-34 0Z" fill="${B}"/><path d="M47 70q13 10 26 0" stroke="#fff8e4" stroke-width="3" stroke-dasharray=".1 4.500" stroke-linecap="round" fill="none"/>`
 if(r=='B')f=`<path d="M38 40q-3 20 4 24h36q7-4 4-24Z" fill="${H}"/><rect x="43" y="27" width="34" height="38" rx="16" fill="${S}"/>${eyes}${lip}<path d="M53 53q3-3 7-1q4-2 7 1" stroke="${H}" stroke-width="2.200" fill="none"/><path d="M34 32q-2-20 26-20t28 16q-12 4-28 2t-26 2Z" fill="${A}"/><path d="M34 32q26-6 54-4v4q-28-3-54 4Z" fill="${B}"/><path d="M78 18q14-18 26-12q-2 14-22 18Z" fill="${B}"/><path d="M80 20q12-8 20-12" stroke="${A}" stroke-width="1.500" fill="none"/>`
 const half=coat+f
 return `<g>${half}</g><g transform="rotate(180 60 104)">${half}</g><path d="M10 104h100" stroke="#fcf8ec" stroke-width="3"/><path d="M10 104h100" stroke="${B}" stroke-width="1.200"/>`}
const PIP={2:[[.5,0],[.5,1]],3:[[.5,0],[.5,.5],[.5,1]],4:[[0,0],[1,0],[0,1],[1,1]],5:[[0,0],[1,0],[.5,.5],[0,1],[1,1]],6:[[0,0],[1,0],[0,.5],[1,.5],[0,1],[1,1]],7:[[0,0],[1,0],[.5,.25],[0,.5],[1,.5],[0,1],[1,1]],8:[[0,0],[1,0],[.5,.25],[0,.5],[1,.5],[.5,.75],[0,1],[1,1]],9:[[0,0],[1,0],[0,.33],[1,.33],[.5,.5],[0,.67],[1,.67],[0,1],[1,1]],10:[[0,0],[1,0],[.5,.17],[0,.33],[1,.33],[0,.67],[1,.67],[.5,.83],[0,1],[1,1]]}

export const P={h:'M12 21C5 15 2 11.5 2 7.8 2 4.800 4.300 3 6.800 3 9 3 11 4.300 12 6.400 13 4.300 15 3 17.200 3 19.700 3 22 4.800 22 7.800 22 11.500 19 15 12 21Z',d:'M12 1.500 20 12 12 22.500 4 12Z',s:'M12 1.500C15 6.500 21.500 9.500 21.500 14.200c0 4.500-5.800 5.800-8.300 2.300.2 2.500 1 4.300 2.800 6H8c1.800-1.700 2.600-3.500 2.800-6-2.500 3.500-8.300 2.200-8.300-2.300C2.500 9.500 9 6.500 12 1.500Z',c:'M12 1.500a4.800 4.800 0 0 1 4.200 7.200 4.800 4.800 0 1 1-3 8.200c.2 2.200 1 4 2.800 5.600H8c1.800-1.600 2.600-3.400 2.800-5.600a4.800 4.800 0 1 1-3-8.200A4.800 4.800 0 0 1 12 1.500Z'}
const pip=(k,x,y,s,f)=>`<path d="${P[k]}" transform="translate(${x-s/2} ${y-s/2}) ${f?`rotate(180 ${s/2} ${s/2})`:''} scale(${s/24})"/>`
const BACK=(()=>{let g='';for(let y=0;y<9;y++)for(let i=0;i<6;i++)g+=`<path d="M${i*18+5} ${y*18-7}l9 9-9 9-9-9Z" fill="${(i+y)%2?'#b8463a':'#8f2c25'}" stroke="#e6b45a" stroke-width=".8"/>`
 return `<rect width="100" height="142" rx="9" fill="#fcf7ea"/><svg x="6" y="6" width="88" height="130" viewBox="0 0 88 130"><rect width="88" height="130" fill="#6d211c"/>${g}</svg><rect x="6" y="6" width="88" height="130" rx="5" fill="none" stroke="#e6b45a" stroke-width="2"/><circle cx="50" cy="71" r="27" fill="#5d1d1a" stroke="#e6b45a" stroke-width="2.500"/><svg x="27" y="45" width="46" height="46" viewBox="0 0 200 200">${CH.fuchs()}</svg>`})()
const LETTER = { A: 'A', T: '10', K: 'K', Q: 'D', J: 'B' }, SUIT = { C: 'c', S: 's', H: 'h', D: 'd' }
export const label = c => LETTER[c[1]] || c[1]
export const SYM = { C: '♣', S: '♠', H: '♥', D: '♦' }
export const SUITNAME = { C: 'Kreuz', S: 'Pik', H: 'Herz', D: 'Karo', G: 'Grand', N: 'Null', R: 'Ramsch' }
export const cardName = c => SUITNAME[c[0]] + ' ' + ({ A: 'Ass', T: 'Zehn', K: 'König', Q: 'Dame', J: 'Bube' }[c[1]] || c[1])
export const suitIcon = (k, cls = '') => `<svg class="suit s${SUIT[k]} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[SUIT[k]]}"/></svg>`
// Karte als SVG; die Farben kommen aus CSS, damit das vierfarbige Blatt nur ein Schalter ist
// Ruhiges Blatt: nur Wert und Zeichen. Farben kommen aus ruhig.css; art „hell“ oder „dunkel“ gilt unabhaengig von der Einstellung
let RUHIG = false
export const ruhigesBlatt = x => { RUHIG = x }
export function ruhigeKarte(c, art = '') {
  if (c === '#') return `<svg class="kb rueck" viewBox="0 0 100 142"><rect x="1" y="1" width="98" height="140" rx="9"/><rect x="11" y="11" width="78" height="120" rx="11" stroke-dasharray="4 4"/></svg>`
  const k = SUIT[c[0]]
  return `<svg class="kb k${k} ${art}" viewBox="0 0 100 142"><rect x="1" y="1" width="98" height="140" rx="9"/><g fill="currentColor"><text x="9" y="43" font-family="Figtree,sans-serif" font-weight="700" font-size="46" letter-spacing="-2">${label(c)}</text>${pip(k, 22, 66, 25)}${pip(k, 64, 105, 50)}</g></svg>`
}
export function cardFace(c) {
  if (RUHIG) return ruhigeKarte(c)
  if (Q) return keep(c, () => (c === '#' ? Q.back() : karte({ ...Q.farben, bild: Q.bild, ass: Q.ass, naht: Q.naht, rand: Q.rand_ }, SUIT[c[0]], label(c))).replace(' width="100" height="142">', '>'))
  if (c === '#') return `<svg viewBox="0 0 100 142">${BACK}</svg>`
  const k = SUIT[c[0]], r = label(c)
  let b = `<rect width="100" height="142" rx="9" fill="#fcf7ea"/><rect x=".5" y=".5" width="99" height="141" rx="8.500" fill="none" stroke="#d9cba8"/>`
  b += `<g class="s${k}"><text x="19" y="37" text-anchor="middle" font-family="Barlow Semi Condensed, sans-serif" font-weight="700" font-size="${r === '10' ? 36 : 41}" letter-spacing="-2">${r}</text>${pip(k, 19, 55, 27)}`
  if (PIP[r]) { const s = +r > 8 ? 17 : 20; b += PIP[r].map(q => pip(k, 51 + q[0] * 32, 23 + q[1] * 96, s, q[1] > .5)).join('') }
  else if (r === 'A') b += pip(k, 65, 78, 52)
  b += '</g>' + ('KDB'.includes(r) ? `<g transform="translate(32 10) scale(.585)">${court(r, k)}</g>` : '')
  return `<svg viewBox="0 0 100 142">${b}</svg>`
}
let n = 0
// Manche Designs haben mehrere Raeume. RUNDE zaehlt alle Haende auf dem Geraet: Skat 4, Poker 3 Schritte, nach 12 Schritten kommt der naechste Raum
const RKEY = 'stammtisch.raum'; let runde = 0; try { runde = +localStorage.getItem(RKEY) || 0 } catch (e) { /* dann von vorn */ }
export const raum = () => Q?.raeume ? Math.floor(runde / 12) % Q.raeume.length : 0
export const weiter = n => { runde = (runde + n) % 4800; try { localStorage.setItem(RKEY, runde) } catch (e) { /* dann nur bis zum Schliessen */ } }
export const tischwand = (w, h) => wall(w, h, Q, raum())
export const wall = (w, h, P = Q, i = 0) => P ? room(w, h, P, i) : keep(`w ${w} ${h}`, () => room(w, h))
function room(w, h, P, i = 0) {
  if (P) return keep(`${P.name} ${i} ${w} ${h}`, () => (P.raeume?.[i] || P.szene)(w, h).replace('<svg ', '<svg class="wall" aria-hidden="true" '))
  const lamps = w > 300 ? [w * .32, w * .68] : [w * .5]
  const id = 'g' + n++; let g = `<rect width="${w}" height="${h}" fill="#7d4f36"/>`
  for (let i = 0; i < w; i += 34) g += `<rect x="${i}" width="17" height="${h}" fill="#875840"/><path d="M${i + 8.5} ${h * .2}l4 6-4 6-4-6ZM${i + 25.5} ${h * .45}l4 6-4 6-4-6Z" fill="#a06d4c"/>`
  g += `<rect y="${h * .66}" width="${w}" height="${h}" fill="#4f2e1c"/><rect y="${h * .66}" width="${w}" height="5" fill="#8a5a38"/>`
  for (let i = 0; i < w; i += 46) g += `<rect x="${i + 5}" y="${h * .66 + 12}" width="36" height="${h}" fill="#5c3722"/>`
  for (const c of lamps) g += `<path d="M${c} 0v14" stroke="#23140c" stroke-width="3"/><circle cx="${c}" cy="34" r="120" fill="url(#${id})"/><path d="M${c - 26} 34q4-22 26-22t26 22Z" fill="#2f6b55"/><ellipse cx="${c}" cy="34" rx="26" ry="5" fill="#ffe9a8"/>`
  return `<svg class="wall" width="${w}" height="${h}" aria-hidden="true"><defs><radialGradient id="${id}"><stop stop-color="#ffdf8f" stop-opacity=".6"/><stop offset="1" stop-color="#ffdf8f" stop-opacity="0"/></radialGradient></defs>${g}</svg>`
}
const bare = (s, w, h) => s.replace(` width="${w}" height="${h}"`, ' aria-hidden="true"')
export const sign = () => Q ? QT.schild.replace(' width="340" height="158"', ' class="sign" role="img" aria-label="Stammtisch"') : `<svg class="sign" viewBox="0 0 340 158" role="img" aria-label="Stammtisch"><path d="M60 0v44M280 0v44" stroke="#23140c" stroke-width="5"/><rect x="8" y="42" width="324" height="108" rx="16" fill="#28604d" stroke="#e6b45a" stroke-width="6"/><rect x="19" y="53" width="302" height="86" rx="8" fill="none" stroke="#e6b45a" stroke-width="1.5"/><text x="170" y="111" text-anchor="middle" font-family="Rozha One, serif" font-size="46" fill="#fbf0d6">Stammtisch</text></svg>`
// Kleine Dinge auf dem Tresen
export const beer = () => Q ? bare(Q.trunk[0](), 48, 60) : `<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M29 17h6q4 0 4 5v8q0 6-7 6h-3" fill="none" stroke="#f1e6c8" stroke-width="4"/><path d="M5 12h26l-2 34H7Z" fill="#d99a2b"/><path d="M11 18l1 24M18 18v24M25 18l-1 24" stroke="#f4c55e" stroke-width="2.500"/><path d="M3 13q-2-8 6-8q4-6 10-3q7-4 10 3q7 1 4 8q-2 4-6 2q-3 4-7 0q-4 4-8 0q-6 3-9-2Z" fill="#fff6e0"/></svg>`
export const cup = () => Q ? bare(Q.trunk[1](), 48, 60) : `<svg viewBox="0 0 40 48" aria-hidden="true"><path class="dampf" d="M14 18q-4-5 0-9t0-8M23 18q-4-5 0-9t0-8" stroke="#fff8" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M30 26q9-1 8 6t-10 6" fill="none" stroke="#f4efe4" stroke-width="3.500"/><path d="M4 23h27q0 17-8 20H12q-8-3-8-20Z" fill="#f4efe4"/><path d="M4 28h27" stroke="#b9503a" stroke-width="2.500"/><path d="M2 45h32" stroke="#e0d3b4" stroke-width="4" stroke-linecap="round"/></svg>`
export const fingers = () => `<svg viewBox="0 0 60 34" aria-hidden="true">${[4, 17, 30, 43].map((x, i) => `<rect class="finger" style="animation-delay:${i * .09}s" x="${x}" y="${i % 3 ? 4 : 8}" width="12" height="26" rx="6" fill="${QH || '#eeb08c'}" stroke="#0003" stroke-width="1.500"/>`).join('')}</svg>`
