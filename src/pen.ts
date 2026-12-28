// What a block draws with: the scene, the look, and the shapes that more than one block needs.
import type { Point, Tone } from './parts.ts'
import { Scene, type El, type Measure } from './scene.ts'
import { cellInk, type Style, type ToneLook } from './style.ts'

export const GAP = 16
/** Longer lines than this are hard to follow. */
export const READABLE = 1100
/** Excalidraw's numbers for its fonts: Helvetica, Nunito. */
export const FAMILY = { sans: 2, round: 6 } as const

export type Sizes = Record<string, { width: number; height: number }>
/** Where a block may draw. `key` is what its elements are called in `report-kit read`. */
export type Place = { x: number; y: number; w: number; key: string }
export type Lang = 'vi' | 'en'

const sum = (a: number[]) => a.reduce((n, v) => n + v, 0)
/** Lines that start with "- " become bullets. */
const bullets = (t: string) => t.replace(/^- /gm, '• ')

export class Pen extends Scene {
  problems: string[] = []
  /** How wide each picture is shown, to shrink the file to what is needed. */
  shown: Record<string, number> = {}
  style: Style
  lang: Lang
  sizes: Sizes
  #groups = 0
  constructor(measure: Measure, style: Style, lang: Lang, sizes: Sizes) {
    super(measure, { family: FAMILY[style.font], rough: style.rough, corner: style.corner })
    this.style = style
    this.lang = lang
    this.sizes = sizes
  }

  group = () => `g${++this.#groups}`
  tone = (t: Tone | undefined): ToneLook => this.style.tones[t ?? 'plain']
  number = (n: number, unit?: string) => {
    const s = n.toLocaleString(this.lang === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 2 })
    return unit ? (/^[%×°]/.test(unit) ? s + unit : `${s} ${unit}`) : s
  }

  cardHeight(p: Point, w: number, hs = 19, bs = 16, pad = 16): number {
    return pad * 2 + this.height(p.head, hs, w - pad * 2) + (p.body ? 8 + this.height(bullets(p.body), bs, w - pad * 2) : 0)
  }

  /** A box with a title and maybe a text, held together as a group. */
  card(p: Point, x: number, y: number, w: number, h: number, key: string, hs = 19, bs = 16, pad = 16): El {
    const t = this.tone(p.tone)
    const g = this.group()
    const box = this.rect(x, y, w, h, t, key, g)
    const used = this.text(x + pad, y + pad, w - pad * 2, p.head, hs, t.ink, `${key}.head`, { group: g })
    if (p.body) this.text(x + pad, y + pad + used + 8, w - pad * 2, bullets(p.body), bs, t.text, `${key}.body`, { group: g })
    return box
  }

  /** Rows of text. Column widths are the ones that make the table shortest. */
  grid(head: string[], rows: Point[][], { x, y, w, key }: Place): number {
    const size = 17
    const pad = 12
    const natural = head.map((h, c) => Math.max(this.width(h, 15), ...rows.map((r) => Math.max(...r[c]!.head.split('\n').map((l) => this.width(l, size))))) + pad * 2 + 2)
    const least = head.map((h, c) => Math.max(...[h, ...rows.map((r) => r[c]!.head)].flatMap((t) => t.split(/\s/)).map((word) => Math.min(260, this.width(word, size)))) + pad * 2 + 2)
    const rowHeight = (r: Point[], ws: number[]) => Math.max(...r.map((c, i) => this.height(c.head, size, ws[i]! - pad * 2))) + pad * 2
    let ws: number[]
    if (sum(natural) <= w) {
      const k = Math.min(w / sum(natural), 1.4)
      ws = natural.map((n) => n * k)
    } else {
      const spare = w - sum(least)
      if (spare < 0) {
        this.problems.push(`${key}: the table does not fit in ${Math.round(w)} px. Drop a column, or give it the whole width`)
        return 0
      }
      const want = natural.map((n, i) => n - least[i]!)
      ws = least.map((n, i) => n + (spare * want[i]!) / sum(want))
      // Shortest first; among equals, the one that breaks the fewest cells.
      const total = (v: number[]) => sum(rows.map((r) => rowHeight(r, v) * 1000 + sum(r.map((c, i) => this.height(c.head, size, v[i]! - pad * 2)))))
      let best = total(ws)
      for (const step of [160, 80, 40, 20, 10])
        for (let moved = true; moved; ) {
          moved = false
          for (let a = 0; a < ws.length; a++)
            for (let b = 0; b < ws.length; b++) {
              if (a === b || ws[a]! - step < least[a]!) continue
              const tryIt = ws.map((v, i) => (i === a ? v - step : i === b ? v + step : v))
              const t = total(tryIt)
              if (t < best) [ws, best, moved] = [tryIt, t, true]
            }
        }
    }
    const xs = ws.map((_, i) => x + sum(ws.slice(0, i)))
    const top = y
    const headHeight = Math.max(...head.map((h, i) => (h ? this.height(h, 15, ws[i]! - pad * 2) : 0)))
    head.forEach((h, i) => h && this.text(xs[i]! + pad, y, ws[i]! - pad * 2, h, 15, this.style.faint, `${key}.head.${i + 1}`))
    y += headHeight + 8
    rows.forEach((r, ri) => {
      this.line(x, y, sum(ws), this.style.rule, `${key}.rule.${ri + 1}`)
      const h = rowHeight(r, ws)
      r.forEach((c, ci) => {
        const k = `${key}.row ${ri + 1}.${ci + 1}`
        const t = this.tone(c.tone)
        const g = c.tone === 'plain' ? undefined : this.group()
        if (g) this.rect(xs[ci]! + 2, y + 3, ws[ci]! - 4, h - 6, { fill: t.cell }, `${k}.fill`, g)
        if (c.head) this.text(xs[ci]! + pad, y + pad, ws[ci]! - pad * 2, c.head, size, g ? cellInk(t) : this.style.ink, k, g ? { group: g } : {})
      })
      y += h
    })
    return y - top
  }

  /** A numbered dot. The same number stands before the remark that explains it. */
  pin(n: number, x: number, y: number, key: string): void {
    const t = this.style.tones.bad
    const g = this.group()
    this.dot(x, y, 24, t.edge, this.style.page, `${key}.pin ${n}`, g)
    this.text(x + 1, y + 3, 22, String(n), 14, '#ffffff', `${key}.pin ${n}.number`, { group: g, align: 'center' })
  }

  /** The remarks that belong to pins, in two columns when there is room. Returns the height. */
  pinNotes(notes: string[], { x, y, w, key }: Place): number {
    if (!notes.length) return 0
    const cols = w > 900 && notes.length > 2 ? 2 : 1
    const cw = (w - 40 * (cols - 1)) / cols
    const per = Math.ceil(notes.length / cols)
    const used = Array(cols).fill(0)
    notes.forEach((t, i) => {
      const c = Math.floor(i / per)
      const at = y + used[c]
      this.pin(i + 1, x + c * (cw + 40), at, `${key}.note`)
      used[c] += Math.max(24, this.text(x + c * (cw + 40) + 34, at + 2, Math.min(cw - 34, READABLE), t, 16, this.style.ink, `${key}.note ${i + 1}`)) + 10
    })
    return Math.max(...used) - 10
  }
}
