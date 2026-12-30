// The kit has to work from where people get it: a plugin cache, node_modules, a clone.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { origin } from '../src/install.ts'
import { read, toMarkdown } from '../src/read.ts'
import { newer } from '../src/version.ts'

const root = join(import.meta.dirname, '..')
const json = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const dir = mkdtempSync(join(tmpdir(), 'report-kit-install-'))
after(() => rmSync(dir, { recursive: true }))

test('it runs from inside node_modules, where Node refuses TypeScript', () => {
  const at = join(dir, 'node_modules/report-kit')
  mkdirSync(at, { recursive: true })
  for (const p of ['bin', 'src', 'skills', 'package.json']) cpSync(join(root, p), join(at, p), { recursive: true })
  for (const p of ['zod', 'playwright-core']) symlinkSync(join(root, 'node_modules', p), join(dir, 'node_modules', p))
  const cli = (...args: string[]) => execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', join(at, 'bin/report-kit'), ...args], { encoding: 'utf8' })
  assert.match(cli('version'), /an npm package/)
  assert.match(cli('guide', 'bars'), /## bars/)
  assert.match(cli('read', join(root, 'test/fixtures/v0.1.excalidraw')), /# A board drawn by report-kit 0\.1/)
})

test('snapshots drawn by older versions stay readable', async () => {
  const snap = await read(join(root, 'test/fixtures/v0.1.excalidraw'))
  assert.deepEqual(snap.byHand, [])
  const md = toMarkdown(snap)
  for (const part of ['[good] It must', '| x | 1 | [good] 2 |', '- a → b: calls', 'npm test', '- D1. Keep it?']) assert.ok(md.includes(part), part)
})

test('it knows how it was installed, and says how to upgrade', () => {
  assert.match(origin('/home/a/.claude/plugins/cache/report-kit/report-kit/0.2.0').upgrade, /^claude plugin update report-kit@report-kit/)
  assert.match(origin('/home/a/.npm/_npx/1f/node_modules/report-kit').how, /npx/)
  assert.match(origin('/usr/lib/node_modules/report-kit').upgrade, /^npm install -g github:/)
  assert.match(origin(root).upgrade, /^git -C .* pull/)
  assert.ok(newer('0.10.0', '0.9.3') && !newer('0.2.0', '0.2.0') && !newer('0.1.9', '0.2.0'))
})

test('the version is the same everywhere it is written', () => {
  assert.equal(json('.claude-plugin/plugin.json').version, json('package.json').version)
  assert.equal(json('.claude-plugin/marketplace.json').plugins[0].version, undefined, 'plugin.json has it; two places would disagree one day')
})

test('a snapshot of 0.2 has no next steps, and reads as before', async () => {
  const snap = await read(join(root, 'test/fixtures/v0.2.excalidraw'))
  assert.deepEqual(snap.byHand, [])
  assert.deepEqual(snap.board.next, [])
  assert.ok(snap.board.decisions.every((d) => d.propose && d.otherwise && !d.options))
})
