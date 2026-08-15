import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const apps = join(root, 'apps')
const packages = join(root, 'packages')
const lockfiles = ['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory() && entry.name !== 'node_modules') return walk(path)
    return entry.isFile() ? [path] : []
  }))).flat()
}

const files = [...await walk(apps), ...await walk(packages)]
const violations = files.filter((file) => lockfiles.some((name) => file.endsWith(`/${name}`)))
for (const file of files.filter((path) => /\.[cm]?[jt]sx?$/.test(path))) {
  const source = await readFile(file, 'utf8')
  if (source.includes('../sugu-') || /from\s+['"][^'"]*apps\//.test(source)) violations.push(file)
}
if (violations.length) throw new Error(`Workspace boundary violations:\n${violations.join('\n')}`)
