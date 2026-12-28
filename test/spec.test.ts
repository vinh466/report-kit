import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bars, board, brand, cards, columns, diagram, good, quadrant, screens, sequence, shots, styles, table, timeline, tree, trend, ui, type BoardInput } from '../src/index.ts'
import { FORMATS, check } from '../src/spec.ts'
import { contrast } from '../src/style.ts'

const base: BoardInput = {
  title: 'A board',
  answers: 'Is it fine?',
  verdict: good('It is'),
  body: [cards('State', ['One', good('Two', 'With more')])],
  basis: { ran: 'The tests' },
}
const problems = (b: Partial<BoardInput>) => check(board({ ...base, ...b })).problems

test('a small board passes', () => assert.deepEqual(problems({}), []))

test('every problem is told at once, in the words of the author', () => {
  const found = problems({
    answers: 'It is fine',
    basis: {},
    body: [
      table('Plan', ['Step', 'Why'], [['a', 'b'], ['only one']]),
      columns([[cards('Left', ['x'])], [cards('Right', [good('y', 'z'.repeat(500))])]]),
    ],
    decisions: [{ ask: 'Go?', propose: 'Yes' } as any],
  })
  assert.deepEqual(found, [
    'answers: write the question this board answers, ending with "?"',
    'block 1 «Plan», row 2: has 1 cells, the table has 2 columns',
    'block 2, column 2, block 1 «Right», item 1 «y», body: has 500 characters, the limit is 420',
    'D1, otherwise: is missing',
    'basis: say what this rests on: ran, read or guessed',
  ])
})

test('a cell is one text', () =>
  assert.deepEqual(problems({ body: [table('T', ['a', 'b'], [['1', good('2', 'more')]])] }), [
    'block 1 «T», row 1, column 2: a cell takes one text, not a title and a body',
  ]))

test('an arrow may not jump over boxes', () => {
  const rows: Record<string, string>[] = [{ a: 'A', b: 'B', c: 'C' }, { d: 'D' }, { e: 'E' }]
  assert.deepEqual(problems({ body: [diagram('D', { rows, links: [['a', 'b'], ['a', 'd'], ['e', 'd', 'back']] })] }), [])
  assert.deepEqual(problems({ body: [diagram('D', { rows, links: [['a', 'c'], ['a', 'x'], ['a', 'd'], ['d', 'a']] })] }), [
    'block 1 «D», link 1: a → c: the arrow would cross other boxes. Put them side by side, or in rows that touch',
    'block 1 «D», link 2: a → x: there is no box "x"',
    'block 1 «D», link 4: d → a: these two boxes are already linked; put both meanings in one label',
  ])
})

test('a long board is refused', () => {
  const body = [0, 1, 2, 3].map((i) => cards(`Part ${i}`, Array.from({ length: 8 }, () => good('Head', 'word '.repeat(40)))))
  assert.match(problems({ body, format: 'page' })[0]!, new RegExp(`has \\d+ words, the limit is ${FORMATS.page.words}`))
  assert.match(problems({ body })[0]!, new RegExp(`has \\d+ words, the limit is ${FORMATS.board.words}`))
})

test('what is not a board is refused, not crashed on', () => {
  assert.equal(check(undefined).problems.length, 1)
  assert.ok(check(board({ ...base, body: [shots('S', undefined as any), table('T', ['a', 'b'], [undefined as any])] })).problems.length >= 2)
})

test('mistakes in the new blocks are told by place and name', () => {
  assert.deepEqual(
    problems({
      body: [
        timeline('Plan', { scale: ['Mon', 'Tue', 'Wed'], lanes: [{ name: 'Ana', spans: [{ from: 'Mon', to: 'Tue', what: 'One' }, { from: 'Tue', what: 'Two' }, { from: 'Thu', what: 'Three' }] }] }, { now: 'Fri' }),
        sequence('Talk', { who: { a: 'A', b: 'B' }, steps: [['a', 'c', 'hello'], ['a', 'a', 'hm'], { at: 'x', note: 'who?' }] }),
        bars('Bars', [{ name: 'Cost', value: -3 }, { name: 'Share', value: 12 }], { of: 10 }),
        trend('Trend', { x: ['1', '2', '3'], series: [{ name: 'Line', values: [1, 2] }] }),
        quadrant('Where', { x: ['a', 'b'], y: ['c', 'd'], items: [{ what: 'One', x: 7, y: 1 }, { what: 'Two', x: 2.5, y: 1 }] }),
        tree('Parts', 'only one'),
        screens('Screens', [{ name: 'Home', on: 'phone', parts: [ui.tabs(['A', 'B'], 'C'), ui.split(['x'], ['y'])] }]),
      ],
    }),
    [
      'block 1 «Plan», now: "Fri" is not on the scale',
      'block 1 «Plan», lane 1 «Ana», span 2 «Two»: overlaps «One». Give one of them its own lane',
      'block 1 «Plan», lane 1 «Ana», span 3 «Three»: "Thu" is not on the scale',
      'block 2 «Talk», step 1 «hello»: "c" is not in who',
      "block 2 «Talk», step 2 «hm»: a talks to itself; write a note: { at: 'a', note: '…' }",
      'block 2 «Talk», step 3 «who?»: "x" is not in who',
      'block 3 «Bars», row 1 «Cost», value: is -3, the least is 0',
      'block 3 «Bars», row 2 «Share»: 12 is more than the whole, which is 10',
      'block 4 «Trend», series 1 «Line»: has 2 values for 3 points in time; use null where nothing was measured',
      'block 5 «Where», item 1 «One», x: is 7, the most is 5',
      'block 5 «Where», item 2 «Two», x: write a whole number, not 2.5',
      'block 6 «Parts», root: has almost no parts; use cards',
      'block 7 «Screens», item 1 «Home», part 1: the open tab "C" is not one of A, B',
      'block 7 «Screens», item 1 «Home», part 2: a phone has no room for a side part; use rows or a second screen',
    ],
  )
})

test('what does not exist is answered with what does', () => {
  assert.match(problems({ body: [{ kind: 'pie', title: 'x' } as any] })[0]!, /^block 1 «x», kind: there is no block "pie"; choose "cards", /)
  assert.match(problems({ style: 'dark' as any })[0]!, /^style: there is no style "dark"; choose "clean", "sketch", "ink"/)
  assert.match(problems({ format: 'poster' as any })[0]!, /^format: .*"board", "page", "slides"/)
})

test('a style nobody can read is refused, and a brand colour is made readable', () => {
  assert.match(problems({ style: { ...styles.clean, soft: '#dddddd' } })[0]!, /^style, soft: text #dddddd on #ffffff is hard to read/)
  for (const c of ['#ffe600', '#7048e8', '#000000', '#00ff88', '#ffffff']) {
    const s = brand(c)
    assert.deepEqual(problems({ style: s }), [], c)
    assert.ok(contrast(s.tones.info.ink, s.tones.info.fill) >= 4.5)
  }
  assert.match(problems({ style: brand('purple') })[0]!, /write a colour as #rrggbb/)
})
