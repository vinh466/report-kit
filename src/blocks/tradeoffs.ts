import { z } from 'zod'
import { each, flat, given, point, say, section, text, toPoint, type Note, type Text } from '../parts.ts'
import { GAP } from '../pen.ts'
import { block } from './block.ts'

type Way = { what: Text; gets: string[]; pays: string[]; fits?: string }

/** Ways to go, each with what it brings and what it costs. */
export const tradeoffs = (title: string, ways: Way[], o: Note = {}) => ({
  kind: 'tradeoffs' as const, title, ...o,
  items: each(ways, (i) => given({ ...toPoint(i?.what), gets: i?.gets, pays: i?.pays, fits: i?.fits })),
})

const WORDS = { vi: 'Hợp khi', en: 'Fits when' }
const lines = z.array(text(160)).min(1).max(4)

export default block({
  schema: z.strictObject({
    kind: z.literal('tradeoffs'),
    ...section,
    items: z.array(z.strictObject({ ...point(70, 200).shape, gets: lines, pays: lines, fits: text(160).optional() })).min(2).max(4),
  }),
  say: (b) => b.items.flatMap((i) => [`- ${say(i)}`, ...i.gets.map((t) => `  - gets: ${flat(t)}`), ...i.pays.map((t) => `  - pays: ${flat(t)}`), ...(i.fits ? [`  - fits when: ${flat(i.fits)}`] : [])]),
  guide: {
    asks: 'What do I gain, and what do I pay, with each way?',
    use: 'Two to four ways to go whose strong and weak points are of different kinds: designs, tools, orders of work.',
    not: 'Ways that can be held against the same criteria: `table`. A choice that one line explains: put the options straight into `decisions`.',
    rules: ['2 to 4 ways, side by side', 'Each has 1 to 4 `gets` and 1 to 4 `pays`: a way that costs nothing has not been thought through', 'Mark the one you would take with `good`; use the same names again in `decisions`'],
    example: `tradeoffs('Three ways to keep the list current', [
  { what: good('Reload every minute'), gets: ['Ready today', 'Nothing new to run'], pays: ['A change shows up to a minute late'], fits: 'A minute does not matter' },
  { what: 'Push each change', gets: ['The cook sees it at once'], pays: ['A week of work', 'One more service to watch'], fits: 'Changes come in the last minutes' },
])`,
  },
  draw(b, pen, { x, y, w, key }) {
    const n = b.items.length
    const cw = (w - GAP * (n - 1)) / n
    if (cw < 220) {
      pen.problems.push(`${key}: ${n} ways do not fit side by side here. Give the block the whole width`)
      return 0
    }
    const [pad, size, lead] = [16, 16, 20]
    const inner = cw - pad * 2
    const stack = (l: string[]) => l.reduce((h, t) => h + pen.height(t, size, inner - lead) + 6, 0)
    const fits = (t: string) => `${WORDS[pen.lang]}: ${t}`
    // The same kind of line starts at the same height in every box, so that the eye can go across.
    const most = (f: (i: (typeof b.items)[number]) => number) => Math.max(...b.items.map(f))
    const head = most((i) => pen.cardHeight(i, cw, 19, size, pad)) - pad
    const gets = most((i) => stack(i.gets))
    const pays = most((i) => stack(i.pays))
    const last = most((i) => (i.fits ? 8 + pen.height(fits(i.fits), 15, inner) : 0))
    const h = head + 10 + gets + 8 + pays + last + pad
    b.items.forEach((item, i) => {
      const k = `${key}.way ${i + 1}`
      const left = x + i * (cw + GAP)
      const box = pen.card(item, left, y, cw, h, k, 19, size, pad)
      const [group] = box.groupIds as string[]
      const t = pen.tone(item.tone)
      const put = (l: string[], at: number, sign: string, name: string) =>
        l.forEach((s, j) => {
          pen.text(left + pad, at, lead - 4, sign, size, t.text, `${k}.${name} ${j + 1}.sign`, { group: group! })
          at += pen.text(left + pad + lead, at, inner - lead, s, size, t.text, `${k}.${name} ${j + 1}`, { group: group! }) + 6
        })
      put(item.gets, y + head + 10, '+', 'gets')
      put(item.pays, y + head + 10 + gets + 8, '−', 'pays')
      if (item.fits) pen.text(left + pad, y + head + 10 + gets + 8 + pays + 8, inner, fits(item.fits), 15, t.ink, `${k}.fits`, { group: group! })
    })
    return h
  },
})
