// From a board to elements: the head, the order of the blocks, the three formats, the end.
import { blockOf } from './blocks/index.ts'
import { howToReply, letter } from './reply.ts'
import type { Point } from './parts.ts'
import { GAP, Pen, READABLE, type Sizes } from './pen.ts'
import { collisions, type El, type Measure } from './scene.ts'
import { cellInk } from './style.ts'
import { FORMATS, sectionNumbers, styleOf, type Block, type Board, type Leaf } from './spec.ts'

export type { Sizes } from './pen.ts'
/** A slide is 16:9 with a margin on every side. */
export const SLIDE = { width: 1280, height: 720, pad: 60, gap: 60 }
/** A slide is seen from further away: what is on it is drawn as large as it fits. */
const ZOOMS = [1.5, 1.25, 1]

const LABELS = {
  vi: { taken: 'Chụp lúc', settle: (n: number) => `Cần bạn chốt ${n > 1 ? `D1 đến D${n}` : 'D1'}, ở cuối bảng.`, decisions: 'Cần bạn chốt', head: ['', 'Câu hỏi', 'Đề xuất', 'Nếu chọn khác'], proposed: 'đề xuất', byName: 'Cần trả lời riêng', next: 'Đọc xong thì sao', todo: ['Việc', 'Khi nào', 'Ai làm'], now: 'Làm luôn, không chờ', after: 'Sau', me: 'Tôi', you: 'Bạn', basis: 'Dựa vào đâu', ran: 'Đã chạy thử', read: 'Mới đọc', guessed: 'Suy đoán', sources: 'Nguồn' },
  en: { taken: 'Taken', settle: (n: number) => `For you to settle: ${n > 1 ? `D1 to D${n}` : 'D1'}, at the end of the board.`, decisions: 'For you to settle', head: ['', 'Question', 'Proposal', 'Otherwise'], proposed: 'proposed', byName: 'Needs its own answer', next: 'What happens next', todo: ['What', 'When', 'Who'], now: 'Now, without waiting', after: 'After', me: 'Me', you: 'You', basis: 'What this rests on', ran: 'Ran it', read: 'Only read', guessed: 'A guess', sources: 'Sources' },
}

/** `cuts` are the heights at which a long picture may be cut without going through anything. */
export type Laid = { els: El[]; problems: string[]; shown: Record<string, number>; cuts: number[] }

function enlarge(e: El, k: number, top: number): void {
  Object.assign(e, { x: e.x * k, y: top + (e.y - top) * k, width: e.width * k, height: e.height * k })
  if (e.fontSize) e.fontSize *= k
  if (e.points) e.points = e.points.map((p: number[]) => p.map((v) => v * k))
  if (e.roundness?.value) e.roundness = { ...e.roundness, value: e.roundness.value * k }
}

