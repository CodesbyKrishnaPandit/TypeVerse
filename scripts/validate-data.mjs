/**
 * Data validation for word pools and sentence data.
 * Run: npm run validate:data
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function parseWordFile(file, min, max) {
  const src = readFileSync(join(root, 'src/data/words', file), 'utf8')
  const match = src.match(/`([\s\S]*?)`/)
  if (!match) throw new Error(`No raw word list found in ${file}`)
  const tokens = match[1].split(/\s+/).filter(Boolean)
  const seen = new Set()
  const valid = []
  const dropped = []
  const duplicates = []
  for (const token of tokens) {
    const word = token.toLowerCase()
    if (!/^[a-z]+$/.test(word) || word.length < min || word.length > max) {
      dropped.push(token)
      continue
    }
    if (seen.has(word)) {
      duplicates.push(word)
      continue
    }
    seen.add(word)
    valid.push(word)
  }
  return { tokens: tokens.length, valid, dropped, duplicates }
}

let ok = true
const pools = {}
for (const [file, min, max] of [
  ['short.ts', 3, 4],
  ['medium.ts', 5, 7],
  ['long.ts', 8, 24],
]) {
  const res = parseWordFile(file, min, max)
  pools[file] = res
  const label = `${file.padEnd(10)} valid=${String(res.valid.length).padStart(4)} raw=${String(res.tokens).padStart(4)} dropped=${res.dropped.length} dupes=${res.duplicates.length}`
  console.log(label)
  if (res.dropped.length) console.log('  dropped:', res.dropped.join(' '))
  if (res.duplicates.length) console.log('  duplicate entries (auto-filtered):', [...new Set(res.duplicates)].join(' '))
  if (res.valid.length < 50) ok = false
}
const total = Object.values(pools).reduce((sum, p) => sum + p.valid.length, 0)
const allWords = new Set(Object.values(pools).flatMap((p) => p.valid))
console.log(`Words total valid=${total} unique=${allWords.size} (requirement: >= 500)`)

const sentSrc = readFileSync(join(root, 'src/data/sentences/index.ts'), 'utf8')
const sentences = []
for (const line of sentSrc.split(/\r?\n/)) {
  const t = line.trim()
  if (!t.startsWith("'") && !t.startsWith('"')) continue
  const q = t[0]
  if (!t.endsWith(`${q},`)) continue
  sentences.push(t.slice(1, -2))
}
const sentenceSeen = new Set()
const badWordCount = []
for (const s of sentences) {
  const words = s.trim().split(/\s+/)
  if (words.length < 5 || words.length > 10) badWordCount.push(`${words.length}w: ${s}`)
  if (sentenceSeen.has(s.toLowerCase())) badWordCount.push(`duplicate: ${s}`)
  sentenceSeen.add(s.toLowerCase())
}
console.log(`Sentences parsed=${sentences.length} unique=${sentenceSeen.size} (requirement: >= 100)`)
if (badWordCount.length) console.log('  out of range / duplicates:\n   ' + badWordCount.join('\n   '))
console.log('Categories:', Object.entries(pools).map(([f, p]) => `${f.replace('.ts', '')}=${p.valid.length}`).join(', '))

if (total < 500 || sentenceSeen.size < 100 || badWordCount.length) ok = false
if (total !== allWords.size) ok = false
console.log(ok ? '\nDATA VALIDATION PASSED' : '\nDATA VALIDATION FAILED')
process.exit(ok ? 0 : 1)
