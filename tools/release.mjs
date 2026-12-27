// Schreibt die Dateiliste und Versionen in sw.js. Vor jeder Veroeffentlichung: node tools/release.mjs   (nur pruefen: --check)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'
const root = new URL('../app/', import.meta.url).pathname, walk = d => fs.readdirSync(root + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + e.name + '/') : [d + e.name])
const files = walk('').filter(f => f !== 'sw.js').sort(), hash = l => { const h = crypto.createHash('sha256'); for (const f of l) h.update(f).update(fs.readFileSync(path.join(root, f))); return h.digest('hex').slice(0, 10) }
const models = files.filter(f => f.startsWith('models/')), shell = files.filter(f => !f.startsWith('models/')), old = fs.readFileSync(root + 'sw.js', 'utf8')
const neu = old.replace(/\/\/ <liste>[\s\S]*\/\/ <\/liste>/, `// <liste>\nconst APP = 'app-${hash(shell)}', KI = 'ki-${hash(models)}'\nconst FILES = ${JSON.stringify(['./', ...shell.filter(f => f !== 'index.html')])}\n// </liste>`)
if (process.argv[2] === '--check') { if (neu !== old) { console.error('sw.js ist veraltet: node tools/release.mjs'); process.exit(1) } console.log('sw.js aktuell') } else { fs.writeFileSync(root + 'sw.js', neu); console.log(shell.length, 'Dateien,', models.length, 'Modelle') }
