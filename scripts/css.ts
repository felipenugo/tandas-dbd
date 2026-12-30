import path from 'node:path'

const root = path.resolve(import.meta.dir, '..')
const cliEntry = path.join(root, 'node_modules', '@tailwindcss', 'cli', 'dist', 'index.mjs')
const inputCss = path.join(root, 'src', 'styles', 'index.css')

export function compileTailwindCss(minify: boolean): string {
  const args = [process.execPath, cliEntry, '-i', inputCss, '-o', '-']
  if (minify) args.push('--minify')
  const proc = Bun.spawnSync(args, {
    cwd: root,
    stdout: 'pipe',
    stderr: 'pipe'
  })
  if (proc.exitCode !== 0) {
    const err = new TextDecoder().decode(proc.stderr).trim()
    throw new Error(`Tailwind CSS compile failed (exit ${proc.exitCode}): ${err}`)
  }
  return new TextDecoder().decode(proc.stdout)
}
