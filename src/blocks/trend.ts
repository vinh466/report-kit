import { z } from 'zod'
import { section, text, type Note } from '../parts.ts'
import { block } from './block.ts'

type Series = { name: string; values: (number | null)[] }
type Options = Note & { unit?: string; from?: number; limit?: { value: number; name: string } }

/** One to three lines over time. */
export const trend = (title: string, d: { x: string[]; series: Series[] }, o: Options = {}) => ({ kind: 'trend' as const, title, ...o, x: d.x, series: d.series })

/** Round steps for an axis, three to six of them. */
export function ticks(from: number, to: number): number[] {
  const raw = (to - from) / 4 || 1
  const ten = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * ten).find((s) => s >= raw * 0.999)!
  const out: number[] = []
  for (let i = Math.floor(from / step + 1e-9); ; i++) {
    out.push(Number((i * step).toPrecision(12)))
    if (i * step >= to - step * 1e-9) return out
  }
}

export default block({
  schema: z
    .strictObject({
      kind: z.literal('trend'),
      ...section,
      unit: text(20).optional(),
      from: z.number().optional(),
      limit: z.strictObject({ value: z.number(), name: text(40) }).optional(),
      x: z.array(text(20)).min(3).max(60),
      series: z.array(z.strictObject({ name: text(40), values: z.array(z.number().nullable()) })).min(1).max(3),
    })
    .superRefine((t, ctx) => {
      t.series.forEach((s, i) => {
        const bad = (message: string) => ctx.addIssue({ code: 'custom', path: ['series', i], message })
        if (s.values.length !== t.x.length) return bad(`has ${s.values.length} values for ${t.x.length} points in time; use null where nothing was measured`)
        const known = s.values.filter((v) => v !== null)
        if (known.length < 2) bad('needs at least two values')
        if (t.from !== undefined && known.some((v) => v < t.from!)) bad(`goes below ${t.from}, where the axis starts`)
      })
    }),
  say: (b) => [
    `| | ${b.x.join(' | ')} |`,
    `| --- |${b.x.map(() => ' --- |').join('')}`,
    ...b.series.map((s) => `| ${s.name}${b.unit ? ` (${b.unit})` : ''} | ${s.values.map((v) => v ?? '').join(' | ')} |`),
    ...(b.limit ? ['', `Line at ${b.limit.value}: ${b.limit.name}`] : []),
  ],
  guide: {
    asks: 'How did it change over time?',
    use: 'One to three measured series over at least three points in time. `limit` draws a line to stay under or reach.',
    not: 'Two points in time: `bars` with `was`. Series with different units: two charts, never two axes in one.',
    rules: ['3 to 60 points, up to 3 series; `null` leaves a gap where nothing was measured', 'The axis starts at 0 unless `from` says otherwise; use `from` when small changes matter, and say so in the note', 'Only the last value of each line is written out; put the point that matters in the title'],
    example: `trend('Wrong bags fell below the target in week 5', {
  x: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
  series: [{ name: 'Wrong or missing', values: [6.2, 5.8, 3.9, 2.4, 0.9, 0.7] }],
}, { unit: '%', limit: { value: 1, name: 'Target' } })`,
  },
  draw(b, pen, { x, y, w, key }) {
    const top = y
    const { style } = pen
    const known = b.series.flatMap((s) => s.values.filter((v) => v !== null))
    const low = b.from ?? Math.min(0, ...known, b.limit?.value ?? 0)
    const steps = ticks(low, Math.max(...known, b.limit?.value ?? low))
    const [y0, y1] = [b.from ?? steps[0]!, steps.at(-1)!]
    const marks = steps.filter((t) => t >= y0)
    const H = 260
    const left = Math.max(...marks.map((t) => pen.width(pen.number(t), 14))) + 12
    const ends = b.series.map((s) => {
      const at = s.values.findLastIndex((v) => v !== null)
      return { at, value: s.values[at]! }
    })
    const py = (v: number) => H - ((v - y0) / (y1 - y0 || 1)) * H
    // Names at the ends of the lines when they are far enough apart, else above the chart.
    const sorted = ends.map((e) => py(e.value)).sort((a, c) => a - c)
    const apart = sorted.every((v, i) => !i || v - sorted[i - 1]! >= 26) && ends.every((e) => e.at === b.x.length - 1)
    const endText = (i: number) => (apart && b.series.length > 1 ? `${b.series[i]!.name}: ${pen.number(ends[i]!.value, b.unit)}` : pen.number(ends[i]!.value, b.unit))
    const right = apart || b.series.length === 1 ? Math.max(...b.series.map((_, i) => pen.width(endText(i), 16))) + 22 : 16
    const cw = Math.min(1100, w - left - right)
    if (cw < 200) {
      pen.problems.push(`${key}: the chart is too narrow here. Shorten the names of the series, or give the block the whole width`)
      return 0
    }
    if (!apart || b.series.length === 1) {
      let at = x + left
      b.series.forEach((s, i) => {
        const name = b.series.length === 1 ? (b.unit ? `${s.name}, ${b.unit}` : s.name) : `${s.name}: ${pen.number(ends[i]!.value, b.unit)}`
        pen.path(at, y + 11, [[0, 0], [18, 0]], { color: style.series[i]!, width: 4 }, `${key}.line ${i + 1}.key`)
        pen.text(at + 26, y + 1, pen.width(name, 15) + 4, name, 15, style.soft, `${key}.line ${i + 1}.name`)
        at += 26 + pen.width(name, 15) + 32
      })
      y += 34
    } else y += 8
    const ox = x + left
    const px = (i: number) => (cw * i) / (b.x.length - 1)
    for (const t of marks) {
      pen.line(ox, y + py(t), cw, t === y0 ? style.faint : style.rule, `${key}.scale ${t}.line`)
      pen.text(x, y + py(t) - 9, left - 10, pen.number(t), 14, style.faint, `${key}.scale ${t}`, { align: 'right' })
    }
    const wide = Math.max(...b.x.map((t) => pen.width(t, 14))) + 14
    const every = Math.ceil(wide / (cw / (b.x.length - 1)))
    b.x.forEach((t, i) => {
      if (i % every) return
      const tw = pen.width(t, 14) + 2
      pen.text(ox + px(i) - tw / 2, y + H + 8, tw, t, 14, style.faint, `${key}.time ${i + 1}`)
    })
    if (b.limit) {
      pen.path(ox, y + py(b.limit.value), [[0, 0], [cw, 0]], { color: style.soft, width: 1.5, line: 'dashed' }, `${key}.limit`)
      const name = `${b.limit.name}: ${pen.number(b.limit.value, b.unit)}`
      const above = py(b.limit.value) > 24
      pen.text(ox + 6, y + py(b.limit.value) + (above ? -20 : 4), pen.width(name, 14) + 4, name, 14, style.soft, `${key}.limit.name`)
    }
    b.series.forEach((s, i) => {
      const color = style.series[i]!
      const parts: [number, number][][] = [[]]
      s.values.forEach((v, j) => (v === null ? parts.at(-1)!.length && parts.push([]) : parts.at(-1)!.push([px(j), py(v)])))
      parts.filter((p) => p.length).forEach((p, n) => {
        const [fx, fy] = p[0]!
        const k = `${key}.line ${i + 1}${n ? `.part ${n + 1}` : ''}`
        if (p.length === 1) pen.dot(ox + fx - 4, y + fy - 4, 8, color, style.page, k)
        else pen.path(ox + fx, y + fy, p.map(([a, c]) => [a - fx, c - fy]), { color, width: 2.5 }, k)
      })
      const e = ends[i]!
      pen.dot(ox + px(e.at) - 6, y + py(e.value) - 6, 12, color, style.page, `${key}.line ${i + 1}.end`)
      if (apart || b.series.length === 1) {
        const t = endText(i)
        const inside = px(e.at) + 14 + pen.width(t, 16) + 4 <= cw + right
        pen.text(ox + px(e.at) + (inside ? 14 : -pen.width(t, 16) - 14), y + py(e.value) - 10, pen.width(t, 16) + 4, t, 16, style.ink, `${key}.line ${i + 1}.value`)
      }
    })
    return y + H + 28 - top
  },
})
