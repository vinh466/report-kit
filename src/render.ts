// Board file in, `.excalidraw` and `.png` next to it out.
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createRequire, registerHooks, stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, type Browser } from 'playwright-core'
import { hints } from './hints.ts'
import type { Job, Result } from './page.ts'
import { read } from './read.ts'
import { check, sectionNumbers, words, type Board } from './spec.ts'
import { VERSION } from './version.ts'

const HOST = 'http://report-kit.local'
const VENDOR = join(import.meta.dirname, '../vendor')
const ZOD = dirname(createRequire(import.meta.url).resolve('zod/package.json'))
const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }

// A board file can live in any folder, with nothing installed there.
registerHooks({
  resolve: (name, context, next) => (name === 'report-kit' ? { url: new URL('./index.ts', import.meta.url).href, shortCircuit: true } : next(name, context)),
})

/** Something the author of the board can fix. */
export class Problems extends Error {
  list: string[]
  constructor(list: string[]) {
    super(list.join('\n'))
    this.list = list
  }
}

function now(): string {
  const d = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(d.getHours())}:${two(d.getMinutes())} ${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`
}

export async function load(file: string): Promise<Job> {
  const path = resolve(file)
  if (!existsSync(path)) throw new Problems([`there is no file ${path}`])
  let input: unknown
  try {
    input = (await import(pathToFileURL(path).href)).default
  } catch (e) {
    const err = e as Error
    const at = err.stack?.split('\n').find((l) => l.includes(path))?.match(/:(\d+)(?::\d+)?\)?$/)?.[1]
    throw new Problems([`the file does not run${at ? `, line ${at}` : ''}: ${err.message.split('\n')[0]}`])
  }
  const { board, problems } = check(input)
  if (!board) throw new Problems(problems)

  const images: Record<string, string> = {}
  const missing: string[] = []
  for (const b of board.body.flatMap((b) => (b.kind === 'columns' ? b.columns.flat() : [b])))
    if (b.kind === 'shots')
      for (const { file } of b.items) {
        const p = resolve(dirname(path), file)
        const mime = MIME[extname(p).toLowerCase()]
        if (!mime) missing.push(`${file}: pictures are png, jpg, webp or gif`)
        else if (!existsSync(p)) missing.push(`there is no picture ${p}`)
        else images[file] ??= `data:${mime};base64,${(await readFile(p)).toString('base64')}`
      }
  if (missing.length) throw new Problems(missing)

  return { board: { ...board, taken: now(), kit: VERSION }, images }
}

/** A hand-made change on the canvas is worth more than a redraw. */
async function guard(out: string): Promise<void> {
  if (!existsSync(out)) return
  const old = await read(out).catch(() => undefined)
  if (!old) throw new Problems([`${out} exists and report-kit did not make it. Give the board another file name`])
  if (old.byHand.length)
    throw new Problems([
      `${out} was changed by hand after it was drawn. Run \`report-kit read\` on it, take the changes into the board, then render with --force`,
      ...old.byHand,
    ])
}

export type Rendered = { excalidraw: string; png: string; words: number; sections: number; decisions: number; hints: string[]; parts: string[] }

export class Renderer {
  #browser: Promise<Browser> | undefined

  async render(file: string, o: { force?: boolean } = {}): Promise<Rendered> {
    const job = await load(file)
    const stem = join(dirname(resolve(file)), basename(file).replace(/(\.board)?\.[cm]?[jt]s$/, ''))
    const out = { excalidraw: `${stem}.excalidraw`, png: `${stem}.png` }
    if (!o.force) await guard(out.excalidraw)
    const r = await this.#draw(job)
    if (!('png' in r)) throw new Problems(r.problems)
    await writeFile(out.excalidraw, r.excalidraw)
    await writeFile(out.png, Buffer.from(r.png, 'base64'))
    // For the one who checks the board, not for the reader: so not next to it.
    const parts: string[] = []
    if (r.parts.length) {
      const dir = await mkdtemp(join(tmpdir(), 'report-kit-'))
      for (const [i, p] of r.parts.entries()) {
        parts.push(join(dir, `${basename(stem)}-${i + 1}.png`))
        await writeFile(parts[i]!, Buffer.from(p, 'base64'))
      }
    }
    return { ...out, ...count(job.board), hints: hints(job.board), parts }
  }

  async #draw(job: Job): Promise<Result> {
    this.#browser ??= launch()
    const context = await (await this.#browser).newContext()
    try {
      const page = await context.newPage()
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      // Nothing leaves the machine: the page gets the kit's own files and no network.
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url())
        const file = url.origin === HOST ? await serve(decodeURIComponent(url.pathname)) : undefined
        return file ? route.fulfill(file) : route.abort()
      })
      await page.goto(`${HOST}/`)
      await page.waitForFunction('window.draw', undefined, { timeout: 30_000 }).catch(() => {
        throw new Error(`the page did not start: ${errors.join('; ')}`)
      })
      return await page.evaluate((job) => (window as any).draw(job) as Promise<Result>, job)
    } finally {
      await context.close()
    }
  }

  async close(): Promise<void> {
    await (await this.#browser)?.close()
  }
}

const count = (b: Board) => ({ words: words(b), sections: sectionNumbers(b).size, decisions: b.decisions.length })

const PAGE = `<!doctype html><link rel="stylesheet" href="/fonts/fonts.css">
<script>window.EXCALIDRAW_ASSET_PATH = '/'</script>
<script type="importmap">{"imports":{"@excalidraw/excalidraw":"/excalidraw.js","zod":"/zod/index.js"}}</script>
<script type="module" src="/src/page.ts"></script>`

/** The browser runs the same TypeScript as Node does, with the types taken out on the way. */
async function serve(path: string): Promise<{ contentType: string; body: string | Buffer } | undefined> {
  if (path === '/') return { contentType: 'text/html', body: PAGE }
  if (path.includes('..')) return
  const js = 'text/javascript'
  if (path.startsWith('/src/')) return { contentType: js, body: stripTypeScriptTypes(await readFile(join(import.meta.dirname, path.slice(5)), 'utf8')) }
  if (path.startsWith('/zod/')) return { contentType: js, body: await readFile(join(ZOD, path.slice(5))) }
  if (path === '/excalidraw.js') return { contentType: js, body: await readFile(join(VENDOR, path)) }
  if (path.startsWith('/fonts/')) return { contentType: path.endsWith('.css') ? 'text/css' : 'font/woff2', body: await readFile(join(VENDOR, path)) }
  return
}

/** The small Chromium that `report-kit setup` gets, or a browser that is already there. */
export async function launch(): Promise<Browser> {
  for (const channel of [undefined, 'chrome', 'msedge', 'chromium']) {
    try {
      // A full Chrome without a screen looks for a GPU for eight seconds before the first canvas is drawn.
      return await chromium.launch({ args: ['--disable-accelerated-2d-canvas'], ...(channel ? { channel } : {}) })
    } catch {}
  }
  throw new Error('there is no browser to draw with. Run once: report-kit setup')
}
