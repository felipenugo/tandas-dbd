import path from 'node:path'

const root = path.resolve(import.meta.dir, '..')
const port = Number(process.env.PORT || 8765)

const noCacheHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
  Expires: '0'
}

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(req) {
    const url = new URL(req.url)
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '')
    const abs = path.resolve(root, rel)

    // Guard against path traversal outside repository root
    if (abs !== root && !abs.startsWith(root + path.sep)) {
      return new Response('Forbidden', { status: 403, headers: noCacheHeaders })
    }

    if (rel.endsWith('.ts')) {
      const entry = Bun.file(abs)
      if (!(await entry.exists())) {
        return new Response('Not found', { status: 404, headers: noCacheHeaders })
      }
      const built = await Bun.build({
        entrypoints: [abs],
        target: 'browser',
        format: 'esm',
        sourcemap: 'inline'
      })
      if (!built.success) {
        return new Response(built.logs.map((l) => l.message).join('\n'), {
          status: 500,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', ...noCacheHeaders }
        })
      }
      return new Response(built.outputs[0], {
        headers: { 'Content-Type': 'text/javascript; charset=utf-8', ...noCacheHeaders }
      })
    }

    const file = Bun.file(abs)
    if (await file.exists()) {
      return new Response(file, { headers: noCacheHeaders })
    }
    return new Response('Not found', { status: 404, headers: noCacheHeaders })
  }
})

console.log(`Tandas DBD dev server: http://127.0.0.1:${server.port}/`)
