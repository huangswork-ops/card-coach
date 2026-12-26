// Built-in rule packs, and checking of packs people write or paste.
(function (root) {
  const FIELDS = ['name', 'family', 'players', 'goal', 'setup', 'turn', 'win'];
  const row = v => Object.fromEntries(FIELDS.map((f, i) => [f, v[i]]));
  const BUILT_IN = [
    ['Rummy', 'Matching', '2 to 6', 'Put your cards into sets (same rank) and runs (same suit in order).', 'Deal 10 cards each for 2 players, 7 for 3 or 4, 6 for 5 or 6. Turn one card up beside the stock.', 'Draw from the stock or the discard pile. Lay down sets or runs if you wish, then discard one card.', 'The first to get rid of all cards wins. Others score the cards they still hold.'],
    ['Go Fish', 'Matching', '2 to 6', 'Collect the most sets of four of a kind.', 'Deal 7 cards each for 2 or 3 players, 5 for more. Spread the rest face down.', 'Ask one player for a rank you hold. They give all of that rank. If they have none, draw a card. If you get what you asked for, go again.', 'When all sets are made, the most sets wins.'],
    ['Old Maid', 'Matching', '3 or more', 'Do not be left holding the odd queen.', 'Remove one queen. Deal all the cards. Everyone discards their pairs.', 'Take one unseen card from the next player. Discard any pair you make.', 'The player left with the single queen loses.'],
    ['Hearts', 'Trick-taking', '4', 'Score as few points as possible.', 'Deal 13 each. Pass three cards: left, then right, then across, then none. The 2 of clubs leads.', 'Follow the suit led if you can. The highest card of that suit takes the trick. Hearts cannot be led until one has been played.', 'Each heart is 1 point, the queen of spades 13. Taking all 26 gives them to the others instead. At 100, lowest score wins.'],
    ['Spades', 'Trick-taking', '4', 'Play in pairs. Win at least the number of tricks your pair bids.', 'Deal 13 each. Each player bids a number of tricks.', 'Follow suit if you can. Spades beat other suits and cannot be led until one has been used.', 'A made bid scores 10 a trick plus 1 for extras. A missed bid loses 10 a trick. First to 500 wins.'],
    ['War', 'Comparing', '2', 'Win all the cards.', 'Split the deck equally, face down.', 'Both turn a card. The higher rank takes both. On a tie, each puts three face down and one face up.', 'The player with all the cards wins.'],
    ['Snap', 'Speed', '2 or more', 'Win all the cards.', 'Deal all cards face down in piles.', 'Take turns turning a card onto your own face-up pile. When two top cards match, the first to call "Snap" takes both piles.', 'The player with all the cards wins.'],
    ['Klondike Solitaire', 'Solitaire', '1', 'Build each suit up from Ace to King.', 'Lay seven columns of 1 to 7 cards, top card face up. The rest is the stock.', 'Stack cards downward in alternating colours. Only a King may fill an empty column. Turn stock cards when stuck.', 'All four suits are built up to King.']
  ].map(row);
  // Returns a clean pack, or null if something is missing or too long.
  function clean(data) {
    if (!data || typeof data !== 'object') return null;
    const pack = {};
    for (const f of FIELDS) {
      const v = data[f] ?? (f === 'family' || f === 'players' ? '' : null);
      if (typeof v !== 'string' || v.length > 600) return null;
      pack[f] = v.trim();
    }
    return pack.name && pack.goal && pack.setup && pack.turn && pack.win ? pack : null;
  }
  function parse(text) { try { return clean(JSON.parse(text)); } catch { return null; } }
  const api = { BUILT_IN, FIELDS, clean, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.Packs = api;
})(this);
