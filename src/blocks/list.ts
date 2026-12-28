import { z } from 'zod'
import { flat, section, text, type Note } from '../parts.ts'
import { READABLE } from '../pen.ts'
import { block } from './block.ts'

/** Short remarks that have no common shape, or numbered steps to follow. */
export const list = (title: string, items: string[], o: Note & { numbered?: boolean } = {}) => ({ kind: 'list' as const, title, ...o, items })

export default block({
  schema: z.strictObject({ kind: z.literal('list'), ...section, numbered: z.boolean().optional(), items: z.array(text(260)).min(1).max(10) }),
  say: (b) => b.items.map((t, i) => `${b.numbered ? `${i + 1}.` : '-'} ${flat(t)}`),
  guide: {
    asks: 'What else should I know? Or: what do I do, one after the other?',
    use: 'Short remarks of no common shape. With `numbered: true`, steps for a person to follow.',
    not: 'Remarks that share a shape say more in a `table`. Do not use it for the main point: that is the verdict.',
    rules: ['1 to 10 items', 'Four or more items spread over two columns when the board is wide, but never when numbered'],
    example: `list('Before the pilot starts', [
  'Ask both kitchens for their closing days.',
  'Put the phone number of the kitchen on the bag.',
  'Switch off the test office.',
], { numbered: true })`,
  },
  draw(b, pen, { x, y, w, key }) {
    const two = !b.numbered && w > 1400 && b.items.length >= 4
    const cw = two ? (w - 60) / 2 : Math.min(w, READABLE)
    const half = two ? Math.ceil(b.items.length / 2) : b.items.length
    const lead = b.numbered ? 30 : 20
    const used = [0, 0]
    b.items.forEach((t, i) => {
      const c = i < half ? 0 : 1
      const g = pen.group()
      const at = y + used[c]!
      pen.text(x + c * (cw + 60) + 2, at, lead - 4, b.numbered ? `${i + 1}.` : '•', 17, pen.style.faint, `${key}.dot ${i + 1}`, { group: g })
      used[c]! += pen.text(x + c * (cw + 60) + lead, at, cw - lead, t, 17, pen.style.ink, `${key}.item ${i + 1}`, { group: g }) + 10
    })
    return Math.max(...used) - 10
  },
})
