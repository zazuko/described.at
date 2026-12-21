// Check the behaviour of the instance.

import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { startInstance } from './instance.js'

const label = 'http://www.w3.org/2000/01/rdf-schema#label'

let instance
const get = (iri, accept) => instance.dereference(iri, { accept })

before(async () => {
  instance = await startInstance()
})
after(() => instance?.stop())

it('is healthy', async () => {
  const { status } = await get('https://described.at/healthz')
  assert.equal(status, 200)
})

describe('vocabularies', () => {
  it('lists the vocabularies in the index', async () => {
    const { status, body } = await get('https://described.at/', 'application/n-triples')
    assert.equal(status, 200)
    assert.ok(body.includes(`<https://k8s.described.at/> <${label}>`))
  })

  it('returns all the terms of a vocabulary, and only them', async () => {
    const { status, body } = await get('https://k8s.described.at/', 'application/n-triples')
    assert.equal(status, 200)
    assert.ok(body.includes('<https://k8s.described.at/Cluster>'))
    assert.ok(body.includes('<https://k8s.described.at/Deployment>'))
    assert.ok(!body.includes('https://oci.described.at/'))
  })

  it('supports a vocabulary in a path', async () => {
    const { status, body } = await get('https://described.at/spex/', 'application/n-triples')
    assert.equal(status, 200)
    assert.ok(body.includes('<https://described.at/spex/shape>'))
  })

  it('adds the trailing slash of a vocabulary in a path', async () => {
    const { status, headers } = await get('https://described.at/spex')
    assert.equal(status, 302)
    assert.equal(headers.location, '/spex/')
  })

  it('answers a 404 for an unknown vocabulary', async () => {
    const { status } = await get('https://unknown.described.at/')
    assert.equal(status, 404)
  })
})

describe('terms', () => {
  it('returns the description of a term, and only it', async () => {
    const { status, body } = await get('https://k8s.described.at/Cluster', 'application/n-triples')
    assert.equal(status, 200)
    assert.ok(body.includes(`<https://k8s.described.at/Cluster> <${label}> "Kubernetes cluster"`))
    assert.ok(!body.includes('<https://k8s.described.at/Deployment>'))
  })

  it('answers a 404 for an unknown term', async () => {
    const { status } = await get('https://k8s.described.at/Unknown')
    assert.equal(status, 404)
  })

  it('does not hide the term that has the usual path of a SPARQL endpoint', async () => {
    const { status, body } = await get('https://uv.described.at/query', 'text/turtle')
    assert.equal(status, 200)
    assert.ok(body.includes('<https://uv.described.at/query>'))
  })
})

describe('content negotiation', () => {
  for (const type of ['text/html', 'text/turtle', 'application/ld+json', 'application/n-triples']) {
    it(`supports ${type}`, async () => {
      const { status, headers } = await get('https://k8s.described.at/Cluster', type)
      assert.equal(status, 200)
      assert.equal(headers['content-type'].split(';')[0], type)
    })
  }

  it('shows the label of the term in the HTML page', async () => {
    const { body } = await get('https://k8s.described.at/Cluster', 'text/html')
    assert.match(body, /<h1>Kubernetes cluster<\/h1>/)
  })
})

describe('SPARQL', () => {
  it('queries all the vocabularies', async () => {
    const { status, body } = await instance.dereference('https://described.at/-/query', {
      method: 'POST',
      headers: { 'content-type': 'application/sparql-query' },
      body: 'ASK { <https://k8s.described.at/Cluster> ?p1 ?o1 . <https://oci.described.at/Image> ?p2 ?o2 . }'
    })
    assert.equal(status, 200)
    assert.equal(JSON.parse(body).boolean, true)
  })

  for (const path of ['/sparql/', '/graph-explorer/']) {
    it(`uses the endpoint in ${path}`, async () => {
      const { status, body } = await get(`https://described.at${path}`, 'text/html')
      assert.equal(status, 200)
      assert.ok(body.includes('/-/query'))
    })
  }
})
