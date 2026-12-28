// Excalidraw elements, and the arithmetic of text. Knows nothing about boards.
export type Measure = (text: string, size: number) => number
export type El = Record<string, any> & { id: string; type: string; x: number; y: number; width: number; height: number }

export const LINE = 1.25
/** Advance of Cascadia, Excalidraw's code font, as a share of the font size. */
export const MONO = 0.5859
export type Look = { family: number; rough: number; corner: number }
const MONO_FAMILY = 3

/**
 * Marks what the kit wrote, so that `read` can tell it from what a person added. Survives saving in Excalidraw.
 * `k` names the thing, `h` is a hash of its text, `under` is a background that text may cross.
 */
export type Mark = { k: string; h?: string; under?: true }

export const same = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim()
export function hash(s: string): string {
  let h = 5381
  for (const c of same(s)) h = (Math.imul(h, 33) ^ c.codePointAt(0)!) >>> 0
  return h.toString(36)
}

export class Scene {
  els: El[] = []
  measure: Measure
  look: Look
  #widths = new Map<string, number>()
  constructor(measure: Measure, look: Look = { family: 2, rough: 0, corner: 10 }) {
    this.measure = measure
    this.look = look
  }

  width(s: string, size: number): number {
    const key = `${size} ${s}`
    let w = this.#widths.get(key)
    // A little slack: the reader's machine may draw with Arial or Helvetica instead.
    if (w === undefined) this.#widths.set(key, (w = this.measure(s, size) * 1.015))
    return w
  }

  wrap(s: string, size: number, w: number): string[] {
    const space = this.width(' ', size)
    return s.split('\n').flatMap((para) => {
      const lines: string[] = []
      let line = ''
      let used = 0
      for (let word of para.split(' ')) {
        let ww = this.width(word, size)
        if (line && used + space + ww <= w) {
          line += ' ' + word
          used += space + ww
          continue
        }
        if (line) lines.push(line)
        // A path or a link longer than the line is cut where it stops fitting.
        while (ww > w && word.length > 1) {
          let n = word.length - 1
          while (n > 1 && this.width(word.slice(0, n), size) > w) n--
          lines.push(word.slice(0, n))
          word = word.slice(n)
          ww = this.width(word, size)
        }
        line = word
        used = ww
      }
      return [...lines, line]
    })
  }

  height(s: string, size: number, w: number): number {
    return this.wrap(s, size, w).length * size * LINE
  }

  add(type: string, x: number, y: number, width: number, height: number, props: Record<string, unknown>, mark: Mark, group?: string): El {
    const n = this.els.length + 1
    const el: El = {
      id: `t${n}`, type, x, y, width, height, angle: 0,
      strokeColor: '#1e1e1e', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 1, strokeStyle: 'solid',
      roughness: this.look.rough, opacity: 100, groupIds: group ? [group] : [], frameId: null, roundness: null,
      seed: n, version: 1, versionNonce: n, isDeleted: false, boundElements: [], updated: 1, link: null, locked: false,
      customData: { reportKit: mark },
      ...props,
    }
    this.els.push(el)
    return el
  }

  /** Text wrapped to `w`. Returns the height it takes. */
  text(x: number, y: number, w: number, s: string, size: number, color: string, key: string, o: { group?: string; link?: string; mono?: boolean; align?: 'left' | 'center' | 'right' } = {}): number {
    const lines = o.mono ? s.split('\n') : this.wrap(s, size, w)
    const h = lines.length * size * LINE
    if (o.align && o.align !== 'left') {
      // The box hugs the text, so that a label only takes the room it needs.
      const used = Math.min(w, Math.max(...lines.map((l) => this.width(l, size))) + 2)
      x += o.align === 'center' ? (w - used) / 2 : w - used
      w = used
    }
    this.add('text', x, y, w, h, {
      strokeColor: color, text: lines.join('\n'), originalText: s, fontSize: size, fontFamily: o.mono ? MONO_FAMILY : this.look.family,
      textAlign: o.align ?? 'left', verticalAlign: 'top', containerId: null, lineHeight: LINE, autoResize: false, link: o.link ?? null,
    }, { k: key, h: hash(s) }, o.group)
    return h
  }

