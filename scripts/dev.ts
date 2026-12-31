import path from 'node:path'
import { compileTailwindCss } from './css.ts'
import { notFoundHtml } from './notFound.tsx'

const root = path.resolve(import.meta.dir, '..')
const port = Number(process.env.PORT || 8765)
const isDev = process.env.TANDAS_DEV !== '0'

const noCacheHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
  Expires: '0'
}

function notFound(): Response {
  return new Response(notFoundHtml(), {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...noCacheHeaders }
  })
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

    if (rel === 'assets/style.css') {
      try {
        const css = compileTailwindCss(false)
        return new Response(css, {
          headers: { 'Content-Type': 'text/css; charset=utf-8', ...noCacheHeaders }
        })
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        return new Response(msg, {
          status: 500,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', ...noCacheHeaders }
        })
      }
    }

    if (rel.endsWith('.ts') || rel.endsWith('.tsx')) {
      const entry = Bun.file(abs)
      if (!(await entry.exists())) {
        return notFound()
      }
      const built = await Bun.build({
        entrypoints: [abs],
        target: 'browser',
        format: 'esm',
        sourcemap: 'inline',
        define: {
          __TANDAS_DEV__: isDev ? 'true' : 'false'
        }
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
    return notFound()
  }
})

console.log(
  `Tandas DBD dev server: http://127.0.0.1:${server.port}/ (TANDAS_DEV=${isDev ? '1' : '0'})`
)
