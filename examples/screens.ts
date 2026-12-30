import { board, flow, good, info, quiet, screens, ui, warn } from 'report-kit'

export default board({
  title: 'Kitchen page: first sketch',
  sub: 'Drawn to be changed: write on it. An invented product.',
  lang: 'en',
  style: 'sketch',
  answers: 'Can a cook work from this without asking us?',
  verdict: info('One page that says what to cook now, and shouts when it changes', 'Everything else is left out on purpose. Colours and logo come later.'),
  body: [
    screens('On the tablet in the kitchen', [
      { name: 'The list, 10:21', on: 'computer', parts: [
        ui.split(
          [ui.heading('Kitchen A', 'Thu 15 January'), ui.pin(ui.item(good('Updated 10:21')), 'Turns red after five minutes without an update: then the cook calls us.'), ui.item('Soup: 42'), ui.item('Salad: 31'), ui.item('Warm: 45'), ui.button('Print', 'plain')],
          [ui.tabs(['By floor', 'By dish'], 'By floor'), ui.pin(ui.item(warn('Floor 3: one lentil soup more', 'Changed at 10:20')), 'A late change comes to the top, turns yellow and beeps once.'), ui.row(ui.button('Seen', 'good'), ui.button('Too late', 'bad')), ui.item(info('Floor 1', '12 soups, 8 salads, 9 warm')), ui.item(info('Floor 2', '14 soups, 11 salads, 20 warm')), ui.item(quiet('Floor 4', 'Nothing today'))],
        ),
      ] },
      { name: 'On the phone of the cook', on: 'phone', parts: [
        ui.heading('Kitchen A', 'Closes at 10:00'),
        ui.pin(ui.item(warn('Closed on Friday?', 'Tell us before Wednesday')), 'The only thing a cook has to tell us.'),
        ui.field('Closed on', 'Fri 23 January'),
        ui.button('Send'),
        'We call the offices.',
      ] },
    ]),
    flow('What the cook does with a late change', ['Hears the beep', warn('Reads the yellow row'), good('Taps "Seen"', 'The office gets "is being cooked"'), quiet('Or "Too late"', 'The office gets a call from us')]),
  ],
  decisions: [{ ask: 'May a cook refuse a late change?', propose: 'Yes, with one tap', otherwise: 'Then we promise the office something we do not control' }],
  next: [{ do: 'Draw what the office sees after "Too late"', after: 'D1' }, { do: 'Show this sketch to both cooks', who: 'you' }],
  basis: { read: 'Notes from a morning in each kitchen', guessed: 'That one beep is loud enough' },
})
