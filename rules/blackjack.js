// Blackjack totals and basic strategy: several decks, dealer stands on soft 17, no surrender.
(function (root) {
  const value = c => c[0] === 'A' ? 11 : ['1', 'J', 'Q', 'K'].includes(c[0]) ? 10 : Number(c[0]);
  function total(cards) {
    let sum = 0, aces = 0;
    for (const c of cards) { sum += value(c); if (c[0] === 'A') aces++; }
    while (sum > 21 && aces) { sum -= 10; aces--; }
    return { sum, soft: aces > 0 };
  }
  // Returns { move, text }.
  function advise(cards, dealer) {
    const { sum, soft } = total(cards);
    const d = value(dealer), two = cards.length === 2;
    const between = (a, b) => d >= a && d <= b;
    const say = (move, why) => ({ move, text: move + '. ' + why });
    const have = (soft ? 'Soft ' : '') + sum + ' against a dealer ' + (d === 11 ? 'Ace' : d) + '.';
    if (sum > 21) return { move: 'Bust', text: 'Bust. ' + sum + ' is over 21.' };
    if (sum === 21) return say('Stand', two ? 'Blackjack!' : 'You have 21.');
    if (two && value(cards[0]) === value(cards[1])) {
      const p = value(cards[0]);
      const split = p === 11 || p === 8 || (p === 9 && d !== 7 && d < 10) || ([2, 3, 7].includes(p) && between(2, 7)) || (p === 6 && between(2, 6)) || (p === 4 && between(5, 6));
      if (split) return say('Split', 'Play the pair as two hands.');
    }
    const double = otherwise => two ? say('Double', have + ' Double your stake and take exactly one card.') : say(otherwise, have);
    if (soft) {
      if (sum >= 19) return say('Stand', have);
      if (sum === 18) return between(3, 6) ? double('Stand') : say(between(2, 8) ? 'Stand' : 'Hit', have);
      const low = { 17: 3, 16: 4, 15: 4, 14: 5, 13: 5 }[sum];
      return low && between(low, 6) ? double('Hit') : say('Hit', have);
    }
    if (sum >= 17) return say('Stand', have);
    if (sum >= 13) return say(between(2, 6) ? 'Stand' : 'Hit', have);
    if (sum === 12) return say(between(4, 6) ? 'Stand' : 'Hit', have);
    if ((sum === 11 && d < 11) || (sum === 10 && d < 10) || (sum === 9 && between(3, 6))) return double('Hit');
    return say('Hit', have);
  }
  const api = { total, advise };
  if (typeof module !== 'undefined') module.exports = api; else root.Blackjack = api;
})(this);
