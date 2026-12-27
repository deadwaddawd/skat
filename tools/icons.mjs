// Zeichnet die App-Symbole aus dem Fuchs. node tools/icons.mjs
import { createRequire } from 'node:module'; import { who } from '../app/art.js'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), b = await chromium.launch(), out = new URL('../app/icons/', import.meta.url).pathname
for (const [n, s, r, k] of [['icon-192', 192, .22, .9], ['icon-512', 512, .22, .9], ['maskable-512', 512, 0, .68]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<body style="margin:0;background:none"><div style="width:${s}px;height:${s}px;border-radius:${s * r}px;overflow:hidden;background:radial-gradient(#3f8068,#1a4437);display:grid;place-items:center">${who('fuchs', 'ruhig', '', `width:${s * k}px;height:${s * k}px`)}</div>`)
  await p.screenshot({ path: out + n + '.png', omitBackground: true }) }
await b.close()