  rect(x: number, y: number, w: number, h: number, look: { fill: string; edge?: string; width?: number; line?: string; corner?: number; under?: boolean }, key: string, group?: string): El {
    return this.add('rectangle', x, y, w, h, {
      backgroundColor: look.fill, strokeColor: look.edge ?? 'transparent', strokeWidth: look.width ?? 1, strokeStyle: look.line ?? 'solid',
      roundness: { type: 3, value: look.corner ?? this.look.corner },
    }, { k: key, ...(look.under ? { under: true } : {}) }, group)
  }

  dot(x: number, y: number, d: number, fill: string, edge: string, key: string, group?: string): El {
    return this.add('ellipse', x, y, d, d, { backgroundColor: fill, strokeColor: edge, strokeWidth: 2, roughness: 0 }, { k: key }, group)
  }

  /** A line through points given from (x, y). */
  path(x: number, y: number, points: [number, number][], look: { color: string; width?: number; line?: string }, key: string, o: { type?: 'line' | 'arrow'; head?: boolean } = {}): El {
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    return this.add(o.type ?? 'line', x, y, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), {
      strokeColor: look.color, strokeWidth: look.width ?? 1, strokeStyle: look.line ?? 'solid', points, lastCommittedPoint: null,
      startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: o.head ? 'arrow' : null,
      ...(o.type === 'arrow' ? { elbowed: false } : {}),
    }, { k: key })
  }

  line(x: number, y: number, w: number, color: string, key: string): El {
    return this.path(x, y, [[0, 0], [w, 0]], { color }, key)
  }

  /** Ties a line to the boxes at its ends: move a box and the line follows. */
  bind(el: El, from: El, to: El): void {
    el.startBinding = { elementId: from.id, focus: 0, gap: 4 }
    el.endBinding = { elementId: to.id, focus: 0, gap: 4 }
    from.boundElements.push({ id: el.id, type: 'arrow' })
    to.boundElements.push({ id: el.id, type: 'arrow' })
  }

  /** An arrow held by both boxes: move a box and the arrow follows. */
  arrow(from: El, to: El, [x1, y1]: [number, number], [x2, y2]: [number, number], color: string, key: string, label?: string): void {
    const el = this.path(x1, y1, [[0, 0], [x2 - x1, y2 - y1]], { color, width: 2 }, key, { type: 'arrow', head: true })
    this.bind(el, from, to)
    if (!label) return
    const size = 15
    const w = this.width(label, size) + 4
    const h = size * LINE
    const t = this.add('text', (x1 + x2 - w) / 2, (y1 + y2 - h) / 2, w, h, {
      strokeColor: color, text: label, originalText: label, fontSize: size, fontFamily: this.look.family, textAlign: 'center',
      verticalAlign: 'middle', containerId: el.id, lineHeight: LINE, autoResize: true,
    }, { k: `${key}.label`, h: hash(label) })
    el.boundElements.push({ id: t.id, type: 'text' })
  }

  image(x: number, y: number, w: number, h: number, file: string, key: string, group: string): void {
    this.add('image', x, y, w, h, { strokeColor: 'transparent', fileId: file, status: 'saved', scale: [1, 1], crop: null }, { k: key }, group)
  }
}

/** Texts that run into each other, or out of the box they started in. */
export function collisions(els: El[]): string[] {
  const cut = (a: El, b: El) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1
  const holds = (b: El, t: El) => t.x >= b.x - 1 && t.y >= b.y - 1 && t.x + t.width <= b.x + b.width + 1 && t.y + t.height <= b.y + b.height + 1
  const texts = els.filter((e) => e.type === 'text')
  const boxes = els.filter((e) => (e.type === 'rectangle' || e.type === 'image') && !e.customData.reportKit.under)
  const name = (e: El) => `"${String(e.text).replace(/\n/g, ' ').slice(0, 40)}"`
  return texts.flatMap((t, i) => [
    ...texts.slice(i + 1).filter((u) => cut(t, u)).map((u) => `${name(t)} runs into ${name(u)}`),
    ...boxes.filter((b) => cut(t, b) && !holds(b, t)).map(() => `${name(t)} runs over the edge of a box`),
  ])
}
