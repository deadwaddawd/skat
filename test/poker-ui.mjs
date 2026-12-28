// Spielt ein Pokerturnier im simulierten Handy. node test/poker-ui.mjs <breite> <hoehe> <ordner> [sekunden]   LOOK=kanzlerrunde
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), [w, h, out, sec = 60] = [+process.argv[2], +process.argv[3], process.argv[4], +(process.argv[5] || 60)]
const T = { js: 'text/javascript', html: 'text/html', css: 'text/css', wasm: 'application/wasm', woff2: 'font/woff2', txt: 'text/plain' }, root = new URL('../app/', import.meta.url).pathname
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r) }).listen(0)
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(), errs = []
p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text())); fs.mkdirSync(out, { recursive: true })
const seen = {}, shot = async (n, max = 1) => { if ((seen[n] = (seen[n] || 0) + 1) <= max) { await p.waitForTimeout(420); await p.screenshot({ path: `${out}/${n}${seen[n] > 1 ? seen[n] : ''}.png` }); await audit(n) } }
const audit = async n => { (await p.evaluate(() => {
  const o = [], r = e => e.getBoundingClientRect(), hit = (a, b, m = 3) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m; if (document.querySelector('#poker').hidden || !document.querySelector('#sheet').hidden) return o
  const g = { bar: document.querySelector('#pbar'), hilfe: document.querySelector('#phelp .pap'), brett: document.querySelector('.pboard'), topf: document.querySelector('.ptopf'), hand: document.querySelector('.pcards'), chips: document.querySelector('.pown') }, k = Object.entries(g).filter(([, e]) => e && e.innerHTML).map(([n, e]) => [n, r(e)])
  document.querySelectorAll('.prow,.pseat>.ppill').forEach((e, i) => { if (e.children.length) for (const x of e.classList.contains('prow') ? e.children : [e]) k.push(['platz' + i, r(x)]) })
  for (const [n, q] of k) if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) o.push(n + ' ausserhalb')
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (hit(k[i][1], k[j][1]) && !(k[i][0].startsWith('platz') && k[j][0].startsWith('platz')) && !(k[i][0] === 'hand' && k[j][0] === 'chips')) o.push(k[i][0] + ' x ' + k[j][0])
  document.querySelectorAll('#pbar button').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) o.push('Knopf zu eng: ' + e.textContent) }); return o })).forEach(x => errs.push(n + ': ' + x)) }
