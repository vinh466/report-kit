// The pieces every block's schema is made of.
import { z } from 'zod'

export const text = (max: number) => z.string().trim().min(1).max(max)
export const id = z.string().regex(/^[a-zA-Z][\w-]*$/, 'use letters, digits, - and _, starting with a letter')

export const TONES = ['plain', 'good', 'warn', 'bad', 'info', 'quiet'] as const
export const Tone = z.enum(TONES)
export type Tone = z.infer<typeof Tone>

/** A title, maybe a text under it, and what the reader should make of it. */
export type Point = { tone: Tone; head: string; body?: string | undefined }
export const point = (head: number, body: number) => z.strictObject({ tone: Tone, head: text(head), body: text(body).optional() })
/** Where there is room for one text only. */
export const line = (head: number) => point(head, 240).refine((p) => p.body === undefined, 'takes one text here, not a title and a body')

/** What every block has. An empty title continues the block above. */
export const section = { title: z.string().trim().max(110), note: text(260).optional() }

// ---- what the author's functions are made of ----

/** A text, a tone, or `[title, text]`: models write the last one by themselves. */
export type Text = string | Point | [head: string, body: string]
export type Note = { note?: string }
export const toPoint = (t: Text): Point => {
  if (typeof t === 'string') return { tone: 'plain', head: t }
  if (Array.isArray(t) && t.length === 2 && t.every((s) => typeof s === 'string')) return { tone: 'plain', head: t[0], body: t[1] }
  return t as Point
}
/** Leaves anything that is not a list alone: the schema then says what is wrong with it. */
export const each = <T, U>(list: readonly T[], f: (t: T, i: number) => U): U[] => (Array.isArray(list) ? list.map(f) : (list as any))
/** Drops what was not given, so that a board stays small and plain. */
export const given = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

// ---- how a block reads as text ----

const TAG: Record<Tone, string> = { plain: '', good: '[good] ', warn: '[warn] ', bad: '[bad] ', info: '[info] ', quiet: '[quiet] ' }
export const flat = (s: string) => s.replace(/\s*\n\s*/g, ' / ')
export const say = (p: Point) => `${TAG[p.tone]}${flat(p.head)}${p.body ? `: ${flat(p.body)}` : ''}`
export const tag = (t: Tone | undefined) => TAG[t ?? 'plain']
export const row = (cells: string[]) => `| ${cells.map((c) => c.replaceAll('|', '\\|')).join(' | ')} |`
