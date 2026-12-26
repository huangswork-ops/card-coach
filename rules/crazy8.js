// Crazy Eights rules. No screen code here, so it can be tested on its own.
// A card is rank + suit, for example '10H' or '8S'.
(function (root) {
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = ['S', 'H', 'D', 'C'];
  const NAMES = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
  const SYMBOLS = { S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' };
  const rank = c => c.slice(0, -1);
  const suit = c => c.slice(-1);
  const label = c => rank(c) + SYMBOLS[suit(c)];
  const points = c => rank(c) === '8' ? 50 : ['J', 'Q', 'K'].includes(rank(c)) ? 10 : rank(c) === 'A' ? 1 : Number(rank(c));
  const dealSize = players => players === 2 ? 7 : 5;

  // asked = the suit named by whoever played an 8 (only used when top is an 8)
  function why(card, top, asked) {
    if (rank(card) === '8') return 'An 8 is wild: play it on anything, then name a suit.';
    const need = rank(top) === '8' && asked ? asked : suit(top);
    if (suit(card) === need) return 'Same suit: ' + NAMES[need] + '.';
    if (rank(top) !== '8' && rank(card) === rank(top)) return 'Same rank: ' + rank(card) + '.';
    return null;
  }

  function advise(hand, top, asked) {
    const moves = hand.map(card => ({ card, reason: why(card, top, asked) })).filter(m => m.reason);
    if (!moves.length) return { moves, best: null, tip: 'Nothing matches, so draw one card. Your turn then ends.' };
    const others = hand.filter(c => rank(c) !== '8');
    const count = s => others.filter(c => suit(c) === s).length;
    const plain = moves.filter(m => rank(m.card) !== '8');
    let best, tip;
    if (hand.length === 1) {
      best = moves[0].card;
      tip = 'Play your last card to win.';
    } else if (plain.length) {
      // Keep the suit you hold most of, then get rid of high points.
      best = plain.slice().sort((a, b) =>
        (count(suit(b.card)) - count(suit(a.card))) || (points(b.card) - points(a.card)))[0].card;
      tip = 'Play ' + label(best) + '. ' + (moves.length > plain.length ? 'Save your 8 for when you are stuck.' : 'It keeps your strongest suit open.');
    } else {
      best = moves[0].card;
      const wanted = SUITS.slice().sort((a, b) => count(b) - count(a))[0];
      tip = 'Play ' + label(best) + (others.length ? ' and ask for ' + NAMES[wanted] + ', your longest suit.' : ' and name any suit.');
    }
    if (hand.length === 2) tip += ' Then call "last card".';
    return { moves, best, tip };
  }

  const api = { RANKS, SUITS, NAMES, SYMBOLS, rank, suit, label, points, dealSize, why, advise };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Crazy8 = api;
})(this);
