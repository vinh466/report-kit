---
name: report-kit
description: Draw a report as an Excalidraw board that a person reads in minutes, and read such a board back. Use when the user asks for a report, overview, status, plan, roadmap, comparison, architecture or flow explanation, research summary, test result, wireframe or walkthrough to look at or decide on ("report toàn cảnh", "báo cáo", "tình hình", "vẽ excalidraw"), and when they point at a `.excalidraw` file made by report-kit. You write what the report says; report-kit checks it and does the layout. Do not write drawing scripts or Excalidraw JSON by hand.
---

# report-kit

A board is a snapshot: one person reads it in a few minutes, knows where things stand, and says what to do next.
You write a `.ts` file with the content. `report-kit render` checks it, lays it out, and writes `.excalidraw` and `.png` next to it.
You never give a coordinate, a size or a colour.

## Steps

1. **Settle the question.** Who reads this, what do they want to know, what will they do after? Write that question down: it is `answers`. Two questions are two boards.
2. **Collect before you draw.** Run the commands, read the files, count. Note for each fact whether you ran it, read it, or guess it: that is `basis`.
3. **Take a recipe.** Find the kind of report below, read its part of [references/recipes.md](references/recipes.md).
4. **Outline in titles.** Write the verdict and the section titles only. Read them in a row: they must tell the story without the rest. Then pick a block for each by the question it answers.
5. **Write the file** in the project's report folder, for example `reports/2026-12-28-topic/00-overview.ts`. Nothing has to be installed there.
6. **`report-kit render <file.ts>`.** Every problem is listed at once, with its place. Fix the content.
7. **Open the `.png` and read it as the reader would.** Use the checklist at the end. Then give the reader the path of the `.excalidraw`.

## Which report

| The reader asks | Recipe | Format |
| --- | --- | --- |
| Where do we stand? | status | board |
| Which one do we take? | choice | board |
| What happens when, what could hold it up? | plan | board |
| Did it work, can it go out? | result | board |
| What went wrong, will it happen again? | incident | board |
| How does it work? | explainer | board, or slides for a newcomer |
| What is out there, what does it mean for us? | research | board |
| What will people see and press? | screens | board, style `sketch` |
| Is everything we asked for covered? | coverage | board |
| What must the next person know? | handover | page |

## Which block

| The section answers | Block |
| --- | --- |
| How do these differ on the same questions? | `table` |
| What are the parts, and in what state? | `cards` |
| How much, in one glance? | `numbers` |
| Which is larger, and by how much? Before and after? | `bars` |
| How did it change over time? | `trend` |
| What happens, step by step? | `flow` |
| What happens when, and at the same time? | `timeline` |
| Who does what in which order, where can it break? | `sequence` |
| What is connected to what? In which layer? | `diagram`, with `bands` for layers |
| What does it consist of? | `tree` |
| What first, when two things pull apart? | `quadrant` |
| What will it look like? What does it look like? | `screens`; `shots` for real pictures, with pins |
| What do I type? What else? | `code`; `list` |

Each block has a page with its limits and an example: `report-kit guide timeline`, or [references/blocks.md](references/blocks.md) for all. **Read the page of a block before you use it for the first time**; do not guess its fields.

## Example

```ts
import { board, cards, code, columns, diagram, flow, good, info, list, quiet, table, warn } from 'report-kit'

export default board({
  title: 'Sign-in: ready to merge?',
  sub: 'Branch auth-local. Production is not touched.',
  lang: 'en',                                          // language of the fixed labels: 'vi' (default) or 'en'
  answers: 'Can the sign-in branch be merged today?',  // one question, ends with "?"
  verdict: good('Yes, after one setting', 'All tests pass. The session length is still a default.'),
  body: [
    cards('Only the session length is open', [good('Sign-in', 'Works in both browsers'), warn('Session length', 'Nobody chose it yet'), quiet('Production', 'Later')]),
    table('What changed', ['Part', 'Before', 'Now'], [
      ['Local sign-in', 'Needed the real provider', good('Runs on its own')],
      ['Tests', 'None', '12, in CI'],
    ], { note: 'One grey line under the title, on any block.' }),
    columns([                                          // blocks next to each other
      [diagram('The API asks the provider, never the web page', {
        rows: [{ web: 'Web' }, { api: info('API', 'Checks the session'), idp: 'Provider' }],
        links: [['web', 'api', 'calls'], ['api', 'idp', 'asks']],
      })],
      [code('Try it', 'npm install\nnpm run dev'), list('Good to know', ['Sign in as anyone; there are no passwords.'])],
    ], { wide: 'left' }),
    flow('What a user goes through', ['Opens the app', info('Signs in', 'At the local provider'), 'Is back where they were']),
  ],
  decisions: [{ ask: 'How long does a session last?', propose: '12 hours', otherwise: 'Shorter is safer, but people sign in again after lunch' }],
  basis: { ran: 'All tests, and sign-in by hand in Chrome', read: 'The provider docs on refresh tokens', guessed: 'Nobody needs two accounts at once' },
  sources: [['OpenID Connect Core', 'https://openid.net/specs/openid-connect-core-1_0.html']],
})
```

