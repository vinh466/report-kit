import { z } from 'zod'
import { each, given, line, say, section, text, toPoint, type Note, type Text } from '../parts.ts'
import { GAP } from '../pen.ts'
import { block } from './block.ts'

type Item = { value: string; label: string; change?: Text }

/** A few figures to remember, large. */
export const numbers = (title: string, items: Item[], o: Note = {}) => ({
  kind: 'numbers' as const, title, ...o,
  items: each(items, (i) => given({ ...i, change: i?.change === undefined ? undefined : toPoint(i.change) })),
})

export default block({
  schema: z.strictObject({
    kind: z.literal('numbers'),
    ...section,
    items: z.array(z.strictObject({ value: text(14), label: text(80), change: line(80).optional() })).min(1).max(6),
  }),
  say: (b) => b.items.map((i) => `- ${i.value} ${i.label}${i.change ? ` (${say(i.change)})` : ''}`),
  guide: {
    asks: 'How much, in one glance?',
    use: 'Two to six figures the reader should remember, at the top of a status or a result.',
    not: 'Figures to compare with each other: `bars`. A figure over time: `trend`.',
    rules: ['`value` is shown as you write it, up to 14 characters, unit included', '`change` is a short text under it; its tone says whether that is good news', 'A figure without something to hold it against says little: give the change, the target or the total'],
    example: `numbers('The first two weeks', [
  { value: '412', label: 'orders', change: good('up from 260 in the first week') },
  { value: '9 of 11', label: 'offices order every day' },
  { value: '3.1%', label: 'wrong or missing', change: bad('the target is 1%') },
])`,
  },
  draw(b, pen, { x, y, w, key }) {
    const n = b.items.length
    const fit = Math.max(1, Math.floor((w + GAP) / (200 + GAP)))
    const per = Math.ceil(n / Math.ceil(n / fit))
    const cw = Math.min(440, (w - GAP * (per - 1)) / per)
    const pad = 18
    const iw = cw - pad * 2
    const size = Math.min(44, ...b.items.map((i) => Math.floor((44 * iw) / Math.max(iw, pen.width(i.value, 44)))))
    const height = (i: (typeof b.items)[number]) => pad * 2 + size * 1.25 + 4 + pen.height(i.label, 17, iw) + (i.change ? 8 + pen.height(i.change.head, 15, iw) : 0)
    let used = 0
    for (let i = 0; i < n; i += per) {
      const row = b.items.slice(i, i + per)
      const h = Math.max(...row.map(height))
      row.forEach((item, c) => {
        const k = `${key}.number ${i + c + 1}`
        const g = pen.group()
        const left = x + c * (cw + GAP)
        pen.rect(left, y + used, cw, h, pen.tone('plain'), k, g)
        let at = y + used + pad
        at += pen.text(left + pad, at, iw, item.value, size, pen.style.ink, `${k}.value`, { group: g }) + 4
        at += pen.text(left + pad, at, iw, item.label, 17, pen.style.soft, `${k}.label`, { group: g })
        if (item.change) pen.text(left + pad, at + 8, iw, item.change.head, 15, item.change.tone === 'plain' ? pen.style.faint : pen.tone(item.change.tone).ink, `${k}.change`, { group: g })
      })
      used += h + GAP
    }
    return used - GAP
  },
})
