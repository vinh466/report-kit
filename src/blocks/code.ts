import { z } from 'zod'
import { flat, section, text, type Note } from '../parts.ts'
import { LINE, MONO } from '../scene.ts'
import { mix } from '../style.ts'
import { block } from './block.ts'

/** Something to copy, or a few lines to understand: commands, a config, a contract, the lines that matter. */
export const code = (title: string, text: string, o: Note & { marks?: { line: number; note: string }[] } = {}) => ({ kind: 'code' as const, title, ...o, text })

export default block({
  schema: z
    .strictObject({ kind: z.literal('code'), ...section, text: z.string().min(1).max(1500), marks: z.array(z.strictObject({ line: z.int().min(1), note: text(200) })).min(1).max(6).optional() })
    .superRefine((b, ctx) => {
      const lines = b.text.replace(/\n+$/, '').split('\n').length
      const seen = new Set<number>()
      b.marks?.forEach((m, i) => {
        if (m.line > lines) ctx.addIssue({ code: 'custom', path: ['marks', i], message: `points at line ${m.line}, the code has ${lines}` })
        if (seen.has(m.line)) ctx.addIssue({ code: 'custom', path: ['marks', i], message: `line ${m.line} has a mark already; put both remarks in one` })
        seen.add(m.line)
      })
    }),
  say: (b) => ['```', b.text.replace(/\n+$/, ''), '```', ...(b.marks ?? []).map((m, i) => `- (${i + 1}) line ${m.line}: ${flat(m.note)}`)],
  guide: {
    asks: 'What do I type? Or: which lines matter, and why?',
    use: 'Commands to copy, a config, the shape of a message. With `marks`, the few lines of source that carry a bug, a fix or a contract, each with its reason.',
    not: 'A whole file or a long diff: give the path, and show only the lines the reader must understand.',
    rules: ['Without marks it is `code(title, text)`', '`marks` numbers lines, counted from 1, and explains them under the code; up to 6', 'Lines are never wrapped: a line that is too long is refused, with the number of characters that fit'],
    example: `code('Why one order in fifty was lost', 'const open = now() < closing\\nawait check(user)\\nif (open) await save(order)', {
  marks: [{ line: 1, note: 'Looked at before the check' }, { line: 3, note: 'Used after it: by now the kitchen may be closed' }],
})`,
  },
  draw(b, pen, { x, y, w, key }) {
    const size = 17
    const pad = 18
    const gutter = b.marks ? 30 : 0
    const lines = b.text.replace(/\n+$/, '')
    const fits = Math.floor((w - pad * 2 - gutter) / (size * MONO))
    lines.split('\n').forEach((l, i) => l.length > fits && pen.problems.push(`${key}: line ${i + 1} has ${l.length} characters, ${fits} fit here`))
    const h = lines.split('\n').length * size * LINE + pad * 2
    const g = pen.group()
    pen.rect(x, y, w, h, { fill: pen.style.code.fill, edge: pen.style.code.fill }, key, g)
    const top = (line: number) => y + pad + (line - 1) * size * LINE
    for (const m of b.marks ?? []) pen.rect(x + 2, top(m.line), w - 4, size * LINE, { fill: mix(pen.style.code.ink, pen.style.code.fill, 0.18), corner: 0, under: true }, `${key}.line ${m.line}`, g)
    pen.text(x + pad + gutter, y + pad, w - pad * 2 - gutter, lines, size, pen.style.code.ink, `${key}.text`, { group: g, mono: true })
    if (!b.marks) return h
    b.marks.forEach((m, i) => pen.pin(i + 1, x + 10, top(m.line) - 1.5, key))
    return h + 16 + pen.pinNotes(b.marks.map((m) => m.note), { x, y: y + h + 16, w, key })
  },
})
