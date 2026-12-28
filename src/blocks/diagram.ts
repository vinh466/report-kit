import { z } from 'zod'
import { each, given, id, point, say, section, text, toPoint, type Note, type Text } from '../parts.ts'
import type { El } from '../scene.ts'
import { block } from './block.ts'

/**
 * Boxes in rows, from top to bottom, and arrows between them.
 * An arrow joins neighbours in a row, or boxes in rows that touch.
 */
export const diagram = (
  title: string,
  d: { rows: Record<string, Text>[]; links: [from: string, to: string, label?: string][]; bands?: string[] },
  o: Note = {},
) => ({
  kind: 'diagram' as const, title, ...o,
  ...given({ bands: d.bands }),
  rows: each(d.rows, (r) => Object.entries(r).map(([id, t]) => ({ id, ...toPoint(t) }))),
  links: each(d.links, ([from, to, label]) => given({ from, to, label })),
})

type Shape = { rows: { id: string }[][]; links: { from: string; to: string }[] }
/** Where each row starts. Rows are centred, then pulled sideways so that arrows between rows run as straight down as they can. */
export function align(d: Shape, nw: number, gap: number, w: number): number[] {
  const wide = d.rows.map((r) => r.length * nw + (r.length - 1) * gap)
  const left = wide.map((v) => (w - v) / 2)
  const at = new Map(d.rows.flatMap((r, ri) => r.map((n, c) => [n.id, { row: ri, off: c * (nw + gap) }] as const)))
  for (let round = 0; round < 6; round++)
    for (const ri of round % 2 ? left.keys() : [...left.keys()].reverse()) {
      const pulls = d.links.flatMap(({ from, to }) => {
        const [a, b] = [at.get(from)!, at.get(to)!]
        if (a.row === b.row || (a.row !== ri && b.row !== ri)) return []
        const [me, other] = a.row === ri ? [a, b] : [b, a]
        return [left[other.row]! + other.off - left[ri]! - me.off]
      })
      if (pulls.length) left[ri] = Math.min(Math.max(left[ri]! + pulls.reduce((n, v) => n + v, 0) / pulls.length, 0), w - wide[ri]!)
    }
  const slack = Math.min(...left)
  const right = Math.min(...left.map((l, i) => w - l - wide[i]!))
  return left.map((l) => l + (right - slack) / 2)
}

