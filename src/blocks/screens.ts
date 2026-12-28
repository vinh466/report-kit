import { z } from 'zod'
import { Tone, each, given, point, say, section, text, toPoint, type Note, type Point, type Text } from '../parts.ts'
import type { Pen } from '../pen.ts'
import { block } from './block.ts'

type Simple =
  | { part: 'heading'; text: string; sub?: string | undefined }
  | { part: 'text'; text: string }
  | { part: 'field'; label: string; value?: string | undefined }
  | { part: 'button'; text: string; tone: Tone }
  | { part: 'tabs'; names: string[]; on: string }
  | ({ part: 'item' } & Point)
  | { part: 'picture'; text: string }
type Row = { part: 'row'; parts: Simple[] }
type Stacked = (Simple | Row) & { pin?: string | undefined }
type Split = { part: 'split'; side: Stacked[]; main: Stacked[] }
export type Part = Stacked | Split
type Given = string | Part

const toPart = (p: Given): Part => (typeof p === 'string' ? { part: 'text', text: p } : p)

/** What a drawn screen is made of. A bare string is a line of text. */
export const ui = {
  heading: (text: string, sub?: string): Stacked => given({ part: 'heading' as const, text, sub }),
  /** A labelled input. */
  field: (label: string, value?: string): Stacked => given({ part: 'field' as const, label, value }),
  button: (text: string, tone: Tone = 'info'): Stacked => ({ part: 'button', text, tone }),
  tabs: (names: string[], on: string): Stacked => ({ part: 'tabs', names, on }),
  /** A row in a list, or a message. */
  item: (what: Text): Stacked => ({ part: 'item', ...toPoint(what) }),
  /** A grey field where a picture, a map or a chart will be. */
  picture: (text: string): Stacked => ({ part: 'picture', text }),
  /** Parts next to each other. */
  row: (...parts: Given[]): Stacked => ({ part: 'row', parts: parts.map(toPart) as Simple[] }),
  /** A narrow side and a wide main part: for a computer. */
  split: (side: Given[], main: Given[]): Split => ({ part: 'split', side: each(side, toPart) as Stacked[], main: each(main, toPart) as Stacked[] }),
  /** Numbers a part and explains it under the screens. */
  pin: (part: Given, why: string): Stacked => ({ ...(toPart(part) as Stacked), pin: why }),
}

type Screen = { name: string; on: 'phone' | 'computer'; parts: Given[] }
/** Screens that do not exist yet, or not like this. */
export const screens = (title: string, items: Screen[], o: Note = {}) => ({
  kind: 'screens' as const, title, ...o, items: each(items, (s) => ({ ...s, parts: each(s?.parts, toPart) })),
})

const pin = { pin: text(200).optional() }
const simple = {
  heading: { part: z.literal('heading'), text: text(60), sub: text(80).optional() },
  text: { part: z.literal('text'), text: text(160) },
  field: { part: z.literal('field'), label: text(40), value: text(60).optional() },
  button: { part: z.literal('button'), text: text(40), tone: Tone },
  tabs: { part: z.literal('tabs'), names: z.array(text(24)).min(2).max(5), on: z.string() },
  item: { part: z.literal('item'), ...point(80, 120).shape },
  picture: { part: z.literal('picture'), text: text(60) },
}
const [H, T, F, B, TB, I, P] = [simple.heading, simple.text, simple.field, simple.button, simple.tabs, simple.item, simple.picture] as const
const SimplePart = z.discriminatedUnion('part', [z.strictObject(H), z.strictObject(T), z.strictObject(F), z.strictObject(B), z.strictObject(TB), z.strictObject(I), z.strictObject(P)])
const RowPart = z.strictObject({ part: z.literal('row'), parts: z.array(SimplePart).min(2).max(4), ...pin })
const pinned = [
  z.strictObject({ ...H, ...pin }), z.strictObject({ ...T, ...pin }), z.strictObject({ ...F, ...pin }), z.strictObject({ ...B, ...pin }),
  z.strictObject({ ...TB, ...pin }), z.strictObject({ ...I, ...pin }), z.strictObject({ ...P, ...pin }), RowPart,
] as const
const StackedPart = z.discriminatedUnion('part', pinned)
const AnyPart = z.discriminatedUnion('part', [...pinned, z.strictObject({ part: z.literal('split'), side: z.array(StackedPart).min(1).max(14), main: z.array(StackedPart).min(1).max(14) })])

