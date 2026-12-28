// Writes the page about the blocks from the blocks themselves: npm run guide
import { writeFileSync } from 'node:fs'
import { blocksPage } from '../src/guide.ts'

writeFileSync(new URL('../skills/report-kit/references/blocks.md', import.meta.url), blocksPage())
