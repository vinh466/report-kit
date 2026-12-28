import { z } from 'zod'
import { each, flat, given, section, text, type Note } from '../parts.ts'
import { block } from './block.ts'

type Pin = { x: number; y: number; text: string }
type Shot = [file: string, caption: string, text?: string] | { file: string; caption: string; text?: string; pins?: Pin[] }

/** Pictures in one row. Paths are relative to the board file. Pins point at places, in percent from the top left. */
export const shots = (title: string, items: Shot[], o: Note = {}) => ({
  kind: 'shots' as const, title, ...o,
  items: each(items, (i) => (Array.isArray(i) ? given({ file: i[0], caption: i[1], text: i[2] }) : i)) as { file: string; caption: string; text?: string | undefined; pins?: Pin[] | undefined }[],
})

const percent = z.number().min(0).max(100)

export default block({
  schema: z.strictObject({
    kind: z.literal('shots'),
    ...section,
    items: z
      .array(z.strictObject({ file: text(400), caption: text(110), text: text(260).optional(), pins: z.array(z.strictObject({ x: percent, y: percent, text: text(200) })).max(8).optional() }))
      .min(1)
      .max(6),
  }),
  say(b) {
    let n = 0
    return b.items.flatMap((s) => [
      `- picture ${s.file}: ${flat(s.caption)}${s.text ? `. ${flat(s.text)}` : ''}`,
      ...(s.pins ?? []).map((p) => `  - (${++n}) at ${p.x}% ${p.y}%: ${flat(p.text)}`),
    ])
  },
  guide: {
    asks: 'What does it really look like?',
    use: 'Screenshots, photos, charts from another tool. Pins number the places to look at. Anything the blocks cannot draw goes here as a picture.',
    not: 'A screen that does not exist yet: `screens`.',
    rules: ['1 to 6 pictures: png, jpg, webp or gif, in one row, all of one height', 'Paths are relative to the board file', 'A pin is `x` and `y` in percent from the top left of its picture; the numbers are given for you', 'Pictures are shrunk to twice the size they are shown at'],
    example: `shots('The order screen after the change', [
  { file: 'pictures/order.png', caption: 'Phone, 390 px wide', pins: [{ x: 50, y: 14, text: 'The closing time is now the first thing you see' }] },
  ['pictures/kitchen.png', 'What the kitchen gets', 'One list, sorted by floor'],
])`,
  },
  draw(b, pen, { x, y, w, key }) {
    const gap = 24
    const ratio = b.items.map((i) => pen.sizes[i.file]!.width / pen.sizes[i.file]!.height)
    const h = Math.min(620, (w - gap * (ratio.length - 1)) / ratio.reduce((n, r) => n + r, 0))
    const notes: string[] = []
    let left = x
    let most = 0
    b.items.forEach((item, i) => {
      const iw = h * ratio[i]!
      const g = pen.group()
      const k = `${key}.shot ${i + 1}`
      pen.shown[item.file] = Math.max(pen.shown[item.file] ?? 0, iw)
      pen.image(left, y, iw, h, item.file, k, g)
      pen.add('rectangle', left, y, iw, h, { strokeColor: pen.style.rule }, { k: `${k}.frame` }, g)
      for (const p of item.pins ?? []) {
        notes.push(p.text)
        const inside = (v: number, most: number) => Math.min(Math.max(v - 12, 2), most - 26)
        pen.pin(notes.length, left + inside((iw * p.x) / 100, iw), y + inside((h * p.y) / 100, h), k)
      }
      let used = h + 10
      used += pen.text(left, y + used, iw, item.caption, 18, pen.style.ink, `${k}.caption`, { group: g })
      if (item.text) used += 4 + pen.text(left, y + used + 4, iw, item.text, 16, pen.style.soft, `${k}.text`, { group: g })
      most = Math.max(most, used)
      left += iw + gap
    })
    return notes.length ? most + 20 + pen.pinNotes(notes, { x, y: y + most + 20, w, key }) : most
  },
})
