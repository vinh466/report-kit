import { z } from 'zod'
import { section, type Note } from '../parts.ts'
import { LINE, MONO } from '../scene.ts'
import { block } from './block.ts'

/** Something to copy: commands, a config, a contract. */
export const code = (title: string, text: string, o: Note = {}) => ({ kind: 'code' as const, title, ...o, text })

export default block({
  schema: z.strictObject({ kind: z.literal('code'), ...section, text: z.string().min(1).max(1500) }),
  say: (b) => ['```', b.text.replace(/\n+$/, ''), '```'],
  guide: {
    asks: 'What do I type?',
    use: 'Commands to copy, a config, the shape of a message.',
    not: 'Source code to review: give the path and what to look for instead.',
    rules: ['Lines are never wrapped: a line that is too long is refused, with the number of characters that fit'],
    example: `code('Try it', 'npm install\\nnpm run dev      # opens http://localhost:5173')`,
  },
  draw(b, pen, { x, y, w, key }) {
    const size = 17
    const pad = 18
    const lines = b.text.replace(/\n+$/, '')
    const fits = Math.floor((w - pad * 2) / (size * MONO))
    lines.split('\n').forEach((l, i) => l.length > fits && pen.problems.push(`${key}: line ${i + 1} has ${l.length} characters, ${fits} fit here`))
    const h = lines.split('\n').length * size * LINE + pad * 2
    const g = pen.group()
    pen.rect(x, y, w, h, { fill: pen.style.code.fill, edge: pen.style.code.fill }, key, g)
    pen.text(x + pad, y + pad, w - pad * 2, lines, size, pen.style.code.ink, `${key}.text`, { group: g, mono: true })
    return h
  },
})
