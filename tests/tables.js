const B = require('../rules/blackjack.js');
const H = require('../rules/holdem.js');
const P = require('../rules/packs.js');
module.exports = check => {
  const moves = [[['10S', '6H'], '10D', 'Hit'], [['10S', '6H'], '6D', 'Stand'], [['8S', '8H'], '10D', 'Split'], [['AS', 'AH'], '6D', 'Split'],
    [['6S', '5H'], '9D', 'Double'], [['AS', '7H'], '9D', 'Hit'], [['AS', '7H'], '7D', 'Stand'], [['AS', '7H'], '4D', 'Double'],
    [['5S', '5H'], '6D', 'Double'], [['10S', 'QH'], '6D', 'Stand'], [['2S', '3H', '6C'], '6D', 'Hit'], [['10S', '6H', '9C'], '6D', 'Bust']];
  const wrong = moves.filter(([c, d, m]) => B.advise(c, d).move !== m);
  check('blackjack: basic strategy ' + JSON.stringify(wrong), !wrong.length);
  check('blackjack: aces count 1 or 11', B.total(['AS', 'AH', '9C']).sum === 21);
  const hands = [['AS KD 9H 5C 2S', 0], ['AS AD 9H 5C 2S', 1], ['AS AD 9H 9C 2S', 2], ['AS AD AH 9C 2S', 3], ['AS 2D 3H 4C 5S', 4],
    ['AS 2S 7S 9S JS', 5], ['AS AD AH 9C 9S', 6], ['AS AD AH AC 9S', 7], ['9H 10H JH QH KH', 8], ['QS KD AH 2C 3S', 0], ['2S 3S 4S 5S 9D 6C KS', 5]];
  const bad = hands.filter(([h, n]) => H.category(h.split(' ')) !== n);
  check('holdem: names hands ' + JSON.stringify(bad), !bad.length);
  check('holdem: spots a flush draw', H.advise(['AS', '7S'], ['2S', '9S', 'KD']).text.includes('flush'));
  check('packs: built in are complete', P.BUILT_IN.every(p => P.clean(p)));
  check('packs: rejects bad code', !P.parse('nonsense') && !P.parse('{"name":"x"}'));
  require('../rules/more.js');
  check('packs: all built-in games are complete', P.BUILT_IN.length === 22 && P.BUILT_IN.every(p => P.clean(p)));
  check('packs: no game appears twice', new Set(P.BUILT_IN.map(p => p.name)).size === P.BUILT_IN.length);
  const T = require('../rules/tcg.js');
  check('tcg: every guide is complete', Object.values(T.GUIDES).every(g => g.name && g.setup.length && g.turn.length && g.watch.length && g.win && g.official.startsWith('https://')));
  return 0;
};
