// The whole way round, with the real Excalidraw in a real browser.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { read, toMarkdown } from '../src/read.ts'
import { Problems, Renderer } from '../src/render.ts'

const source = (title: string) => `
import { board, cards, code, diagram, good, table } from 'report-kit'
export default board({
  title: '${title}', answers: 'Đọc lại được không?', verdict: good('Được', 'Cả chữ Việt'),
  body: [
    table('Bảng', ['Phần', 'Nay'], [['Kiểm', good('Xong')], ['Vẽ | đo', 'Chưa']]),
    diagram('Sơ đồ', { rows: [{ a: 'A', b: 'B' }], links: [['a', 'b', 'gọi']] }),
    code('Lệnh', 'npm test'),
    cards('Thẻ', ['Một']),
  ],
  decisions: [{ ask: 'Làm tiếp?', propose: 'Có', otherwise: 'Dừng' }],
  basis: { ran: 'Bài kiểm này' },
})`

let dir: string
let file: string
const out = () => join(dir, 'b.excalidraw')
const renderer = new Renderer()
const change = async (f: (els: any[]) => void) => {
  const doc = JSON.parse(await readFile(out(), 'utf8'))
  f(doc.elements)
  await writeFile(out(), JSON.stringify(doc))
}
const named = (els: any[], k: string) => els.find((e) => e.customData?.reportKit?.k === k)

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'report-kit-'))
  file = join(dir, 'b.ts')
  await writeFile(file, source('Bảng thử'))
})
after(async () => {
  await renderer.close()
  await rm(dir, { recursive: true })
})

test('a board outside the repo is drawn and read back', async () => {
  const r = await renderer.render(file)
  assert.equal(r.excalidraw, out())
  assert.ok((await stat(r.png)).size > 10_000)
  const snap = await read(out())
  assert.deepEqual(snap.byHand, [])
  const md = toMarkdown(snap)
  for (const line of ['# Bảng thử', '**Đọc lại được không?** [good] Được: Cả chữ Việt', '| Kiểm | [good] Xong |', '| Vẽ \\| đo | Chưa |', '- a → b: gọi', '- D1. Làm tiếp? Proposed: Có Otherwise: Dừng', '- ran: Bài kiểm này'])
    assert.ok(md.split('\n').includes(line), `${line}\n---\n${md}`)
})

test('an untouched snapshot is drawn over', async () => {
  await renderer.render(file)
  assert.deepEqual((await read(out())).byHand, [])
})

test('what a person changed is read, and is not drawn over', async () => {
  await change((els) => {
    const ask = named(els, 'decisions.row 1.2')
    els.push({ ...ask, id: 'mine', customData: undefined, text: 'Khoan, hỏi lại đã', originalText: 'Khoan, hỏi lại đã', y: ask.y + 26 })
    els.push({ ...ask, id: 'gone', customData: undefined, text: 'x', originalText: 'x', isDeleted: true })
    Object.assign(named(els, 'section 1.row 2.2'), { text: 'Xong\nrồi', originalText: 'Xong rồi' })
    els.splice(els.indexOf(named(els, 'section 4.card 1.head')), 1)
  })
  const { byHand } = await read(out())
  assert.deepEqual(byHand, [
    'added: "Khoan, hỏi lại đã" (next to decisions.row 1.2: "Làm tiếp?")',
    'changed: section 1.row 2.2 now says "Xong rồi"',
    'deleted: section 4.card 1.head',
  ])
  await assert.rejects(renderer.render(file), (e) => e instanceof Problems && /changed by hand/.test(e.message) && /Khoan/.test(e.message))
  await renderer.render(file, { force: true })
  assert.deepEqual((await read(out())).byHand, [])
})

test('a file that is not ours is left alone', async () => {
  await writeFile(out(), JSON.stringify({ type: 'excalidraw', elements: [] }))
  await assert.rejects(renderer.render(file), /report-kit did not make it/)
})

test('a board that does not run says where', async () => {
  const broken = join(dir, 'broken.ts')
  await writeFile(broken, `import { board } from 'report-kit'\n\nconst x = nothing\nexport default board({} as any)\n`)
  await assert.rejects(renderer.render(broken), (e) => e instanceof Problems && /line 3: nothing is not defined/.test(e.message))
})
