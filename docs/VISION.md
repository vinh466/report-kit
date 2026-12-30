# Vision and scope

## The problem

One person steers several agents at once. The way to stay in control is to have an agent report on a board, read it until it is clear, and hand that board to the next session. It works, but:

- Agents write the drawing code again each time. In four days of one person's work: about 190 tool calls to draw, about 100 of them renders, and three toolkits copied from folder to folder.
- Boards are long: 99 in those four days, 76,000 words.
- Boards are closed: text and arrows were mostly loose from their boxes, and another agent could only look at the picture.

## The promise

**The agent says what the board must tell. report-kit does the rest. People look at the result, agents read it.**

## In scope

1. **Say.** Blocks named after the reader's question, chosen by counting what 105 hand-made boards drew. No coordinates or sizes in a board file; colour only as a meaning.
2. **Guide.** An agent that has never seen the kit finds the right form for the question, and knows the limits before it runs into them. The guide is part of the product and is tested like the code.
3. **Check.** A board has one question, a verdict, a proposal for every decision, and says what it rests on. It has a word limit. Problems are listed all at once, with their place and the way out.
4. **Draw.** The real Excalidraw, in a local browser without network. Boxes hold their text and arrows, so a person can go on editing.
5. **Lead on.** The reader sees what to settle, what to type back, and what follows from each answer. What is hard to undo needs an answer of its own.
6. **Read.** One `.excalidraw` file gives back the whole board as text, and what a person changed by hand. A render never overwrites that silently. Old snapshots stay readable.
7. **Grow.** A project adds helpers and a style without touching the kit. A new block is one file.

## Out of scope

- **A general drawing tool.** What the blocks cannot draw goes in as a picture.
- **Judging the content.** report-kit cannot know whether a claim is true.
- **A home for decisions, status or tasks.** Those stay in each project's docs. A board is a snapshot and gets old.
- **A server, accounts, a web page, a gallery.** Files next to files.
- **Templates to fill in.** A recipe says what a reader needs; the content decides what stays.

## When something may be added

A new block or option needs two real boards that had to work around its absence. More choices make an agent choose worse, so a block that nobody used in a quarter goes.

A model picks worse among things that look alike, so a new block must answer a question no other block answers, and its page says when not to take it. If a block exists and is not chosen, write a hint or a sign in the guide, not another block.

Candidates: `report-kit diff` between two snapshots; blocks that live in a project instead of in the kit.

## How we know it works

- An agent finishes a board in at most three renders, without a coordinate. `[assumption: three]`
- The reader does not ask for a board to be redrawn because it is hard to read.
- The reader answers in one line, and the agent does not have to ask what was meant.
- The next session picks up the work from `report-kit read` alone.

If agents still write their own drawing code after two weeks of use, the blocks are wrong: look at what they drew.
