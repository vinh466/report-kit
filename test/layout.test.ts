import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bad, bars, board, branch, cards, code, columns, diagram, flow, good, info, list, numbers, plain, quadrant, quiet, screens, sequence, shots, styles, table, timeline, tree, trend, ui, warn } from '../src/index.ts'
import { SLIDE, layout } from '../src/layout.ts'
import { align } from '../src/blocks/diagram.ts'
import { ticks } from '../src/blocks/trend.ts'
import { Scene } from '../src/scene.ts'
import { FORMATS, check } from '../src/spec.ts'

const measure = (t: string, size: number) => t.length * size * 0.52
const long = 'một câu tiếng Việt đủ dài để phải xuống dòng trong mọi khung hẹp của bảng này'

const everything = board({
  title: 'Everything', sub: long, answers: 'Does it all fit?', verdict: good('Yes', long),
  body: [
    cards('Cards', [plain('a'), good('b', long), warn('c', '- x\n- y'), bad('d', long), info('e'), quiet('f', long), 'g']),
    flow('Flow', ['one', good('two', long), 'three'], { note: long }),
    table('Table', ['', 'Head', 'A longer head', 'x'], [['1', long, good(long + long), 'y'], ['2', '/a/path/without/any/space/that/is/longer/than/its/column/could/ever/be.txt', 'z', warn('w')]]),
    columns([[list('List', [long, long, long]), code('Code', 'pnpm install\npnpm test')], [flow('Narrow', ['a', 'b', 'c', 'd', 'e']), diagram('Small', { rows: [{ a: 'A', b: 'B' }], links: [['a', 'b', 'both ways']] })]], { wide: 'left' }),
    shots('Shots', [{ file: 'a.png', caption: 'Tall', text: long, pins: [{ x: 0, y: 0, text: long }, { x: 100, y: 100, text: 'corner' }] }, ['b.png', 'Wide']]),
    diagram('Diagram', {
      rows: [{ a: 'A', b: good('B', long), c: 'C' }, { d: 'D', e: info('E', long) }],
      links: [['a', 'b', 'calls'], ['a', 'd', 'writes'], ['b', 'd'], ['b', 'e', 'asks'], ['e', 'c', 'tells']],
    }),
    list('Two columns', [long, long, long, long, long]),
  ],
  decisions: [{ ask: long, propose: long, otherwise: long }],
  basis: { ran: long, read: long, guessed: long },
  sources: [['Node', 'https://nodejs.org']],
})
const more = board({
  title: 'The rest', answers: 'Does it all fit?', verdict: info('Yes'),
  body: [
    numbers('Numbers', [{ value: '1,234,567 km/h', label: long, change: good(long.slice(0, 70)) }, { value: '7', label: 'x' }, { value: '0', label: 'y', change: 'same' }]),
    columns([
      [bars('Bars', [{ name: long, value: 0, note: long }, { name: 'b', value: 12.5, was: 100, tone: 'bad' }, { name: 'c', value: 100 }], { unit: 'triệu đồng', limit: { value: 90, name: 'Ngân sách' } }), bars('Share', [{ name: 'a', value: 3 }], { of: 10 })],
      [trend('Trend', { x: Array.from({ length: 40 }, (_, i) => `tuần ${i + 1}`), series: [{ name: 'Một', values: Array.from({ length: 40 }, (_, i) => (i % 9 === 4 ? null : i * 1.5)) }, { name: 'Hai', values: Array.from({ length: 40 }, (_, i) => 58 - i / 40) }] }, { unit: '%', limit: { value: 50, name: 'Mục tiêu' } })],
    ]),
    timeline('Timeline', { scale: Array.from({ length: 24 }, (_, i) => `${i} giờ`), lanes: [{ name: long.slice(0, 60), spans: [{ from: '0 giờ', to: '5 giờ', what: good(long.slice(0, 80)) }, { from: '6 giờ', what: 'a' }] }, { name: '', spans: [{ from: '3 giờ', to: '20 giờ', what: 'b' }] }] }, { now: '7 giờ' }),
    sequence('Sequence', { who: { a: 'A', b: good('B', 'with a text'), c: 'C', d: 'D', e: 'E' }, steps: [['a', 'e', long], ['e', 'a', bad(long)], { at: 'a', note: long }, { at: 'e', note: warn(long) }, ['b', 'c', long]] }),
    tree('Tree', branch(info('Root', long), [branch('One', [long.slice(0, 60), branch('Deeper', ['x', good('y', long)])]), 'Two'])),
    quadrant('Quadrant', { x: [long.slice(0, 50), 'high'], y: ['low', long.slice(0, 50)], corners: { topLeft: 'Do it now', topRight: 'Think', bottomRight: long.slice(0, 40) }, items: [{ what: long.slice(0, 60), x: 1, y: 5 }, { what: 'b', x: 1, y: 5 }, { what: bad('c', 'text'), x: 5, y: 1 }, { what: 'd', x: 3, y: 3 }] }),
    screens('Screens', [
      { name: long, on: 'phone', parts: [ui.heading('Head', long), long, ui.tabs(['One', 'Two', 'Three words here'], 'Two'), ui.pin(ui.field('Label', long.slice(0, 50)), long), ui.row(ui.button('Yes'), ui.button('Rather not', 'bad'), ui.field('x')), ui.item(good('Item', long)), ui.picture('Map')] },
      { name: 'Short', on: 'computer', parts: [ui.heading('H'), ui.split([ui.pin('text', 'why'), 'b'], [ui.item('c'), ui.row('a', ui.pin('b', 'dropped in rows') as any)]), ui.button('End')] },
    ]),
  ],
  basis: { ran: 'x' },
})
delete (more.body.at(-1) as any).items[1].parts[1].main[1].parts[1].pin
const sizes = { 'a.png': { width: 360, height: 720 }, 'b.png': { width: 2560, height: 1600 } }