const sayPart = (p: Part | Simple, at: string): string[] => {
  const why = 'pin' in p && p.pin ? ` — ${p.pin}` : ''
  switch (p.part) {
    case 'heading': return [`${at}- # ${p.text}${p.sub ? ` / ${p.sub}` : ''}${why}`]
    case 'text': return [`${at}- ${p.text}${why}`]
    case 'field': return [`${at}- [${p.label}: ${p.value ?? ''}]${why}`]
    case 'button': return [`${at}- (${p.text})${why}`]
    case 'tabs': return [`${at}- tabs: ${p.names.map((n) => (n === p.on ? `*${n}*` : n)).join(' | ')}${why}`]
    case 'item': return [`${at}- ${say(p)}${why}`]
    case 'picture': return [`${at}- picture: ${p.text}${why}`]
    case 'row': return [`${at}- side by side:${why}`, ...p.parts.flatMap((q) => sayPart(q, `${at}  `))]
    case 'split': return [`${at}- side:`, ...p.side.flatMap((q) => sayPart(q, `${at}  `)), `${at}- main:`, ...p.main.flatMap((q) => sayPart(q, `${at}  `))]
  }
}

const GAP = 8
/** Draws one part and returns its height. */
function draw(p: Simple | Row, pen: Pen, x: number, y: number, w: number, key: string): number {
  const { style } = pen
  const edge = style.tones.plain
  const middle = (s: string, size: number, h: number, color: string, g: string, k: string) =>
    pen.text(x + 6, y + (h - pen.height(s, size, w - 12)) / 2, w - 12, s, size, color, k, { group: g, align: 'center' })
  switch (p.part) {
    case 'heading': {
      const used = pen.text(x, y, w, p.text, 18, style.ink, `${key}.text`)
      return p.sub ? used + 2 + pen.text(x, y + used + 2, w, p.sub, 13, style.faint, `${key}.sub`) : used
    }
    case 'text':
      return pen.text(x, y, w, p.text, 14, style.soft, `${key}.text`)
    case 'field': {
      const g = pen.group()
      const used = pen.text(x, y, w, p.label, 12, style.faint, `${key}.label`, { group: g }) + 3
      const h = Math.max(34, pen.height(p.value ?? ' ', 15, w - 20) + 14)
      pen.rect(x, y + used, w, h, { ...edge, corner: 5 }, key, g)
      if (p.value) pen.text(x + 10, y + used + (h - pen.height(p.value, 15, w - 20)) / 2, w - 20, p.value, 15, style.ink, `${key}.value`, { group: g })
      return used + h
    }
    case 'button': {
      const g = pen.group()
      const t = pen.tone(p.tone)
      const h = pen.height(p.text, 15, w - 12) + 20
      pen.rect(x, y, w, h, { ...t, width: p.tone === 'plain' ? 1 : 1.5, corner: 8 }, key, g)
      middle(p.text, 15, h, t.ink, g, `${key}.text`)
      return h
    }
    case 'tabs': {
      const tw = (w - 4 * (p.names.length - 1)) / p.names.length
      const h = Math.max(...p.names.map((n) => pen.height(n, 13, tw - 8))) + 14
      p.names.forEach((n, i) => {
        const g = pen.group()
        const t = pen.tone(n === p.on ? 'info' : 'plain')
        pen.rect(x + i * (tw + 4), y, tw, h, { ...t, width: 1, corner: 6 }, `${key}.tab ${i + 1}`, g)
        pen.text(x + i * (tw + 4) + 4, y + (h - pen.height(n, 13, tw - 8)) / 2, tw - 8, n, 13, t.ink, `${key}.tab ${i + 1}.text`, { group: g, align: 'center' })
      })
      return h
    }
    case 'item': {
      const h = pen.cardHeight(p, w, 14, 13, 9)
      pen.card(p, x, y, w, h, key, 14, 13, 9)
      return h
    }
    case 'picture': {
      const g = pen.group()
      const h = Math.max(90, Math.min(220, w * 0.5))
      const t = style.tones.quiet
      pen.rect(x, y, w, h, { fill: t.cell, edge: t.edge, line: 'dashed', corner: 5 }, key, g)
      middle(p.text, 14, h, t.ink, g, `${key}.text`)
      return h
    }
    case 'row': {
      const each = (w - GAP * (p.parts.length - 1)) / p.parts.length
      return Math.max(...p.parts.map((q, i) => draw(q, pen, x + i * (each + GAP), y, each, `${key}.${i + 1}`)))
    }
  }
}

