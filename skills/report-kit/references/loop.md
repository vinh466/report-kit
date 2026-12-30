# From the board to the next piece of work

A board is one turn in a conversation: you report, the reader answers, you go on. It is finished when the reader can answer in one line and you know what each answer sets off.

Contents: [when a board](#when-a-board-and-when-not), [what to ask](#what-to-ask), [`decisions`](#decisions), [`next`](#next), [handing over](#handing-over), [reading the answer](#reading-the-answer), [the next board](#the-next-board)

## When a board, and when not

| Where you are | Do |
| --- | --- |
| The answer fits in a few lines of chat | Say it in chat. No board |
| Before work that is expensive to undo | A board with the design or the choice, then wait |
| Several questions have piled up | One board that asks them together, not one message each |
| A piece of work is finished, and someone has to accept it | A board with the result |
| You are stuck on something only the reader can give | Say it in chat, at once |
| You are working and nothing has changed for the reader | Go on working |

## What to ask

Sort every open point before you write it down:

| The point | Goes to |
| --- | --- |
| You can find it out yourself | Nowhere: find it out |
| Any answer is fine and easy to change later | Choose, and say so in `next` or `basis.guessed` |
| The answer changes what you build, costs money, or is a matter of taste | `decisions` |
| It deletes, publishes, pays, or reaches other people | `decisions`, with `byName: true` |
| Only the reader can do it: a login, a purchase, a phone call | `next`, with `who: 'you'` |

At most six, the one that blocks most first. If the third depends on the first, leave it for the next board.

## `decisions`

Yes or no: a proposal, and the price of the other way.

```ts
{ ask: 'Build the web page now?', propose: 'Yes, live on 19 January', otherwise: 'Staying with mail costs about 6 wrong bags a week' }
```

Two to four ways: `options`. The kit writes A, B, C in front. Mark the one you propose with `good`, exactly one; the text says what the reader gets or pays.

```ts
{ ask: 'Which material for the buttons?', options: [good('Roof tiles', 'Same as the towers'), ['Wood', 'Warmer, but hard to read at night'], ['Stone', 'Two more days of work']] }
```

- The question can be answered without opening another file. What the reader must see first stands in the sections above.
- The options are real: you would build any of them. One of them may be "leave it as it is".
- `byName: true` is for what is hard to undo. A general "ok" does not cover it, and the board says so. Use it rarely, or it means nothing.
- Do not write how to answer. The kit puts that line under the questions.

## `next`

What happens once the board is read. It turns an answer into work, for you and for the session after you.

```ts
next: [
  'Fix the two slow tests',                                          // now, without waiting
  { do: 'Build the buttons in the chosen material', after: 'D1' },   // waits for an answer
  { do: 'Log in to the phone once', after: 'D1 D2', who: 'you' },    // only the reader can
]
```

- Every decision has something waiting for it. If nothing changes with the answer, do not ask.
- "Now" holds only what you are allowed to do already and what can be undone. A line on a board gives you no permission.
- Name a result one can check, not an activity: "CI is green on both branches", not "look into CI".

## Handing over

In chat, three things and no more: the verdict in a sentence, what to settle, the path of the `.excalidraw`. The board says the rest. Then do what stands under "now", and stop where an answer is needed.

## Reading the answer

People answer in chat, or write on the canvas. Look at both: `report-kit read` shows what was written on the board.

| They say | It means |
| --- | --- |
| "ok", "go", "duyệt hết", "theo đề xuất" | Every proposal, but none of those with `byName`: ask for these once more, by name |
| "D1 B, the rest ok" | Exactly that |
| "D2 no, because …" | The reason counts more than the no. Take it into the next proposal |
| An answer to some of them | Do what these set off. Repeat the open ones in one line; do not take silence for a yes |
| A new wish, or a question back | Answer it first. If it changes the proposal, ask that decision again |
| "I do not understand section 3" | The board failed, not the reader. Explain in chat, then correct the board |

Then, in this order:

1. Repeat in one line what you understood: "D1 B, D2 yes. Starting with the buttons."
2. Write the answers where the project keeps its decisions. A board gets old.
3. Do what was waiting for them in `next`.
4. If the work shows that an answer rested on something untrue, stop and say so. Do not quietly do something else.

## The next board

Make one when the next answer is needed, not after each step. Start with `report-kit read` on the last one.

- The verdict says what is different now. Settled decisions do not come back as questions.
- What was under `next` has happened, or the board says why not.
- Same subject, same section titles where they still hold: the reader finds the way.
- What was `guessed` last time and is known now, say so. Above all when the guess was wrong.
