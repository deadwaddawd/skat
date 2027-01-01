// Offline spielen. Die Liste schreibt tools/release.mjs.
// <liste>
const APP = 'app-c5983d2648', KI = 'ki-f4a7f462f8', NR = 23
const FILES = ["./","LICENSES.txt","ai.js","art.js","bidding-data.js","brain.js","engine.js","features.js","fetch.js","fonts/alfa-slab-one-latin-400-normal.woff2","fonts/barlow-semi-condensed-latin-500-normal.woff2","fonts/barlow-semi-condensed-latin-600-normal.woff2","fonts/barlow-semi-condensed-latin-700-normal.woff2","fonts/caveat-brush-latin-400-normal.woff2","fonts/chewy-latin-400-normal.woff2","fonts/figtree-latin-wght-normal.woff2","fonts/gochi-hand-latin-400-normal.woff2","fonts/grenze-gotisch-latin-700-normal.woff2","fonts/kalam-latin-700-normal.woff2","fonts/limelight-latin-400-normal.woff2","fonts/patrick-hand-latin-400-normal.woff2","fonts/rozha-one-latin-400-normal.woff2","guide.js","icons/blaugrau-192.png","icons/blaugrau-512.png","icons/chip-192.png","icons/chip-512.png","icons/gruen-192.png","icons/gruen-512.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/petrol-192.png","icons/petrol-512.png","icons/pik-192.png","icons/pik-512.png","kernel.wasm","ki/gemini.js","ki/poker.js","ki/prompts.js","ki/regeln.js","ki/skat.js","ki/ui.js","leben.js","looks.js","looks/basis.js","looks/gaeste.js","looks/gartenlaube.js","looks/gipfel.js","looks/kanzlerfiguren.js","looks/kanzlerrunde.js","looks/nachtzug.js","looks/raeume.js","looks/teile.js","looks/waldlichtung.js","main.js","manifest.webmanifest","net.js","notes.js","poker.js","poker/bot.js","poker/engine.js","poker/fragen.js","poker/hand.js","poker/lehrer.js","poker/lernen.js","poker/modi.js","poker/notiz.js","poker/stufen.js","poker/verlauf.js","poker/wertung.js","poker/worte.js","ramsch.js","ruhig.css","ruhig.js","rules-bot.js","sichern.js","sim.js","skat/blaetter.js","skat/fragen.js","skat/lehrer.js","skat/lernen.js","skat/modi.js","skat/wertung.js","skatguide.js","sound.js","stats.js","style.css","symbol.js","talk.js","testlauf.js","version.js","words.js","worker.js"]
// </liste>
const mine = k => k.startsWith('app-') || k.startsWith('ki-')
addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))))
// Eine neue Fassung uebernimmt erst, wenn das Spiel geschlossen wurde; eine laufende Partie bleibt also ungestoert
addEventListener('message', e => { if (e.data === 'jetzt') skipWaiting() }) // „Aktualisieren“ unter „Über das Spiel“
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => mine(k) && k !== APP && k !== KI).map(k => caches.delete(k)))).then(() => clients.claim())))
// Selbst gewaehltes Symbol und eigener Name (symbol.js)
async function manifest(q) {
  const f = 'manifest.webmanifest', m = await (await (await caches.open(APP)).match(f) || await fetch(f)).json(), k = q.get('symbol'), n = (q.get('name') || '').slice(0, 14)
  if (n) m.name = m.short_name = n
  const farbe = { gruen: '#1d3b33', blaugrau: '#202329', petrol: '#12343f' }[q.get('farbe')]; if (farbe) m.theme_color = m.background_color = farbe
  if (k === 'fuchs') m.icons = [192, 512].map(g => ({ src: `icons/icon-${g}.png`, sizes: `${g}x${g}`, type: 'image/png' })).concat({ src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' })
  else if (/^[a-z]+$/.test(k) && FILES.includes(`icons/${k}-512.png`)) m.icons = ['any', 'maskable'].flatMap(purpose => [192, 512].map(g => ({ src: `icons/${k}-${g}.png`, sizes: `${g}x${g}`, type: 'image/png', purpose })))
  return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/manifest+json' } })
}
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (u.pathname.endsWith('/manifest.webmanifest') && u.search) return e.respondWith(manifest(u.searchParams).catch(() => fetch(e.request)))
  const ki = u.pathname.includes('/models/')
  e.respondWith(caches.open(ki ? KI : APP).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')); if (hit) return hit
    const r = await fetch(e.request); if (ki && r.ok) { const copy = r.clone(); e.waitUntil(c.put(e.request, copy)) } return r
  }))
})
