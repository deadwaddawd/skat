// Zeichnet die Symbole zur Auswahl (app/icons/<name>-192.png und -512.png). node tools/symbole.mjs
import { createRequire } from 'node:module'; import { FARBEN } from '../app/ruhig.js'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), b = await chromium.launch(), out = new URL('../app/icons/', import.meta.url).pathname
const PIK = 'M50 8C58 26 88 40 88 62a19 19 0 0 1-32 14c1 9 4 13 9 17H35c5-4 8-8 9-17a19 19 0 0 1-32-14C12 40 42 26 50 8Z', HERZ = 'M50 90C20 66 8 50 8 33A21 21 0 0 1 50 24 21 21 0 0 1 92 33C92 50 80 66 50 90Z'
const form = (d, x, y, w, f) => `<path d="${d}" fill="${f}" transform="translate(${x - w / 2} ${y - w / 2}) scale(${w / 100})"/>`
const karte = (x, y, dreh, d, f) => `<g transform="rotate(${dreh} ${x} ${y})"><rect x="${x - 82}" y="${y - 116}" width="164" height="232" rx="22" fill="#fcfaf4" stroke="#0003" stroke-width="3"/>${form(d, x - 44, y - 74, 42, f)}${form(d, x + 14, y + 34, 100, f)}</g>`
const karten = f => `<rect width="512" height="512" fill="${f.bg}"/><rect x="76" y="106" width="360" height="300" rx="92" fill="${f.tb}" stroke="${f.tl}" stroke-width="6"/>${karte(206, 252, -9, PIK, '#1c2a2c')}${karte(306, 260, 8, HERZ, '#c8372d')}`
const chip = f => `<rect width="512" height="512" fill="${f.bg}"/><circle cx="256" cy="256" r="164" fill="${f.c2}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(w => `<rect x="234" y="92" width="44" height="50" fill="#fcfaf4" transform="rotate(${w} 256 256)"/>`).join('')}<circle cx="256" cy="256" r="108" fill="#fcfaf4"/>${form(PIK, 256, 254, 128, '#1c2a2c')}`
for (const [n, s] of Object.entries({ gruen: karten(FARBEN.gruen), blaugrau: karten(FARBEN.blaugrau), petrol: karten(FARBEN.petrol), pik: `<rect width="512" height="512" fill="#f4efe2"/>${form(PIK, 256, 256, 300, '#1d3b33')}`, chip: chip(FARBEN.gruen) }))
  for (const g of [192, 512]) { const p = await b.newPage({ viewport: { width: g, height: g } }); await p.setContent(`<body style="margin:0"><svg viewBox="0 0 512 512" width="${g}" height="${g}" style="display:block">${s}</svg>`); await p.screenshot({ path: `${out}${n}-${g}.png` }); await p.close() }
await b.close()