for (const [name, b] of Object.entries({ everything, more }))
  for (const style of ['clean', 'sketch', 'ink'] as const)
    test(`every block fits, nothing runs into anything: ${name}, ${style}`, () => {
      const { board: ok, problems } = check({ ...b, style })
      assert.deepEqual(problems, [])
      const { els, problems: found } = layout(ok!, measure, sizes)
      assert.deepEqual(found, [])
      const wide = els.filter((e) => {
        const xs = e.points ? e.points.map((p: number[]) => e.x + p[0]!) : [e.x, e.x + e.width]
        return Math.min(...xs) < -0.5 || Math.max(...xs) > FORMATS.board.width + 0.5
      })
      assert.deepEqual(wide.map((e) => e.customData.reportKit.k), [])
      const keys = els.map((e) => e.customData.reportKit.k)
      assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'every element has its own name')
      assert.ok(els.every((e) => e.roughness === styles[style].rough || e.type === 'ellipse'))
    })

test('slides hold what is on them, and say when it is too much', () => {
  const b = (n: number) => board({ title: 'S', answers: 'Fits?', verdict: good('Yes'), format: 'slides', body: [cards('One', Array(n).fill(good('Head', long + long + long))), list('', ['stays on slide one']), flow('Two', ['a', 'b'])], decisions: [{ ask: 'a', propose: 'b', otherwise: 'c' }], basis: { ran: 'x' } })
  const { els, problems } = layout(b(2), measure, {})
  assert.deepEqual(problems, [])
  const frames = els.filter((e) => e.type === 'frame')
  assert.deepEqual(frames.map((f) => f.name), ['S', '1. One', '2. Two', 'Cần bạn chốt'])
  for (const e of els.filter((e) => e.type !== 'frame')) {
    const f = frames.find((f) => f.id === e.frameId)!
    assert.ok(e.x >= f.x && e.y >= f.y && e.x + e.width <= f.x + f.width && e.y + e.height <= f.y + SLIDE.height, e.customData.reportKit.k)
  }
  assert.match(layout(b(8), measure, {}).problems[0]!, /^the slide «1\. One» is \d+ px high, there is room for 600/)
})

test('bars without room say so instead of shrinking to nothing', () => {
  const b = board({ title: 'T', answers: 'Q?', verdict: good('A'), body: [columns([[bars('Bars', [{ name: long, value: 1, note: long }, { name: 'b', value: 2 }], { unit: 'triệu đồng' })], [cards('C', ['x'])], [cards('D', ['x'])]])], basis: { ran: 'x' } })
  assert.match(layout(b, measure, {}).problems[0]!, /there is no room left for the bars/)
})

test('rows of a diagram move so that arrows run straight', () => {
  const at = align({ rows: [[{ id: 'a' }], [{ id: 'b' }, { id: 'c' }]], links: [{ from: 'a', to: 'c' }] }, 100, 50, 1000)
  assert.ok(Math.abs(at[0]! - (at[1]! + 150)) < 1)
  assert.ok(at.every((x) => x >= 0 && x <= 900))
})

test('axes have round steps that cover the values', () => {
  assert.deepEqual(ticks(0, 6.2), [0, 2, 4, 6, 8])
  assert.deepEqual(ticks(0, 100), [0, 25, 50, 75, 100])
  assert.deepEqual(ticks(0, 0.7), [0, 0.2, 0.4, 0.6, 0.8])
  assert.ok(ticks(-3, 12).at(0)! <= -3)
})

test('arrows are held by the boxes at both ends', () => {
  const { els } = layout(everything, measure, sizes)
  const arrows = [...els, ...layout(more, measure, sizes).els].filter((e) => e.type === 'arrow' && !e.customData.reportKit.k.includes('.step '))
  assert.ok(arrows.length > 10)
  for (const a of arrows)
    for (const end of [a.startBinding, a.endBinding])
      assert.ok(end.elementId)
})

test('what cannot fit is said, not drawn over', () => {
  const b = board({
    ...(everything as any), sources: [],
    body: [columns([[code('Code', 'x'.repeat(200))], [table('T', ['a', 'b', 'c', 'd', 'e'], [['x'.repeat(40), 'x'.repeat(40), 'x'.repeat(40), 'x'.repeat(40), 'x'.repeat(40)]])], [cards('C', ['c'])]])],
  })
  const { problems } = layout(b, measure, {})
  assert.equal(problems.length, 2)
  assert.match(problems[0]!, /^section 1: line 1 has 200 characters, \d+ fit here$/)
  assert.match(problems[1]!, /^section 2: the table does not fit/)
})

test('wrapping keeps every word and stays inside the width', () => {
  const s = new Scene(measure)
  const lines = s.wrap(`${long}\nhai`, 16, 200)
  assert.equal(lines.join(' '), `${long} hai`)
  assert.ok(lines.every((l) => s.width(l, 16) <= 200))
  assert.equal(s.wrap('x'.repeat(100), 16, 200).join(''), 'x'.repeat(100))
})