await p.addInitScript(([look, speed]) => { Element.prototype.requestFullscreen = async () => {}; if (!localStorage.getItem('stammtisch.v1')) localStorage.setItem('stammtisch.v1', JSON.stringify({ v: 1, set: { look }, dev: { on: true, speed, tip: false } })) }, [process.env.LOOK || 'kanzlerrunde', +(process.env.TEMPO ?? 10)])
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(500); await p.screenshot({ path: out + '/start.png' })
await p.click('[data-do=poker]'); await p.waitForTimeout(200); await p.screenshot({ path: out + '/einstellung.png' }); await p.click('#sheet [data-plen="8"]'); await p.click('[data-do=prank]'); await p.screenshot({ path: out + '/rang.png' }); await p.click('#sheet [data-do=close]'); await p.click('[data-do=pnew]')
const st = () => p.evaluate(() => { const S = stammtisch.poker.state(), g = S.t.g, u = stammtisch.poker.ui; return { sum: g && g.stacks.reduce((a, b) => a + b, 0) + (g.over ? 0 : g.put.reduce((a, b) => a + b, 0)), res: !!u.res, turn: g?.turn, street: g?.street, over: S.t.over, warm: S.t.warm, won: S.stats.n, known: S.known, hand: S.t.hand, shown: g?.shown, fold: g?.folded[0], sheet: stammtisch.ui.sheet, put: g?.put[0], st: g?.stacks[0], open: u.open } })
// Zurueck-Geste: erst Menue, dann wieder Spiel; die App bleibt offen
await p.waitForTimeout(300); await p.goBack(); await p.waitForTimeout(150); if ((await st()).sheet !== 'pmenu') errs.push('Zurueck oeffnet kein Menue'); await p.screenshot({ path: out + '/menue.png' }); await p.goBack(); await p.waitForTimeout(150); if ((await st()).sheet) errs.push('Zurueck schliesst Menue nicht')
const t0 = Date.now(); let turned = 0, again = 0, tours = 0, warms = 0, hands = 0, acts = 0
while (Date.now() - t0 < sec * 1000) {
  const s = await st(); if (s.sum && !s.warm && s.sum !== 6000) { errs.push('Chips ' + s.sum); break }
  if (s.warm && s.hand > 12) errs.push('Einspielen zu lang')
  if (s.sheet === 'pready') { warms++; if (!s.known || s.won) errs.push('Einspielen falsch gezaehlt'); await p.waitForTimeout(100); await p.screenshot({ path: out + '/bereit.png' }); await p.click('#sheet [data-do=pstart]'); if ((await st()).warm) errs.push('kein Turnier nach dem Einspielen'); continue }
  if (s.sheet === 'pend') { tours++; hands += s.hand; await p.waitForTimeout(100); await p.screenshot({ path: out + '/ende' + tours + '.png' }); if (tours === 1) { await p.click('#sheet [data-do=home]'); await p.reload(); await p.waitForTimeout(400); await p.click('[data-do=poker]'); await p.click('[data-do=pnew]') } else await p.click('#sheet [data-do=pstart]'); continue }
  if (await p.$('#pbar [data-do=pnext]')) { if (s.warm) await shot('warm-ergebnis'); await shot(s.shown ? (s.fold ? 'zeigen-ohne' : 'zeigen') : 'ergebnis', 3); await p.click('#pbar [data-do=pnext]', { timeout: 800 }).catch(() => {}); continue }
  if (await p.$('#pbar [data-do=pfold],#pbar [data-do=pcall],#praise')) {
    acts++; await shot('zug' + s.street, 2)
    if (!turned && s.street === 1) { turned = 1; await p.setViewportSize({ width: h, height: w }); await shot('gedreht'); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150) }
    if (!again && s.hand === 3) { again = 1; await p.reload(); await p.waitForTimeout(400); await p.click('[data-do=poker]'); await p.click('[data-do=presume]'); await p.waitForTimeout(400); const z = await st(); if (z.hand !== s.hand || z.put !== s.put || z.street !== s.street) errs.push('Stand nach Neuladen falsch'); continue }
    const x = Math.random(); if (x < .3 && await p.$('#pbar [data-do=praise]')) { await p.click('#pbar [data-do=praise]'); await shot('regler', 2); if (x < .15) await p.click(`[data-pre="${x < .05 ? 'all' : '.5'}"]`); else await p.$eval('#einsatz', e => { e.value = 400; e.dispatchEvent(new Event('input', { bubbles: true })) }); await shot('regler-gezogen'); await p.click('#pbar [data-do=pgo]'); if (await p.$('#pbar [data-do=pgo]')) { await shot('sicher'); await p.click('#pbar [data-do=pgo]').catch(() => {}) } }
    else if (x > .85 && await p.$('#pbar [data-do=pfold]')) await p.click('#pbar [data-do=pfold]'); else { await p.click('#pbar [data-do=pcall]').catch(() => {}); if (await p.$('#pbar [data-do=pcall]') && (await p.textContent('#pbar')).includes('Wirklich')) await p.click('#pbar [data-do=pcall]').catch(() => {}) }
    continue }
  if (s.fold && await p.$('#pbar [data-do=pfast]')) await shot('raus'); if (s.open && !s.res) await shot('allin', 2)
  await p.waitForTimeout(30)
}
console.log(w + 'x' + h, process.env.LOOK || '', 'Eingespielt', warms, 'Turniere', tours, 'Haende', hands, 'Zuege', acts, 'Fehler', [...new Set(errs)]); await b.close(); srv.close()
