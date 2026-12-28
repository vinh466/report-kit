# Extending report-kit

Take the first step that is enough.

| You want | Do | Where |
| --- | --- | --- |
| The same section in many reports | A function that returns a block | In your project, next to the boards |
| Your colours, corners, paper | A style | In your project, or `src/style.ts` |
| Another kind of report | A recipe | `skills/report-kit/references/recipes.md`, and a board in `examples/` |
| Another kind of drawing | A block | One file in `src/blocks/` |
| Another shape of page | A format | `FORMATS` in `src/spec.ts`, and `src/layout.ts` |

The first two need no change to the kit: see [style.md](../skills/report-kit/references/style.md).

## A block

A block answers one question of the reader that no other block answers. Before you write one, draw the thing twice with what is there; if both times it was a detour, write it.

**1. One file.** For example `src/blocks/quote.ts`:

```ts
import { z } from 'zod'
import { flat, section, text, type Note } from '../parts.ts'
import { READABLE } from '../pen.ts'
import { block } from './block.ts'

/** What someone said, in their own words. */
export const quote = (title: string, words: string, who: string, o: Note = {}) => ({ kind: 'quote' as const, title, ...o, words, who })

export default block({
  schema: z.strictObject({ kind: z.literal('quote'), ...section, words: text(400), who: text(80) }),
  say: (b) => [`> ${flat(b.words)}`, `> (${b.who})`],
  guide: {
    asks: 'What did they say, word for word?',
    use: 'One sentence of a user that says it better than a summary.',
    not: 'Several people on the same questions: use `table`.',
    rules: ['Up to 400 characters, exactly as they were said', '`who` is a role unless the person agreed to be named'],
    example: `quote('Why the list moved to the wall', 'I have flour on my hands. I cannot unlock a phone.', 'Cook, kitchen B')`,
  },
  draw(b, pen, { x, y, w, key }) {
    const wide = Math.min(w, READABLE) - 24
    const h = pen.text(x + 24, y, wide, b.words, 22, pen.style.ink, `${key}.words`)
    const under = pen.text(x + 24, y + h + 8, wide, b.who, 16, pen.style.faint, `${key}.who`)
    pen.rect(x, y, 6, h + 8 + under, { fill: pen.style.series[0], corner: 3 }, `${key}.bar`)
    return h + 8 + under
  },
})
```

**2. Two lines.** Import it in `src/blocks/index.ts` and add it to `BLOCKS`; export its function in `src/index.ts`.

**3. The guide.** Run `npm run guide`, add a line to the table "Which block" in `SKILL.md`, and use the block in a board in `examples/`.

**4. `npm run verify`.** The tests take every block from `BLOCKS`: they run its example, draw it on a board and on a page, look for collisions, read it back as text, and check that the guide and the examples know it. Then look at the picture.

### What `draw` must keep to

- Start at `(x, y)`, stay within `w`, return the height. Nothing else decides where the block goes.
- Take colours only from `pen.style` and `pen.tone()`. Then it works in every style.
- Give every element its own name, starting with `key`. `report-kit read` uses the names to tell what a person changed.
- Measure with `pen.width()` and `pen.height()` before placing. Text is never shrunk or cut: if it does not fit, `pen.problems.push(…)` with what the author can do about it.
- Shapes that text may lie on are `under: true`; everything else that overlaps is reported as a collision.

### What makes the guide page work

Models trip over what they cannot see. Say what happens when nothing is given, what the limits are, and what to use instead. Error messages name the place and the way out.

## Changing what exists

The board travels inside its snapshot, and people keep snapshots for months. New fields are optional; fields are not renamed or taken away. `test/fixtures/` holds snapshots from older versions, and the tests read them. Add one when the format grows.
