import { bars, board, cards, columns, good, info, quadrant, quiet, table, trend, warn } from 'report-kit'

export default board({
  title: 'Lunch at work: what others do, and what it means for us',
  sub: 'An invented market: companies, figures and trends are made up to show the form.',
  lang: 'en',
  answers: 'Where is there room for us in the next two years?',
  verdict: good('In offices of 50 to 300 people, with the kitchens they already like', 'The large caterers want bigger houses, the delivery apps want single orders. Nobody serves the group in between well.'),
  body: [
    columns([
      [trend('Offices eat together again', { x: ['2022', '2023', '2024', '2025', '2026'], series: [{ name: 'Group orders', values: [12, 19, 27, 38, 46] }, { name: 'Single deliveries', values: [58, 55, 49, 41, 36] }] }, { unit: '%', note: 'Share of office lunches that are ordered online' })],
      [bars('What an office pays for one lunch', [
        { name: 'Delivery app', value: 14.2, note: '4.10 of it is the delivery' },
        { name: 'Caterer', value: 11.5, note: 'From 300 lunches a day' },
        { name: 'Bento', value: 9.8, tone: 'info' },
        { name: 'Canteen', value: 7.9, note: 'Needs a kitchen in the house' },
      ], { unit: 'USD' })],
    ]),
    table('How they do it', ['', 'Orders', 'Who cooks', 'Good at', 'Weak at'], [
      ['Delivery apps', 'Each person alone', 'Any restaurant', good('Choice'), warn('Forty riders at noon')],
      ['Caterers', 'A week ahead', 'Their own kitchen', good('Reliable'), warn('Small offices are refused')],
      ['Canteens', 'None', 'In the house', good('Price'), warn('One menu, and a lease')],
      [info('Bento'), 'The same morning', 'Kitchens nearby', good('One bag per floor'), warn('Two kitchens so far')],
    ]),
    quadrant('Who serves whom', {
      x: ['Small offices', 'Large offices'],
      y: ['Fixed menu', 'Free choice'],
      items: [
        { what: 'Delivery apps', x: 2, y: 5 },
        { what: 'Caterers', x: 5, y: 2 },
        { what: 'Canteens', x: 5, y: 1 },
        { what: info('Bento'), x: 3, y: 4 },
      ],
    }, { note: 'Placed from their price pages, not from their sales.' }),
    cards('How sure we are', [
      good('Sure: group orders grow', 'Three sources that do not copy each other'),
      warn('Likely: caterers stay large', 'Two of them said so in interviews'),
      quiet('A bet: kitchens want this', 'Two kitchens are not a market'),
    ]),
  ],
  basis: { read: 'Price pages of nine suppliers and three surveys', guessed: 'Everything after 2026' },
  sources: [['A survey, with its own address', 'https://example.com/survey-2026']],
})
