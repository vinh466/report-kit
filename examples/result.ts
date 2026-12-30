import { bad, bars, board, code, columns, good, info, numbers, shots, table, warn } from 'report-kit'

export default board({
  title: 'Kitchen page: checked before going live',
  sub: 'An invented product: every figure here is made up.',
  lang: 'en',
  answers: 'Can kitchen A start on Monday?',
  verdict: warn('Yes, after one fix: a cancelled order stays on the list', 'Everything else held, also with the busiest day we have. The fix is small, and the check for it is written.'),
  body: [
    numbers('What was tried', [
      { value: '14 of 15', label: 'cases passed', change: bad('1 failed: cancelled orders') },
      { value: '412', label: 'orders on the busiest day', change: good('page opens in 0.8 s') },
      { value: '2', label: 'cooks tried it', change: 'half an hour each' },
    ]),
    table('Case by case', ['Case', 'Expected', 'What happened', 'Next'], [
      ['Order cancelled at 09:50', 'Gone from the list', bad('Still there, in grey'), warn('Fix before Monday')],
      ['Order changed at 10:20', 'Yellow, with a beep', good('As expected'), ''],
      ['Network gone for ten minutes', 'Old list with its time', good('As expected'), ''],
      ['Two kitchens at once', 'Each sees its own', good('As expected'), ''],
      ['Tablet asleep over night', 'Fresh list at 10:05', good('After one tap'), info('Tell the cooks')],
    ]),
    shots('What the cook sees', [
      { file: 'pictures/kitchen.png', caption: 'The page at 10:21', text: 'Orders of a busy day, on the tablet of kitchen A', pins: [
        { x: 83, y: 6, text: 'Time of the last update. It turns red after five minutes without one.' },
        { x: 78, y: 46, text: 'A late change. Both cooks saw it without being told.' },
        { x: 78, y: 71, text: 'The mistake: this order was cancelled and should be gone.' },
      ] },
    ]),
    columns([
      [bars('Time until a cook has the right list', [
        { name: 'On a normal day', value: 1, was: 9 },
        { name: 'With a late change', value: 2, was: 25 },
      ], { unit: 'min', names: { was: 'By mail', now: 'With the page' } })],
      [code('Check it yourself', 'npm run seed -- --day busiest\nnpm run dev\n# then open /kitchen/a and cancel order 118')],
    ]),
  ],
  decisions: [{ ask: 'Start on Monday if the fix passes on Friday?', propose: 'Yes, with the mail as a spare', otherwise: 'One more week by mail, about 6 wrong bags' }],
  next: ['Fix what failed and run all 15 cases again', { do: 'Start in kitchen A on Monday', after: 'D1' }],
  basis: { ran: 'All 15 cases, on the real tablet, with orders from 8 January', read: 'Nothing was taken from reading alone', guessed: 'That kitchen B behaves the same: its tablet is not there yet' },
})