export function layout(board: Board, measure: Measure, sizes: Sizes): Laid {
  const style = styleOf(board)
  const pen = new Pen(measure, style, board.lang, sizes)
  const L = LABELS[board.lang]
  const numbers = sectionNumbers(board)
  let W = FORMATS[board.format].width

  function section(b: Leaf, x: number, y: number, w: number, key: string): number {
    const top = y
    const n = numbers.get(b)
    if (n) y += pen.text(x, y, w, `${n}. ${b.title}`, 24, style.ink, `section ${n}.title`) + 6
    const name = n ? `section ${n}` : key
    if (b.note) y += pen.text(x, y, Math.min(w, READABLE), b.note, 16, style.faint, `${name}.note`) + 6
    if (n || b.note) y += 6
    return y + blockOf(b).draw(b, pen, { x, y, w, key: name }) - top
  }

  function stack(blocks: Leaf[], x: number, y: number, w: number, key: string): number {
    const top = y
    blocks.forEach((b, i) => {
      if (i) y += b.title ? 40 : 24
      y += section(b, x, y, w, `${key}.${i + 1}`)
    })
    return y - top
  }

  const titled = (b: Block) => (b.kind === 'columns' ? b.columns.some((c) => c[0]?.title) : Boolean(b.title))

  function block(b: Block, i: number, y: number): number {
    if (b.kind !== 'columns') return section(b, 0, y, W, `block ${i + 1}`)
    const n = b.columns.length
    const gap = 40
    const share = b.columns.map((_, c) => ((b.wide === 'left' && c === 0) || (b.wide === 'right' && c === n - 1) ? 2 : 1))
    const unit = (W - gap * (n - 1)) / share.reduce((a, v) => a + v, 0)
    let x = 0
    return Math.max(
      ...b.columns.map((col, c) => {
        const w = unit * share[c]!
        const h = stack(col, x, y, w, `block ${i + 1}.column ${c + 1}`)
        x += w + gap
        return h
      }),
    )
  }

  function head(y: number): number {
    y += pen.text(0, y, W, board.title, 36, style.ink, 'title') + 8
    const under = [board.taken && `${L.taken} ${board.taken}.`, board.sub].filter(Boolean).join(' ')
    if (under) y += pen.text(0, y, W, under, 17, style.faint, 'sub') + 4
    y += 20 + pen.text(0, y + 20, W, board.answers, 20, style.soft, 'answers') + 10
    const vh = pen.cardHeight(board.verdict, W, 26, 18, 20)
    pen.card(board.verdict, 0, y, W, vh, 'verdict', 26, 18, 20)
    y += vh
    if (board.decisions.length) y += 10 + pen.text(0, y + 10, W, L.settle(board.decisions.length), 16, style.soft, 'settle')
    return y
  }

  function decisions(y: number): number {
    y += pen.text(0, y, W, L.decisions, 24, style.ink, 'decisions.title') + 12
    if (board.decisions.some((d) => d.options)) y = choices(y)
    else {
      const rows = board.decisions.map((d, i): Point[] => [
        { tone: d.byName ? 'bad' : 'warn', head: `D${i + 1}` },
        { tone: 'plain', head: d.byName ? `${d.ask}\n(${L.byName})` : d.ask },
        { tone: 'good', head: d.propose! },
        { tone: 'plain', head: d.otherwise! },
      ])
      y += pen.grid(L.head, rows, { x: 0, y, w: W, key: 'decisions' })
    }
    return y + 14 + pen.text(0, y + 14, Math.min(W, READABLE), howToReply(board), 17, style.tones.info.ink, 'decisions.reply')
  }

  /** Each question with its ways side by side. A yes or no question has two: the proposal, and otherwise. */
  function choices(y: number): number {
    board.decisions.forEach((d, i) => {
      const id = `D${i + 1}`
      const key = `decisions.${id}`
      if (i) y += 22
      const t = pen.tone(d.byName ? 'bad' : 'warn')
      const g = pen.group()
      pen.rect(0, y, 42, 28, { fill: t.cell }, `${key}.fill`, g)
      pen.text(0, y + 4, 42, id, 17, cellInk(t), key, { group: g, align: 'center' })
      y += Math.max(28, pen.text(54, y + 3, W - 54, d.byName ? `${d.ask} (${L.byName})` : d.ask, 19, style.ink, `${key}.ask`)) + 10
      const ways: Point[] = d.options
        ? d.options.map((o, n) => ({ ...o, head: `${letter(n)}. ${o.head}${o.tone === 'good' ? ` (${L.proposed})` : ''}` }))
        : [{ tone: 'good', head: L.head[2]!, body: d.propose! }, { tone: 'plain', head: L.head[3]!, body: d.otherwise! }]
      const w = Math.min(520, (W - GAP * (ways.length - 1)) / ways.length)
      const h = Math.max(...ways.map((p) => pen.cardHeight(p, w, 18, 16, 14)))
      ways.forEach((p, n) => pen.card(p, n * (w + GAP), y, w, h, `${key}.${d.options ? letter(n) : n ? 'otherwise' : 'propose'}`, 18, 16, 14))
      y += h
    })
    return y
  }

  /** What follows: what goes on by itself, what waits for an answer, what the reader has to do. */
  function next(y: number): number {
    y += pen.text(0, y, W, L.next, 24, style.ink, 'next.title') + 12
    const who = board.next.some((n) => n.who === 'you')
    const rows = board.next.map((n): Point[] => [
      { tone: 'plain', head: n.do },
      n.after ? { tone: 'warn', head: `${L.after} ${n.after.replaceAll(' ', ', ')}` } : { tone: 'info', head: n.who === 'you' ? '' : L.now },
      ...(who ? [n.who === 'you' ? ({ tone: 'warn', head: L.you } as const) : ({ tone: 'plain', head: L.me } as const)] : []),
    ])
    for (const r of rows) if (!r[1]!.head) r[1] = { tone: 'plain', head: '' }
    return y + pen.grid(L.todo.slice(0, who ? 3 : 2), rows, { x: 0, y, w: W, key: 'next' })
  }

  function basis(y: number): number {
    y += pen.text(0, y, W, L.basis, 18, style.soft, 'basis.title') + 8
    for (const k of ['ran', 'read', 'guessed'] as const) {
      const t = board.basis[k]
      if (!t) continue
      pen.text(0, y, 120, L[k], 16, style.faint, `basis.${k}.label`)
      y += pen.text(130, y, W - 130, t, 16, style.soft, `basis.${k}`) + 6
    }
    if (board.sources.length) {
      pen.text(0, y, 120, L.sources, 16, style.faint, 'sources.label')
      board.sources.forEach((src, i) => (y += pen.text(130, y, W - 130, `${src.name}: ${src.url}`, 16, style.tones.info.ink, `source ${i + 1}`, { link: src.url }) + 4))
    }
    return y
  }

  const cuts: number[] = []
  if (board.format === 'slides') slides()
  else {
    let y = head(0)
    board.body.forEach((b, i) => {
      y += titled(b) ? 44 : 24
      if (titled(b)) cuts.push(y - 22)
      y += block(b, i, y)
    })
    for (const [has, draw] of [[board.decisions.length, decisions], [board.next.length, next], [1, basis]] as const) {
      if (!has) continue
      cuts.push(y + 22)
      y = draw(y + 44)
    }
  }

  /** One frame per titled block. A block without a title stays on the slide of the one before. */
  function slides(): void {
    let top = 0
    const slide = (name: string, draw: (y: number) => number) => {
      const first = pen.els.length
      const before = pen.problems.length
      const room = SLIDE.height - SLIDE.pad * 2
      const shown = pen.shown
      let used = 0
      for (const zoom of ZOOMS) {
        pen.els.length = first
        pen.problems.length = before
        pen.shown = {}
        W = FORMATS.slides.width / zoom
        used = (draw(top) - top) * zoom
        if (zoom > 1 && (used > room || pen.problems.length > before)) continue
        for (const e of pen.els.slice(first)) enlarge(e, zoom, top)
        for (const [f, w] of Object.entries(pen.shown)) shown[f] = Math.max(shown[f] ?? 0, w * zoom)
        break
      }
      pen.shown = shown
      if (used > room) pen.problems.push(`the slide «${name}» is ${Math.round(used)} px high, there is room for ${room}. Say less on it, or make it two`)
      const frame = pen.add('frame', -SLIDE.pad, top - SLIDE.pad, SLIDE.width, SLIDE.height, { name, strokeColor: '#bbbbbb', roughness: 0 }, { k: `slide ${name}` })
      // A slide with little on it is read from the middle, not from the top.
      const down = Math.max(0, (room - used) / 2.6)
      for (const e of pen.els.slice(first, -1)) Object.assign(e, { frameId: frame.id, y: e.y + down })
      top += SLIDE.height + SLIDE.gap
      cuts.push(top - SLIDE.pad - SLIDE.gap / 2)
    }
    const settle = board.decisions.length > 0
    const more = board.next.length > 0
    slide(board.title, (y) => (settle || more ? head(y) : basis(head(y) + 44)))
    const groups: { b: Block; i: number }[][] = []
    board.body.forEach((b, i) => (titled(b) || !groups.length ? groups.push([{ b, i }]) : groups.at(-1)!.push({ b, i })))
    for (const g of groups) {
      const leaf = g[0]!.b.kind === 'columns' ? g[0]!.b.columns.flat().find((l) => l.title) : g[0]!.b
      slide(leaf && numbers.has(leaf) ? `${numbers.get(leaf)}. ${leaf.title}` : board.title, (y) => {
        g.forEach(({ b, i }, n) => (y += (n ? 24 : 0) + block(b, i, y + (n ? 24 : 0))))
        return y
      })
    }
    if (settle) slide(L.decisions, (y) => (more ? decisions(y) : basis(decisions(y) + 44)))
    if (more) slide(L.next, (y) => basis(next(y) + 44))
  }

  return { els: pen.els, problems: pen.problems.length ? pen.problems : collisions(pen.els), shown: pen.shown, cuts }
}
