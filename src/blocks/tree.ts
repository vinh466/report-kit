import { z } from 'zod'
import { Tone, each, point, say, section, toPoint, type Note, type Point, type Text } from '../parts.ts'
import type { El } from '../scene.ts'
import { block } from './block.ts'

export type Node = Point & { parts?: Node[] | undefined }
export type Branch = Text | Node

/** One thing and what it consists of. */
export const branch = (what: Text, parts: Branch[] = []): Node => ({ ...toPoint(what), ...(parts.length ? { parts: each(parts, toPoint) as Node[] } : {}) })
/** A whole and its parts, from left to right. */
export const tree = (title: string, root: Branch, o: Note = {}) => ({ kind: 'tree' as const, title, ...o, root: toPoint(root) as Node })

const Node: z.ZodType<Node> = z.lazy(() => z.strictObject({ ...point(60, 140).shape, tone: Tone, parts: z.array(Node).min(1).max(12).optional() }))
const flatten = (n: Node, depth = 0): { n: Node; depth: number }[] => [{ n, depth }, ...(n.parts ?? []).flatMap((p) => flatten(p, depth + 1))]
const LIMIT = { nodes: 32, depth: 4 }

export default block({
  schema: z.strictObject({ kind: z.literal('tree'), ...section, root: Node }).superRefine((t, ctx) => {
    const all = flatten(t.root)
    const bad = (message: string) => ctx.addIssue({ code: 'custom', path: ['root'], message })
    if (all.length > LIMIT.nodes) bad(`has ${all.length} parts, the limit is ${LIMIT.nodes}. Show one branch, or stop one level higher`)
    if (all.length < 3) bad('has almost no parts; use cards')
    if (Math.max(...all.map((a) => a.depth)) >= LIMIT.depth) bad(`is deeper than ${LIMIT.depth} levels. Make the deep branch a tree of its own`)
  }),
  say: (b) => flatten(b.root).map(({ n, depth }) => `${'  '.repeat(depth)}- ${say(n)}`),
  guide: {
    asks: 'What does it consist of?',
    use: 'Breaking a goal into work, a folder layout, an organisation, the causes behind a problem.',
    not: 'Parts that point at each other: `diagram`. One level only: `cards`.',
    rules: ['Up to 4 levels and 32 parts', '`branch(what, parts)` for anything that has parts, a string or a tone for a leaf', 'Reads from left to right'],
    example: `tree('What the pilot needs', branch(info('Pilot'), [
  branch('App', [good('Order screen'), warn('Closing times', 'Waits for the kitchens')]),
  branch('Kitchens', ['Test list', 'Phone number on the bag']),
  'One person to call',
]))`,
  },
  draw(b, pen, { x, y, w, key }) {
    const [hs, bs, pad] = [16, 14, 10]
    const gapX = 56
    const gapY = 10
    const all = flatten(b.root)
    const levels = Math.max(...all.map((a) => a.depth)) + 1
    const want = Array.from({ length: levels }, (_, d) =>
      Math.min(360, Math.max(120, ...all.filter((a) => a.depth === d).map(({ n }) => Math.max(pen.width(n.head, hs), n.body ? Math.min(260, pen.width(n.body, bs)) : 0) + pad * 2 + 4))),
    )
    const room = w - gapX * (levels - 1)
    const sum = want.reduce((a, v) => a + v, 0)
    const ws = want.map((v) => v * Math.min(1, room / sum))
    if (Math.min(...ws) < 100) {
      pen.problems.push(`${key}: ${levels} levels do not fit here. Give the tree the whole width, or stop one level higher`)
      return 0
    }
    const own = (n: Node, d: number) => pen.cardHeight(n, ws[d]!, hs, bs, pad)
    const tall = (n: Node, d: number): number => Math.max(own(n, d), (n.parts ?? []).reduce((a, p) => a + tall(p, d + 1) + gapY, -gapY))
    const left = (d: number) => x + ws.slice(0, d).reduce((a, v) => a + v + gapX, 0)
    let count = 0
    const place = (n: Node, d: number, from: number): El => {
      const h = own(n, d)
      const all = tall(n, d)
      const k = `${key}.part ${++count}`
      const box = pen.card(n, left(d), from + (all - h) / 2, ws[d]!, h, k, hs, bs, pad)
      const parts = n.parts ?? []
      let at = from + (all - parts.reduce((a, p) => a + tall(p, d + 1) + gapY, -gapY)) / 2
      for (const p of parts) {
        const child = place(p, d + 1, at)
        const [sx, sy, ey] = [box.x + box.width, box.y + h / 2, child.y + child.height / 2]
        const flatLine = Math.abs(ey - sy) < 1
        const l = pen.path(sx, sy, flatLine ? [[0, 0], [gapX, 0]] : [[0, 0], [gapX / 2, 0], [gapX / 2, ey - sy], [gapX, ey - sy]], { color: pen.style.tones.quiet.edge, width: 1.5 }, `${child.customData.reportKit.k}.line`, { type: 'arrow' })
        pen.bind(l, box, child)
        at += tall(p, d + 1) + gapY
      }
      return box
    }
    place(b.root, 0, y)
    return tall(b.root, 0)
  },
})
