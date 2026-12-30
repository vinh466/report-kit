import { board, branch, columns, good, info, list, plain, quiet, table, timeline, tree, warn } from 'report-kit'

export default board({
  title: 'Kitchen page: the plan until all kitchens use it',
  sub: 'An invented product: dates and names are made up.',
  lang: 'en',
  answers: 'What happens when, and what could hold it up?',
  verdict: info('Live in kitchen A on 19 January, in kitchen B a week later', 'Four pieces of work, one after the other where they must be. The tablet in kitchen B is the only thing we do not control.'),
  body: [
    timeline('Three weeks, two people', {
      scale: ['Mon 12', 'Tue 13', 'Wed 14', 'Thu 15', 'Fri 16', 'Mon 19', 'Tue 20', 'Wed 21', 'Thu 22', 'Fri 23', 'Mon 26', 'Tue 27'],
      lanes: [
        { name: 'Ana', spans: [{ from: 'Mon 12', to: 'Wed 14', what: good('List page') }, { from: 'Thu 15', to: 'Fri 16', what: info('Late changes') }, { from: 'Tue 20', to: 'Thu 22', what: 'Print view' }] },
        { name: 'Tom', spans: [{ from: 'Tue 13', to: 'Thu 15', what: info('Sign-in per kitchen') }, { from: 'Fri 16', what: 'Try-out' }, { from: 'Wed 21', to: 'Fri 23', what: 'Second kitchen' }] },
        { name: 'Kitchen A', spans: [{ from: 'Mon 19', to: 'Tue 27', what: good('Uses the page, mail stays as a spare until Friday') }] },
        { name: 'Kitchen B', spans: [{ from: 'Wed 14', to: 'Fri 23', what: warn('Waits for its tablet') }, { from: 'Mon 26', to: 'Tue 27', what: 'Uses the page' }] },
      ],
    }, { now: 'Thu 15' }),
    columns([
      [tree('What it consists of', branch(info('Kitchen page'), [
        branch('List', [good('Sorted by floor'), 'Late changes in yellow', 'Time of the last update']),
        branch('Access', ['One link per kitchen', quiet('Passwords')]),
        branch('Going live', ['Try-out with old orders', 'Mail as a spare']),
      ]))],
      [table('What could hold it up', ['Risk', 'What we do'], [
        [warn('The tablet comes late'), 'Kitchen B prints from our office for a week'],
        ['A kitchen forgets to look', 'The page beeps for a late change'],
        ['No network in the cellar', plain('The last list stays on the screen, with its time')],
      ])],
    ]),
    list('Done means', ['Both kitchens work a whole week without the mail.', 'A late change is seen within five minutes, five times out of five.', 'Tom can be away for a day.'], { numbered: true }),
  ],
  decisions: [{ ask: 'Keep the mail as a spare in the first week?', propose: 'Yes, until Friday 23 January', otherwise: 'Without it, one outage means no lunch' }],
  next: ['Finish the list page by the 16th', { do: 'Switch off the mail on 23 January, or right away', after: 'D1' }],
  basis: { ran: 'The list page works with last week\'s orders', guessed: 'All dates after the 16th' },
})
