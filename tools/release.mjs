// Schreibt die Dateiliste und Versionen in sw.js. Vor jeder Veroeffentlichung: node tools/release.mjs   (nur pruefen: --check)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execSync } from 'node:child_process'
import { VERSION } from '../app/version.js'
const root = new URL('../app/', import.meta.url).pathname, walk = d => fs.readdirSync(root + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + e.name + '/') : [d + e.name])
// Alle Module der Startseite gleich anfordern, statt eines nach dem anderen zu entdecken
const graph = (f, da = new Set()) => { if (!da.has(f)) { da.add(f); for (const [, g] of fs.readFileSync(root + f, 'utf8').matchAll(/^(?:import|export)[^'\n]*? from '(\.[^']+)'/gm)) graph(path.posix.join(path.posix.dirname(f), g), da) } return da }
const seite = fs.readFileSync(root + 'index.html', 'utf8'), seiteNeu = seite.replace(/<!-- <module> -->[\s\S]*<!-- <\/module> -->/, `<!-- <module> -->${[...graph('main.js')].sort().map(f => `<link rel="modulepreload" href="${f}">`).join('')}<!-- </module> -->`)
if (seite !== seiteNeu) { if (process.argv[2] === '--check') { console.error('index.html ist veraltet: node tools/release.mjs'); process.exit(1) } fs.writeFileSync(root + 'index.html', seiteNeu) }
const files = walk('').filter(f => f !== 'sw.js').sort(), hash = l => { const h = crypto.createHash('sha256'); for (const f of l) h.update(f).update(fs.readFileSync(path.join(root, f))); return h.digest('hex').slice(0, 10) }
const models = files.filter(f => f.startsWith('models/')), shell = files.filter(f => !f.startsWith('models/')), old = fs.readFileSync(root + 'sw.js', 'utf8')
const neu = old.replace(/\/\/ <liste>[\s\S]*\/\/ <\/liste>/, `// <liste>\nconst APP = 'app-${hash(shell)}', KI = 'ki-${hash(models)}', NR = ${VERSION}\nconst FILES = ${JSON.stringify(['./', ...shell.filter(f => f !== 'index.html')])}\n// </liste>`)
if (process.argv[2] === '--check') { if (neu !== old) { console.error('sw.js ist veraltet: node tools/release.mjs'); process.exit(1) } console.log('sw.js aktuell') } else { fs.writeFileSync(root + 'sw.js', neu); console.log(shell.length, 'Dateien,', models.length, 'Modelle') }

// Neue Fassung ohne neue Nummer? Dann wuesste niemand, welche er hat
let war = ''; try { war = execSync('git show origin/main:app/sw.js', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString() } catch (e) { /* ohne Git */ }
const app = t => t.match(/APP = '([^']+)'/)?.[1], nr = t => +(t.match(/NR = (\d+)/)?.[1] || 0)
if (war && app(war) !== app(neu) && nr(war) >= VERSION) { console.error(`Geaendert, aber noch Version ${VERSION}: in app/version.js eine neue Nummer eintragen`); process.exitCode = 1 } else console.log('Version', VERSION)
