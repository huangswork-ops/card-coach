'use strict';
// Practice chips for Blackjack and downloadable extra games. No real money.
(function () {
  const get = id => document.getElementById(id);
  const KEY = 'card-coach-chips';
  let chips = 100;
  try { chips = Number(localStorage.getItem(KEY) ?? 100); } catch { /* keep 100 */ }
  function set(n) {
    chips = Math.max(0, n);
    try { localStorage.setItem(KEY, chips); } catch { /* not saved */ }
    ['chip-count', 'he-chip-count'].forEach(id => { get(id).textContent = 'Practice chips: ' + chips; });
  }
  const bet = (id = 'chip-bet') => Math.min(Number(get(id).value), chips);
  get('he-chip-win').onclick = () => set(chips + bet('he-chip-bet'));
  get('he-chip-lose').onclick = () => set(chips - bet('he-chip-bet'));
  get('chip-win').onclick = () => set(chips + bet());
  get('chip-lose').onclick = () => set(chips - bet());
  get('chip-natural').onclick = () => set(chips + Math.floor(bet() * 1.5));
  get('chip-reset').onclick = () => set(100);
  set(chips);

  get('get-packs').onclick = async () => {
    const note = get('packs-note'), KEY_P = 'card-coach-packs';
    note.textContent = 'Downloading\u2026';
    try {
      const list = (await (await fetch('packs.json', { cache: 'no-store' })).json()).map(window.Packs.clean).filter(Boolean);
      const mine = JSON.parse(localStorage.getItem(KEY_P) || '[]');
      const added = list.filter(p => !mine.some(m => m.name === p.name));
      localStorage.setItem(KEY_P, JSON.stringify([...mine, ...added]));
      window.drawLibrary();
      note.textContent = added.length ? 'Added ' + added.map(p => p.name).join(', ') + ' to My games.' : 'You already have them all.';
    } catch { note.textContent = 'Could not download. Check your internet.'; }
  };
})();
