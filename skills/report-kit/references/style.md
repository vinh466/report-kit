# Formats, styles and your own helpers

## Formats

| `format` | What | When | Words |
| --- | --- | --- | --- |
| `board` | One canvas, 1800 wide. `columns` work well | The reader explores and comes back: status, choice, architecture | 900 |
| `page` | One column, 1100 wide | Read once, on a laptop, in a chat or on paper: a handover, a short answer | 450 |
| `slides` | One 16:9 frame per titled block, in order. A block without a title stays on the slide of the one before | Told step by step, or walked through together | 700 |

What is on a slide is drawn as large as it fits. A slide that holds too much is refused with its height: say less, or make it two.

## Styles

| `style` | Says |
| --- | --- |
| `clean` | This is how it is. Default |
| `sketch` | Still open, please write on it. Lines drawn by hand |
| `ink` | For a black and white printer: tones differ by line and lightness, not by hue |
| `brand('#7048e8')` | Clean, with your colour for the subject of the board and for charts. `brand('#7048e8', 'sketch')` starts from another style |

A style is data. Change what you need and pass it on:

```ts
import { board, styles, type Style } from 'report-kit'

const house: Style = { ...styles.clean, corner: 2, page: '#fffdf8' }
export default board({ style: house, /* … */ })
```

Fields: `font` (`sans` or `round`), `rough` (0 or 1), `corner`, `page`, `ink`, `soft`, `faint`, `rule`, `tones`, `series`, `code`. Text that would be hard to read on its background is refused. The hand-written fonts of Excalidraw are not offered: they lack most Vietnamese letters.

## Your own helpers

A board file is TypeScript, so what a project says often becomes a function in a file next to its boards. That is the way to make a report your team's own; it needs nothing from the kit.

```ts
// reports/house.ts
import { bad, brand, table, warn } from 'report-kit'

export const style = brand('#7048e8')
export const risks = (rows: [risk: string, size: 'low' | 'high', whatWeDo: string][]) =>
  table('What could go wrong', ['Risk', 'Size', 'What we do'], rows.map(([r, s, w]) => [r, s === 'high' ? bad('high') : warn('low'), w]))
```

Data can come from anywhere a script can read: a JSON file, a test report, `git log`. Read it in the board file and the board is true each time it is drawn.

A helper can only combine blocks. For a new kind of drawing see [docs/EXTENDING.md](https://github.com/vinh466/report-kit/blob/main/docs/EXTENDING.md).
