import { board, code, columns, good, info, list, screens, tradeoffs, ui, warn } from 'report-kit'

export default board({
  title: 'Late changes: three answers, then we build',
  sub: 'An invented product: every figure here is made up.',
  lang: 'en',
  answers: 'What do you have to choose before the kitchen page can be built?',
  verdict: info('Three things. Two are quick, the third one mails 40 offices', 'With D1 and D2 the page is ready to try in four days. Nothing goes out before D3.'),
  body: [
    tradeoffs('A minute late is fine for a cook, a week late is not', [
      { what: good('Reload every minute'), gets: ['Ready to try in four days', 'Nothing new to keep running'], pays: ['A change shows up to a minute late'], fits: 'Changes come before 10:00, as nine of ten do now' },
      { what: 'Push each change', gets: ['The cook sees it at once'], pays: ['A week of work', 'One more service to watch at night'], fits: 'Changes come while the food is on the stove' },
      { what: 'Keep the second mail', gets: ['No work'], pays: ['Six wrong bags a week', 'Nobody knows whether it was read'], fits: 'We stop the pilot anyway' },
    ]),
    columns([
      [screens('One tap says "seen", two would be forgotten', [
        { name: 'A late change', on: 'phone', parts: [
          ui.heading('Kitchen A', 'Updated 10:21'),
          ui.pin(ui.item(warn('Floor 3: one lentil soup more', 'Changed at 10:20')), 'Stays on top until someone taps'),
          ui.row(ui.button('Seen', 'good'), ui.button('Too late', 'bad')),
          ui.item(info('Floor 1', '12 soups, 8 salads')),
        ] },
      ])],
      [
        code('Why an order at 09:59 gets lost today', 'const open = now() < closing\nawait checkUser(order)\nif (open) await save(order)\nelse await tellOffice(order)', {
          marks: [{ line: 1, note: 'Looked at before the user is checked, which can take a minute' }, { line: 3, note: 'By now the list may have gone to the kitchen' }],
        }),
        list('Chosen without you, say so if it is wrong', [
          'The page keeps the list of yesterday until 06:00.',
          'A refused change is told to the office by phone, as today.',
          warn('The order at 09:59 now counts: the time is taken when the phone sends it.'),
        ]),
      ],
    ], { wide: 'right' }),
  ],
  decisions: [
    { ask: 'How does a change reach the kitchen?', options: [good('Reload every minute', 'Four days until we can try it'), ['Push each change', 'Nine days'], ['Keep the second mail', 'No page']] },
    { ask: 'May a cook refuse a change?', propose: 'Yes, with one tap', otherwise: 'We promise the office something we do not control' },
    { ask: 'Tell all 40 offices about the new closing time?', options: [good('On Monday, by mail', 'They have a week to get used to it'), ['After the pilot', 'Two kitchens work by two rules']], byName: true },
  ],
  next: [
    'Repair the order at 09:59, with a test for it',
    { do: 'Build the kitchen page and try it with kitchen A', after: 'D1 D2' },
    { do: 'Send the mail to the offices', after: 'D3' },
    { do: 'Ask the cook of kitchen B for a tablet', who: 'you' },
  ],
  basis: { ran: 'The order at 09:59, three times on the test system', read: 'The mails of four weeks: 61 late changes, 55 of them before 10:00', guessed: 'The days of work' },
})
