import { z } from 'zod'
import { Tone, each, row, say, section, toPoint, type Note, type Text } from '../parts.ts'
import { block } from './block.ts'

/** Several things compared on the same questions. Column widths are worked out. */
export const table = (title: string, head: string[], rows: Text[][], o: Note = {}) => ({
  kind: 'table' as const, title, ...o, head, rows: each(rows, (r) => each(r, toPoint)),
})

/** May be empty: nothing to say is an answer too. */
const cell = z
  .strictObject({ tone: Tone, head: z.string().trim().max(240), body: z.string().optional() })
  .refine((p) => p.body === undefined, 'a cell takes one text, not a title and a body')

export default block({
  schema: z
    .strictObject({ kind: z.literal('table'), ...section, head: z.array(z.string().trim().max(60)).min(2).max(8), rows: z.array(z.array(cell)).min(1).max(16) })
    .superRefine((t, ctx) => {
      t.rows.forEach((r, i) => {
        if (r.length !== t.head.length)
          ctx.addIssue({ code: 'custom', path: ['rows', i], message: `has ${r.length} cells, the table has ${t.head.length} columns` })
      })
    }),
  say: (b) => [row(b.head), row(b.head.map(() => '---')), ...b.rows.map((r) => row(r.map(say)))],
  guide: {
    asks: 'How do these differ on the same questions?',
    use: 'Options against criteria, before and after, rules, a glossary, who does what. The workhorse: when in doubt, this.',
    not: 'One column of real content: `cards` or `list`. A column of plain numbers whose size is the point: `bars`.',
    rules: ['2 to 8 columns, up to 16 rows; a cell may be `\'\'`', 'A cell takes one text; a tone colours the cell, so colour only the cells that decide', 'Column widths are worked out; a table that cannot fit is refused, not squeezed'],
    example: `table('Two ways to send the daily list', ['', 'By mail', 'By API'], [
  ['Ready', good('Today'), 'After two weeks of work'],
  ['When a kitchen changes its mind', bad('Nobody notices'), good('We see it at once')],
  ['Cost a month', '0', '40 USD'],
])`,
  },
  draw: (b, pen, at) => pen.grid(b.head, b.rows, at),
})
