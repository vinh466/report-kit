// What a board is. The schema is the contract between the agent, the layout and `report-kit read`.
import { z } from 'zod'
import { BLOCKS, Leaf } from './blocks/index.ts'
import { point, text } from './parts.ts'
import { Style, styles, type StyleName } from './style.ts'

export type { Leaf } from './blocks/index.ts'

/**
 * How a board is read decides how much it holds.
 * Over 105 hand-made boards the median was 703 words and four out of five stayed under 900.
 */
export const FORMATS = {
  /** One wide canvas to walk around on. */
  board: { width: 1800, words: 900 },
  /** One narrow column: a laptop without zooming, a print, a chat preview. */
  page: { width: 1100, words: 450 },
  /** One frame per section, read in order. */
  slides: { width: 1160, words: 700 },
} as const
export type Format = keyof typeof FORMATS
export const LIMITS = { sections: 12, decisions: 6, next: 8 } as const

const Columns = z.strictObject({
  kind: z.literal('columns'),
  wide: z.enum(['left', 'right']).optional(),
  columns: z.array(z.array(Leaf).min(1).max(4)).min(2).max(3),
})
export type Columns = z.infer<typeof Columns>
export type Block = Leaf | Columns
const Block = z.discriminatedUnion('kind', [Leaf, Columns] as any) as unknown as z.ZodType<Block>

const styleNames = Object.keys(styles) as [StyleName, ...StyleName[]]

const Decision = z
  .strictObject({ ask: text(200), propose: text(260).optional(), otherwise: text(260).optional(), options: z.array(point(80, 200)).min(2).max(4).optional(), byName: z.boolean().optional() })
  .superRefine((d, ctx) => {
    const bad = (path: string[], message: string) => ctx.addIssue({ code: 'custom', path, message })
    if (!d.options) {
      for (const k of ['propose', 'otherwise'] as const) if (!d[k]) bad([k], 'is missing')
      return
    }
    if (d.propose || d.otherwise) bad([], 'has options, so leave out propose and otherwise: mark the option you propose with good(…) and say in its text what it brings')
    const picks = d.options.filter((o) => o.tone === 'good').length
    if (picks !== 1) bad(['options'], picks ? 'has more than one option marked good; mark only the one you propose' : 'mark the option you propose with good(…). The reader decides faster against a proposal')
  })
export type Decision = z.infer<typeof Decision>

const Next = z.strictObject({
  do: text(200),
  after: z.string().regex(/^D\d( D\d)*$/, 'name the decisions it waits for, like "D1" or "D1 D2"').optional(),
  who: z.enum(['me', 'you']).optional(),
})

export const Board = z
  .strictObject({
    title: text(110),
    sub: text(260).optional(),
    lang: z.enum(['vi', 'en']),
    format: z.enum(['board', 'page', 'slides']).default('board'),
    style: z.union([z.enum(styleNames), Style]).default('clean'),
    /** When the snapshot was taken, and by which version. The renderer fills them in. */
    taken: z.string().optional(),
    kit: z.string().optional(),
    answers: text(180).refine((s) => s.endsWith('?'), 'write the question this board answers, ending with "?"'),
    verdict: point(170, 360),
    body: z.array(Block).min(1).max(LIMITS.sections),
    decisions: z.array(Decision).max(LIMITS.decisions),
    /** Boards from before 0.3 have none. */
    next: z.array(Next).max(LIMITS.next).default([]),
    basis: z
      .strictObject({ ran: text(500).optional(), read: text(500).optional(), guessed: text(500).optional() })
      .refine((b) => b.ran || b.read || b.guessed, 'say what this rests on: ran, read or guessed'),
    sources: z.array(z.strictObject({ name: text(120), url: z.url() })).max(12),
  })
  .superRefine((b, ctx) =>
    b.next.forEach((n, i) => {
      for (const d of n.after?.split(' ') ?? [])
        if (Number(d.slice(1)) < 1 || Number(d.slice(1)) > b.decisions.length) ctx.addIssue({ code: 'custom', path: ['next', i, 'after'], message: `there is no ${d}; the board has ${b.decisions.length || 'no'} decisions` })
    }),
  )
export type Board = z.infer<typeof Board>
export const styleOf = (b: Board): Style => (typeof b.style === 'string' ? styles[b.style] : b.style)

/** Every titled section, in reading order, with the number people use to refer to it. */
export function sectionNumbers(board: Board): Map<Leaf, number> {
  const all = board.body.flatMap((b) => (b.kind === 'columns' ? b.columns.flat() : [b]))
  return new Map(all.filter((b) => b.title).map((b, i) => [b, i + 1]))
}

const NOT_PROSE = new Set(['kind', 'part', 'step', 'tone', 'id', 'at', 'from', 'to', 'file', 'url', 'lang', 'format', 'style', 'taken', 'kit', 'wide', 'on', 'now', 'unit', 'after', 'who'])
export function words(value: unknown): number {
  if (typeof value === 'string') return value.split(/\s+/).filter(Boolean).length
  if (Array.isArray(value)) return value.reduce((n: number, v) => n + words(v), 0)
  if (value && typeof value === 'object')
    return Object.entries(value).reduce((n, [k, v]) => (NOT_PROSE.has(k) ? n : n + words(v)), 0)
  return 0
}

