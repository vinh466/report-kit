import { parseArgs } from 'node:util'

const HELP = `report-kit: reports as code, for people to look at and agents to read

  report-kit render <board.ts…> [--force]   draw each board: .excalidraw and .png next to it
  report-kit read <board.excalidraw…>       a board as text, with what a person changed by hand
  report-kit guide [topic]                  how to write a board; topics: blocks, recipes, loop, style, or a block such as timeline
  report-kit setup                          get a browser if there is none, and check that all is there
  report-kit version                        this version, where it is, and how to upgrade it`

const MISSING = `✗ report-kit is here, but the two packages it needs are not. Run once:
  npm --prefix ${new URL('..', import.meta.url).pathname.replace(/\/$/, '')} install --omit=dev`

export async function main(args: string[]): Promise<number> {
  try {
    return await run(args)
  } catch (e) {
    const err = e as NodeJS.ErrnoException
    if (err.code === 'ERR_MODULE_NOT_FOUND' && /'(zod|playwright-core)/.test(err.message)) console.error(MISSING)
    else console.error(`✗ ${err.message}`)
    return 1
  }
}

async function run(args: string[]): Promise<number> {
  const { positionals, values } = parseArgs({ args, allowPositionals: true, options: { force: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } })
  const [command, ...rest] = positionals
  if (values.version || command === 'version') return console.log((await import('./install.ts')).version()), 0
  if (values.help || !command) return console.log(HELP), 0
  switch (command) {
    case 'setup':
      return (await import('./install.ts')).setup()
    case 'guide':
      return console.log((await import('./guide.ts')).guide(rest[0])), 0
    case 'read': {
      if (!rest.length) break
      const { read, toMarkdown } = await import('./read.ts')
      for (const f of rest) console.log(toMarkdown(await read(f)))
      return 0
    }
    case 'render':
      if (!rest.length) break
      return render(rest, values.force ?? false)
  }
  console.error(HELP)
  return 2
}

async function render(files: string[], force: boolean): Promise<number> {
  const { Problems, Renderer } = await import('./render.ts')
  const renderer = new Renderer()
  let failed = 0
  try {
    for (const f of files) {
      try {
        const r = await renderer.render(f, { force })
        console.log(`✓ ${r.excalidraw}\n  ${r.png}\n  ${r.words} words, ${r.sections} sections, ${r.decisions} to settle. Look at the picture before you hand it over`)
        if (r.parts.length) console.log(`  The picture is long. To read its text, look at the parts:\n${r.parts.map((p) => `    ${p}`).join('\n')}`)
        if (r.hints.length) console.log(`  Drawn, but think about:\n${r.hints.map((h) => `  ~ ${h}`).join('\n')}`)
      } catch (e) {
        if (!(e instanceof Problems)) throw e
        failed++
        console.error(`✗ ${f}\n${e.list.map((p) => `  - ${p}`).join('\n')}`)
      }
    }
  } finally {
    await renderer.close()
  }
  return failed ? 1 : 0
}
