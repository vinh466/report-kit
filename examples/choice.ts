import { bad, bars, board, cards, good, info, quadrant, quiet, table, warn } from 'report-kit'

export default board({
  title: 'How the kitchens get their list',
  sub: 'An invented product: every figure here is made up.',
  lang: 'en',
  answers: 'Which way of sending the list do we build?',
  verdict: good('A web page the kitchen opens, with a print button', 'It is ready in a week, shows changes at once, and works on the tablet both kitchens already have.'),
  body: [
    table('Four ways, asked the same questions', ['', 'Mail, as today', 'Web page', 'API to their till', 'Printer that we drive'], [
      ['Ready in', good('Now'), good('1 week'), bad('6 weeks'), warn('3 weeks')],
      ['A change after 10:00', bad('Second mail, often missed'), good('Page updates, row turns yellow'), good('Shows up'), warn('Prints a second list')],
      ['Works in both kitchens', good('Yes'), good('Yes, both have a tablet'), bad('Kitchen B has no till'), good('Yes')],
      ['Cost in the first year', '0', '300 USD', '4,100 USD', '900 USD'],
      ['When it breaks', 'Nobody knows', good('The kitchen sees an old time on the page'), 'Their support, office hours', 'We drive there'],
    ], { note: 'Coloured cells are the ones that decided.' }),
    bars('What it costs to build', [
      { name: 'API to their till', value: 30, note: 'Two suppliers, one without a test system' },
      { name: 'Printer', value: 15 },
      { name: 'Web page', value: 5, tone: 'good' },
      { name: 'Mail', value: 0 },
    ], { unit: 'days' }),
    quadrant('Value against work', {
      x: ['Little work', 'A lot of work'],
      y: ['Helps us', 'Helps the kitchens'],
      corners: { topLeft: 'Do', bottomRight: 'Leave' },
      items: [
        { what: good('Web page'), x: 1, y: 4 },
        { what: quiet('Mail'), x: 1, y: 1 },
        { what: 'API', x: 5, y: 5 },
        { what: 'Printer', x: 3, y: 4 },
      ],
    }, { note: 'Scores by the two of us after a morning in each kitchen.' }),
    cards('What would change our mind', [
      info('A third kitchen without a tablet', 'Then a printer is cheaper than a tablet for each.'),
      info('More than 400 orders a day', 'Then typing into the till costs more than the API.'),
    ]),
  ],
  decisions: [{ ask: 'Build the web page now?', propose: 'Yes, live on 19 January', otherwise: 'Staying with mail costs about 6 wrong bags a week' }],
  next: [{ do: 'Build the page and try it in kitchen A', after: 'D1' }],
  basis: { ran: 'Half a day in each kitchen, counting how often a list changed', read: 'The price lists of both till suppliers', guessed: 'The days of work, from our last two integrations' },
})
