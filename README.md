# report-kit

**Reports as code.** An agent writes what a report must tell. report-kit checks it, lays it out, and draws it as an [Excalidraw](https://excalidraw.com) board that people can edit and agents can read back.

| | |
| --- | --- |
| [![Status](examples/status.png)](examples/status.ts) | [![How it works](examples/how-it-works.png)](examples/how-it-works.ts) |
| [![Test result](examples/result.png)](examples/result.ts) | [![Screens](examples/screens.png)](examples/screens.ts) |

```ts
import { board, cards, good, warn } from 'report-kit'

export default board({
  title: 'Sign-in: ready to merge?',
  lang: 'en',
  answers: 'Can the sign-in branch be merged today?',
  verdict: good('Yes, after one setting', 'All tests pass. The session length is still a default.'),
  body: [cards('Only the session length is open', [good('Sign-in', 'Works in both browsers'), warn('Session length', 'Nobody chose it yet')])],
  basis: { ran: 'All tests, and sign-in by hand in Chrome' },
})
```

No coordinates, sizes or colours: the file says what is true, the kit decides how it looks.

## Install

Needs Node 22.18 or newer, and Chrome, Edge or Chromium. Without a browser, `report-kit setup` gets a small one.

**Claude Code**: the command and the skill in one step.

```bash
claude plugin install report-kit --marketplace vinh466/report-kit
```

Then ask for a report, or type `/report-kit:report-kit`.

**Another agent**: the skill alone; it fetches the command by itself.

```bash
npx skills add vinh466/report-kit
```

**In a terminal or a script**: the command alone.

```bash
npm install -g github:vinh466/report-kit      # keep it
npx -y github:vinh466/report-kit version      # or only try it
```

## Upgrade

`report-kit version` says which version this is, how it was installed, and the command that upgrades it.

| Installed as | Upgrade |
| --- | --- |
| Claude Code plugin | `claude plugin update report-kit@report-kit`, then `/reload-plugins`. Or once: `/plugin`, Marketplaces, report-kit, *Enable auto-update* |
| Skill for another agent | `npx skills update` |
| npm, global | `npm install -g github:vinh466/report-kit` |

Boards drawn by an older version stay readable. To stay on one version, add it to the address: `github:vinh466/report-kit#v0.2.0`.

## Use

```bash
report-kit render reports/status.ts          # writes status.excalidraw and status.png next to it
report-kit read reports/status.excalidraw    # the board as text, and what a person changed on the canvas
report-kit guide                             # how to write a good board; also: guide recipes, guide timeline
```

Open the `.excalidraw` on excalidraw.com or in your editor's Excalidraw extension. Drawing happens on your machine, and the page that draws has no network.

- **16 blocks**: cards, table, tradeoffs, numbers, bars, trend, flow, timeline, sequence, diagram, tree, quadrant, screens, shots, code, list. [All of them, with examples](skills/report-kit/references/blocks.md)
- **An end that leads on**: what the reader must settle as D1 A, B, C, what to type back, and what happens after each answer. [From the board to the next piece of work](skills/report-kit/references/loop.md)
- **Hints**: a render says where another block would be read faster, or a question leads nowhere
- **13 recipes**: status, choice, questions, design, plan, result, review, incident, explainer, research, screens, coverage, handover. [Which sections, in which order](skills/report-kit/references/recipes.md)
- **3 formats and 4 styles**: board, page, slides; clean, sketch, ink, your brand colour. [When to use which](skills/report-kit/references/style.md)
- **Your own**: helpers next to your boards, or a new block in one file. [Extending](docs/EXTENDING.md)

A tour of the kit in Vietnamese: [examples/gioi-thieu.ts](examples/gioi-thieu.ts). Why it exists and where it stops: [docs/VISION.md](docs/VISION.md).

## Working on it

There is no build: Node and the browser run the TypeScript as it is.

```bash
npm install && npm run tools     # two packages to run it, and the workshop: TypeScript, Excalidraw, esbuild
npm run verify                   # types and tests; before every commit
claude plugin marketplace add ./ # try your copy in Claude Code, in place
```

| Where | What |
| --- | --- |
| `src/blocks/` | One file per block: what it takes, how it is drawn, how it reads as text, its page in the guide |
| `src/style.ts` | The styles, as data |
| `src/spec.ts` | What a board is, its limits, and how problems are worded |
| `src/layout.ts`, `src/pen.ts`, `src/scene.ts` | Order and formats; shapes that blocks share; Excalidraw elements and the check for collisions |
| `src/render.ts`, `src/page.ts` | Node's side and the browser's side of drawing |
| `src/read.ts` | From a snapshot back to text |
| `src/reply.ts` | How a reader answers, and what an answer covers |
| `src/hints.ts` | Advice after a render. Silent when in doubt |
| `skills/report-kit/` | The guide for LLMs. `references/blocks.md` is written by `npm run guide` |
| `vendor/` | Excalidraw and fonts, made by `npm run vendor`. [Licences](vendor/NOTICE.md) |

To release: the same new version in `package.json` and `.claude-plugin/plugin.json`, `npm install` for the lockfile, a commit, a tag `v0.3.0`. Without a new version nobody gets the update.

## Licence

[MIT](LICENSE). `vendor/` holds Excalidraw and three fonts under [their own licences](vendor/LICENSES.txt).
