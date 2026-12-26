// Crazy Eights rule tests. Returns the number of failures through check().
const C = require('../rules/crazy8.js');
module.exports = check => {
  check('rules: same suit is legal', C.why('2H', '9H') !== null);
  check('rules: same rank is legal', C.why('9C', '9H') !== null);
  check('rules: unrelated card is not legal', C.why('3C', '9H') === null);
  check('rules: an 8 goes on anything', C.why('8S', 'KD') !== null);
  check('rules: after an 8, the asked suit is legal', C.why('4D', '8S', 'D') !== null);
  check('rules: after an 8, the 8s own suit is not enough', C.why('4S', '8S', 'D') === null);
  check('rules: deal is 7 for two, 5 for more', C.dealSize(2) === 7 && C.dealSize(4) === 5);
  check('rules: scoring', ['8S', 'KH', 'AD', '7C'].reduce((n, c) => n + C.points(c), 0) === 68);
  check('advice: draw when stuck', C.advise(['3C'], '9H').best === null);
  check('advice: keeps the 8 when another card works', C.advise(['8S', '2H', '3C'], '9H').best === '2H');
  check('advice: asks for the longest suit', C.advise(['8S', '2C', '3C', '4D'], '9H').tip.includes('clubs'));
  check('advice: reminds about last card', C.advise(['2H', '3C'], '9H').tip.includes('last card'));
  // Every possible single card against every top card and asked suit.
  const deck = C.RANKS.flatMap(r => C.SUITS.map(s => r + s));
  const right = deck.every(card => deck.every(top => C.SUITS.every(asked => {
    const need = C.rank(top) === '8' ? asked : C.suit(top);
    const expected = C.rank(card) === '8' || C.suit(card) === need || (C.rank(top) !== '8' && C.rank(card) === C.rank(top));
    return (C.why(card, top, asked) !== null) === expected;
  })));
  check('rules: all card combinations', right);
  return 0;
};
