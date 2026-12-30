// The guide for whoever writes a board. The pages are the skill's own files, so an agent without the skill reads the same.
import { readFileSync } from 'node:fs'
import { BLOCKS, type Kind } from './blocks/index.ts'
import type { Guide } from './blocks/block.ts'

const SKILL = new URL('../skills/report-kit/', import.meta.url)
const page = (path: string) => readFileSync(new URL(path, SKILL), 'utf8')
export const TOPICS = ['blocks', 'recipes', 'loop', 'style'] as const

export function guide(topic?: string): string {
  if (!topic) return page('SKILL.md').replace(/^---[\s\S]*?---\s*/, '')
  if ((TOPICS as readonly string[]).includes(topic)) return page(`references/${topic}.md`)
  if (Object.hasOwn(BLOCKS, topic)) return blockPage(topic as Kind)
  throw new Error(`the guide has nothing on "${topic}". Topics: ${[...TOPICS, ...Object.keys(BLOCKS)].join(', ')}`)
}

export function blockPage(kind: Kind): string {
  const g: Guide = BLOCKS[kind].guide
  return `## ${kind}

**${g.asks}**

${g.use}

Not for: ${g.not}

${g.rules.map((r) => `- ${r}`).join('\n')}

\`\`\`ts
${g.example}
\`\`\`
`
}

/** references/blocks.md, written by \`npm run guide\`. A test checks that it is up to date. */
export const blocksPage = () => `# Blocks

Written from the code by \`npm run guide\`: do not edit. Find the reader's question, then read that block.

| The reader asks | Block |
| --- | --- |
${(Object.keys(BLOCKS) as Kind[]).map((k) => `| ${BLOCKS[k].guide.asks} | [\`${k}\`](#${k}) |`).join('\n')}

Every block takes a title first, and \`{ note: '…' }\` last for one grey line under the title. Everything is imported from \`'report-kit'\`.

${(Object.keys(BLOCKS) as Kind[]).map(blockPage).join('\n')}`
