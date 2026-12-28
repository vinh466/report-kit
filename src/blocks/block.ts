// What a block is. One file per block: what it takes, how it is drawn, how it reads as text, and when to use it.
import type { z } from 'zod'
import type { Pen, Place } from '../pen.ts'

/** Becomes the block's page in the guide. The example is run by the tests. */
export type Guide = {
  /** The reader's question this block answers. */
  asks: string
  use: string
  /** When something else is better, and what. */
  not: string
  /** Limits, and what happens when nothing is said. Models trip over defaults they cannot see. */
  rules: string[]
  example: string
}

export type Block<S extends z.ZodType> = {
  schema: S
  /** Draws from the top left corner of `at`, not wider than `at.w`. Returns the height it took. */
  draw: (b: z.infer<S>, pen: Pen, at: Place) => number
  /** Lines of Markdown for `report-kit read`. */
  say: (b: z.infer<S>) => string[]
  guide: Guide
}
export const block = <S extends z.ZodType>(b: Block<S>): Block<S> => b
