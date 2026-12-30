// The end of a board: what is asked, how it is answered, what follows, and the hints that lead there.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bad, bars, board, cards, code, flow, good, list, quiet, table, tradeoffs, warn, type BoardInput } from '../src/index.ts'
import { hints } from '../src/hints.ts'
import { layout } from '../src/layout.ts'
import { toMarkdown } from '../src/read.ts'
import { howToReply } from '../src/reply.ts'
import { check } from '../src/spec.ts'

const measure = (t: string, size: number) => t.length * size * 0.52
const base: BoardInput = { title: 'T', lang: 'en', answers: 'Q?', verdict: good('Yes'), body: [cards('What stands today', ['One'])], basis: { ran: 'x' } }
const make = (b: Partial<BoardInput>) => {
  const r = check(board({ ...base, ...b }))
  assert.deepEqual(r.problems, [])
  return r.board!
}
const problems = (b: Partial<BoardInput>) => check(board({ ...base, ...b })).problems
const abc = { ask: 'Which?', options: [['Wood', 'Warm'] as [string, string], good('Tiles'), 'Stone'] }
const yes = { ask: 'Go on?', propose: 'Yes', otherwise: 'It waits' }

test('"ok" takes every proposal, but never one that needs its own answer', () => {
  assert.equal(howToReply(make({})), '')
  assert.equal(howToReply(make({ decisions: [yes] })), 'Reply "ok" to take every proposal. To choose otherwise, say so, for example "D1 no, because …".')
  assert.equal(howToReply(make({ decisions: [abc, yes] })), 'Reply "ok" to take every proposal. To choose otherwise, say so, for example "D1 A, the rest ok".')
  assert.equal(
    howToReply(make({ decisions: [abc, { ...yes, byName: true }, yes] })),
    'Reply "ok" to take the proposals of D1, D3. Answer D2 by name, because it is hard to undo: "D2 yes". To choose otherwise, say so, for example "D1 A, the rest ok".',
  )
  const alone = howToReply(make({ lang: 'vi', decisions: [{ ...abc, byName: true }] }))
  assert.ok(!alone.includes('"ok"'), alone)
  assert.match(alone, /"D1 B"/)
})

test('a decision has one proposal, and next waits only for what is asked', () => {
  assert.deepEqual(
    problems({
      decisions: [
        { ask: 'None?', options: ['a', 'b'] },
        { ask: 'Two?', options: [good('a'), good('b')] },
        { ask: 'Both?', options: [good('a'), 'b'], propose: 'a' } as any,
        { ask: 'Nothing?' } as any,
      ],
    }),
    [
      'D1, options: mark the option you propose with good(…). The reader decides faster against a proposal',
      'D2, options: has more than one option marked good; mark only the one you propose',
      'D3: has options, so leave out propose and otherwise: mark the option you propose with good(…) and say in its text what it brings',
      'D4, propose: is missing',
      'D4, otherwise: is missing',
    ],
  )
  assert.deepEqual(problems({ decisions: [yes], next: [{ do: 'Ship', after: 'D1 D3' }] }), ['next 1 «Ship», after: there is no D3; the board has 1 decisions'])
  assert.match(problems({ decisions: [yes], next: [{ do: 'Ship', after: 'when ready' }] })[0]!, /name the decisions it waits for/)
})

for (const format of ['board', 'page', 'slides'] as const)
  test(`six questions and what follows fit: ${format}`, () => {
    const few = format === 'slides' ? 2 : 6
    const decisions = Array.from({ length: few }, (_, i) => (i % 2 ? { ...yes, byName: true } : { ask: 'Which one do we take for the pilot?', options: [good('Tiles', 'Same as the towers'), ['Wood', 'Warmer'], 'Stone', 'None'] as any }))
    const b = make({ format, decisions, next: ['Fix the tests', ...decisions.map((_, i) => ({ do: `Step ${i}`, after: `D${i + 1}` })), { do: 'Log in once', who: 'you' as const }] })
    for (const style of ['clean', 'sketch', 'ink'] as const) {
      const { els, problems, cuts } = layout({ ...b, style }, measure, {})
      assert.deepEqual(problems, [])
      const keys = els.map((e) => e.customData.reportKit.k)
      assert.equal(new Set(keys).size, keys.length)
      for (const c of cuts) assert.ok(els.every((e) => e.type === 'frame' || e.y >= c || e.y + e.height <= c), 'a cut goes through nothing')
    }
  })

