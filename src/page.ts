// Runs inside Chromium, next to the real Excalidraw: the text is measured, laid out and drawn by the same engine.
import { exportToCanvas, restoreElements, serializeAsJSON } from '@excalidraw/excalidraw'
import { layout, type Sizes } from './layout.ts'
import { styleOf, type Board } from './spec.ts'

export type Job = { board: Board; images: Record<string, string> }
export type Result = { problems: string[] } | { problems: []; excalidraw: string; png: string }

async function draw({ board, images }: Job): Promise<Result> {
  // Fetches the parts of the font this board has letters for. Without them Vietnamese is drawn in two typefaces.
  const style = styleOf(board)
  const font = style.font === 'round' ? [1, 2, 3, 4, 5].map((n) => `'Nunito ${n}'`).join(', ') : 'Helvetica'
  const loaded = await document.fonts.load(`16px ${font}`, JSON.stringify(board))
  if (!loaded.length) throw new Error(`the font ${font} did not load`)
  const pen = document.createElement('canvas').getContext('2d')!
  const measure = (text: string, size: number) => {
    pen.font = `${size}px ${font}`
    return pen.measureText(text).width
  }

  const bitmaps: Record<string, ImageBitmap> = {}
  const sizes: Sizes = {}
  for (const [file, url] of Object.entries(images)) {
    const bmp = await createImageBitmap(await (await fetch(url)).blob())
    bitmaps[file] = bmp
    sizes[file] = { width: bmp.width, height: bmp.height }
  }

  const { els, problems, shown } = layout(board, measure, sizes)
  if (problems.length) return { problems }

  const files: Record<string, any> = {}
  for (const [file, bmp] of Object.entries(bitmaps)) {
    // Twice the size it is shown at is enough to zoom in; screenshots are usually much larger.
    const k = Math.min(1, (2 * shown[file]!) / bmp.width)
    let dataURL = images[file]!
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * k)
    c.height = Math.round(bmp.height * k)
    const pen = c.getContext('2d')!
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(bmp, 0, 0, c.width, c.height)
    const small = c.toDataURL('image/webp', 0.9)
    if (small.startsWith('data:image/webp') && small.length < dataURL.length) dataURL = small
    files[file] = { id: file, mimeType: dataURL.slice(5, dataURL.indexOf(';')), created: 1, lastRetrieved: 1, dataURL }
  }

  // The whole board travels inside the title, so one .excalidraw file is enough to read it back.
  els[0]!.customData = { reportKit: { ...els[0]!.customData.reportKit, board, keys: els.filter((e) => e.type === 'text').map((e) => e.customData.reportKit.k) } }

  const elements = restoreElements(els as any, null, { repairBindings: true })
  const appState = { viewBackgroundColor: style.page, exportBackground: true, exportScale: 1 }
  const canvas = await exportToCanvas({ elements, files, appState, exportPadding: 40 })
  const png = canvas.toDataURL('image/png').replace(/^[^,]*,/, '')
  return { problems: [], excalidraw: serializeAsJSON(elements, appState, files, 'local'), png }
}

Object.assign(window, { draw })
