import { bad, board, cards, columns, good, list, numbers, quiet, table, trend, warn } from 'report-kit'

export default board({
  title: 'Bento pilot: where we are after six weeks',
  sub: 'Office lunch orders, eleven offices, two kitchens. An invented product: every figure here is made up.',
  lang: 'en',
  answers: 'Is the pilot good enough to open for more offices?',
  verdict: good('Yes, once one kitchen gets its list by API', 'Wrong bags are under the target since week 5. The only weak spot left is the kitchen that still reads its list from a mail.'),
  body: [
    numbers('Six weeks in four figures', [
      { value: '2,340', label: 'orders', change: good('up 18% on last week') },
      { value: '9 of 11', label: 'offices order every day', change: 'the other two order on Fridays' },
      { value: '0.7%', label: 'wrong or missing', change: good('the target is 1%') },
      { value: '1', label: 'kitchen still works from mail', change: bad('cause of 6 of the last 8 mistakes') },
    ]),
    columns(
      [
        [trend('Mistakes fell when the kitchens got a sorted list', {
          x: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
          series: [{ name: 'Wrong or missing bags', values: [6.2, 5.8, 3.9, 2.4, 0.9, 0.7] }],
        }, { unit: '%', limit: { value: 1, name: 'Target' } })],
        [cards('Only kitchen B is not there yet', [good('Order screen', 'Three taps, used on phones only'), good('Closing times', 'Per kitchen, shown first'), warn('Kitchen B', 'Works from mail, waits for a printer'), quiet('Payments', 'Monthly invoice is enough for now')])],
      ],
      { wide: 'left' },
    ),
    table('What is open', ['What', 'Who', 'Until', 'If it slips'], [
      ['Printer and API list for kitchen B', 'Ana', warn('Fri 16 Jan'), 'New offices go to kitchen A only'],
      ['Second person who can stop an order', 'Tom', 'Fri 23 Jan', 'Tom has no holiday'],
      ['Invoice per floor', 'Ana', quiet('February'), 'Offices split it by hand, as today'],
    ]),
    list('Changed since the last report', ['Orders close at 10:00 instead of 09:30: 40 more orders a week.', 'The kitchens no longer get a call for every change.']),
  ],
  decisions: [
    { ask: 'Open for the six offices on the waiting list?', propose: 'Yes, from 26 January, three a week', otherwise: 'Waiting until February costs about 300 orders' },
    { ask: 'Who pays for the printer in kitchen B?', propose: 'We do: 180 USD', otherwise: 'The kitchen pays, and we wait for its budget' },
  ],
  next: [{ do: 'Invite the first three offices', after: 'D1' }, { do: 'Order the printer', after: 'D2' }],
  basis: { ran: 'Counted from the order table, 1 December to 9 January', read: 'The mistakes come from the notes of both kitchens', guessed: 'That new offices order as much as the first eleven' },
})
