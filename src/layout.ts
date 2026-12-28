// From a board to elements: the head, the order of the blocks, the three formats, the end.
import { blockOf } from './blocks/index.ts'
import type { Point } from './parts.ts'
import { Pen, READABLE, type Sizes } from './pen.ts'
import { collisions, type El, type Measure } from './scene.ts'
import { FORMATS, sectionNumbers, styleOf, type Block, type Board, type Leaf } from './spec.ts'

export type { Sizes } from './pen.ts'
/** A slide is 16:9 with a margin on every side. */
export const SLIDE = { width: 1280, height: 720, pad: 60, gap: 60 }
/** A slide is seen from further away: what is on it is drawn as large as it fits. */
const ZOOMS = [1.5, 1.25, 1]

const LABELS = {
  vi: { taken: 'Chụp lúc', settle: (n: number) => `Cần bạn chốt ${n > 1 ? `D1 đến D${n}` : 'D1'}, ở cuối bảng.`, decisions: 'Cần bạn chốt', head: ['', 'Câu hỏi', 'Đề xuất', 'Nếu chọn khác'], basis: 'Dựa vào đâu', ran: 'Đã chạy thử', read: 'Mới đọc', guessed: 'Suy đoán', sources: 'Nguồn' },
  en: { taken: 'Taken', settle: (n: number) => `For you to settle: ${n > 1 ? `D1 to D${n}` : 'D1'}, at the end of the board.`, decisions: 'For you to settle', head: ['', 'Question', 'Proposal', 'Otherwise'], basis: 'What this rests on', ran: 'Ran it', read: 'Only read', guessed: 'A guess', sources: 'Sources' },
}

export type Laid = { els: El[]; problems: string[]; shown: Record<string, number> }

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
    const rows = board.decisions.map((d, i): Point[] => [
      { tone: 'warn', head: `D${i + 1}` },
      { tone: 'plain', head: d.ask },
      { tone: 'good', head: d.propose },
      { tone: 'plain', head: d.otherwise },
    ])
    return y + pen.grid(L.head, rows, { x: 0, y, w: W, key: 'decisions' })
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

  if (board.format === 'slides') slides()
  else {
    let y = head(0)
    board.body.forEach((b, i) => {
      y += titled(b) ? 44 : 24
      y += block(b, i, y)
    })
    if (board.decisions.length) y = decisions(y + 44)
    basis(y + 44)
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
    }
    const settle = board.decisions.length > 0
    slide(board.title, (y) => (settle ? head(y) : basis(head(y) + 44)))
    const groups: { b: Block; i: number }[][] = []
    board.body.forEach((b, i) => (titled(b) || !groups.length ? groups.push([{ b, i }]) : groups.at(-1)!.push({ b, i })))
    for (const g of groups) {
      const leaf = g[0]!.b.kind === 'columns' ? g[0]!.b.columns.flat().find((l) => l.title) : g[0]!.b
      slide(leaf && numbers.has(leaf) ? `${numbers.get(leaf)}. ${leaf.title}` : board.title, (y) => {
        g.forEach(({ b, i }, n) => (y += (n ? 24 : 0) + block(b, i, y + (n ? 24 : 0))))
        return y
      })
    }
    if (settle) slide(L.decisions, (y) => basis(decisions(y) + 44))
  }

  return { els: pen.els, problems: pen.problems.length ? pen.problems : collisions(pen.els), shown: pen.shown }
}
