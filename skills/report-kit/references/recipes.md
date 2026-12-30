# Recipes

One per kind of report: what the reader wants, which sections in which order, what to leave out, and what comes after. A starting point: leave out a section you have nothing true to put in.
"After" is the end of the board: what goes into `decisions` and `next`. How to read the answer: [loop.md](loop.md).
Full boards to look at are in [examples/](https://github.com/vinh466/report-kit/tree/main/examples); their names are given below.

Contents: [status](#status), [choice](#choice), [questions](#questions), [design](#design), [plan](#plan), [result](#result), [review](#review), [incident](#incident), [explainer](#explainer), [research](#research), [screens](#screens), [coverage](#coverage), [handover](#handover), [a series of boards](#a-series-of-boards)

## status

"Where do we stand, and is there anything I must do?" Example: `status.ts`

1. `numbers`: two to four figures that show the state, each against a target or the last time
2. `trend` or `bars`, only if something moved and that matters
3. `cards` or `table`: what stands, what is open, who has it, until when, what happens if it slips
4. `list`: what changed since the last report
5. `decisions`

The verdict says whether to worry. Leave out: everything that is done and has no consequence; the order in which you worked; names of branches and tickets, unless the reader uses them.

After: what goes on by itself is under `next` without `after`. If nothing needs the reader, say so in the verdict and ask nothing.

## choice

"Which one do we take?" Example: `choice.ts`

1. `table`: options as columns, the reader's criteria as rows. Colour only the cells that decide
2. `bars` for the one amount that matters most, or `quadrant` when two criteria pull apart
3. `tradeoffs`, instead of the table, when the ways are good at different things
4. `cards`: what would change our mind
5. `decisions`: usually one

The verdict names the winner and the reason in one line. The option of doing nothing is one of the columns. Criteria come from what the reader said, not from what is easy to compare. Leave out: options nobody would take.

After: one decision, and in `next` the first step of the way you propose.

## questions

"What do you need from me?" Several choices that have piled up. Example: `questions.ts`

1. One section per question that has to be seen to be answered: `shots`, `screens`, `tradeoffs` or a small `table`
2. `list`: what you have chosen yourself, so that the reader can object
3. `decisions` with `options`

The verdict says how many answers you need and what they set free. Section titles give the reason for your proposal, not the question again. Leave out: questions you can answer yourself, and those that depend on an open one.

After: every answer has a line in `next` that waits for it. `after: 'D1 D2'` where two are needed.

## design

"Is this the right thing to build?" Before the work, when a wrong turn is expensive.

1. `flow` or `screens`: what is different for the person who uses it
2. `diagram` with `bands`: the parts, new ones in `info`, untouched ones in `quiet`
3. `sequence`: the hardest case, with the place where it can fail in `bad`
4. `tradeoffs`: the way you take, and the one you nearly took
5. `table`: what must be true for this to work, how sure we are, how we find out
6. `list`: what is left out on purpose

The verdict says what will be built and the one thing it stands or falls with. Leave out what any design would have.

After: ask only about what is hard to change later. `next` starts with what could prove the design wrong.

## plan

"What happens when, and what could hold it up?" Example: `plan.ts`

1. `timeline`: lanes are people or pieces of work, `now` is today
2. `tree`: what the work consists of, when that is not clear yet
3. `table`: risk, and what we do about it
4. `list` with `numbered`: what "done" means, in things one can check

The verdict gives the date that matters and what it depends on. Dates that nobody agreed to go under `guessed`. If there are no dates, use the order: "step 1", "step 2".

After: ask for the start and for what you do not control. `next` is the first week, not the whole plan.

## result

"Did it work? Can it go out?" Example: `result.ts`

1. `numbers`: how much was tried, how much held
2. `table`: case, expected, what happened, next. Failures first
3. `shots` with pins for anything one can see
4. `bars` with `was`, if something was meant to get faster or cheaper
5. `code`: how the reader can check it

The verdict says yes, no, or yes after what. `basis` matters most here: say what was not tried. A failure is told as a failure, also when it is small.

After: may it go out? With `byName` if it reaches people. In `next`: the failures, each with what you do about it.

## review

"What did you find, and must something happen?" Someone else's code, document, design or set-up.

1. `numbers`: how much was looked at, how much of it needs a change
2. `table`: finding, what goes wrong and for whom, where it is, what to do. Worst first; tones only on what blocks
3. `code` with `marks`, or `shots` with pins: the worst finding, shown
4. `cards`: what is good and should stay

The verdict says: take it, take it after this, or do not. A finding without a consequence for someone is taste: leave it out, or call it that. `basis` says what was not looked at.

After: which findings to fix now, and who fixes them. `next`: the ones you can fix without asking.

## incident

"What went wrong, and will it happen again?"

1. `numbers`: how long, how many people, what was lost
2. `timeline`: what happened, what people saw, what we did, as three lanes
3. `sequence` or `diagram`: the mechanism, with the place where it broke in `bad`
4. `table`: cause, what we change, who, until when
5. `cards`: what went well and must stay

The verdict gives the cause in one sentence and whether it can still happen today. Leave out blame and names.

After: ask for the change that costs something. What stops it from happening today is under "now", or done already.

## explainer

"How does it work?" Example: `how-it-works.ts`; for a newcomer, as slides: `walkthrough.ts`

1. `flow`: the whole in one line, from the user's side
2. `diagram` with `bands`: the parts, and where each lives
3. `sequence`: one real case, the one that goes wrong most often
4. `cards`: the few rules that explain the rest
5. `table`: where to find what in the code, if the reader will work on it

Go from what the reader knows to what they do not. One example carried through all sections beats five. The verdict is the idea behind it, not "this board explains X".

After: usually nothing to settle. `next` may name the first thing to try.

## research

"What is out there, and what does it mean for us?" Example: `research.ts`

1. `trend` or `bars`: the one or two figures that carry the story, with their source in the note
2. `table`: who does it how; what each is good and weak at
3. `quadrant`: where there is room, if two axes explain the field
4. `cards`: how sure we are: sure, likely, a bet
5. `sources`

The verdict is about us, not about the market. A figure without a source does not go on the board. Say of when a figure is.

After: what we do with it: go on, try one thing, or drop it. Not "more research", unless you say which question is open.

## screens

"What will people see and press?" Example: `screens.ts`, style `sketch`

1. `screens`: the main path, with pins at the places that need a decision or a reason
2. `flow`: what the person does, and what happens when it goes wrong
3. `table`: states that are easy to forget: empty, loading, no network, no right to see it
4. `decisions`

Real words and real figures on the screens. The verdict says what the screen is for.

After: ask about what is hard to change later: the path, the words, what is missing. Not about colours.

## coverage

"Is everything we asked for covered?"

1. `numbers`: covered, open, dropped, out of how many
2. `table`: what was asked in the reader's own words, where it is covered, state. Open ones first; over 16 rows, group them or make a second table
3. `list`: what we added that was not asked for
4. `decisions`: what to drop or add

Take the list from the source, item by item, and count both sides: the figures must add up.

After: one decision per thing to drop. `next`: the open ones, in the order you take them.

## handover

"What must the next person, or the next session, know?" Format `page`

1. `cards`: what stands, what is half done, what is blocked
2. `list` with `numbered`: the next steps, the first one ready to be started
3. `code`: how to run and check it
4. `table`: what was decided and why, what was tried and did not work

Write for someone who was not there. The verdict says what to do first.

After: `next` is the list of steps: the first can start at once. `who: 'you'` for what only the reader can open.

## A series of boards

One board per question. The first one, `00-…`, answers the question behind all of them and has a `table` that says which board to open for what. The others are `01-…`, `02-…` in the same folder. Boards do not repeat each other.
