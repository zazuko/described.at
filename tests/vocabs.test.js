// Check that everything that is in the `vocabs` directory is served by the instance.

import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { after, before, describe, it } from 'node:test'
import oxigraph from 'oxigraph'
import { startInstance } from './instance.js'

const directory = new URL('../vocabs/', import.meta.url)
const indexFile = 'index.ttl'

/** Serialize triples in a way that does not depend on their order. */
const normalize = quads => quads.map(({ subject, predicate, object }) => `${subject} ${predicate} ${object}`).sort()

const parse = (content, format) => oxigraph.parse(content, { format })

const vocabularies = await Promise.all((await readdir(directory))
  .filter(file => file.endsWith('.ttl'))
  .map(async (file) => {
    const content = await readFile(new URL(file, directory), 'utf8')
    return { file, base: content.match(/^@base\s+<([^>]+)>/m)[1], quads: parse(content, 'text/turtle') }
  }))

const index = vocabularies.find(({ file }) => file === indexFile)

let instance
before(async () => {
  instance = await startInstance()
})
after(() => instance?.stop())

for (const { file, base, quads } of vocabularies) {
  describe(file, () => {
    it(`is returned by ${base}`, async () => {
      const { status, body } = await instance.dereference(base, { accept: 'application/n-triples' })
      assert.equal(status, 200)
      assert.deepEqual(normalize(parse(body, 'application/n-triples')), normalize(quads))
    })

    // The subjects of the index are the other vocabularies
    if (file === indexFile) {
      return
    }

    it('is listed in the index', () => {
      assert.ok(index.quads.some(({ subject }) => subject.value === base))
    })

    const subjects = new Set(quads.map(({ subject }) => subject.value))
    for (const iri of subjects) {
      it(`describes ${iri}`, async () => {
        for (const accept of ['text/html', 'text/turtle']) {
          const { status, body } = await instance.dereference(iri, { accept })
          assert.equal(status, 200, accept)
          assert.ok(body.includes(iri), accept)
        }
      })
    }
  })
}
