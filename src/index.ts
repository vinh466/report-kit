// What a board file imports: `import { board, table, good } from 'report-kit'`.
// These functions only gather what the author wrote. Checking happens once, for the whole board, in spec.ts.
import { each, given, toPoint, type Point, type Text, type Tone } from './parts.ts'
import type { Block, Board, Columns, Format, Leaf } from './spec.ts'
import { brand, styles, type Style, type StyleName } from './style.ts'

export { bars } from './blocks/bars.ts'
export { cards } from './blocks/cards.ts'
export { code } from './blocks/code.ts'
export { diagram } from './blocks/diagram.ts'
export { flow } from './blocks/flow.ts'
export { list } from './blocks/list.ts'
export { numbers } from './blocks/numbers.ts'
export { quadrant } from './blocks/quadrant.ts'
export { screens, ui } from './blocks/screens.ts'
export { sequence } from './blocks/sequence.ts'
export { shots } from './blocks/shots.ts'
export { table } from './blocks/table.ts'
export { timeline } from './blocks/timeline.ts'
export { tradeoffs } from './blocks/tradeoffs.ts'
export { branch, tree } from './blocks/tree.ts'
export { trend } from './blocks/trend.ts'
export { brand, styles }
export type { Block, Leaf, Point, Style, Text, Tone }

const tone =
  (t: Tone) =>
  (head: string, body?: string): Point =>
    body === undefined ? { tone: t, head } : { tone: t, head, body }

/** No judgement. A bare string means the same. */
export const plain = tone('plain')
/** Done, works, the recommended choice. */
export const good = tone('good')
/** Needs attention, or waits for someone. */
export const warn = tone('warn')
/** Broken, blocked or risky. */
export const bad = tone('bad')
/** In progress, or the thing this board is about. */
export const info = tone('info')
/** Out of scope, later, does not matter now. */
export const quiet = tone('quiet')

/** Two or three stacks of blocks next to each other. `wide` gives one side twice the room. */
export const columns = (cols: Leaf[][], o: { wide?: 'left' | 'right' } = {}): Columns => ({ kind: 'columns', ...o, columns: cols })

export type BoardInput = {
  title: string
  sub?: string
  lang?: 'vi' | 'en'
  /** `board` is one wide canvas, `page` one narrow column, `slides` one frame per section. */
  format?: Format
  /** `clean`, `sketch` for ideas that are still open, `ink` for a printer, or your own from `brand()`. */
  style?: StyleName | Style
  /** The one question the reader has. Ends with "?". */
  answers: string
  /** The answer, first. */
  verdict: Point
  body: Block[]
  /**
   * What the reader must settle. Shown as D1, D2…, the one that blocks most first.
   * Yes or no: `propose` and `otherwise`. Several ways: `options`, shown as A, B, C, the one you propose marked `good`.
   * `byName` is for what is hard to undo: a general "ok" does not cover it.
   */
  decisions?: ({ ask: string; byName?: boolean } & ({ propose: string; otherwise: string } | { options: Text[] }))[]
  /** What happens when the reader is done. A text is done now, without waiting. `after: 'D1 D2'` waits for answers. `who: 'you'` is for the reader to do. */
  next?: (string | { do: string; after?: string; who?: 'me' | 'you' })[]
  /** How sure this is: what was run, what was only read, what is a guess. */
  basis: { ran?: string; read?: string; guessed?: string }
  sources?: [name: string, url: string][]
}

export const board = (b: BoardInput): Board =>
  given({
    ...b,
    lang: b.lang ?? 'vi',
    format: b.format ?? 'board',
    style: b.style ?? 'clean',
    verdict: toPoint(b.verdict),
    decisions: each(b.decisions ?? [], (d) => ('options' in d ? { ...d, options: each(d.options, toPoint) } : d)),
    next: each(b.next ?? [], (n) => (typeof n === 'string' ? { do: n } : n)),
    sources: each(b.sources ?? [], ([name, url]) => ({ name, url })),
  })
