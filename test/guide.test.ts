// What the guide tells a model must be true: its examples run, and its pages come from the code.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { BLOCKS, blockOf, type Kind } from '../src/blocks/index.ts'
import { blocksPage, guide } from '../src/guide.ts'
import * as kit from '../src/index.ts'
import { layout } from '../src/layout.ts'
import { check, type Board, type Leaf } from '../src/spec.ts'

const kinds = Object.keys(BLOCKS) as Kind[]
const measure = (t: string, size: number) => t.length * size * 0.52
const sizes = new Proxy({}, { get: () => ({ width: 800, height: 600 }) })
/** Runs what a model would write, with everything the kit exports at hand. */
const run = (code: string): any => new Function(...Object.keys(kit), `return (${code})`)(...Object.values(kit))
const fits = (input: unknown, width: string) => {
  const { board, problems } = check(input)
  assert.deepEqual(problems, [], width)
  assert.deepEqual(layout(board!, measure, sizes).problems, [], width)
}
const leaves = (b: Board): Leaf[] => b.body.flatMap((x) => (x.kind === 'columns' ? x.columns.flat() : [x]))

for (const kind of kinds)
  test(`the example of ${kind} runs, and reads back as text`, () => {
    const block = run(BLOCKS[kind].guide.example)
    assert.equal(block.kind, kind)
    const board = (o: object) => kit.board({ title: 'T', answers: 'Q?', verdict: kit.good('A'), body: [block], basis: { ran: 'x' }, ...o })
    fits(board({}), 'board')
    fits(board({ format: 'page' }), 'page')
    const said = blockOf(block).say(block).join('\n')
    assert.ok(said.length > 20)
    assert.ok(!/undefined|\[object/.test(said), said)
  })

test('the page about the blocks is up to date: npm run guide', () => assert.equal(guide('blocks').trimEnd(), blocksPage().trimEnd()))

test('the skill names every block, and only what exists', () => {
  const skill = guide()
  for (const k of kinds) assert.ok(skill.includes(`\`${k}\``), `${k} is not in SKILL.md`)
  const recipes = guide('recipes')
  for (const [, name] of recipes.matchAll(/^\d+\. `(\w+)`/gm)) assert.ok(kinds.includes(name as Kind) || ['decisions', 'next', 'sources'].includes(name!), `a recipe uses ${name}`)
  for (const [, file] of recipes.matchAll(/`([\w-]+\.ts)`/g)) assert.ok(readdirSync(new URL('../examples', import.meta.url)).includes(file!), `there is no example ${file}`)
  assert.throws(() => guide('pie'), /nothing on "pie"/)
})

test('the example in the skill is a good board', () => {
  const code = guide().match(/```ts\n([\s\S]*?)```/)![1]!
  fits(run(code.replace(/^import.*$/m, '').replace('export default', '').trim()), 'board')
})

test('the example boards use every block, and fit', async () => {
  const used = new Set<string>()
  for (const f of readdirSync(new URL('../examples', import.meta.url)).filter((f) => f.endsWith('.ts'))) {
    const { default: board } = await import(`../examples/${f}`)
    fits(board, f)
    for (const l of leaves(board)) used.add(l.kind)
  }
  assert.deepEqual(kinds.filter((k) => !used.has(k)), [])
})

test('the block that EXTENDING.md adds step by step works', () => {
  const root = join(import.meta.dirname, '..')
  const dir = mkdtempSync(join(tmpdir(), 'report-kit-extend-'))
  try {
    for (const p of ['src', 'bin', 'skills', 'package.json']) cpSync(join(root, p), join(dir, p), { recursive: true })
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'))
    const edit = (p: string, f: (s: string) => string) => writeFileSync(join(dir, p), f(readFileSync(join(dir, p), 'utf8')))
    writeFileSync(join(dir, 'src/blocks/quote.ts'), readFileSync(join(root, 'docs/EXTENDING.md'), 'utf8').match(/```ts\n([\s\S]*?)```/)![1]!)
    edit('src/blocks/index.ts', (s) => s.replace("import table", "import quote from './quote.ts'\nimport table").replace('code, list }', 'code, list, quote }'))
    edit('src/index.ts', (s) => s.replace("export { table }", "export { quote } from './blocks/quote.ts'\nexport { table }"))
    const script = `
      import * as kit from './src/index.ts'
      import { BLOCKS } from './src/blocks/index.ts'
      import { check } from './src/spec.ts'
      import { layout } from './src/layout.ts'
      const block = new Function('quote', 'return ' + BLOCKS.quote.guide.example)(kit.quote)
      const { board, problems } = check(kit.board({ title: 'T', answers: 'Q?', verdict: kit.good('A'), body: [block], basis: { ran: 'x' } }))
      console.log(JSON.stringify([problems, layout(board, (t, s) => t.length * s * 0.5, {}).problems, BLOCKS.quote.say(block)]))`
    const out = execFileSync(process.execPath, ['--input-type=module', '--disable-warning=ExperimentalWarning', '-e', script], { cwd: dir, encoding: 'utf8' })
    assert.deepEqual(JSON.parse(out), [[], [], ['> I have flour on my hands. I cannot unlock a phone.', '> (Cook, kitchen B)']])
  } finally {
    rmSync(dir, { recursive: true })
  }
})
