// Every block the kit knows, in the order the guide lists them. A new block is a new file and a line here.
import { z } from 'zod'
import bars from './bars.ts'
import type { Block } from './block.ts'
import cards from './cards.ts'
import code from './code.ts'
import diagram from './diagram.ts'
import flow from './flow.ts'
import list from './list.ts'
import numbers from './numbers.ts'
import quadrant from './quadrant.ts'
import screens from './screens.ts'
import sequence from './sequence.ts'
import shots from './shots.ts'
import table from './table.ts'
import timeline from './timeline.ts'
import tradeoffs from './tradeoffs.ts'
import tree from './tree.ts'
import trend from './trend.ts'

export const BLOCKS = { cards, table, tradeoffs, numbers, bars, trend, flow, timeline, sequence, diagram, tree, quadrant, screens, shots, code, list }

export type Kind = keyof typeof BLOCKS
export type Leaf = { [K in Kind]: z.infer<(typeof BLOCKS)[K]['schema']> }[Kind]
export const Leaf = z.discriminatedUnion('kind', Object.values(BLOCKS).map((b) => b.schema) as any) as unknown as z.ZodType<Leaf>
/** The block for a piece of a board, whatever its kind. */
export const blockOf = (l: Leaf) => BLOCKS[l.kind] as unknown as Block<z.ZodType<Leaf>>