/** Checks a board and says every problem at once, in terms of what the author wrote. */
export function check(input: unknown): { board: Board; problems: [] } | { board?: undefined; problems: string[] } {
  if (!input || typeof input !== 'object') return { problems: ['the file must `export default board({ … })`'] }
  const r = Board.safeParse(input, { reportInput: true })
  if (!r.success) return { problems: r.error.issues.flatMap((i) => explain(input, i)) }
  const n = words(r.data)
  const { format } = r.data
  if (n > FORMATS[format].words)
    return { problems: [`the ${format} has ${n} words, the limit is ${FORMATS[format].words}. Cut what the reader does not need, or make a second board`] }
  return { board: r.data, problems: [] }
}

function explain(root: unknown, i: z.core.$ZodIssue): string[] {
  const at = where(root, i.path)
  const say = (m: string) => [at ? `${at}: ${m}` : m]
  const unit = 'origin' in i && i.origin === 'string' ? 'characters' : 'entries'
  const size = typeof i.input === 'string' || Array.isArray(i.input) ? i.input.length : 0
  switch (i.code) {
    case 'too_big':
      return say(typeof i.input === 'number' ? `is ${i.input}, the most is ${i.maximum}` : `has ${size} ${unit}, the limit is ${i.maximum}`)
    case 'too_small':
      if (typeof i.input === 'number') return say(`is ${i.input}, the least is ${i.minimum}`)
      return say(size === 0 ? 'is empty' : `has ${size} ${unit}, it needs at least ${i.minimum}`)
    case 'unrecognized_keys':
      return say(`does not know ${i.keys.map((k) => `"${k}"`).join(', ')}${i.path.length > 2 && i.keys.some((k) => FOR_ALL.has(k)) ? '; it is said once for the whole block, in the { … } at the end' : ''}`)
    case 'invalid_value':
      return say(`${i.input === undefined ? 'is missing' : `cannot be ${JSON.stringify(i.input)?.slice(0, 60)}`}; choose ${i.values.map((v) => JSON.stringify(v)).join(', ')}`)
    case 'invalid_union': {
      // Two shapes are possible: explain the one the author was going for.
      if (i.path.at(-1) === 'style' && typeof i.input === 'string') return say(`there is no style ${JSON.stringify(i.input)}; choose ${styleNames.map((n) => `"${n}"`).join(', ')}, or make one with brand('#rrggbb')`)
      if (i.path.at(-1) === 'kind') return say(`there is no block ${JSON.stringify((i.input as any)?.kind)}; choose ${[...Object.keys(BLOCKS), 'columns'].map((k) => `"${k}"`).join(', ')}`)
      const other = (l: z.core.$ZodIssue[]) => Number(l.some((e) => !e.path.length && e.code === 'invalid_type'))
      const closest = [...i.errors].sort((a, b) => depth(b) - depth(a) || other(a) - other(b))[0]
      if (!closest?.length) return say(`is not something this place takes: ${JSON.stringify(i.input)?.slice(0, 80)}`)
      return closest.flatMap((e) => explain(root, { ...e, path: [...i.path, ...e.path] } as z.core.$ZodIssue))
    }
    case 'invalid_type':
      if (i.expected === 'int') return say(`write a whole number, not ${i.input}`)
      return say(i.input === undefined ? 'is missing' : `should be ${i.expected}, got ${JSON.stringify(i.input)?.slice(0, 60)}`)
    default:
      return say(i.message)
  }
}

/** Options of a block that authors tend to write on a row. */
const FOR_ALL = new Set(['of', 'unit', 'limit', 'names', 'now', 'numbered', 'marks'])
const depth = (issues: z.core.$ZodIssue[]) => Math.max(0, ...issues.map((i) => i.path.length))

function where(root: unknown, path: PropertyKey[]): string {
  const out: string[] = []
  let v: any = root
  const name = (x: any) => {
    const n = x?.title || x?.head || x?.do || x?.name || x?.caption || x?.ask || x?.label
    return typeof n === 'string' ? ` «${n.length > 40 ? n.slice(0, 39) + '…' : n}»` : ''
  }
  for (let i = 0; i < path.length; i++) {
    const key = path[i]!
    const next = path[i + 1]
    v = v?.[key]
    if (typeof next !== 'number') {
      out.push(String(key))
      continue
    }
    v = v?.[next]
    i++
    if (key === 'body') out.push(`block ${next + 1}${name(v)}`)
    else if (key === 'decisions') out.push(`D${next + 1}`)
    else if (key === 'columns') {
      const b = path[i + 1]
      out.push(`column ${next + 1}`)
      if (typeof b === 'number') {
        v = v?.[b]
        i++
        out.push(`block ${b + 1}${name(v)}`)
      }
    } else if (key === 'rows') {
      const c = path[i + 1]
      out.push(`row ${next + 1}${name(v)}`)
      if (typeof c === 'number') {
        v = v?.[c]
        i++
        out.push(`column ${c + 1}`)
      }
    } else out.push(`${key === 'series' ? key : String(key).replace(/s$/, '')} ${next + 1}${name(v)}`)
  }
  return out.join(', ')
}
