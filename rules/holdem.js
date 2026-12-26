// Names the best Texas Hold'em hand from your two cards and the shared cards.
(function (root) {
  const ORDER = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const rank = c => ORDER.indexOf(c.slice(0, -1)) + 2;
  const NAMES = ['High card', 'One pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  function straight(ranks) {
    const set = new Set(ranks);
    if (set.has(14)) set.add(1);
    return [...Array(10)].some((_, i) => [0, 1, 2, 3, 4].every(n => set.has(i + 1 + n)));
  }
  function category(cards) {
    const counts = {}, suits = {};
    for (const c of cards) {
      counts[rank(c)] = (counts[rank(c)] || 0) + 1;
      (suits[c.slice(-1)] = suits[c.slice(-1)] || []).push(rank(c));
    }
    const n = Object.values(counts).sort((a, b) => b - a);
    const flush = Object.values(suits).find(s => s.length >= 5);
    if (flush && straight(flush)) return 8;
    if (n[0] === 4) return 7;
    if (n[0] === 3 && n[1] >= 2) return 6;
    if (flush) return 5;
    if (straight(cards.map(rank))) return 4;
    if (n[0] === 3) return 3;
    if (n[0] === 2) return n[1] === 2 ? 2 : 1;
    return 0;
  }
  function start(a, b) {
    const hi = Math.max(rank(a), rank(b)), lo = Math.min(rank(a), rank(b)), suited = a.slice(-1) === b.slice(-1);
    if ((hi === lo && hi >= 10) || (hi === 14 && lo === 13) || (hi === 14 && lo === 12 && suited)) return 'Strong start. Raising is reasonable.';
    if (hi === lo || lo >= 10 || (suited && (hi === 14 || hi - lo === 1))) return 'Playable start. Be careful if someone raises big.';
    return 'Weak start. Folding is usually sensible.';
  }
  function advise(hole, board) {
    if (hole.length < 2) return { text: 'Choose your two cards.' };
    if (board.length < 3) return { text: start(hole[0], hole[1]) + (board.length ? ' Add all three flop cards.' : '') };
    const all = [...hole, ...board], best = category(all);
    let text = 'You have: ' + NAMES[best] + '.';
    if (board.length === 5 && category(board) === best) text += ' The shared cards already make this, so others may tie or beat you.';
    if (board.length < 5) {
      const suited = ['S', 'H', 'D', 'C'].some(s => all.filter(c => c.endsWith(s)).length === 4);
      if (suited && best < 5) text += ' One more of that suit makes a flush.';
      if (best < 4 && ORDER.some(r => straight([...all.map(rank), ORDER.indexOf(r) + 2]))) text += ' Some cards would give you a straight.';
    }
    return { text, best: NAMES[best] };
  }
  const api = { category, advise, NAMES };
  if (typeof module !== 'undefined') module.exports = api; else root.Holdem = api;
})(this);
