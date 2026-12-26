'use strict';
(function () {
  const get = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const C = window.Crazy8;
  const face = c => make('span', C.label(c), 'face' + ('HD'.includes(c.slice(-1)) ? ' red' : ''));
  const faces = cards => cards.length ? cards.map(face) : [make('span', 'Not chosen', 'note')];

  // A card picker: choose who the card is for, then a suit, then a rank.
  function table(id, groups, advise) {
    let target = 0, suit = 'S';
    const picked = groups.map(() => []);
    const root = get(id);
    const button = (text, pressed, tap, name, cls) => {
      const b = make('button', text, cls);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(pressed));
      if (name) b.setAttribute('aria-label', name);
      b.onclick = () => { tap(); draw(); };
      return b;
    };
    function draw() {
      const list = make('dl', '', 'table');
      groups.forEach(([name], i) => { const dd = make('dd', '', 'faces'); dd.append(...faces(picked[i])); list.append(make('dt', name), dd); });
      const who = make('div', '', 'seg two');
      who.append(...groups.map(([name], i) => button(name, target === i, () => { target = i; })));
      const suits = make('div', '', 'seg');
      suits.append(...C.SUITS.map(s => button(C.SYMBOLS[s], suit === s, () => { suit = s; }, C.NAMES[s], 'HD'.includes(s) ? 'red' : 'black')));
      const ranks = make('div', '', 'ranks');
      ranks.append(...C.RANKS.map(r => {
        const card = r + suit, mine = picked[target].includes(card);
        const b = button(r, mine, () => {
          if (mine) picked[target] = picked[target].filter(c => c !== card);
          else {
            // A group that holds one card swaps it.
            picked[target] = groups[target][1] === 1 ? [card] : [...picked[target], card];
            const full = picked[target].length === (groups[target][2] || groups[target][1]);
            if (full && target + 1 < groups.length && !picked[target + 1].length) target++;
          }
        }, r + ' of ' + C.NAMES[suit]);
        b.disabled = !mine && (picked.some((p, i) => i !== target && p.includes(card)) || (groups[target][1] > 1 && picked[target].length >= groups[target][1]));
        return b;
      }));
      const clear = make('button', 'Clear cards', 'btn quiet wide');
      clear.type = 'button';
      clear.onclick = () => { picked.forEach(p => p.splice(0)); target = 0; draw(); window.scrollTo(0, 0); };
      const out = make('div', advise(picked), 'panel reply');
      out.setAttribute('role', 'status');
      root.replaceChildren(list, out, make('h2', 'Choose cards for'), who, suits, ranks, clear);
    }
    draw();
  }
  table('bj-table', [['My cards', 11, 2], ['Dealer shows', 1]], ([mine, dealer]) =>
    mine.length < 2 || !dealer.length ? 'Choose your cards and the dealer\u2019s face-up card.' : window.Blackjack.advise(mine, dealer[0]).text);
  table('he-table', [['My cards', 2], ['Shared cards', 5]], ([hole, board]) => window.Holdem.advise(hole, board).text);

  // Game library and teach-a-game
  const KEY = 'card-coach-packs';
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').map(window.Packs.clean).filter(Boolean); } catch { return []; } };
  const store = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
  let current = window.Packs.BUILT_IN[0], own = false;

  function open(pack, mine) { current = pack; own = mine; drawGame(); location.hash = 'game'; }
  function entry(pack, mine) {
    const b = make('button', '', 'card');
    b.type = 'button';
    const text = make('span');
    text.append(make('strong', pack.name), make('small', [pack.family, pack.players && (pack.players.endsWith(' in pairs') ? pack.players.replace(' in pairs', ' players in pairs') : pack.players + (pack.players === '1' ? ' player' : ' players'))].filter(Boolean).join(' \u00b7 ')));
    b.append(text);
    b.onclick = () => open(pack, mine);
    return b;
  }
  window.drawLibrary = () => drawLibrary();
  function drawLibrary() {
    const mine = saved();
    get('my-games').replaceChildren(...(mine.length ? mine.map(p => entry(p, true)) : [make('p', 'None yet. Use Teach a game.', 'note')]));
    const families = [...new Set(window.Packs.BUILT_IN.map(p => p.family))];
    get('built-in').replaceChildren(...families.flatMap(f => [make('h2', f), ...window.Packs.BUILT_IN.filter(p => p.family === f).map(p => entry(p, false))]));
  }
  function drawGame() {
    get('game-name').textContent = current.name;
    const parts = [['Players', current.players], ['Goal', current.goal], ['Set up', current.setup], ['On your turn', current.turn], ['Winning', current.win]];
    get('game-rules').replaceChildren(...parts.filter(p => p[1]).flatMap(([h, t]) => [make('h2', h), make('p', t)]));
    get('game-delete').hidden = !own;
    get('game-code').hidden = true;
  }
  get('game-say').onclick = () => window.speakText(current.name + '. ' + get('game-rules').textContent.replace(/(Players|Goal|Set up|On your turn|Winning)/g, '. $1: '));
  get('game-share').onclick = () => { const box = get('game-code'); box.hidden = false; box.value = JSON.stringify(current); box.select(); };
  get('game-delete').onclick = () => {
    if (!confirm('Delete ' + current.name + '?')) return;
    store(saved().filter(p => p.name !== current.name));
    drawLibrary();
    location.hash = 'library';
  };

  function keep(pack) {
    if (!pack) return 'Fill in the name, goal, set up, turn and winning.';
    if (!store([...saved().filter(p => p.name !== pack.name), pack])) return 'This phone would not save it.';
    drawLibrary();
    open(pack, true);
    return '';
  }
  get('teach-form').onsubmit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.family = 'My rules';
    get('teach-note').textContent = keep(window.Packs.clean(data));
  };
  get('import').onclick = () => {
    const pack = window.Packs.parse(get('import-code').value);
    get('import-note').textContent = pack ? keep(pack) : 'That is not a rule pack.';
  };

  function links() {
    const q = encodeURIComponent((get('search').value.trim() || 'card game') + ' card game rules');
    get('find-wiki').href = 'https://en.wikipedia.org/w/index.php?search=' + q;
    get('find-web').href = 'https://duckduckgo.com/?q=' + q;
  }
  get('search').oninput = links;
  links();
  drawLibrary();
  drawGame();
})();
