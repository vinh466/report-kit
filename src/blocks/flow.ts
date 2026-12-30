import { z } from 'zod'
import { each, point, say, section, toPoint, type Note, type Text } from '../parts.ts'
import type { El } from '../scene.ts'
import { block } from './block.ts'

/** Steps in order, with arrows. */
export const flow = (title: string, steps: Text[], o: Note = {}) => ({ kind: 'flow' as const, title, ...o, items: each(steps, toPoint) })

export default block({
  schema: z.strictObject({ kind: z.literal('flow'), ...section, items: z.array(point(80, 260)).min(2).max(6) }),
  say: (b) => b.items.map((p, i) => `${i + 1}. ${say(p)}`),
  guide: {
    asks: 'What happens, step by step?',
    use: 'One path from start to end: a process, the life of a record, what a user goes through. A tone marks the step that matters.',
    not: 'Branches or loops: `diagram`. Two or more parties that answer each other: `sequence`. More than 6 steps: a numbered `list`.',
    rules: ['2 to 6 steps; a step is a text, a tone, or `[title, text]`', 'Turns into a column by itself where there is no room for a row'],
    example: `flow('How an order is made', [
  plain('Picked', 'Before 10:00, on the phone'),
  info('Sent to the kitchen', 'One list per kitchen, at 10:05'),
  good('Delivered', 'One bag per floor'),
])`,
  },
  draw(b, pen, { x, y, w, key }) {
    const n = b.items.length
    const gap = 44
    const cw = (w - gap * (n - 1)) / n
    const color = pen.style.soft
    if (cw < 190) {
      let used = 0
      let last: El | undefined
      b.items.forEach((p, i) => {
        const h = pen.cardHeight(p, w, 19, 16, 14)
        const box = pen.card(p, x, y + used, w, h, `${key}.step ${i + 1}`, 19, 16, 14)
        if (last) pen.arrow(last, box, [x + w / 2, y + used - 32], [x + w / 2, y + used - 4], color, `${key}.arrow ${i}`)
        last = box
        used += h + 36
      })
      return used - 36
    }
    const h = Math.max(...b.items.map((p) => pen.cardHeight(p, cw)))
    const boxes = b.items.map((p, i) => pen.card(p, x + i * (cw + gap), y, cw, h, `${key}.step ${i + 1}`))
    boxes.slice(1).forEach((box, i) => pen.arrow(boxes[i]!, box, [box.x - gap + 4, y + h / 2], [box.x - 4, y + h / 2], color, `${key}.arrow ${i + 1}`))
    return h
  },
})
