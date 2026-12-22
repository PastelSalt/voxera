// Fails when the script that every visitor downloads first grows past its budget.
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const budget = 160 * 1000
const html = readFileSync('dist/index.html', 'utf8')
const entry = html.match(/<script type="module"[^>]*src="\/(assets\/[^"]+\.js)"/)?.[1]
if (!entry || !readdirSync('dist/assets').length) throw new Error('No built entry script found. Run `npm run build` first.')
const size = gzipSync(readFileSync('dist/' + entry)).length
console.log(`${entry}: ${(size / 1000).toFixed(1)} kB gzip (budget ${budget / 1000} kB)`)
if (size > budget) process.exit(1)
