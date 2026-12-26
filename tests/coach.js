// Coach question and answer tests.
const Coach = require('../coach.js');
module.exports = check => {
  const asks = [['What can I play?', 'options'], ['what should I do', 'options'], ['why that one', 'why'], ['what are the rules', 'rules'],
    ['how do eights work', 'eights'], ['do I have to draw', 'draw'], ['say that again', 'repeat'], ['undo', 'undo'], ['how is scoring done', 'score'], ['banana', null]];
  const wrong = asks.filter(([q, k]) => Coach.intent(q) !== k);
  check('coach: understands common questions ' + wrong.map(w => w[0]).join(', '), !wrong.length);
  const state = { top: '9H', asked: null, hand: ['2H', '3C'] };
  check('coach: hand answers are private', Coach.answer('options', state).private && Coach.answer('why', state).private);
  check('coach: rule answers are not private', !Coach.answer('rules', state).private);
  check('coach: explains why to draw', Coach.answer('why', { top: '9H', hand: ['3C'] }).text.includes('hearts or a 9'));
  check('coach: asks for the top card first', Coach.answer('options', { top: null, hand: [] }).text.includes('top card'));
  check('coach: speaks card names', Coach.spoken('Play Q\u2665 or 10\u2663') === 'Play Queen of hearts or 10 of clubs');
  return 0;
};
