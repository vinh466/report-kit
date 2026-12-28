// Where this copy of the kit lives, what it needs, and how it is brought up to date.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, sep } from 'node:path'
import { VERSION } from './version.ts'

export const ROOT = join(import.meta.dirname, '..')
const REPO = 'vinh466/report-kit'

/** How it was installed can be read from where it is. */
export function origin(root = ROOT): { how: string; upgrade: string } {
  const parts = root.split(sep)
  const cache = parts.lastIndexOf('cache')
  if (cache > 0 && parts[cache - 1] === 'plugins') {
    const [market, plugin] = parts.slice(cache + 1)
    return { how: 'a Claude Code plugin', upgrade: `claude plugin update ${plugin}@${market}   # then restart Claude Code, or /reload-plugins` }
  }
  if (parts.includes('_npx')) return { how: 'a copy that npx fetched', upgrade: `npx -y github:${REPO} version   # npx looks for a newer commit each time` }
  if (parts.includes('node_modules')) return { how: 'an npm package', upgrade: `npm install -g github:${REPO}` }
  if (existsSync(join(root, '.git'))) return { how: 'a clone of the repository', upgrade: `git -C ${root} pull && npm --prefix ${root} install --omit=dev` }
  return { how: 'a copy of the files', upgrade: `see https://github.com/${REPO}#install` }
}

export function version(): string {
  const { how, upgrade } = origin()
  return `report-kit ${VERSION}, ${how}\n  ${ROOT}\n  to upgrade: ${upgrade}`
}

/** Gets what is missing, and says what is there. Safe to run again. */
export async function setup(): Promise<number> {
  const { launch } = await import('./render.ts')
  const browser = await launch().catch(() => undefined)
  if (browser) {
    console.log(`✓ browser: ${browser.browserType().name()} ${browser.version()}`)
    await browser.close()
  } else {
    console.log('There is no browser to draw with. Getting a small Chromium, about 100 MB, once per machine…')
    const cli = join(dirname(createRequire(import.meta.url).resolve('playwright-core/package.json')), 'cli.js')
    const r = spawnSync(process.execPath, [cli, 'install', 'chromium-headless-shell'], { stdio: 'inherit' })
    if (r.status) return 1
    await (await launch()).close()
  }
  console.log(`✓ ${version()}`)
  return 0
}
