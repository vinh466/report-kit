// How a board looks. A style is data: it travels inside the snapshot, and a project can bring its own.
import { z } from 'zod'
import { TONES, type Tone } from './parts.ts'

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'write a colour as #rrggbb')
const ToneLook = z.strictObject({
  /** Boxes. */
  fill: hex, edge: hex, ink: hex, text: hex,
  /** Behind a table cell. */
  cell: hex,
  line: z.enum(['solid', 'dashed', 'dotted']),
  width: z.number().min(1).max(4),
})
export type ToneLook = z.infer<typeof ToneLook>

export const Style = z
  .strictObject({
    /** `sans` is Arial's twin, `round` is Nunito. The hand-written fonts of Excalidraw have no Vietnamese. */
    font: z.enum(['sans', 'round']),
    /** 0 is drawn with a ruler, 1 by hand. */
    rough: z.union([z.literal(0), z.literal(1)]),
    corner: z.number().min(0).max(24),
    page: hex, ink: hex, soft: hex, faint: hex, rule: hex,
    tones: z.strictObject({ plain: ToneLook, good: ToneLook, warn: ToneLook, bad: ToneLook, info: ToneLook, quiet: ToneLook }),
    /** Up to three things told apart in one chart. */
    series: z.tuple([hex, hex, hex]),
    code: z.strictObject({ fill: hex, ink: hex }),
  })
  .superRefine((s, ctx) => {
    const need = (path: string[], what: string, ink: string, on: string, least: number) => {
      const c = contrast(ink, on)
      if (c < least) ctx.addIssue({ code: 'custom', path, message: `${what} ${ink} on ${on} is hard to read: contrast ${c.toFixed(1)}, it needs ${least}` })
    }
    need(['ink'], 'text', s.ink, s.page, 4.5)
    need(['soft'], 'text', s.soft, s.page, 4.5)
    need(['faint'], 'text', s.faint, s.page, 4.5)
    need(['code'], 'code', s.code.ink, s.code.fill, 4.5)
    for (const t of TONES) {
      need(['tones', t], 'the title', s.tones[t].ink, s.tones[t].fill, 4.5)
      need(['tones', t], 'the text', s.tones[t].text, s.tones[t].fill, 4.5)
      need(['tones', t], 'the cell text', cellInk(s.tones[t]), s.tones[t].cell, 4.5)
    }
  })
export type Style = z.infer<typeof Style>

const channels = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const light = (h: string) => {
  const [r, g, b] = channels(h).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
/** `share` of `a`, the rest `b`. */
export const mix = (a: string, b: string, share: number) => toHex(channels(a).map((v, i) => v * share + channels(b)[i]! * (1 - share)))
/** A cell is lighter than a box, so a light title has to turn dark on it. */
export const cellInk = (t: ToneLook) => (contrast(t.ink, t.cell) >= 4.5 ? t.ink : t.edge)

const INK = '#1e1e1e'
const tone = (fill: string, edge: string, ink: string, cell: string, o: Partial<ToneLook> = {}): ToneLook => ({ fill, edge, ink, cell, text: INK, line: 'solid', width: 2, ...o })

const clean: Style = {
  font: 'sans', rough: 0, corner: 10,
  page: '#ffffff', ink: INK, soft: '#495057', faint: '#6c757d', rule: '#dee2e6',
  tones: {
    plain: tone('#ffffff', '#ced4da', INK, '#ffffff', { width: 1 }),
    good: tone('#ebfbee', '#2f9e44', '#237032', '#d3f9d8'),
    warn: tone('#fff9db', '#f08c00', '#9c5700', '#fff3bf'),
    bad: tone('#fff5f5', '#e03131', '#c92a2a', '#ffe3e3'),
    info: tone('#e7f5ff', '#1971c2', '#1864ab', '#d0ebff'),
    quiet: tone('#f8f9fa', '#adb5bd', '#495057', '#f1f3f5'),
  },
  series: ['#257de0', '#f47230', '#00b894'],
  code: { fill: '#212529', ink: '#d8f5a2' },
}

/** Tones differ by line and by lightness, so they survive a black and white printer and colour blindness. */
const ink: Style = {
  ...clean,
  corner: 4,
  tones: {
    plain: tone('#ffffff', '#adb5bd', INK, '#ffffff', { width: 1 }),
    good: tone('#ffffff', '#1e1e1e', INK, '#ffffff'),
    warn: tone('#ffffff', '#1e1e1e', INK, '#e9ecef', { line: 'dashed' }),
    bad: tone('#343a40', '#1e1e1e', '#ffffff', '#ced4da', { text: '#ffffff' }),
    info: tone('#e9ecef', '#495057', INK, '#f1f3f5'),
    quiet: tone('#ffffff', '#868e96', '#495057', '#ffffff', { line: 'dotted', width: 1 }),
  },
  series: ['#1e1e1e', '#868e96', '#ced4da'],
}

export const styles = {
  /** Default. */
  clean,
  /** Drawn by hand: says that everything on it is still open. */
  sketch: { ...clean, font: 'round', rough: 1, corner: 14 } satisfies Style as Style,
  /** For a printer. */
  ink,
}
export type StyleName = keyof typeof styles

/** A style around one colour of your own: what the board is about, and the first line of a chart, take it. */
export function brand(color: string, base: Style | StyleName = 'clean'): Style {
  const s = typeof base === 'string' ? styles[base] : base
  if (!hex.safeParse(color).success) return { ...s, tones: { ...s.tones, info: { ...s.tones.info, edge: color } } }
  const fill = mix(color, s.page, 0.08)
  const cell = mix(color, s.page, 0.18)
  let ink = color
  while (Math.min(contrast(ink, fill), contrast(ink, cell)) < 4.5 && light(ink) > 0.001) ink = mix(ink, '#000000', 0.92)
  return { ...s, tones: { ...s.tones, info: { ...s.tones.info, fill, cell, edge: color, ink } }, series: [color, s.series[1], s.series[2]] }
}

export const toneOf = (s: Style, t: Tone | undefined): ToneLook => s.tones[t ?? 'plain']
