import { mkdir, rm, cp } from 'node:fs/promises'
import path from 'node:path'
import { compileTailwindCss } from './css.ts'
import { notFoundHtml } from './notFound.tsx'

const root = path.resolve(import.meta.dir, '..')
const args = process.argv.slice(2)
const isStandalone = args.includes('--standalone')
const isDev = process.env.TANDAS_DEV === '1'
const outFlagIdx = args.indexOf('--out')
const customOut = outFlagIdx >= 0 ? args[outFlagIdx + 1] : undefined

async function assertRelativePaths(filePath: string): Promise<void> {
  const content = await Bun.file(filePath).text()
  const bad = content.match(/(?:href|src)=["']\/(?!\/)|url\(["']?\/(?!\/)/g)
  if (bad && bad.length) {
    throw new Error(`Found root-absolute path(s) in ${filePath}: ${bad.join(', ')}`)
  }
}

function assertNoDevTools(bundleText: string, label: string): void {
  if (bundleText.includes('tandas.devtools')) {
    throw new Error(`DevTools leaked into production bundle: ${label}`)
  }
}

async function buildPages(): Promise<void> {
  const distDir = path.join(root, 'dist')
  await rm(distDir, { recursive: true, force: true })
  await mkdir(path.join(distDir, 'assets'), { recursive: true })
  await mkdir(path.join(distDir, 'data', 'bank'), { recursive: true })

  const result = await Bun.build({
    entrypoints: [path.join(root, 'src', 'main.tsx')],
    outdir: path.join(distDir, 'assets'),
    naming: 'app.js',
    target: 'browser',
    format: 'esm',
    minify: true,
    define: {
      __TANDAS_DEV__: isDev ? 'true' : 'false',
      'process.env.NODE_ENV': '"production"'
    }
  })
  if (!result.success) {
    for (const msg of result.logs) console.error(msg)
    process.exit(1)
  }

  for (const file of ['favicon.svg', 'manrope.woff2', 'OFL.txt', 'og-image.png']) {
    await cp(path.join(root, 'assets', file), path.join(distDir, 'assets', file))
  }
  await cp(path.join(root, 'data', 'questions.json'), path.join(distDir, 'data', 'questions.json'))
  for (const lang of ['ca', 'es', 'en']) {
    await cp(
      path.join(root, 'data', 'bank', `${lang}.json`),
      path.join(distDir, 'data', 'bank', `${lang}.json`)
    )
  }

  const css = compileTailwindCss(true)
  const stylePath = path.join(distDir, 'assets', 'style.css')
  await Bun.write(stylePath, css)

  const rawHtml = await Bun.file(path.join(root, 'index.html')).text()
  const html = rawHtml.replace('./src/main.tsx', './assets/app.js')
  const htmlPath = path.join(distDir, 'index.html')
  await Bun.write(htmlPath, html)
  await Bun.write(path.join(distDir, '404.html'), notFoundHtml())

  const appJsPath = path.join(distDir, 'assets', 'app.js')
  await assertRelativePaths(htmlPath)
  await assertRelativePaths(stylePath)
  await assertRelativePaths(appJsPath)
  if (!isDev) {
    assertNoDevTools(await Bun.file(appJsPath).text(), appJsPath)
  }

  console.log(
    'OK: Cloudflare Pages bundle ready in dist/ (all asset paths relative ./, zero DevTools)'
  )
}

async function buildStandalone(): Promise<void> {
  const distDir = path.join(root, 'dist')
  await mkdir(distDir, { recursive: true })
  const outPath = customOut ? path.resolve(root, customOut) : path.join(distDir, 'Tandas_DBD.html')

  const wrapper = `import { createRoot } from 'react-dom/client'
import { App } from ${JSON.stringify(path.join(root, 'src', 'App.tsx'))}
const win = window as unknown as { BANK?: unknown; BANK_I18N?: Record<string, unknown> }
const rootEl = document.getElementById('app')
if (rootEl && Array.isArray(win.BANK)) {
  createRoot(rootEl).render(<App questions={win.BANK} initialPacks={win.BANK_I18N} />)
}
`
  const tmpEntry = path.join(distDir, '.standalone-entry.tsx')
  await Bun.write(tmpEntry, wrapper)
  let bundledJs: string
  try {
    const result = await Bun.build({
      entrypoints: [tmpEntry],
      target: 'browser',
      format: 'iife',
      minify: true,
      define: {
        __TANDAS_DEV__: 'false',
        'process.env.NODE_ENV': '"production"'
      }
    })
    if (!result.success) {
      for (const msg of result.logs) console.error(msg)
      process.exit(1)
    }
    bundledJs = await result.outputs[0]!.text()
  } finally {
    await rm(tmpEntry, { force: true })
  }

  assertNoDevTools(bundledJs, 'standalone IIFE')

  const questionsJson = (
    await Bun.file(path.join(root, 'data', 'questions.json')).text()
  ).replaceAll('<', '\\u003c')
  const packParts: string[] = []
  for (const lang of ['ca', 'es', 'en']) {
    const raw = (await Bun.file(path.join(root, 'data', 'bank', `${lang}.json`)).text()).replaceAll(
      '<',
      '\\u003c'
    )
    packParts.push(`${lang}:${raw}`)
  }
  const bankI18nJson = `{${packParts.join(',')}}`
  const fontBytes = await Bun.file(path.join(root, 'assets', 'manrope.woff2')).arrayBuffer()
  const fontB64 = Buffer.from(fontBytes).toString('base64')
  const ofl = await Bun.file(path.join(root, 'assets', 'OFL.txt')).text()
  const rawCss = compileTailwindCss(true)
  const css = rawCss.replace(
    /url\(["']?\.\/manrope\.woff2["']?\)/g,
    `url(data:font/woff2;base64,${fontB64})`
  )
  const faviconSvg = await Bun.file(path.join(root, 'assets', 'favicon.svg')).text()
  const faviconUri = `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`

  const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#f6f8fc">
    <meta name="robots" content="noindex,nofollow">
    <title>Tandas · DBD</title>
    <link rel="icon" type="image/svg+xml" href="${faviconUri}">
    <style>${css}</style><!--${ofl}-->
  </head>
  <body>
    <div id="app"><noscript>Activa JavaScript para practicar con Tandas.</noscript></div>
    <input hidden type="file" id="import" name="archivo" aria-label="Importar historial de Tandas" accept=".json,application/json">
    <script>window.BANK=${questionsJson};window.BANK_I18N=${bankI18nJson};</script>
    <script>${bundledJs}</script>
  </body>
</html>
`
  await Bun.write(outPath, html)
  console.log(`OK: standalone HTML written to ${outPath} (${html.length.toLocaleString()} chars)`)
}

if (isStandalone) await buildStandalone()
else await buildPages()