An item is a string, or a tone: `good` done or recommended, `warn` waits or needs care, `bad` broken or risky, `info` in progress or the subject, `quiet` later or out of scope, `plain` no judgement.
A tone takes `(title, text?)`; in a table cell and wherever there is room for one text it takes only the first. Lines that start with `- ` become bullets.

## What makes a board excellent

**The titles tell the story.** A title says what the section found, not what it is about.

| Weak | Strong |
| --- | --- |
| Performance | Pages open in half the time since the cache |
| Risks | One risk we do not control: the tablet |
| Status: good progress was made | Yes, once kitchen B gets its list by API |

**The verdict is the whole answer.** Someone who stops there is not misled. If the answer is "no" or "not yet", it says so, with the reason.

**Every figure has something to hold it against:** a target, a total, last week. "412 orders" says nothing; "412, up from 260" does.

**A tone changes what the reader does.** Colour the two cells that decide, not all twenty. A board where everything is green says nothing.

**Show, then say.** If a section is three sentences about order, amount or connection, it wants to be a `flow`, `bars` or `diagram`. If a drawing shows what one sentence says, keep the sentence. Three to seven sections, and not the same block five times in a row.

**A decision is ready to be answered.** Your proposal, and the price of choosing otherwise. The reader says "D1 yes". Do not ask what you can find out yourself. When it is settled, write it where the project keeps decisions; a board is not that place.

**`basis` is honest.** `ran` only for what you ran. "Should work" is `guessed`. Never make up a figure, a date or a score to fill a block: leave the block out.

**Plain words, in the reader's language.** Short sentences. No names from this session that the reader has not seen, no internal labels, no praise.

## What trips models up

- An empty title `''` continues the block above, without a new number.
- Bars, rows and steps stay in the order you give. Nothing is sorted for you.
- The board has a word limit: 900 on a board, 450 on a page, 700 on slides. Over it, cut what the reader does not need, or make a second board. Do not squeeze words into notes.
- A narrow column may refuse a block that fits the full width. Move it out of `columns`.
- **What the kit cannot draw, it cannot draw.** No pie charts, maps, icons, free positions. Do not imitate one with another block. Say it another way, or make the picture with another tool and put it in `shots`.
- A snapshot that a person changed is not drawn over. Read it, take the changes into the `.ts`, then use `--force`. Boxes that were only moved are not reported, and a new render puts them back.

## Looks

`format`: `board` (default, wide canvas), `page` (one narrow column), `slides` (one frame per section). `style`: `clean` (default), `sketch` for ideas that are still open, `ink` for a printer, or `brand('#7048e8')`. More, and how a project makes helpers of its own: [references/style.md](references/style.md).

## Going on from a board

`report-kit read <file.excalidraw>` prints a board as text. What the person wrote or changed on the canvas comes first: treat it as their latest word. Read the board before you go on with the work it describes.

## If the command is missing

Use `npx -y github:vinh466/report-kit` in place of `report-kit`. Once per machine, `report-kit setup` gets a small browser if there is none. `report-kit version` says how to upgrade.

## Before you hand it over

Look at the picture and answer:

1. Does the verdict answer the question, on its own?
2. Do the titles alone tell the story?
3. Is there a section the reader would not miss? Take it out.
4. Is each colour there for a reason? Is each figure true, and held against something?
5. Is anything cut off, crowded or lost in empty space? Then use another block, or `columns`.
