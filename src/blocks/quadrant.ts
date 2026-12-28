import { z } from 'zod'
import { each, given, point, say, section, text, toPoint, type Note, type Text } from '../parts.ts'
import { block } from './block.ts'

type Item = { what: Text; x: number; y: number }
type Corners = { topLeft?: string; topRight?: string; bottomLeft?: string; bottomRight?: string }

/** Things placed by two scores from 1 to 5. */
export const quadrant = (title: string, d: { x: [low: string, high: string]; y: [low: string, high: string]; items: Item[]; corners?: Corners }, o: Note = {}) => ({
  kind: 'quadrant' as const, title, ...o,
  ...given({ x: d.x, y: d.y, corners: d.corners }),
  items: each(d.items, (i) => ({ x: i.x, y: i.y, ...toPoint(i.what) })),
})

const ends = z.tuple([text(50), text(50)])
const score = z.int().min(1).max(5)

export default block({
  schema: z.strictObject({
    kind: z.literal('quadrant'),
    ...section,
    x: ends,
    y: ends,
    corners: z.strictObject({ topLeft: text(40).optional(), topRight: text(40).optional(), bottomLeft: text(40).optional(), bottomRight: text(40).optional() }).optional(),
    items: z.array(z.strictObject({ x: score, y: score, ...point(60, 90).shape })).min(2).max(16),
  }),
  say: (b) => [
    `Across 1 to 5: ${b.x.join(' → ')}. Up 1 to 5: ${b.y.join(' → ')}`,
    ...(b.corners ? [`Corners: ${Object.entries(b.corners).map(([k, v]) => `${k} = ${v}`).join('; ')}`] : []),
    ...b.items.map((i) => `- (${i.x}, ${i.y}) ${say(i)}`),
  ],
  guide: {
    asks: 'What first, when two things pull in different directions?',
    use: 'Priorities by value and effort, risks by chance and damage, products by two qualities. `corners` say what to do with what lands there.',
    not: 'More than two criteria: `table`. A single score: `bars`.',
    rules: ['`x` and `y` are the two ends of each axis, low end first', 'Scores are whole numbers from 1 to 5; things with the same scores are stacked, never drawn over each other', 'Scores are a judgement: say whose in the note or under `guessed`'],
    example: `quadrant('What to build next', {
  x: ['Little work', 'A lot of work'],
  y: ['Few people notice', 'Everyone notices'],
  corners: { topLeft: 'Now', bottomRight: 'Not now' },
  items: [
    { what: good('Closing time on screen'), x: 1, y: 5 },
    { what: 'Pay in the app', x: 5, y: 4 },
    { what: quiet('Dark mode'), x: 3, y: 1 },
  ],
}, { note: 'Scores by the two of us, from support calls.' })`,
  },
  draw(b, pen, { x, y, w, key }) {
    const top = y
    const { style } = pen
    const side = Math.min(170, Math.max(...b.y.flatMap((t) => t.split(/\s/)).map((t) => pen.width(t, 16)), 90) + 8)
    const pw = Math.min(1180, w - side - 16)
    const cw = pw / 5
    if (cw < 104) {
      pen.problems.push(`${key}: the field is too narrow here. Give the block the whole width`)
      return 0
    }
    const ox = x + side + 16
    const nw = cw - 14
    const pad = 9
    const hs = 15
    const cardH = (i: (typeof b.items)[number]) => pen.cardHeight(i, nw, hs, 13, pad)
    const cornerAt: Record<string, string | undefined> = { '1,5': b.corners?.topLeft, '5,5': b.corners?.topRight, '1,1': b.corners?.bottomLeft, '5,1': b.corners?.bottomRight }
    const cornerSpan = cw * 2 - 14
    const inCell = (cx: number, cy: number) => b.items.filter((i) => i.x === cx && i.y === cy)
    const cornerH = (cy: number) => Math.max(0, ...[1, 5].map((cx) => { const t = cornerAt[`${cx},${cy}`]; return t ? pen.height(t, 17, cornerSpan) + 8 : 0 }))
    const heights = [5, 4, 3, 2, 1].map((cy) => Math.max(72, cornerH(cy) + Math.max(...[1, 2, 3, 4, 5].map((cx) => inCell(cx, cy).reduce((n, i) => n + cardH(i) + 6, 0))) + 12))
    const ph = heights.reduce((a, h) => a + h, 0)
    pen.rect(ox, y, pw, ph, { fill: style.tones.quiet.fill, edge: style.rule, under: true }, `${key}.field`)
    const midY = heights[0]! + heights[1]! + heights[2]! / 2
    pen.path(ox + pw / 2, y, [[0, 0], [0, ph]], { color: style.rule, width: 2 }, `${key}.middle x`)
    pen.path(ox, y + midY, [[0, 0], [pw, 0]], { color: style.rule, width: 2 }, `${key}.middle y`)
    let at = y
    for (const [ri, cy] of [5, 4, 3, 2, 1].entries()) {
      for (const cx of [1, 5]) {
        const t = cornerAt[`${cx},${cy}`]
        if (t) pen.text(cx === 1 ? ox + 12 : ox + pw - 12 - cornerSpan, at + 8, cornerSpan, t, 17, style.faint, `${key}.corner ${cx},${cy}`, { align: cx === 1 ? 'left' : 'right' })
      }
      for (const cx of [1, 2, 3, 4, 5]) {
        const here = inCell(cx, cy)
        const tall = here.reduce((n, i) => n + cardH(i) + 6, -6)
        let cyAt = at + cornerH(cy) + (heights[ri]! - cornerH(cy) - tall) / 2
        for (const i of here) {
          pen.card(i, ox + (cx - 1) * cw + 7, cyAt, nw, cardH(i), `${key}.item ${b.items.indexOf(i) + 1}`, hs, 13, pad)
          cyAt += cardH(i) + 6
        }
      }
      at += heights[ri]!
    }
    pen.text(x, y + 2, side, b.y[1], 16, style.soft, `${key}.y high`, { align: 'right' })
    pen.text(x, y + ph - pen.height(b.y[0], 16, side) - 2, side, b.y[0], 16, style.soft, `${key}.y low`, { align: 'right' })
    y += ph + 10
    const half = pw / 2 - 10
    const used = Math.max(pen.text(ox, y, half, b.x[0], 16, style.soft, `${key}.x low`), pen.text(ox + pw - half, y, half, b.x[1], 16, style.soft, `${key}.x high`, { align: 'right' }))
    return y + used - top
  },
})
