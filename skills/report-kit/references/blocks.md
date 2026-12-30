# Blocks

Written from the code by `npm run guide`: do not edit. Find the reader's question, then read that block.

| The reader asks | Block |
| --- | --- |
| What are the parts, and what state is each in? | [`cards`](#cards) |
| How do these differ on the same questions? | [`table`](#table) |
| What do I gain, and what do I pay, with each way? | [`tradeoffs`](#tradeoffs) |
| How much, in one glance? | [`numbers`](#numbers) |
| Which is larger, and by how much? | [`bars`](#bars) |
| How did it change over time? | [`trend`](#trend) |
| What happens, step by step? | [`flow`](#flow) |
| What happens when, and what happens at the same time? | [`timeline`](#timeline) |
| Who does what in which order, and where can it break? | [`sequence`](#sequence) |
| What is connected to what? | [`diagram`](#diagram) |
| What does it consist of? | [`tree`](#tree) |
| What first, when two things pull in different directions? | [`quadrant`](#quadrant) |
| What will the person see and press? | [`screens`](#screens) |
| What does it really look like? | [`shots`](#shots) |
| What do I type? Or: which lines matter, and why? | [`code`](#code) |
| What else should I know? Or: what do I do, one after the other? | [`list`](#list) |

Every block takes a title first, and `{ note: '…' }` last for one grey line under the title. Everything is imported from `'report-kit'`.

## cards

**What are the parts, and what state is each in?**

A few things of equal weight that each need a title and a sentence: states, parts, findings, lessons.

Not for: If every card answers the same questions, a `table` compares better. If the order matters, `flow`.

- 1 to 8 cards, at most 5 in a row
- A text that has lines starting with `- ` shows bullets

```ts
cards('What works today', [
  good('Sign-in', 'Tested in Chrome and Firefox'),
  warn('Invites', '- the mail arrives\n- the link expires too early'),
  quiet('Billing', 'Not started, and not needed for the pilot'),
])
```

## table

**How do these differ on the same questions?**

Options against criteria, before and after, rules, a glossary, who does what. The workhorse: when in doubt, this.

Not for: One column of real content: `cards` or `list`. A column of plain numbers whose size is the point: `bars`.

- 2 to 8 columns, up to 16 rows; a cell may be `''`
- A cell takes one text; a tone colours the cell, so colour only the cells that decide
- Column widths are worked out; a table that cannot fit is refused, not squeezed

```ts
table('Two ways to send the daily list', ['', 'By mail', 'By API'], [
  ['Ready', good('Today'), 'After two weeks of work'],
  ['When a kitchen changes its mind', bad('Nobody notices'), good('We see it at once')],
  ['Cost a month', '0', '40 USD'],
])
```

## tradeoffs

**What do I gain, and what do I pay, with each way?**

Two to four ways to go whose strong and weak points are of different kinds: designs, tools, orders of work.

Not for: Ways that can be held against the same criteria: `table`. A choice that one line explains: put the options straight into `decisions`.

- 2 to 4 ways, side by side
- Each has 1 to 4 `gets` and 1 to 4 `pays`: a way that costs nothing has not been thought through
- Mark the one you would take with `good`; use the same names again in `decisions`

```ts
tradeoffs('Three ways to keep the list current', [
  { what: good('Reload every minute'), gets: ['Ready today', 'Nothing new to run'], pays: ['A change shows up to a minute late'], fits: 'A minute does not matter' },
  { what: 'Push each change', gets: ['The cook sees it at once'], pays: ['A week of work', 'One more service to watch'], fits: 'Changes come in the last minutes' },
])
```

## numbers

**How much, in one glance?**

Two to six figures the reader should remember, at the top of a status or a result.

Not for: Figures to compare with each other: `bars`. A figure over time: `trend`.

- `value` is shown as you write it, up to 14 characters, unit included
- `change` is a short text under it; its tone says whether that is good news
- A figure without something to hold it against says little: give the change, the target or the total

```ts
numbers('The first two weeks', [
  { value: '412', label: 'orders', change: good('up from 260 in the first week') },
  { value: '9 of 11', label: 'offices order every day' },
  { value: '3.1%', label: 'wrong or missing', change: bad('the target is 1%') },
])
```

## bars

**Which is larger, and by how much?**

Costs, times, counts, votes. `was` adds a second bar for before. `of` shows each bar as a share of a whole or a quota. `limit` draws a line, such as a budget.

Not for: More than three points in time: `trend`. Amounts that differ in kind: `numbers`. Do not make up amounts to have a chart.

- A row is `[name, value]`, or an object when it has more to say
- Up to 14 bars, none below zero; the axis always starts at 0
- Bars stay in the order you give: put the largest first, unless the names have an order of their own
- No tone anywhere: all bars take one colour. A tone on one or two: those stand out and the rest turn grey (not with `was`)
- With `was`, say what the two bars are in `names`, or they are called before and now

```ts
bars('Where the twelve minutes go', [
  { name: 'Collect orders by phone', value: 7, was: 25, note: 'Three offices still call' },
  { name: 'Write the kitchen lists', value: 3, was: 15 },
  { name: 'Check the bags', value: 2, was: 5 },
], { unit: 'min', names: { was: 'By hand, October', now: 'Now' } })
```

## trend

**How did it change over time?**

One to three measured series over at least three points in time. `limit` draws a line to stay under or reach.

Not for: Two points in time: `bars` with `was`. Series with different units: two charts, never two axes in one.

- 3 to 60 points, up to 3 series; `null` leaves a gap where nothing was measured
- The axis starts at 0 unless `from` says otherwise; use `from` when small changes matter, and say so in the note
- Only the last value of each line is written out; put the point that matters in the title

```ts
trend('Wrong bags fell below the target in week 5', {
  x: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
  series: [{ name: 'Wrong or missing', values: [6.2, 5.8, 3.9, 2.4, 0.9, 0.7] }],
}, { unit: '%', limit: { value: 1, name: 'Target' } })
```

## flow

**What happens, step by step?**

One path from start to end: a process, the life of a record, what a user goes through. A tone marks the step that matters.

Not for: Branches or loops: `diagram`. Two or more parties that answer each other: `sequence`. More than 6 steps: a numbered `list`.

- 2 to 6 steps; a step is a text, a tone, or `[title, text]`
- Turns into a column by itself where there is no room for a row

```ts
flow('How an order is made', [
  plain('Picked', 'Before 10:00, on the phone'),
  info('Sent to the kitchen', 'One list per kitchen, at 10:05'),
  good('Delivered', 'One bag per floor'),
])
```

## timeline

**What happens when, and what happens at the same time?**

Plans, roadmaps, schedules, a day in the life, how an incident went. `now` marks the current column.

Not for: Steps without dates or overlap: `flow`. Do not make up dates; use "step 1", "step 2" on the scale when only the order is known.

- `scale` is the list of columns, each with its own name; `from` and `to` are names from it, both included
- Without `to`, a span takes one column: use that for a milestone
- Spans in one lane must not overlap
- Up to 31 columns and 14 lanes

```ts
timeline('Two weeks to the pilot', {
  scale: ['Mon 5', 'Tue 6', 'Wed 7', 'Thu 8', 'Fri 9', 'Mon 12', 'Tue 13'],
  lanes: [
    { name: 'App', spans: [{ from: 'Mon 5', to: 'Wed 7', what: good('Order screen') }, { from: 'Thu 8', to: 'Mon 12', what: info('Closing times') }] },
    { name: 'Kitchens', spans: [{ from: 'Fri 9', to: 'Mon 12', what: warn('Test list, needs both cooks') }] },
    { name: 'Pilot', spans: [{ from: 'Tue 13', what: 'First real day' }] },
  ],
}, { now: 'Thu 8' })
```

## sequence

**Who does what in which order, and where can it break?**

Calls between services, a handover between people, a login. Notes on a line say what happens inside, or what goes wrong there.

Not for: How the parts are connected, regardless of order: `diagram`. One party only: `flow`.

- 2 to 7 parties, up to 18 steps
- A step is `[from, to, text]`, or `{ at, note }` for something that happens at one party
- Order the parties so that most arrows are short
- A tone colours the arrow: `good` for the answer that ends well, `bad` for the one that does not

```ts
sequence('An order at 09:59', {
  who: { phone: 'Phone', api: info('API'), kitchen: 'Kitchen' },
  steps: [
    ['phone', 'api', 'Two soups for Friday'],
    { at: 'api', note: warn('Closes at 10:00, one minute left') },
    ['api', 'kitchen', 'List for Friday, at 10:05'],
    ['kitchen', 'api', bad('Printer is off')],
    ['api', 'phone', good('Ordered. We call the kitchen')],
  ],
})
```

## diagram

**What is connected to what?**

Architecture, dependencies, states with ways back, a data model (fields as bullets in the box). `bands` names the layer each row stands for.

Not for: One straight path: `flow`. The order of calls between parties: `sequence`. What contains what: `tree`.

- Up to 6 rows of up to 5 boxes; you choose the row and the order, the kit does the rest
- An arrow joins neighbours in a row, or boxes in rows that touch. If one is refused, move a box: it nearly always reads better too
- One arrow per pair; labels up to 40 characters
- `bands` takes one name per row

```ts
diagram('Who holds what', {
  bands: ['Phone', 'Server', 'Outside'],
  rows: [
    { app: 'Order app' },
    { api: info('API', 'Knows the closing times'), db: 'Postgres' },
    { kitchen: 'Kitchen printer' },
  ],
  links: [['app', 'api', 'orders'], ['api', 'db'], ['api', 'kitchen', 'one list at 10:05']],
})
```

## tree

**What does it consist of?**

Breaking a goal into work, a folder layout, an organisation, the causes behind a problem.

Not for: Parts that point at each other: `diagram`. One level only: `cards`.

- Up to 4 levels and 32 parts
- `branch(what, parts)` for anything that has parts, a string or a tone for a leaf
- Reads from left to right

```ts
tree('What the pilot needs', branch(info('Pilot'), [
  branch('App', [good('Order screen'), warn('Closing times', 'Waits for the kitchens')]),
  branch('Kitchens', ['Test list', 'Phone number on the bag']),
  'One person to call',
]))
```

## quadrant

**What first, when two things pull in different directions?**

Priorities by value and effort, risks by chance and damage, products by two qualities. `corners` say what to do with what lands there.

Not for: More than two criteria: `table`. A single score: `bars`.

- `x` and `y` are the two ends of each axis, low end first
- Scores are whole numbers from 1 to 5; things with the same scores are stacked, never drawn over each other
- Scores are a judgement: say whose in the note or under `guessed`

```ts
quadrant('What to build next', {
  x: ['Little work', 'A lot of work'],
  y: ['Few people notice', 'Everyone notices'],
  corners: { topLeft: 'Now', bottomRight: 'Not now' },
  items: [
    { what: good('Closing time on screen'), x: 1, y: 5 },
    { what: 'Pay in the app', x: 5, y: 4 },
    { what: quiet('Dark mode'), x: 3, y: 1 },
  ],
}, { note: 'Scores by the two of us, from support calls.' })
```

## screens

**What will the person see and press?**

Screens to agree on before they are built. `ui.pin(part, why)` numbers a part and explains it under the screens.

Not for: A screen that exists: take a picture and use `shots`.

- Up to 4 phones, or 1 or 2 computers, in one row
- Parts go from top to bottom: a string is text, and `ui` has heading, field, button, tabs, item, picture, row, split and pin
- Write real words and real figures on them, no lorem ipsum
- `ui.split(side, main)` is for a computer only; `ui.row(…)` holds 2 to 4 parts

```ts
screens('Ordering takes three taps', [
  { name: 'Choose', on: 'phone', parts: [
    ui.heading('Friday', 'Closes at 10:00'),
    ui.tabs(['Soup', 'Salad', 'Warm'], 'Soup'),
    ui.pin(ui.item(good('Lentil soup', '6.50, two left')), 'Shows what is left, so nobody orders what is gone'),
    ui.item(quiet('Tomato soup', 'Sold out')),
    ui.button('Order one'),
  ] },
  { name: 'Done', on: 'phone', parts: [
    ui.heading('Ordered'),
    'Lentil soup, Friday, floor 3',
    ui.pin(ui.button('Cancel', 'plain'), 'Works until 10:00, then the button is gone'),
  ] },
])
```

## shots

**What does it really look like?**

Screenshots, photos, charts from another tool. Pins number the places to look at. Anything the blocks cannot draw goes here as a picture.

Not for: A screen that does not exist yet: `screens`.

- 1 to 6 pictures: png, jpg, webp or gif, in one row, all of one height
- Paths are relative to the board file
- A pin is `x` and `y` in percent from the top left of its picture; the numbers are given for you
- Pictures are shrunk to twice the size they are shown at

```ts
shots('The order screen after the change', [
  { file: 'pictures/order.png', caption: 'Phone, 390 px wide', pins: [{ x: 50, y: 14, text: 'The closing time is now the first thing you see' }] },
  ['pictures/kitchen.png', 'What the kitchen gets', 'One list, sorted by floor'],
])
```

## code

**What do I type? Or: which lines matter, and why?**

Commands to copy, a config, the shape of a message. With `marks`, the few lines of source that carry a bug, a fix or a contract, each with its reason.

Not for: A whole file or a long diff: give the path, and show only the lines the reader must understand.

- Without marks it is `code(title, text)`
- `marks` numbers lines, counted from 1, and explains them under the code; up to 6
- Lines are never wrapped: a line that is too long is refused, with the number of characters that fit

```ts
code('Why one order in fifty was lost', 'const open = now() < closing\nawait check(user)\nif (open) await save(order)', {
  marks: [{ line: 1, note: 'Looked at before the check' }, { line: 3, note: 'Used after it: by now the kitchen may be closed' }],
})
```

## list

**What else should I know? Or: what do I do, one after the other?**

Short remarks of no common shape. With `numbered: true`, steps for a person to follow.

Not for: Remarks that share a shape say more in a `table`. Do not use it for the main point: that is the verdict.

- 1 to 10 items; a tone marks the one that matters
- Four or more items spread over two columns when the board is wide, but never when numbered

```ts
list('Before the pilot starts', [
  'Ask both kitchens for their closing days.',
  'Put the phone number of the kitchen on the bag.',
  'Switch off the test office.',
], { numbered: true })
```
