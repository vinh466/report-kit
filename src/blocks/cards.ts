import { z } from 'zod'
import { each, point, say, section, toPoint, type Note, type Text } from '../parts.ts'
import { GAP } from '../pen.ts'
import { block } from './block.ts'

/** Things side by side: states, parts, options. */
export const cards = (title: string, items: Text[], o: Note = {}) => ({ kind: 'cards' as const, title, ...o, items: each(items, toPoint) })

export default block({
  schema: z.strictObject({ kind: z.literal('cards'), ...section, items: z.array(point(110, 420)).min(1).max(8) }),
  say: (b) => b.items.map((p) => `- ${say(p)}`),
  guide: {
    asks: 'What are the parts, and what state is each in?',
    use: 'A few things of equal weight that each need a title and a sentence: states, parts, findings, lessons.',
    not: 'If every card answers the same questions, a `table` compares better. If the order matters, `flow`.',
    rules: ['1 to 8 cards, at most 5 in a row', 'A text that has lines starting with `- ` shows bullets'],
    example: `cards('What works today', [
  good('Sign-in', 'Tested in Chrome and Firefox'),
  warn('Invites', '- the mail arrives\\n- the link expires too early'),
  quiet('Billing', 'Not started, and not needed for the pilot'),
])`,
  },
  draw(b, pen, { x, y, w, key }) {
    const n = b.items.length
    const fit = Math.max(1, Math.min(5, Math.floor((w + GAP) / (280 + GAP))))
    const per = Math.ceil(n / Math.ceil(n / fit))
    const cw = (w - GAP * (per - 1)) / per
    let used = 0
    for (let i = 0; i < n; i += per) {
      const row = b.items.slice(i, i + per)
      const h = Math.max(...row.map((p) => pen.cardHeight(p, cw)))
      row.forEach((p, c) => pen.card(p, x + c * (cw + GAP), y + used, cw, h, `${key}.card ${i + c + 1}`))
      used += h + GAP
    }
    return used - GAP
  },
})
