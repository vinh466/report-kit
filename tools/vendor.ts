// Puts Excalidraw and the fonts into vendor/, so that whoever installs report-kit downloads neither them nor a bundler.
// Run it after changing the version of @excalidraw/excalidraw or @fontsource/arimo: npm run vendor
import { build, type Plugin } from 'esbuild'
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const need = createRequire(import.meta.url)
const root = join(import.meta.dirname, '..')
const out = join(root, 'vendor')
await rm(out, { recursive: true, force: true })
await mkdir(join(out, 'fonts'), { recursive: true })

/** Mermaid and the interface's translations are most of the size, and exporting needs neither. */
const lean: Plugin = {
  name: 'lean',
  setup(b) {
    const none = () => ({ path: 'none', namespace: 'none' })
    b.onResolve({ filter: /mermaid/ }, none)
    b.onResolve({ filter: /\/locales\// }, (a) => (/\/en[.-]/.test(a.path) ? undefined : none()))
    b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export default {}' }))
  },
}
const { metafile } = await build({
  metafile: true,
  stdin: { contents: "export { exportToCanvas, restoreElements, serializeAsJSON } from '@excalidraw/excalidraw'", resolveDir: import.meta.dirname },
  outfile: join(out, 'excalidraw.js'),
  bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none', logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"', 'process.env.IS_PREACT': '"false"', 'import.meta.env': '{}' },
  loader: { '.woff2': 'empty', '.css': 'empty' },
  plugins: [lean],
})

const excalidraw = dirname(need.resolve('@excalidraw/excalidraw'))
for (const f of ['Cascadia', 'Nunito']) await cp(join(excalidraw, 'fonts', f), join(out, 'fonts', f), { recursive: true })

const arimo = dirname(need.resolve('@fontsource/arimo/package.json'))
const css = await readFile(join(arimo, '400.css'), 'utf8')
// Excalidraw calls its plain font "Helvetica" and takes whatever the machine has. Arimo has the same widths, and every Vietnamese letter.
const helvetica = css.replace(/font-family:[^;]+;/g, "font-family: 'Helvetica';").replace(/url\(\.\/files\/([^)]+\.woff2)\)/g, 'url(/fonts/Arimo/$1)').replace(/,\s*url\([^)]+\.woff\) format\('woff'\)/g, '')
// Nunito comes in parts for different scripts. As a list of families, the browser finds each letter in the part that has it.
const nunito = (await readdir(join(out, 'fonts', 'Nunito'))).map((f, i) => `@font-face { font-family: 'Nunito ${i + 1}'; src: url(/fonts/Nunito/${f}) format('woff2'); }\n`)
await writeFile(join(out, 'fonts', 'fonts.css'), helvetica + '\n' + nunito.join(''))
await mkdir(join(out, 'fonts', 'Arimo'))
for (const [, f] of css.matchAll(/\.\/files\/([^)]+\.woff2)/g)) await cp(join(arimo, 'files', f!), join(out, 'fonts', 'Arimo', f!))

// The licences ask that their text goes along with every copy.
const packages = new Set(Object.values(metafile.outputs).flatMap((o) => Object.entries(o.inputs)).filter(([, i]) => i.bytesInOutput > 0).map(([f]) => f.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]).filter((d) => d !== undefined))
const own = (name: string) => readFile(join(import.meta.dirname, 'licenses', `${name}.txt`), 'utf8')
const texts = [
  ['@excalidraw/excalidraw', await own('excalidraw')],
  ['Arimo', await readFile(join(arimo, 'LICENSE'), 'utf8')],
  ['Nunito', await own('nunito')],
  ['Cascadia Code', await own('cascadia')],
]
for (const dir of [...packages].sort()) {
  const p = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  if (p.name === '@excalidraw/excalidraw') continue
  const file = (await readdir(dir)).find((f) => /^(licen[sc]e|copying)/i.test(f))
  const text = file ? await readFile(join(dir, file), 'utf8') : p.repository?.url?.includes('radix-ui/primitives') ? await own('radix') : undefined
  if (!text) throw new Error(`${p.name} (${p.license}) brings no licence text: put it into tools/licenses and name it here`)
  texts.push([`${p.name} ${p.version}`, text])
}
const byText = Map.groupBy(texts, ([, text]) => text!.replace(/\r/g, '').trim())
const rule = '='.repeat(80)
await writeFile(join(out, 'LICENSES.txt'), [...byText].map(([text, of]) => `${rule}\n${of.map(([name]) => name).join('\n')}\n${rule}\n\n${text}\n`).join('\n'))

const version = async (name: string) => JSON.parse(await readFile(join(import.meta.dirname, 'node_modules', name, 'package.json'), 'utf8')).version
await writeFile(
  join(out, 'NOTICE.md'),
  `# Third-party files

Made by \`npm run vendor\`. Do not edit. The full licence texts, also of everything bundled into \`excalidraw.js\`, are in [LICENSES.txt](LICENSES.txt).

| File | From | Licence |
| --- | --- | --- |
| \`excalidraw.js\` | @excalidraw/excalidraw ${await version('@excalidraw/excalidraw')}, with React ${await version('react')} and its other dependencies, bundled without Mermaid and translations | MIT, https://github.com/excalidraw/excalidraw/blob/master/LICENSE and https://github.com/facebook/react/blob/main/LICENSE |
| \`fonts/Arimo\` | @fontsource/arimo ${await version('@fontsource/arimo')} | ${JSON.parse(await readFile(join(arimo, 'package.json'), 'utf8')).license}, https://github.com/googlefonts/arimo |
| \`fonts/Nunito\` | Excalidraw's copy | SIL Open Font License 1.1, https://github.com/googlefonts/nunito |
| \`fonts/Cascadia\` | Excalidraw's copy | SIL Open Font License 1.1, https://github.com/microsoft/cascadia-code |
`,
)
