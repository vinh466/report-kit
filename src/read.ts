// A snapshot back to text: what the board said, and what a person changed on the canvas since.
import { readFile } from 'node:fs/promises'
import { blockOf } from './blocks/index.ts'
import { flat, say } from './parts.ts'
import { sayDecisions, sayNext } from './reply.ts'
import { hash, same, type El, type Mark } from './scene.ts'
import { Board, sectionNumbers, type Block } from './spec.ts'
import { VERSION, newer } from './version.ts'

export type Snapshot = { board: Board; byHand: string[] }

export async function read(file: string): Promise<Snapshot> {
  const els: El[] = JSON.parse(await readFile(file, 'utf8')).elements ?? []
  const mark = (e: El): (Mark & { board?: unknown; keys?: string[] }) | undefined => e.customData?.reportKit
  const alive = els.filter((e) => !e.isDeleted)
  const root = alive.find((e) => mark(e)?.board)
  if (!root) throw new Error(`${file} was not made by report-kit, or its title was deleted`)
  const saved = mark(root)!.board as { kit?: string }
  const r = Board.safeParse(saved)
  if (!r.success) {
    const why = saved.kit && newer(saved.kit, VERSION) ? `It was drawn by report-kit ${saved.kit}, this is ${VERSION}: run \`report-kit version\` to see how to upgrade` : r.error.issues[0]!.message
    throw new Error(`${file} cannot be read. ${why}`)
  }
  return { board: r.data, byHand: byHand(alive, mark(root)!.keys ?? [], mark) }
}

function byHand(els: El[], keys: string[], mark: (e: El) => Mark | undefined): string[] {
  const seen = new Set<string>()
  const ours: El[] = []
  const theirs: El[] = []
  for (const e of els) {
    const k = mark(e)?.k
    // A copy of one of our elements keeps its mark. The second one is a person's.
    if (!k || seen.has(k)) theirs.push(e)
    else {
      seen.add(k)
      ours.push(e)
    }
  }
  const text = (e: El) => same(e.originalText ?? e.text ?? '')
  const quote = (s: string) => `"${s}"`
  /** People write beside or under what they mean, so a text that starts below the note counts as twice as far. */
  const near = (e: El) => {
    const away = (o: El) =>
      Math.hypot(Math.max(o.x - e.x - e.width, 0, e.x - o.x - o.width), Math.max(2 * (o.y - e.y - e.height), 0, e.y - o.y - o.height))
    // The line that says how to answer stands close to every question, but nobody means that line.
    const o = ours.filter((o) => o.type === 'text' && mark(o)!.k !== 'decisions.reply').sort((a, b) => away(a) - away(b))[0]
    return o ? ` (next to ${mark(o)!.k}: ${quote(text(o).slice(0, 60))})` : ''
  }
  const inBox = (e: El) => (e.containerId ? els.find((o) => o.id === e.containerId) : undefined) ?? e
  const notes = theirs.filter((e) => e.type === 'text' && text(e))
  const shapes = theirs.filter((e) => e.type !== 'text' && !notes.some((n) => n.containerId === e.id))
  return [
    ...notes.map((e) => `added: ${quote(text(e))}${near(inBox(e))}`),
    ...ours.filter((e) => e.type === 'text' && hash(text(e)) !== mark(e)!.h).map((e) => `changed: ${mark(e)!.k} now says ${quote(text(e))}`),
    ...keys.filter((k) => !seen.has(k)).map((k) => `deleted: ${k}`),
    ...shapes.map((e) => `drawn: ${e.type}${near(e)}`),
  ]
}

export function toMarkdown({ board: b, byHand }: Snapshot): string {
  const out: string[] = [`# ${b.title}`]
  if (b.taken) out.push(`Taken ${b.taken}`)
  if (b.sub) out.push(b.sub)
  if (byHand.length) out.push('', '## Changed by hand on the canvas (newer than the rest)', ...byHand.map((t) => `- ${t}`))
  out.push('', `**${b.answers}** ${say(b.verdict)}`)
  const numbers = sectionNumbers(b)
  const block = (x: Block): void => {
    if (x.kind === 'columns') return x.columns.flat().forEach(block)
    const n = numbers.get(x)
    out.push('', ...(n ? [`## ${n}. ${x.title}`] : []), ...(x.note ? [x.note] : []), ...blockOf(x).say(x))
  }
  b.body.forEach(block)
  out.push(...sayDecisions(b), ...sayNext(b))
  out.push('', '## Rests on')
  for (const k of ['ran', 'read', 'guessed'] as const) if (b.basis[k]) out.push(`- ${k}: ${flat(b.basis[k])}`)
  out.push(...b.sources.map((s) => `- source: [${s.name}](${s.url})`))
  return out.join('\n') + '\n'
}
