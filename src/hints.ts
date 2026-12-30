// What a reader would find weak in a board that is otherwise allowed. Advice after a render, never a refusal:
// a hint names the place and the block that would show it, and stays silent when in doubt.
import type { Point } from './parts.ts'
import { sectionNumbers, type Board, type Leaf } from './spec.ts'

/** "12", "4.100 USD", "3,1 %": the figure and its unit. Not a date, a range or "2 of 3". */
const AMOUNT = /^[~≈]?\s*(\d[\d.,]*)\s*([^\d\s/:–-][^\d]{0,14})?$/
/** A table that is a questionnaire. */
const ASKS = /bạn (chọn|chốt|quyết)|cần chốt|you (choose|decide|pick)|to settle/i
const PICK = /\((đề xuất|proposed|recommended)\)/i
const ARROWS = /(→|->|=>)[^→]*?(→|->|=>)/

export function hints(b: Board): string[] {
  const out: string[] = []
  const numbers = sectionNumbers(b)
  const leaves = b.body.flatMap((x): Leaf[] => (x.kind === 'columns' ? x.columns.flat() : [x]))
  const at = (l: Leaf) => (numbers.has(l) ? `section ${numbers.get(l)} «${l.title}»` : `the ${l.kind} without a title`)

  for (const l of leaves) {
    if (l.title && l.kind !== 'code' && l.kind !== 'list' && l.title.split(/\s+/).length <= 2) out.push(`${at(l)}: the title names a topic. Say what the section found`)
    if (l.kind === 'table') {
      const column = l.head.findIndex((_, c) => c > 0 && l.rows.length >= 3 && sameUnit(l.rows.map((r) => r[c]!.head)))
      if (column > 0 && l.head.length <= 3) out.push(`${at(l)}: the column «${l.head[column]}» holds amounts of one kind. If their size is the point, \`bars\` shows it`)
    }
    const chain = texts(l).find((t) => ARROWS.test(t))
    if (chain && l.kind !== 'code') out.push(`${at(l)}: "${short(chain)}" is a drawing written as text. If the reader must follow it, make it a \`flow\` or a \`diagram\``)
    if (l.kind === 'cards' && l.items.length >= 4 && l.items.every((i) => i.tone === l.items[0]!.tone && i.tone !== 'plain' && i.tone !== 'quiet')) out.push(`${at(l)}: every card has the tone ${l.items[0]!.tone}, so the colour says nothing. Keep it for the one that differs, or use plain`)
  }

  const titled = leaves.filter((l) => l.title)
  for (const kind of new Set(titled.map((l) => l.kind))) {
    const n = titled.filter((l) => l.kind === kind).length
    if (titled.length >= 4 && n > titled.length / 2 && kind !== 'shots') out.push(`${n} of ${titled.length} sections are \`${kind}\`. Is one of them about order, amount, time or connection? Then \`flow\`, \`bars\`, \`timeline\` or \`diagram\` is read faster`)
  }

  const asks = leaves.find((l) => l.kind === 'table' && (ASKS.test(l.title) || l.head.some((h) => PICK.test(h))))
  if (asks && !b.decisions.length) out.push(`${at(asks)}: this asks the reader to choose, but no \`decisions\` are given. There, each question takes \`options\` A, B, C, and \`report-kit read\` knows that they are open`)
  if (b.decisions.length && !b.next.length) out.push('the reader must settle something, but not what follows from it. Add `next`: what you do now, and what waits for which answer')
  const waited = new Set(b.next.flatMap((n) => n.after?.split(' ') ?? []))
  if (b.next.length) b.decisions.forEach((d, i) => !waited.has(`D${i + 1}`) && out.push(`nothing in \`next\` waits for D${i + 1} «${short(d.ask)}». Say what its answer sets off, or do not ask`))
  return out
}

const short = (s: string) => (s.length > 60 ? `${s.slice(0, 59)}…` : s).replace(/\n/g, ' ')

function sameUnit(cells: string[]): boolean {
  const all = cells.map((c) => c.trim().match(AMOUNT))
  return all.every(Boolean) && new Set(all.map((m) => (m![2] ?? '').trim())).size === 1
}

/** Every text of a block that a reader sees as running text. */
function texts(l: Leaf): string[] {
  const of = (p: Point | string) => (typeof p === 'string' ? [p] : [p.head, p.body ?? ''])
  switch (l.kind) {
    case 'table':
      return l.rows.flat().flatMap(of)
    case 'cards':
    case 'flow':
    case 'list':
      return l.items.flatMap(of)
    default:
      return l.note ? [l.note] : []
  }
}