export default block({
  schema: z
    .strictObject({ kind: z.literal('screens'), ...section, items: z.array(z.strictObject({ name: text(80), on: z.enum(['phone', 'computer']), parts: z.array(AnyPart).min(1).max(16) })).min(1).max(5) })
    .superRefine((b, ctx) => {
      b.items.forEach((s, i) => {
        const check = (p: Part | Simple, path: PropertyKey[]): void => {
          if (p.part === 'tabs' && !p.names.includes(p.on)) ctx.addIssue({ code: 'custom', path, message: `the open tab "${p.on}" is not one of ${p.names.join(', ')}` })
          if (p.part === 'row') p.parts.forEach((q, j) => check(q, [...path, 'parts', j]))
          if (p.part === 'split') {
            if (s.on === 'phone') ctx.addIssue({ code: 'custom', path, message: 'a phone has no room for a side part; use rows or a second screen' })
            for (const k of ['side', 'main'] as const) p[k].forEach((q, j) => check(q, [...path, k, j]))
          }
        }
        s.parts.forEach((p, j) => check(p as Part, ['items', i, 'parts', j]))
      })
    }),
  say: (b) => b.items.flatMap((s) => [`- ${s.name} (${s.on})`, ...s.parts.flatMap((p) => sayPart(p as Part, '  '))]),
  guide: {
    asks: 'What will the person see and press?',
    use: 'Screens to agree on before they are built. `ui.pin(part, why)` numbers a part and explains it under the screens.',
    not: 'A screen that exists: take a picture and use `shots`.',
    rules: ['Up to 4 phones, or 1 or 2 computers, in one row', 'Parts go from top to bottom: a string is text, and `ui` has heading, field, button, tabs, item, picture, row, split and pin', 'Write real words and real figures on them, no lorem ipsum', '`ui.split(side, main)` is for a computer only; `ui.row(…)` holds 2 to 4 parts'],
    example: `screens('Ordering takes three taps', [
  { name: 'Choose', on: 'phone', parts: [
    ui.heading('Friday', 'Closes at 10:00'),
    ui.tabs(['Soup', 'Salad', 'Warm'], 'Soup'),
    ui.pin(ui.item(good('Lentil soup', '6.50, two left')), 'Shows what is left, so nobody orders what is gone'),
    ui.item(quiet('Tomato soup', 'Sold out')),
    ui.button('Order one'),
  ] },
  { name: 'Done', on: 'phone', parts: [
    ui.heading('Ordered'),
    'Lentil soup, Friday, floor 3',
    ui.pin(ui.button('Cancel', 'plain'), 'Works until 10:00, then the button is gone'),
  ] },
])`,
  },
  draw(b, pen, { x, y, w, key }) {
    const gap = 32
    const phones = b.items.filter((s) => s.on === 'phone').length
    const computers = b.items.length - phones
    const PHONE = 300
    const left = w - phones * PHONE - gap * (b.items.length - 1)
    const cw = computers ? Math.min(1040, left / computers) : 0
    if (left < 0 || (computers && cw < 460)) {
      pen.problems.push(`${key}: ${phones} phones and ${computers} computers do not fit next to each other here. Make two blocks, or give this one the whole width`)
      return 0
    }
    const notes: string[] = []
    const { style } = pen
    const pad = 16
    let at = x
    let most = 0
    /** Phones in one row are equally tall. */
    let tallest = 0
    let names = 0
    const frames: (() => void)[] = []
    b.items.forEach((s, i) => {
      const k = `${key}.screen ${i + 1}`
      const sw = s.on === 'phone' ? PHONE : cw
      const nameH = pen.text(at, y, sw, s.name, 17, style.ink, `${k}.name`) + 8
      const top = y + nameH
      const frame = pen.rect(at, top, sw, 10, { fill: style.tones.plain.fill, edge: style.ink, width: 2, corner: s.on === 'phone' ? 22 : 8 }, k)
      const stack = (parts: Stacked[], px: number, py: number, pw: number, name: string): number => {
        const lane = parts.some((p) => p.pin) ? 28 : 0
        let used = 0
        parts.forEach((p, j) => {
          const h = draw(p, pen, px, py + used, pw - lane, `${name}.part ${j + 1}`)
          if (p.pin) {
            notes.push(p.pin)
            pen.pin(notes.length, px + pw - 22, py + used + Math.max(0, h / 2 - 12), k)
          }
          used += Math.max(h, p.pin ? 24 : 0) + (p.part === 'heading' ? 12 : 10)
        })
        return used - 10
      }
      let cy = top + pad + (s.on === 'phone' ? 6 : 0)
      const run: Stacked[] = []
      const flush = (n: number) => {
        if (run.length) cy += stack(run.splice(0), at + pad, cy, sw - pad * 2, `${k}.stack ${n}`) + 10
      }
      ;(s.parts as Part[]).forEach((p, j) => {
        if (p.part !== 'split') return void run.push(p)
        flush(j)
        const side = Math.max(170, (sw - pad * 2) * 0.27)
        const h = Math.max(stack(p.side, at + pad, cy, side, `${k}.side ${j + 1}`), stack(p.main, at + pad + side + 24, cy, sw - pad * 2 - side - 24, `${k}.main ${j + 1}`))
        pen.path(at + pad + side + 12, cy, [[0, 0], [0, h]], { color: style.rule }, `${k}.split ${j + 1}`)
        cy += h + 10
      })
      flush(99)
      const h = cy - 10 - top + pad + (s.on === 'phone' ? 6 : 0)
      frames.push(() => (frame.height = Math.max(h, s.on === 'phone' ? tallest : 0)))
      if (s.on === 'phone') tallest = Math.max(tallest, h)
      names = Math.max(names, nameH)
      most = Math.max(most, h)
      at += sw + gap
    })
    frames.forEach((f) => f())
    most += names
    return notes.length ? most + 20 + pen.pinNotes(notes, { x, y: y + most + 20, w, key }) : most
  },
})
