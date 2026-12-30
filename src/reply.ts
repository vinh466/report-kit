// How a reader answers a board, and what an answer covers. The board shows it, and `report-kit read` says it.
import { flat } from './parts.ts'
import type { Board, Decision } from './spec.ts'
import type { Lang } from './pen.ts'

export const letter = (i: number) => 'ABCD'[i]!
/** The letter of the proposed option. */
export const proposed = (d: Decision) => letter(d.options!.findIndex((o) => o.tone === 'good'))

/** One line that says what to type back. "ok" takes every proposal, except where an answer by name is asked for. */
export function howToReply(b: Board, lang: Lang = b.lang): string {
  if (!b.decisions.length) return ''
  const all = b.decisions.map((d, i) => ({ d, id: `D${i + 1}` }))
  const alone = all.filter((x) => x.d.byName)
  const rest = all.filter((x) => !x.d.byName)
  const yes = lang === 'vi' ? 'có' : 'yes'
  const answer = ({ d, id }: (typeof all)[number]) => `"${id} ${d.options ? proposed(d) : yes}"`
  const first = rest[0] ?? all[0]!
  const other = first.d.options ? letter(first.d.options.findIndex((o) => o.tone !== 'good')) : lang === 'vi' ? 'không, vì …' : 'no, because …'
  const more = rest.length > 1 ? (lang === 'vi' ? ', còn lại ok' : ', the rest ok') : ''
  const ids = (l: typeof all) => l.map((x) => x.id).join(', ')
  const parts =
    lang === 'vi'
      ? [
          rest.length && `Trả lời "ok" là theo ${alone.length ? `đề xuất ở ${ids(rest)}` : 'mọi đề xuất'}.`,
          alone.length && `${ids(alone)} khó quay lại, nên cần nói riêng: ${alone.map(answer).join(', ')}.`,
          `Muốn khác thì nói, ví dụ "${first.id} ${other}${more}".`,
        ]
      : [
          rest.length && `Reply "ok" to take ${alone.length ? `the proposals of ${ids(rest)}` : 'every proposal'}.`,
          alone.length && `Answer ${ids(alone)} by name, because it is hard to undo: ${alone.map(answer).join(', ')}.`,
          `To choose otherwise, say so, for example "${first.id} ${other}${more}".`,
        ]
  return parts.filter(Boolean).join(' ')
}

/** Decisions and next steps as lines of Markdown. */
export function sayDecisions(b: Board): string[] {
  if (!b.decisions.length) return []
  const one = (d: Decision) =>
    d.options
      ? `Options: ${d.options.map((o, i) => `${letter(i)}) ${flat(o.head)}${o.body ? `: ${flat(o.body)}` : ''}`).join('; ')}. Proposed: ${proposed(d)}`
      : `Proposed: ${flat(d.propose!)} Otherwise: ${flat(d.otherwise!)}`
  return ['', '## To settle', ...b.decisions.map((d, i) => `- D${i + 1}. ${flat(d.ask)} ${one(d)}${d.byName ? ' (needs its own answer; a general "ok" does not cover it)' : ''}`), `- ${howToReply(b, 'en')}`]
}
export function sayNext(b: Board): string[] {
  if (!b.next.length) return []
  return ['', '## What happens next', ...b.next.map((n) => `- ${n.who === 'you' ? 'the reader' : 'the agent'}, ${n.after ? `after ${n.after.replaceAll(' ', ', ')} is answered` : 'now'}: ${flat(n.do)}`)]
}
