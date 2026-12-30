import { z } from 'zod'
import { Tone, each, given, section, tag, text, type Note } from '../parts.ts'
import { LINE } from '../scene.ts'
import { block } from './block.ts'

type Bar = [name: string, value: number, note?: string] | { name: string; value: number; was?: number; tone?: Tone; note?: string }
type Options = Note & { unit?: string; of?: number; limit?: { value: number; name: string }; names?: { was: string; now: string } }

/** Amounts compared by length. */
export const bars = (title: string, rows: Bar[], o: Options = {}) => ({ kind: 'bars' as const, title, ...o, rows: each(rows, (r) => (Array.isArray(r) ? given({ name: r[0], value: r[1], note: r[2] }) : r)) as Exclude<Bar, unknown[]>[] })

const amount = z.number().min(0)
const WORDS = { vi: { was: 'Trước', now: 'Bây giờ' }, en: { was: 'Before', now: 'Now' } }

export default block({
  schema: z
    .strictObject({
      kind: z.literal('bars'),
      ...section,
      unit: text(20).optional(),
      of: z.number().positive().optional(),
      limit: z.strictObject({ value: amount, name: text(40) }).optional(),
      names: z.strictObject({ was: text(30), now: text(30) }).optional(),
      rows: z.array(z.strictObject({ name: text(80), value: amount, was: amount.optional(), tone: Tone.optional(), note: text(160).optional() })).min(1).max(14),
    })
    .superRefine((b, ctx) => {
      if (b.of !== undefined)
        b.rows.forEach((r, i) => {
          if (Math.max(r.value, r.was ?? 0) > b.of!) ctx.addIssue({ code: 'custom', path: ['rows', i], message: `${Math.max(r.value, r.was ?? 0)} is more than the whole, which is ${b.of}` })
        })
    }),
  say: (b) => [
    ...b.rows.map((r) => `- ${tag(r.tone)}${r.name}: ${r.value}${b.unit ? ` ${b.unit}` : ''}${b.of ? ` of ${b.of}` : ''}${r.was === undefined ? '' : ` (${b.names?.was ?? 'before'}: ${r.was})`}${r.note ? `. ${r.note}` : ''}`),
    ...(b.limit ? [`- line at ${b.limit.value}: ${b.limit.name}`] : []),
  ],
  guide: {
    asks: 'Which is larger, and by how much?',
    use: 'Costs, times, counts, votes. `was` adds a second bar for before. `of` shows each bar as a share of a whole or a quota. `limit` draws a line, such as a budget.',
    not: 'More than three points in time: `trend`. Amounts that differ in kind: `numbers`. Do not make up amounts to have a chart.',
    rules: ['A row is `[name, value]`, or an object when it has more to say', 'Up to 14 bars, none below zero; the axis always starts at 0', 'Bars stay in the order you give: put the largest first, unless the names have an order of their own', 'No tone anywhere: all bars take one colour. A tone on one or two: those stand out and the rest turn grey (not with `was`)', 'With `was`, say what the two bars are in `names`, or they are called before and now'],
    example: `bars('Where the twelve minutes go', [
  { name: 'Collect orders by phone', value: 7, was: 25, note: 'Three offices still call' },
  { name: 'Write the kitchen lists', value: 3, was: 15 },
  { name: 'Check the bags', value: 2, was: 5 },
], { unit: 'min', names: { was: 'By hand, October', now: 'Now' } })`,
  },
  draw(b, pen, { x, y, w, key }) {
    const top = y
    const { style } = pen
    const label = (v: number) => pen.number(v, b.unit)
    const size = 17
    const nameW = Math.min(w * 0.3, Math.max(...b.rows.map((r) => pen.width(r.name, size))) + 4)
    const labelW = Math.max(...b.rows.flatMap((r) => [pen.width(label(r.value), size), r.was === undefined ? 0 : pen.width(label(r.was), 14)])) + 12
    const noteW = b.rows.some((r) => r.note) ? Math.min(w * 0.26, Math.max(...b.rows.map((r) => (r.note ? pen.width(r.note, 16) : 0))) + 4) : 0
    const bx = x + nameW + 16
    const bw = Math.min(900, w - nameW - 16 - labelW - (noteW ? noteW + 24 : 0))
    if (bw < 120) {
      pen.problems.push(`${key}: there is no room left for the bars. Shorten the names and notes, or give the block the whole width`)
      return 0
    }
    const most = b.of ?? Math.max(...b.rows.flatMap((r) => [r.value, r.was ?? 0]), b.limit?.value ?? 0, 1e-9)
    const long = (v: number) => Math.max(2, (v / most) * bw)
    const before = b.rows.some((r) => r.was !== undefined)
    // One bar stands out when the rest is grey. Next to grey bars for "before" that would be too much grey.
    const rest = !before && b.rows.some((r) => r.tone && r.tone !== 'plain') ? style.tones.quiet.edge : style.series[0]
    const color = (r: { tone?: Tone | undefined }) => (r.tone && r.tone !== 'plain' ? pen.tone(r.tone).edge : rest)
    const past = style.rule
    if (before) {
      const names = b.names ?? WORDS[pen.lang]
      let at = bx
      for (const [name, fill] of [[names.now, rest], [names.was, past]] as const) {
        pen.rect(at, y + 4, 14, 14, { fill, corner: 3 }, `${key}.legend ${name}.colour`)
        pen.text(at + 20, y + 2, pen.width(name, 15) + 4, name, 15, style.soft, `${key}.legend ${name}`)
        at += 20 + pen.width(name, 15) + 28
      }
      y += 32
    }
    if (b.limit) {
      const name = `${b.limit.name}: ${label(b.limit.value)}`
      const lw = pen.width(name, 15) + 4
      const lx = bx + long(b.limit.value)
      pen.text(Math.max(bx, Math.min(lx - lw / 2, bx + bw + labelW - lw)), y, lw, name, 15, style.soft, `${key}.limit.name`)
      y += 26
    }
    const start = y
    b.rows.forEach((r, i) => {
      const k = `${key}.bar ${i + 1}`
      const thick = 22
      const thin = 12
      const bar = thick + (before ? thin + 3 : 0)
      const h = Math.max(bar, pen.height(r.name, size, nameW), r.note ? pen.height(r.note, 16, noteW) : 0)
      const at = y + (h - bar) / 2
      const mid = (one: number) => at + (thick - one * LINE) / 2
      pen.text(x, y + (h - pen.height(r.name, size, nameW)) / 2, nameW, r.name, size, style.ink, `${k}.name`)
      if (b.of) pen.rect(bx, at, bw, thick, { fill: style.tones.quiet.cell, corner: 4 }, `${k}.whole`)
      if (r.value > 0) pen.rect(bx, at, long(r.value), thick, { fill: color(r), corner: 4 }, k)
      pen.text(bx + (b.of ? bw : r.value > 0 ? long(r.value) : 0) + 8, mid(size), labelW, label(r.value), size, style.ink, `${k}.value`)
      if (r.was !== undefined) {
        if (r.was > 0) pen.rect(bx, at + thick + 3, long(r.was), thin, { fill: past, corner: 3 }, `${k}.was`)
        pen.text(bx + (b.of ? bw : r.was > 0 ? long(r.was) : 0) + 8, at + thick + 1, labelW, label(r.was), 13, style.faint, `${k}.was.value`)
      }
      if (r.note) pen.text(bx + bw + labelW + 24, y + (h - pen.height(r.note, 16, noteW)) / 2, noteW, r.note, 16, style.soft, `${k}.note`)
      y += h + 14
    })
    y -= 14
    pen.path(bx, start - 4, [[0, 0], [0, y - start + 8]], { color: style.faint }, `${key}.axis`)
    if (b.limit) pen.path(bx + long(b.limit.value), start - 4, [[0, 0], [0, y - start + 8]], { color: style.soft, width: 1.5, line: 'dashed' }, `${key}.limit`)
    return y + 4 - top
  },
})
