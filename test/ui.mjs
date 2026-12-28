// Spielt die App im simulierten Handy. node test/ui.mjs <breite> <hoehe> <ordner> [spiele] [stufe]
import { stand } from './stand.mjs'; import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const [w, h, out, games = 3, lvl = 'auto'] = [+process.argv[2], +process.argv[3], process.argv[4], +(process.argv[5] || 3), process.argv[6]], T = { js: 'text/javascript', html: 'text/html', css: 'text/css', wasm: 'application/wasm', woff2: 'font/woff2', txt: 'text/plain' }
const root = new URL('../app/', import.meta.url).pathname
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r) }).listen(0)
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(), errs = []
p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()))
fs.mkdirSync(out, { recursive: true }); const seen = {}, shot = async (n, max = 1) => { if ((seen[n] = (seen[n] || 0) + 1) <= max) { await p.waitForTimeout(420); await p.screenshot({ path: `${out}/${n}${seen[n] > 1 ? seen[n] : ''}.png` }) } }
await p.addInitScript(s => { Element.prototype.requestFullscreen = async () => {}; if (!localStorage.getItem('stammtisch.v1')) localStorage.setItem('stammtisch.v1', s) }, JSON.stringify(stand(process.env.LOOK, { set: { len: 3, contra: true, bock: true, ramsch: 1 }, level: { mia: lvl, otto: lvl, lena: lvl } })))
await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(500); await shot('start')
// Prueft, ob Knoepfe im Bild liegen und nichts Wichtiges sich ueberdeckt
const audit = async () => { const bad = await p.evaluate(() => { const o = [], W = innerWidth, H = innerHeight, r = e => e.getBoundingClientRect(); if (document.querySelector('#start:not([hidden])') || document.querySelector('#sheet:not([hidden])')) return o
  for (const e of document.querySelectorAll('#bar .btn,#mid button,.menu')) { const q = r(e); if (q.left < -1 || q.top < -1 || q.right > W + 1 || q.bottom > H + 1) o.push('ausserhalb ' + e.textContent) }
  const m = document.querySelector('#mid'); if (m.scrollHeight > m.clientHeight + 4 && !m.classList.contains('play')) o.push('Mitte zu voll ' + m.scrollHeight + '>' + m.clientHeight + ' ' + m.textContent.slice(0, 40)); return o }); bad.forEach(x => errs.push(x)) }
await p.click('[data-do=new]'); const t0 = Date.now(); let turned = false, reloaded = false
const st = () => p.evaluate(() => { const { S, ui } = { S: stammtisch.state(), ui: stammtisch.ui }, g = S.match?.g; return { sheet: ui.sheet, phase: g?.phase, turn: g?.turn, n: S.match?.n, hold: !!ui.hold, trick: g?.trick.length, k: g?.contract?.k, decl: g?.declarer, over: S.match?.over, len: g?.hands[0].length } })
while (Date.now() - t0 < 100000) {
  const s = await st(); if (s.over) { await shot('ende'); const o = await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('stammtisch.v1')); return [x.stats.games, x.stats.matches, x.notes.games] }); if (!process.env.LOOK && (o[0] !== games || o[1] !== 1 || o[2] < 1)) errs.push('Statistik ' + o); await p.click('[data-do=home]'); await p.reload(); await p.waitForTimeout(500); for (let i = 0; i < 5; i++) await p.click('.trio,.stisch .sk', { position: { x: 60, y: 40 } }); await shot('notizen'); if (!(await p.textContent('#sheet')).includes(o[2] + ' Spiel')) errs.push('Notizen nach Neuladen weg'); break }
  if (s.sheet === 'wait') { await p.waitForTimeout(200); continue }
  if (s.sheet === 're') { await shot('re'); await p.click('[data-do=re]'); continue }
  if (s.sheet === 'result') { await shot('abrechnung', 3); if (!seen.karten && s.k !== 'R') { await p.click('[data-do=hands]'); await shot('karten'); await p.click('[data-do=result]'); await p.click('[data-do=review]'); await p.waitForFunction(() => stammtisch.ui.an && stammtisch.ui.an !== 'wait', null, { timeout: 20000 }); await shot('analyse'); await p.click('#sheet [data-do=result]') } await p.click('[data-do=next]'); continue }
  if (await p.$('#bar [data-do=bid]:not([disabled])')) { if (!seen.reizen) { await p.waitForFunction(() => stammtisch.ui.help !== null, null, { timeout: 20000 }).catch(() => {}) } await shot('reizen'); await audit()
    const v = await p.evaluate(() => +document.querySelector('.big').textContent), yes = process.env.MUTIG ? v < 24 : v <= (await p.evaluate(() => { const h = stammtisch.ui.help; return Math.max(h?.skat?.bis || 0, h?.hand?.bis || 0) })); await p.click(yes ? '#bar [data-do=bid]' : '#bar [data-do=pass]').catch(() => {}); continue }
  if (s.phase === 'pick' && s.turn === 0) { await shot('skat'); await p.click('[data-do=take]'); await shot('druecken'); await audit(); continue }
  if (s.phase === 'discard' && s.turn === 0) { const cs = await p.$$('.k.mine'); await cs[10].click({ position: { x: 12, y: 20 } }); await cs[11].click({ position: { x: 12, y: 20 } })
    const k = await p.evaluate(() => { const h = stammtisch.state().match.g.hands[0]; return ['C', 'S', 'H', 'D'].sort((a, b) => h.filter(c => c[0] === b).length - h.filter(c => c[0] === a).length)[0] }); await p.click(`[data-kind=${k}]`); await shot('ansage'); await audit(); await p.click('[data-do=declare]'); continue }
  if (s.phase === 'play' && s.turn === 0 && !s.hold) {
    const cs = await p.$$('.k.mine:not(.dim)'); if (!cs.length) continue
    if (s.trick === 2) await shot('stich', 2); if (s.len === 5) await shot('spaet')
    if (!turned && s.len === 8) { turned = true; await p.setViewportSize({ width: h, height: w }); await shot('gedreht'); await audit(); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200) }
    if (!reloaded && s.len === 6) { reloaded = true; await p.reload(); await p.waitForTimeout(400); await shot('weiter'); await p.click('[data-do=resume]'); await p.waitForTimeout(900); const z = await st(); if (z.len !== 6 && z.phase === 'play') errs.push('Stand nach Neuladen falsch'); continue }
    const x = await cs[Math.floor(Math.random() * cs.length)].getAttribute('data-card'); await p.click(`[data-card=${x}]`, { position: { x: 12, y: 20 } }).catch(() => {}); await p.click('#bar [data-do=play]:not([disabled])', { timeout: 1500 }).catch(() => {}); continue }
  if (s.hold) { await shot('stichende', 2); await audit(); await p.click('#bar [data-do=play]').catch(() => {}) }
  await p.mouse.click(w / 2, h * .42).catch(() => {}); await p.waitForTimeout(60)
}
const s = { over: !!seen.ende, n: games }; console.log(w + 'x' + h, lvl, 'fertig:', !!s.over, 'Spiel', s.n, ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'Fehler:', [...new Set(errs)]); await b.close(); srv.close()
