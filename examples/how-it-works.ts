import { bad, board, cards, columns, diagram, flow, good, info, plain, quiet, sequence, warn } from 'report-kit'

export default board({
  title: 'How an order becomes a lunch',
  sub: 'For someone who joins the team. An invented product.',
  lang: 'en',
  answers: 'What happens between the tap on the phone and the bag on the floor?',
  verdict: info('Orders collect until 10:00, then each kitchen gets one list', 'Everything before ten can change. Everything after ten is an exception that a person sees.'),
  body: [
    flow('The life of an order', [plain('Open', 'Can be changed and cancelled'), info('Closed', 'At 10:00, by the clock'), plain('On the list', 'The kitchen cooks it'), good('Delivered', 'One bag per floor')]),
    diagram('The parts, and who talks to whom', {
      bands: ['In the office', 'Ours', 'In the kitchen'],
      rows: [
        { app: plain('Order app', 'On the phone, no sign-in') },
        { clock: plain('Clock', 'Closes the day'), api: info('API', 'The only one that writes'), db: plain('Postgres', '- orders\n- closing times') },
        { page: plain('Kitchen page', 'On a tablet, read only') },
      ],
      links: [['app', 'api', 'orders'], ['clock', 'api', 'closes'], ['api', 'db'], ['page', 'api', 'asks every minute']],
    }),
    columns(
      [
        [sequence('The minute that goes wrong most often: 09:59', {
          who: { phone: 'Phone', api: info('API'), db: 'Postgres', page: 'Kitchen page' },
          steps: [
            ['phone', 'api', 'Order: lentil soup, key 7f3'],
            { at: 'api', note: warn('Is it before ten? The clock of the API counts') },
            ['api', 'db', 'Write order 7f3'],
            ['api', 'phone', bad('Answer lost: no signal in the lift')],
            ['phone', 'api', 'The same order again, key 7f3'],
            { at: 'db', note: good('7f3 is there already: nothing is added') },
            ['api', 'phone', good('Ordered')],
            ['page', 'api', 'Anything new?'],
            ['api', 'page', '118 orders for kitchen A'],
          ],
        })],
        [cards('Three rules that explain the code', [
          plain('One writer', 'Only the API writes. If a figure is wrong, there is one place to look.'),
          plain('The key comes from the phone', 'So sending twice is safe, and the phone may simply try again.'),
          plain('The page asks, nobody pushes', 'A tablet that slept over night is right after one question.'),
          quiet('Not solved', 'An order for a day when the kitchen is closed is only refused at 10:00.'),
        ])],
      ],
      { wide: 'left' },
    ),
  ],
  basis: { ran: 'Followed one order with the log open', read: 'The code of the API and of the kitchen page', guessed: 'That lost answers are the most common trouble: we have counted for two weeks only' },
})
