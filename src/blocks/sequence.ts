import { z } from 'zod'
import { each, id, line, point, say, section, toPoint, type Note, type Text } from '../parts.ts'
import { block } from './block.ts'

type Step = [from: string, to: string, says: Text] | { at: string; note: Text }

/** Who says what to whom, from top to bottom. */
export const sequence = (title: string, d: { who: Record<string, Text>; steps: Step[] }, o: Note = {}) => ({
  kind: 'sequence' as const, title, ...o,
  who: Object.entries(d.who ?? {}).map(([id, t]) => ({ id, ...toPoint(t) })),
  steps: each(d.steps, (s) => (Array.isArray(s) ? { step: 'message' as const, from: s[0], to: s[1], ...toPoint(s[2]) } : { step: 'note' as const, at: s?.at, ...toPoint(s?.note) })),
})

const says = line(120).shape

export default block({
  schema: z
    .strictObject({
      kind: z.literal('sequence'),
      ...section,
      who: z.array(z.strictObject({ id, ...point(40, 80).shape })).min(2).max(7),
      steps: z
        .array(z.discriminatedUnion('step', [z.strictObject({ step: z.literal('message'), from: z.string(), to: z.string(), ...says }), z.strictObject({ step: z.literal('note'), at: z.string(), ...says })]))
        .min(1)
        .max(18),
    })
    .superRefine((q, ctx) => {
      const ids = new Set(q.who.map((p) => p.id))
      q.steps.forEach((s, i) => {
        const bad = (message: string) => ctx.addIssue({ code: 'custom', path: ['steps', i], message })
        for (const who of s.step === 'note' ? [s.at] : [s.from, s.to]) if (!ids.has(who)) bad(`"${who}" is not in who`)
        if (s.step === 'message' && s.from === s.to) bad(`${s.from} talks to itself; write a note: { at: '${s.from}', note: '…' }`)
      })
    }),
  say: (b) => [
    `Between: ${b.who.map((p) => `${p.id} = ${say(p)}`).join('; ')}`,
    ...b.steps.map((s, i) => `${i + 1}. ${s.step === 'note' ? `at ${s.at}` : `${s.from} → ${s.to}`}: ${say(s)}`),
  ],
  guide: {
    asks: 'Who does what in which order, and where can it break?',
    use: 'Calls between services, a handover between people, a login. Notes on a line say what happens inside, or what goes wrong there.',
    not: 'How the parts are connected, regardless of order: `diagram`. One party only: `flow`.',
    rules: ['2 to 7 parties, up to 18 steps', 'A step is `[from, to, text]`, or `{ at, note }` for something that happens at one party', 'Order the parties so that most arrows are short', 'A tone colours the arrow: `good` for the answer that ends well, `bad` for the one that does not'],
    example: `sequence('An order at 09:59', {
  who: { phone: 'Phone', api: info('API'), kitchen: 'Kitchen' },
  steps: [
    ['phone', 'api', 'Two soups for Friday'],
    { at: 'api', note: warn('Closes at 10:00, one minute left') },
    ['api', 'kitchen', 'List for Friday, at 10:05'],
    ['kitchen', 'api', bad('Printer is off')],
    ['api', 'phone', good('Ordered. We call the kitchen')],
  ],
})`,
  },
  draw(b, pen, { x, y, w, key }) {
    const top = y
    const { style } = pen
    const n = b.who.length
    const step = Math.min(480, w / n)
    if (step < 130) {
      pen.problems.push(`${key}: ${n} parties do not fit here. Give the block the whole width, or leave one out`)
      return 0
    }
    const hw = Math.min(260, step - 24)
    const mid = new Map(b.who.map((p, i) => [p.id, x + step * (i + 0.5)]))
    const hh = Math.max(...b.who.map((p) => pen.cardHeight(p, hw, 17, 14, 12)))
    const lines = b.who.map((p) => pen.path(mid.get(p.id)!, y + hh, [[0, 0], [0, 1]], { color: style.rule, width: 2, line: 'dashed' }, `${key}.line ${p.id}`))
    b.who.forEach((p) => pen.card(p, mid.get(p.id)! - hw / 2, y, hw, hh, `${key}.party ${p.id}`, 17, 14, 12))
    y += hh + 18
    const size = 15
    b.steps.forEach((s, i) => {
      const k = `${key}.step ${i + 1}`
      const t = pen.tone(s.tone)
      if (s.step === 'note') {
        const nw = Math.min(300, step - 16)
        const h = pen.height(s.head, size, nw - 24) + 14
        const g = pen.group()
        const look = s.tone === 'plain' ? pen.tone('quiet') : t
        pen.rect(mid.get(s.at)! - nw / 2, y, nw, h, { ...look, corner: 6, width: 1 }, k, g)
        pen.text(mid.get(s.at)! - nw / 2 + 12, y + 7, nw - 24, s.head, size, look.ink, `${k}.text`, { group: g, align: 'center' })
        y += h + 16
        return
      }
      const [a, c] = [mid.get(s.from)!, mid.get(s.to)!]
      const plain = s.tone === 'plain' || s.tone === 'quiet'
      const room = Math.abs(c - a) - 28
      const h = pen.height(s.head, size, room)
      pen.text(Math.min(a, c) + 14, y, room, s.head, size, plain ? style.ink : t.ink, `${k}.text`, { align: 'center' })
      y += h + 6
      const dir = Math.sign(c - a)
      pen.path(a + 3 * dir, y, [[0, 0], [c - a - 6 * dir, 0]], { color: plain ? style.soft : t.edge, width: 2 }, k, { type: 'arrow', head: true })
      y += 18
    })
    y += 2
    lines.forEach((l) => Object.assign(l, { height: y - l.y, points: [[0, 0], [0, y - l.y]] }))
    return y - top
  },
})