export default block({
  schema: z
    .strictObject({
      kind: z.literal('diagram'),
      ...section,
      bands: z.array(z.string().trim().max(40)).optional(),
      rows: z.array(z.array(z.strictObject({ id, ...point(60, 160).shape })).min(1).max(5)).min(1).max(6),
      links: z.array(z.strictObject({ from: z.string(), to: z.string(), label: text(40).optional() })).min(1).max(18),
    })
    .superRefine((d, ctx) => {
      if (d.bands && d.bands.length !== d.rows.length)
        ctx.addIssue({ code: 'custom', path: ['bands'], message: `there are ${d.bands.length} names for ${d.rows.length} rows; give one per row, '' for none` })
      const at = new Map<string, [number, number]>()
      d.rows.forEach((row, r) =>
        row.forEach((n, c) => {
          if (at.has(n.id)) ctx.addIssue({ code: 'custom', path: ['rows', r, c], message: `the id "${n.id}" is used twice` })
          at.set(n.id, [r, c])
        }),
      )
      const pairs = new Set<string>()
      d.links.forEach((l, i) => {
        const bad = (message: string) => ctx.addIssue({ code: 'custom', path: ['links', i], message: `${l.from} → ${l.to}: ${message}` })
        const a = at.get(l.from)
        const b = at.get(l.to)
        if (!a || !b) return bad(`there is no box "${a ? l.to : l.from}"`)
        const pair = [l.from, l.to].sort().join(' ')
        if (pairs.has(pair)) return bad('these two boxes are already linked; put both meanings in one label')
        pairs.add(pair)
        const near = a[0] === b[0] ? Math.abs(a[1] - b[1]) === 1 : Math.abs(a[0] - b[0]) === 1
        if (!near) bad('the arrow would cross other boxes. Put them side by side, or in rows that touch')
      })
    }),
  say: (b) => [
    ...b.rows.map((r, i) => `- ${b.bands?.[i] || `row ${i + 1}`}: ${r.map((n) => `${n.id} = ${say(n)}`).join('; ')}`),
    ...b.links.map((l) => `- ${l.from} → ${l.to}${l.label ? `: ${l.label}` : ''}`),
  ],
  guide: {
    asks: 'What is connected to what?',
    use: 'Architecture, dependencies, states with ways back, a data model (fields as bullets in the box). `bands` names the layer each row stands for.',
    not: 'One straight path: `flow`. The order of calls between parties: `sequence`. What contains what: `tree`.',
    rules: ['Up to 6 rows of up to 5 boxes; you choose the row and the order, the kit does the rest', 'An arrow joins neighbours in a row, or boxes in rows that touch. If one is refused, move a box: it nearly always reads better too', 'One arrow per pair; labels up to 40 characters', '`bands` takes one name per row'],
    example: `diagram('Who holds what', {
  bands: ['Phone', 'Server', 'Outside'],
  rows: [
    { app: 'Order app' },
    { api: info('API', 'Knows the closing times'), db: 'Postgres' },
    { kitchen: 'Kitchen printer' },
  ],
  links: [['app', 'api', 'orders'], ['api', 'db'], ['api', 'kitchen', 'one list at 10:05']],
})`,
  },
  draw(b, pen, { x, y, w, key }) {
    const top = y
    const names = b.bands?.map((t) => pen.width(t, 16)) ?? []
    const side = names.length ? Math.min(180, Math.max(...names) + 4) + 32 : 0
    const inset = names.length ? 16 : 0
    const inner = w - side - inset
    const rowOf = new Map(b.rows.flatMap((r, ri) => r.map((n) => [n.id, ri] as const)))
    const label = (l: { label?: string | undefined }) => (l.label ? pen.width(l.label, 15) : 0)
    const level = b.links.filter((l) => rowOf.get(l.from) === rowOf.get(l.to))
    const gapX = Math.max(48, ...level.map((l) => label(l) + 90))
    const most = Math.max(...b.rows.map((r) => r.length))
    const nw = Math.min(380, (inner - gapX * (most - 1)) / most)
    if (nw < 150) {
      pen.problems.push(`${key}: ${most} boxes in a row do not fit here. Use shorter labels, fewer boxes in a row, or the whole width`)
      return 0
    }
    y += inset
    const boxes = new Map<string, El>()
    const left = align(b, nw, gapX, inner)
    b.rows.forEach((row, ri) => {
      const h = Math.max(...row.map((n) => pen.cardHeight(n, nw, 18, 15, 14)))
      if (names.length) {
        const g = pen.group()
        const t = pen.style.tones.quiet
        pen.rect(x, y - inset, w, h + inset * 2, { fill: t.cell, under: true }, `${key}.band ${ri + 1}`, g)
        if (b.bands![ri]) pen.text(x + 16, y + (h - pen.height(b.bands![ri]!, 16, side - 32)) / 2, side - 28, b.bands![ri]!, 16, t.ink, `${key}.band ${ri + 1}.name`, { group: g })
      }
      row.forEach((n, c) => boxes.set(n.id, pen.card(n, x + side + left[ri]! + c * (nw + gapX), y, nw, h, `${key}.box ${n.id}`, 18, 15, 14)))
      const down = b.links.filter((l) => Math.min(rowOf.get(l.from)!, rowOf.get(l.to)!) === ri && rowOf.get(l.from) !== rowOf.get(l.to))
      y += h
      if (ri < b.rows.length - 1) y += (down.some((l) => l.label) ? 110 : 64) + inset
    })
    const middle = (e: El) => e.x + e.width / 2
    /** Arrows that share an edge of a box leave it at different points, in the order of where they go. */
    const port = (id: string, other: string) => {
      const me = boxes.get(id)!
      const side = rowOf.get(other)!
      const mates = b.links
        .flatMap((l) => (l.from === id ? [l.to] : l.to === id ? [l.from] : []))
        .filter((o) => rowOf.get(o) === side)
        .sort((p, q) => middle(boxes.get(p)!) - middle(boxes.get(q)!))
      return me.x + (me.width * (mates.indexOf(other) + 1)) / (mates.length + 1)
    }
    b.links.forEach((l) => {
      const a = boxes.get(l.from)!
      const c = boxes.get(l.to)!
      const k = `${key}.arrow ${l.from} → ${l.to}`
      const color = pen.style.soft
      if (rowOf.get(l.from) === rowOf.get(l.to)) {
        const right = c.x > a.x
        pen.arrow(a, c, [right ? a.x + a.width + 4 : a.x - 4, a.y + a.height / 2], [right ? c.x - 4 : c.x + c.width + 4, c.y + c.height / 2], color, k, l.label)
      } else {
        const down = c.y > a.y
        pen.arrow(a, c, [port(l.from, l.to), down ? a.y + a.height + 4 : a.y - 4], [port(l.to, l.from), down ? c.y - 4 : c.y + c.height + 4], color, k, l.label)
      }
    })
    return y + inset - top
  },
})
