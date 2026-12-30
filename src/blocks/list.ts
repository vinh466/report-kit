import { z } from 'zod'
import { each, line, say, section, text, toPoint, type Note, type Text } from '../parts.ts'
import { READABLE } from '../pen.ts'
import { block } from './block.ts'

/** Short remarks that have no common shape, or numbered steps to follow. */
export const list = (title: string, items: Text[], o: Note & { numbered?: boolean } = {}) => ({ kind: 'list' as const, title, ...o, items: each(items, (t) => t as string | Exclude<Text, unknown[]>) })

export default block({
  schema: z.strictObject({ kind: z.literal('list'), ...section, numbered: z.boolean().optional(), items: z.array(z.union([text(260), line(260)])).min(1).max(10) }),
  say: (b) => b.items.map((t, i) => `${b.numbered ? `${i + 1}.` : '-'} ${say(toPoint(t))}`),
  guide: {
    asks: 'What else should I know? Or: what do I do, one after the other?',
    use: 'Short remarks of no common shape. With `numbered: true`, steps for a person to follow.',
    not: 'Remarks that share a shape say more in a `table`. Do not use it for the main point: that is the verdict.',
    rules: ['1 to 10 items; a tone marks the one that matters', 'Four or more items spread over two columns when the board is wide, but never when numbered'],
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
    const marked = b.numbered && b.items.some((t) => toPoint(t).tone !== 'plain') ? 16 : 0
    const lead = (b.numbered ? 30 : 20) + marked
    const used = [0, 0]
    b.items.forEach((t, i) => {
      const c = i < half ? 0 : 1
      const g = pen.group()
      const at = y + used[c]!
      const p = toPoint(t)
      const left = x + c * (cw + 60)
      // The tone sits on the mark, not on the words: they stay readable in every style.
      if (p.tone !== 'plain') pen.dot(left, at + 6, 9, pen.tone(p.tone).edge, pen.tone(p.tone).edge, `${key}.mark ${i + 1}`, g)
      if (b.numbered || p.tone === 'plain') pen.text(left + 2 + marked, at, lead - 4 - marked, b.numbered ? `${i + 1}.` : '•', 17, pen.style.faint, `${key}.dot ${i + 1}`, { group: g })
      used[c]! += pen.text(x + c * (cw + 60) + lead, at, cw - lead, p.head, 17, pen.style.ink, `${key}.item ${i + 1}`, { group: g }) + 10
    })
    return Math.max(...used) - 10
  },
})
