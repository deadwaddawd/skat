// Schreibt die Grafiken aller Designs als SVG und PNG. node tools/grafik.mjs <ordner>
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { svg, karte } from '../app/looks/basis.js'; import { teile } from '../app/looks/teile.js'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), R = path.resolve(process.argv[2]), A = path.resolve(import.meta.dirname, '../app/fonts'), FO = { Limelight: 'limelight-latin-400', Kalam: 'kalam-latin-700', Chewy: 'chewy-latin-400', 'Patrick Hand': 'patrick-hand-latin-400', 'Grenze Gotisch': 'grenze-gotisch-latin-700', 'Caveat Brush': 'caveat-brush-latin-400',  'Alfa Slab One': 'alfa-slab-one-latin-400', 'Barlow Semi Condensed': 'barlow-semi-condensed-latin-700' }
const face = n => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(`${A}/${FO[n]}-normal.woff2`).toString('base64')})}`
const N = { mia: 'platz1', otto: 'platz2', lena: 'platz3' }, W = { A: 'ass', 10: '10', K: 'koenig', D: 'dame', B: 'bube' }, K = { c: 'kreuz', s: 'pik', h: 'herz', d: 'karo' }, b = await chromium.launch()
await Promise.all(['nachtzug', 'gartenlaube', 'waldlichtung', 'kanzlerrunde'].map(async n => {
  const P = await import(`../app/looks/${n}.js`), out = {}, C = { ...P.farben, bild: P.bild, ass: P.ass, naht: P.naht, rand: P.rand_ }
  for (const f in P.figur) for (const m of ['ruhig', 'froh', 'denkt', 'sauer']) out[`figuren/${P.leute[f][0].toLowerCase().replace(/ /g, '-')}-${m}`] = [svg(200, 200, P.figur[f](m)), 4]
  out['figuren/maskottchen'] = [svg(200, 200, P.tier()), 4]
  Object.assign(out, { 'hintergrund/szene-hoch': [P.szene(412, 196), 3], 'hintergrund/szene-start-hoch': [P.szene(412, 394), 3], 'hintergrund/szene-start-quer': [P.szene(400, 390), 3], 'hintergrund/szene-seite-quer': [P.szene(130, 176), 4], 'hintergrund/tisch-hoch': [P.tisch(412, 915), 2], 'hintergrund/tisch-quer': [P.tisch(915, 412), 2], 'hintergrund/tresen': [P.tresen(412, 32), 3], 'teile/getraenk': [P.trunk[0](), 6], 'teile/kleinigkeit': [P.trunk[1](), 6] })
  for (const k in K) for (const w of ['7', '8', '9', '10', 'B', 'D', 'K', 'A']) out[`karten/${K[k]}-${W[w] || w}`] = [karte(C, k, w), 4]
  out['karten/rueckseite'] = [P.back(), 4]
  for (const [t, s] of Object.entries(teile(n, P))) out['teile/' + t] = [s, t === 'symbol' ? 1 : t.startsWith('farbe') ? 8 : 3]
  const x = await b.newPage(), F = [P.schrift.titel, 'Barlow Semi Condensed'].map(face).join('')
  await x.setContent(`<style>${F}*{margin:0}body{background:none}#a{display:inline-block;line-height:0}</style><i style="font-family:'${P.schrift.titel}'">a</i><i style="font-family:'Barlow Semi Condensed'">a</i><div id=a></div>`); await x.evaluate(() => document.fonts.ready)
  for (const [f, [s, z]] of Object.entries(out)) {
    if (/undefined|NaN/.test(s)) throw Error(n + '/' + f)
    const [, w, h] = s.match(/width="([\d.]+)" height="([\d.]+)"/), big = s.replace(/width="[\d.]+" height="[\d.]+"/, `width="${w * z}" height="${h * z}"`), g = `${R}/${n}`
    const fo = [...new Set([...s.matchAll(/font-family="([^",]+)/g)].map(m => m[1]))]
    fs.mkdirSync(path.dirname(`${g}/svg/${f}`), { recursive: true }); fs.mkdirSync(path.dirname(`${g}/png/${f}`), { recursive: true })
    fs.writeFileSync(`${g}/svg/${f}.svg`, fo.length ? s.replace('>', `><style>${fo.map(face).join('')}</style>`) : s)
    await x.setViewportSize({ width: Math.ceil(w * z) + 10, height: Math.ceil(h * z) + 40 }); await x.evaluate(t => { document.querySelector('#a').innerHTML = t }, big); await x.locator('#a svg').first().screenshot({ path: `${g}/png/${f}.png`, omitBackground: true })
  }
  fs.writeFileSync(`${R}/${n}/stil.json`, JSON.stringify({ name: P.name, beschreibung: P.satz, farben: P.farben, schrift: { ...P.schrift, karten: 'Barlow Semi Condensed' }, figuren: Object.fromEntries(Object.entries(P.leute).map(([k, v]) => [N[k], { name: v[0], art: v[1], ersetzt: k }])) }, null, 1))
  console.log(n, Object.keys(out).length, 'Grafiken')
})); await b.close()
