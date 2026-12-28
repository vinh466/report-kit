import { z } from 'zod'
import { each, given, line, say, section, text, toPoint, type Note, type Text } from '../parts.ts'
import { block } from './block.ts'

type Span = { from: string; to?: string; what: Text }

/** Who or what does which work when. Lanes against a scale of days, weeks or hours. */
export const timeline = (title: string, d: { scale: string[]; lanes: { name: string; spans: Span[] }[] }, o: Note & { now?: string } = {}) => ({
  kind: 'timeline' as const, title, ...o, scale: d.scale,
  lanes: each(d.lanes, (l) => ({ ...l, spans: each(l?.spans, (s) => given({ from: s.from, to: s.to, ...toPoint(s.what) })) })),
})

export default block({
  schema: z
    .strictObject({
      kind: z.literal('timeline'),
      ...section,
      scale: z.array(text(16)).min(2).max(31),
      now: z.string().optional(),
      lanes: z
        .array(z.strictObject({ name: z.string().trim().max(60), spans: z.array(z.strictObject({ from: z.string(), to: z.string().optional(), ...line(90).shape })).min(1).max(12) }))
        .min(1)
        .max(14),
    })
    .superRefine((t, ctx) => {
      const at = new Map(t.scale.map((s, i) => [s, i]))
      if (at.size !== t.scale.length) ctx.addIssue({ code: 'custom', path: ['scale'], message: 'has the same name twice; spans need to tell them apart, as in "Mon 1" and "Mon 8"' })
      const known = (name: string, path: PropertyKey[]) => at.has(name) || (ctx.addIssue({ code: 'custom', path, message: `"${name}" is not on the scale` }), false)
      if (t.now !== undefined) known(t.now, ['now'])
      t.lanes.forEach((l, i) => {
        const taken: [number, number, string][] = []
        l.spans.forEach((s, j) => {
          const path = ['lanes', i, 'spans', j]
          if (!known(s.from, path) || (s.to !== undefined && !known(s.to, path))) return
          const [a, b] = [at.get(s.from)!, at.get(s.to ?? s.from)!]
          if (b < a) return ctx.addIssue({ code: 'custom', path, message: `ends (${s.to}) before it starts (${s.from})` })
          const other = taken.find(([p, q]) => a <= q && b >= p)
          if (other) ctx.addIssue({ code: 'custom', path, message: `overlaps «${other[2]}». Give one of them its own lane` })
          taken.push([a, b, s.head])
        })
      })
    }),
  say: (b) => [
    `Scale: ${b.scale.join(', ')}${b.now ? `. Now: ${b.now}` : ''}`,
    ...b.lanes.map((l) => `- ${l.name || '(same)'}: ${l.spans.map((s) => `${s.from}${s.to && s.to !== s.from ? `–${s.to}` : ''} ${say(s)}`).join('; ')}`),
  ],
  guide: {
    asks: 'What happens when, and what happens at the same time?',
    use: 'Plans, roadmaps, schedules, a day in the life, how an incident went. `now` marks the current column.',
    not: 'Steps without dates or overlap: `flow`. Do not make up dates; use "step 1", "step 2" on the scale when only the order is known.',
    rules: ['`scale` is the list of columns, each with its own name; `from` and `to` are names from it, both included', 'Without `to`, a span takes one column: use that for a milestone', 'Spans in one lane must not overlap', 'Up to 31 columns and 14 lanes'],
    example: `timeline('Two weeks to the pilot', {
  scale: ['Mon 5', 'Tue 6', 'Wed 7', 'Thu 8', 'Fri 9', 'Mon 12', 'Tue 13'],
  lanes: [
    { name: 'App', spans: [{ from: 'Mon 5', to: 'Wed 7', what: good('Order screen') }, { from: 'Thu 8', to: 'Mon 12', what: info('Closing times') }] },
    { name: 'Kitchens', spans: [{ from: 'Fri 9', to: 'Mon 12', what: warn('Test list, needs both cooks') }] },
    { name: 'Pilot', spans: [{ from: 'Tue 13', what: 'First real day' }] },
  ],
}, { now: 'Thu 8' })`,
  },
  draw(b, pen, { x, y, w, key }) {
    const top = y
    const { style } = pen
    const n = b.scale.length
    const named = b.lanes.some((l) => l.name)
    const nameW = named ? Math.min(240, w * 0.25, Math.max(...b.lanes.map((l) => pen.width(l.name, 16))) + 4) : 0
    const left = x + (named ? nameW + 16 : 0)
    const cw = (x + w - left) / n
    const col = new Map(b.scale.map((s, i) => [s, i]))
    const size = 15
    const pad = 10
    const boxW = (s: { from: string; to?: string | undefined }) => (col.get(s.to ?? s.from)! - col.get(s.from)! + 1) * cw - 4
    const heights = b.lanes.map((l) => Math.max(pen.height(l.name || ' ', 16, nameW || 100), ...l.spans.map((s) => pen.height(s.head, size, boxW(s) - pad * 2) + 14)) + 8)
    b.lanes.forEach((l) =>
      l.spans.forEach((s) => {
        const longest = Math.max(...s.head.split(/\s/).map((word) => pen.width(word, size)))
        if (longest > boxW(s) - pad * 2) pen.problems.push(`${key}: «${s.head}» does not fit in ${s.to && s.to !== s.from ? `${s.from} to ${s.to}` : s.from}. Use shorter words, or fewer columns`)
      }),
    )
    if (pen.problems.length) return 0
    const total = heights.reduce((a, h) => a + h, 0)
    const now = b.now === undefined ? undefined : col.get(b.now)
    if (now !== undefined) pen.rect(left + now * cw, y - 2, cw, 28 + total + 4, { fill: style.tones.info.fill, corner: 6, under: true }, `${key}.now`)
    const every = Math.ceil((Math.max(...b.scale.map((s) => pen.width(s, 14))) + 8) / cw)
    b.scale.forEach((s, i) => {
      if (i !== now && (i % every || (now !== undefined && Math.abs(i - now) < every))) return
      const tw = pen.width(s, 14) + 2
      const at = every > 1 ? Math.min(left + i * cw + 2, x + w - tw) : left + i * cw + (cw - tw) / 2
      pen.text(at, y + 2, tw, s, 14, i === now ? style.tones.info.ink : style.faint, `${key}.scale ${s}`)
    })
    y += 28
    b.lanes.forEach((l, li) => {
      const k = `${key}.lane ${li + 1}`
      const h = heights[li]!
      pen.line(x, y, w, style.rule, `${k}.rule`)
      if (l.name) pen.text(x, y + (h - pen.height(l.name, 16, nameW)) / 2, nameW, l.name, 16, style.ink, `${k}.name`)
      l.spans.forEach((s, si) => {
        const g = pen.group()
        const t = pen.tone(s.tone)
        const bx = left + col.get(s.from)! * cw + 2
        pen.rect(bx, y + 4, boxW(s), h - 8, { ...t, corner: 6 }, `${k}.span ${si + 1}`, g)
        pen.text(bx + pad, y + 4 + (h - 8 - pen.height(s.head, size, boxW(s) - pad * 2)) / 2, boxW(s) - pad * 2, s.head, size, t.ink, `${k}.span ${si + 1}.text`, { group: g })
      })
      y += h
    })
    return y - top
  },
})

