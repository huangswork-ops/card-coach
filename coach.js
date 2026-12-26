// Understands a short question and answers it from fixed rules. No AI, no network.
(function (root) {
  const C = typeof module !== 'undefined' ? require('./rules/crazy8.js') : root.Crazy8;

  function intent(text) {
    const t = text.toLowerCase();
    const has = re => re.test(t);
    if (has(/\b(undo|go back|take .*back|mistake)\b/)) return 'undo';
    if (has(/\b(repeat|again|say that)\b/)) return 'repeat';
    if (has(/\bwhy\b/)) return 'why';
    if (has(/\b(eights?|8s?|wild)\b/)) return 'eights';
    if (has(/\b(draw|pick ?up|stuck|stock)\b/)) return 'draw';
    if (has(/\blast card\b/)) return 'last';
    if (has(/\b(scores?|scoring|points?)\b/)) return 'score';
    if (has(/\b(deal|set ?up|start|how many cards)\b/)) return 'setup';
    if (has(/\b(what|which|my (move|options?)|can i|should i)\b.*\b(play|do|move|options?|card)\b|\b(options?|my move)\b/)) return 'options';
    if (has(/\b(rules?|how .*play|goal|win)\b/)) return 'rules';
    return null;
  }

  const RULES = {
    rules: 'Get rid of all your cards first. Play a card with the same suit or rank as the top card. Eights are wild. If you cannot play, draw one card.',
    eights: 'An 8 goes on any card. Name a suit, and the next player must play that suit or another 8.',
    draw: 'If you cannot or do not want to play, draw one card and your turn ends.',
    last: 'When you have one card left, say "last card". If you are caught forgetting, draw two.',
    score: 'Cards left in hand count against you: 8 is 50, J Q K are 10, Ace is 1, others their number.',
    setup: 'Two players get 7 cards each. Three or more get 5. Turn one card face up to start.'
  };

  // Returns { text, private }. Private answers reveal the player's hand.
  function answer(kind, state) {
    if (RULES[kind]) return { text: RULES[kind], private: false };
    if (kind !== 'options' && kind !== 'why') {
      return { text: 'I can answer: what can I play, why, the rules, eights, drawing, scoring, repeat and undo.', private: false };
    }
    const { top, asked, hand } = state;
    if (!top) return { text: 'First choose the top card of the pile.', private: false };
    if (C.rank(top) === '8' && !asked) return { text: 'First choose the suit that was asked for.', private: false };
    if (!hand.length) return { text: 'First add the cards in your hand.', private: false };
    const result = C.advise(hand, top, asked);
    if (kind === 'options') {
      if (!result.best) return { text: result.tip, private: true };
      return { text: 'You can play ' + result.moves.map(m => C.label(m.card)).join(', ') + '. ' + result.tip, private: true };
    }
    if (!result.best) {
      const need = C.rank(top) === '8' ? C.NAMES[asked] : C.NAMES[C.suit(top)] + ' or a ' + C.rank(top);
      return { text: 'You have no ' + need + ', and no 8. So draw one card.', private: true };
    }
    const best = result.moves.find(m => m.card === result.best);
    return { text: C.label(best.card) + ' is allowed. ' + best.reason + ' ' + result.tip, private: true };
  }

  // Card symbols read badly aloud, so spell them out.
  function spoken(text) {
    const ranks = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };
    const suits = { '\u2660': 'spades', '\u2665': 'hearts', '\u2666': 'diamonds', '\u2663': 'clubs' };
    return text.replace(/(10|[2-9AJQK])([\u2660\u2665\u2666\u2663])/g, (_, r, s) => (ranks[r] || r) + ' of ' + suits[s]);
  }

  const api = { intent, answer, spoken };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Coach = api;
})(this);