test('a board reads back with its options, the way to answer, and what follows', () => {
  const md = toMarkdown({ board: make({ decisions: [{ ...abc, byName: true }], next: ['Fix the tests', { do: 'Build it', after: 'D1' }, { do: 'Log in', who: 'you' }] }), byHand: [] })
  for (const line of [
    '- D1. Which? Options: A) Wood: Warm; B) Tiles; C) Stone. Proposed: B (needs its own answer; a general "ok" does not cover it)',
    '- the agent, now: Fix the tests', '- the agent, after D1 is answered: Build it', '- the reader, now: Log in',
  ]) assert.ok(md.split('\n').includes(line), `${line}\n---\n${md}`)
})

test('what models write by themselves is taken', () => {
  assert.deepEqual(flow('F', [['a', 'b'], 'c']).items, [{ tone: 'plain', head: 'a', body: 'b' }, { tone: 'plain', head: 'c' }])
  assert.deepEqual(bars('B', [['a', 3], ['b', 4, 'why']]).rows, [{ name: 'a', value: 3 }, { name: 'b', value: 4, note: 'why' }])
  const b = make({ body: [list('L', ['a', warn('b')]), list('N', [bad('a'), 'b'], { numbered: true })] })
  assert.deepEqual(layout(b, measure, {}).problems, [])
  assert.match(toMarkdown({ board: b, byHand: [] }), /- a\n- \[warn\] b/)
  assert.deepEqual(problems({ body: [list('L', [warn('a', 'b')])] }), ['block 1 «L», item 1 «a»: takes one text here, not a title and a body'])
  assert.deepEqual(problems({ body: [list('L', ['x'.repeat(300)])] }), ['block 1 «L», item 1: has 300 characters, the limit is 260'])
  assert.match(problems({ body: [bars('B', [{ name: 'a', value: 1, of: 3 } as any])] })[0]!, /does not know "of"; it is said once for the whole block/)
})

test('marks point at lines that are there', () => {
  assert.deepEqual(problems({ body: [code('C', 'a\nb\n', { marks: [{ line: 3, note: 'x' }, { line: 1, note: 'y' }, { line: 1, note: 'z' }] })] }), [
    'block 1 «C», mark 1: points at line 3, the code has 2',
    'block 1 «C», mark 3: line 1 has a mark already; put both remarks in one',
  ])
  const b = make({ body: [code('C', 'a\nb\nc', { marks: [{ line: 1, note: 'x' }, { line: 2, note: 'y' }] })] })
  assert.deepEqual(layout(b, measure, {}).problems, [])
})

test('hints name the place and the better block, and are silent on a good board', () => {
  const next = [{ do: 'Go', after: 'D1' }]
  const said = (b: Partial<BoardInput>) => hints(make(b)).join('\n')
  assert.equal(said({ decisions: [yes], next }), '')
  assert.match(said({ decisions: [yes] }), /Add `next`/)
  assert.match(said({ decisions: [yes, abc], next }), /nothing in `next` waits for D2 «Which\?»/)
  assert.match(said({ body: [table('You choose: A1 B1 is enough', ['Question', 'Way 1 (proposed)', 'Way 2'], [['a', 'b', 'c']])] }), /no `decisions` are given/)
  assert.match(said({ body: [table('Mail costs the most time', ['', 'Time'], [['a', '3 min'], ['b', '12 min'], ['c', '7 min']])] }), /«Time» holds amounts of one kind.*`bars`/)
  for (const cells of [['3 min', '2 days', '1 min'], ['2026-12-01', '2026-12-02', '2026-12-03'], ['2 of 3', '1 of 3', '3 of 3'], ['14:00', '15:00', '16:00']])
    assert.equal(said({ body: [table('Mail costs the most time', ['', 'Time'], cells.map((c) => ['a', c]))] }), '', cells[0])
  assert.match(said({ body: [cards('What an order goes through', [['Order', 'phone → API → kitchen']])] }), /a drawing written as text/)
  assert.match(said({ body: [cards('Performance', ['a'])] }), /names a topic/)
  assert.match(said({ body: [cards('All of it works now', ['a', 'b', 'c', 'd'].map((t) => good(t)))] }), /the colour says nothing/)
  assert.equal(said({ body: [cards('Left for a later day', ['a', 'b', 'c', 'd'].map((t) => quiet(t)))] }), '')
})

test('tradeoffs without a price are refused', () =>
  assert.deepEqual(problems({ body: [tradeoffs('Two ways to go', [{ what: good('a'), gets: ['x'], pays: [] }, { what: 'b', gets: ['x'], pays: ['y'] }])] }), ['block 1 «Two ways to go», item 1 «a», pays: is empty']))
