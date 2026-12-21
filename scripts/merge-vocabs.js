// Merge the vocabularies into one file, as `trifid-handler-fetch` only loads a single one.
//
// Each vocabulary goes in its own named graph, whose IRI is the `@base` of its file.
// The configuration of Trifid uses it to return a whole vocabulary at its base IRI.

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import oxigraph from 'oxigraph'

const root = new URL('../', import.meta.url)
const source = new URL('vocabs/', root)
const target = new URL('dist/vocabs.nq', root)

const store = new oxigraph.Store()
const files = new Map()

for (const file of (await readdir(source)).filter(name => name.endsWith('.ttl')).sort()) {
  const content = await readFile(new URL(file, source), 'utf8')

  const base = content.match(/^@base\s+<([^>]+)>/m)?.[1]
  if (!base) {
    throw new Error(`${file}: missing @base`)
  }
  if (files.has(base)) {
    throw new Error(`${file}: same @base as ${files.get(base)} (${base})`)
  }
  files.set(base, file)

  try {
    store.load(content, { format: 'text/turtle', to_graph_name: oxigraph.namedNode(base) })
  } catch (error) {
    throw new Error(`${file}: ${error.message ?? error}`, { cause: error })
  }
}

await mkdir(new URL('./', target), { recursive: true })
await writeFile(target, store.dump({ format: 'application/n-quads' }))

console.log(`Merged ${files.size} vocabularies (${store.size} triples) into dist/vocabs.nq`)
