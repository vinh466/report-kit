import { bad, bars, board, flow, good, info, screens, sequence, ui, warn } from 'report-kit'

export default board({
  title: 'Bento, for a new kitchen',
  sub: 'For a new kitchen, to go through together. An invented product.',
  lang: 'en',
  format: 'slides',
  answers: 'What will change in my kitchen?',
  verdict: good('You get one list at 10:05, sorted by floor', 'No calls and no mails. You cook as you always do.'),
  body: [
    flow('Your list is ready at 10:05', [warn('Until 10:00', 'Offices still choose'), info('10:05', 'Your list is ready'), good('11:45', 'One bag per floor is picked up')]),
    screens('This is all you see', [
      { name: 'Your list', on: 'phone', parts: [ui.heading('Thursday', '118 lunches'), ui.item(info('Floor 1', '12 soups, 8 salads')), ui.item(info('Floor 2', '14 soups, 11 salads')), ui.button('Print', 'plain')] },
      { name: 'A late change', on: 'phone', parts: [ui.heading('Thursday', '119 lunches'), ui.pin(ui.item(warn('Floor 3: one soup more')), 'You may say no.'), ui.row(ui.button('Seen', 'good'), ui.button('Too late', 'bad'))] },
    ]),
    sequence('When someone orders late', {
      who: { office: 'Office', us: info('Bento'), you: 'You' },
      steps: [['office', 'us', 'One more soup, at 10:20'], ['us', 'you', warn('Yellow row and a beep')], ['you', 'us', bad('Too late')], ['us', 'office', 'We call them, not you']],
    }),
    bars('What other kitchens save each day', [{ name: 'Phone calls', value: 2, was: 21 }, { name: 'Wrong bags', value: 1, was: 7 }], { names: { was: 'Before', now: 'With Bento' } }),
  ],
  basis: { ran: 'Counted in two kitchens over six weeks', guessed: 'That a third kitchen saves the same' },
})
