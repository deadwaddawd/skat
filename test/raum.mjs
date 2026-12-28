// Raumwechsel im Design Kanzlerrunde, Skat und Poker, hoch und quer. node test/raum.mjs <ordner>
import { stand } from './stand.mjs'; import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), out = process.argv[2], root = new URL('../app/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true })
const T = { js: 'text/javascript', html: 'text/html', css: 'text/css', woff2: 'font/woff2', wasm: 'application/wasm' }, srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r) }).listen(0)
const b = await chromium.launch(), errs = [], bad = (t, x) => x || errs.push(t)
const open = async (w, h, n, look = 'kanzlerrunde') => { const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(([n, s]) => { Element.prototype.requestFullscreen = async () => {}; if (!localStorage.getItem('stammtisch.v1')) { localStorage.setItem('stammtisch.raum', n); localStorage.setItem('stammtisch.v1', s) } }, [n, JSON.stringify(stand(look))]); await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(400); return p }
const zahl = p => p.evaluate(() => +localStorage.getItem('stammtisch.raum')), welcher = (p, s) => p.$eval(s + ' .wall:not(.geht)', e => { const t = e.textContent; return t.includes('MARKUS') ? 1 : t.includes('TAGES') ? 2 : e.innerHTML.includes('#4b5bb0') ? 3 : 0 })
const mass = [[390, 797, 'hoch'], [844, 390, 'quer']]
await Promise.all([...mass.flatMap(([w, h, n]) => [0, 1, 2, 3].map(async i => {
  const p = await open(w, h, i * 12); await p.click('[data-do=poker]'); for (let i = 3; i < 6; i++) await p.click('[data-pfoes]'); await p.click('[data-do=pnew]'); if (await p.$('#sheet [data-do=pstart]')) await p.click('#sheet [data-do=pstart]'); await p.waitForTimeout(1500)
  bad(`Poker ${n} Raum ${i} ist ${await welcher(p, '#pscene')}`, await welcher(p, '#pscene') === i); if (i % 2) await p.click('#pkopf [data-page="1"]').catch(() => {}); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/poker-${n}-${i}.png` }); await p.context().close()
})), ...mass.map(async ([w, h, n], j) => { // Skat: der Start zaehlt 4 Schritte
  const p = await open(w, h, j ? 8 : 20); await p.click('[data-do=new]'); await p.waitForTimeout(2500); bad('Skat ' + n, await welcher(p, '#scene') === (j ? 1 : 2) && await zahl(p) === (j ? 12 : 24)); await p.screenshot({ path: `${out}/skat-${n}.png` })
  await p.reload(); await p.waitForTimeout(400); await p.click('[data-do=resume]'); await p.waitForTimeout(500); bad('Raum nach Neuladen ' + n, await welcher(p, '#scene') === (j ? 1 : 2) && await zahl(p) === (j ? 12 : 24)); await p.context().close()
})])
// Wechsel mitten im Turnier: alte Wand blendet aus und verschwindet wieder
{ const p = await open(390, 797, 6); await p.click('[data-do=poker]'); await p.click('[data-do=pnew]'); if (await p.$('#sheet [data-do=pstart]')) await p.click('#sheet [data-do=pstart]'); let geht = 0; const t0 = Date.now()
  await p.evaluate(() => { window.alt = 0; setInterval(() => { alt = Math.max(alt, document.querySelectorAll('#pscene .geht').length) }, 30) })
  bad('Start in Raum 0', await welcher(p, '#pscene') === 0)
  while (Date.now() - t0 < 45000 && await zahl(p) < 12) { for (const k of ['pnext', 'pfold', 'pcall', 'pfast']) { const e = await p.$(`#pbar [data-do=${k}]`); if (e) { await e.click({ timeout: 500 }).catch(() => {}); break } } await p.waitForTimeout(60) }
  await p.waitForTimeout(400); await p.screenshot({ path: out + '/wechsel.png' }); await p.waitForTimeout(1500); bad('kein Wechsel', await welcher(p, '#pscene') === 1); bad('kein Ueberblenden', await p.evaluate(() => alt) === 1); bad('alte Wand bleibt liegen', !await p.$('#pscene .geht')) }
{ const p = await open(390, 797, 12, 'wirtshaus'); await p.click('[data-do=poker]'); await p.click('[data-do=pnew]'); if (await p.$('#sheet [data-do=pstart]')) await p.click('#sheet [data-do=pstart]'); await p.waitForTimeout(400); bad('Wirtshaus hat nur einen Raum', await welcher(p, '#pscene') === 0) }
console.log('Raeume, Fehler', errs); await b.close(); srv.close()
