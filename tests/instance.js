import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { request } from 'node:http'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const startTimeout = 30_000

/** Start Trifid on a free port. */
const startTrifid = async () => {
  const trifid = fileURLToPath(import.meta.resolve('trifid'))
  const child = spawn(process.execPath, [trifid, '--config=config.yaml', '--port=0'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit'],
    timeout: 5 * 60_000
  })
  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill()
      await once(child, 'exit')
    }
  }

  const logs = []
  const url = await new Promise((resolve, reject) => {
    const fail = reason => reject(new Error(`Trifid ${reason}:\n${logs.join('\n')}`))
    const timer = setTimeout(() => stop().then(() => fail('did not start in time')), startTimeout)
    child.once('exit', () => {
      clearTimeout(timer)
      fail('stopped')
    })
    createInterface({ input: child.stdout }).on('line', (line) => {
      logs.push(line)
      const port = line.match(/Server listening on http:\/\/[^:]+:(\d+)/)?.[1]
      if (port) {
        clearTimeout(timer)
        resolve(`http://127.0.0.1:${port}`)
      }
    })
  })

  return { url, stop }
}

/**
 * Get an instance to test: the one of the `TRIFID_URL` environment variable, such as
 * a running container, or else a new one.
 */
export const startInstance = async () => {
  const { url, stop } = process.env.TRIFID_URL
    ? { url: process.env.TRIFID_URL, stop: async () => {} }
    : await startTrifid()

  /**
   * Request an IRI from the instance, as the proxy does in production: the instance builds
   * the IRIs from the `Host` and `X-Forwarded-Proto` headers.
   * `fetch` cannot be used, as it does not allow to change the `Host` header.
   */
  const dereference = async (iri, { accept = '*/*', method = 'GET', headers = {}, body } = {}) => {
    const { host, pathname, search } = new URL(iri)
    const req = request(new URL(`${pathname}${search}`, url), {
      method,
      headers: { accept, host, 'x-forwarded-proto': 'https', ...headers }
    })
    req.end(body)
    const [response] = await once(req, 'response')
    const chunks = await response.setEncoding('utf8').toArray()
    return { status: response.statusCode, headers: response.headers, body: chunks.join('') }
  }

  return { dereference, stop }
}
