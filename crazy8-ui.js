'use strict';
(function () {
  const C = window.Crazy8;
  const get = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const red = card => (C.suit(card) === 'H' || C.suit(card) === 'D') ? ' red' : '';
  const fullName = card => C.rank(card) + ' of ' + C.NAMES[C.suit(card)];
  const face = card => make('span', C.label(card), 'face' + red(card));

  // Lesson
  const LESSON = [
    ['The goal', 'Be the first player to get rid of all your cards.', []],
    ['Set up', 'Two players get 7 cards each. Three or more get 5 each. Put the rest face down, then turn one card face up to start the pile.', []],
    ['Match the top card', 'Play one card with the same suit or the same rank. On the 9 of hearts you could play any heart or any 9.', ['9H', '2H', '9C']],
    ['Eights are wild', 'An 8 goes on any card. Name a suit. The next player must play that suit or another 8.', ['8S']],
    ['Cannot play?', 'Draw one card and your turn ends. If the face-down pile runs out, shuffle the played cards, keeping the top one.', []],
    ['Last card', 'When you have one card left, say "last card". If the next player catches you forgetting, draw two.', []],
    ['Scoring', 'The winner scores nothing against them. Others count their cards: 8 is 50, J Q K are 10, Ace is 1, the rest their number. Lowest total is best.', []]
  ];
  let step = 0;
  function drawLesson() {
    const [title, text, cards] = LESSON[step];
    get('lesson-count').textContent = 'Step ' + (step + 1) + ' of ' + LESSON.length;
    get('lesson-title').textContent = title;
    get('lesson-text').textContent = text;
    get('lesson-cards').replaceChildren(...cards.map(face));
    get('lesson-back').disabled = step === 0;
    get('lesson-next').textContent = step === LESSON.length - 1 ? 'Start again' : 'Next';
  }
  get('lesson-back').onclick = () => { step--; drawLesson(); };
  get('lesson-next').onclick = () => { step = step === LESSON.length - 1 ? 0 : step + 1; drawLesson(); };

  // Move helper
  let mode = 'top', shown = 'S', top = null, asked = null, hand = [];
  const past = [];
  const remember = () => past.push({ mode, top, asked, hand: [...hand] });

  function choice(text, pressed, onTap, name, cls) {
    const b = make('button', text, cls);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(pressed));
    if (name) b.setAttribute('aria-label', name);
    b.onclick = onTap;
    return b;
  }

  function tapCard(card) {
    remember();
    if (mode === 'top') {
      top = card; asked = null; hand = hand.filter(c => c !== card);
      if (C.rank(card) !== '8') mode = 'hand';
    } else {
      hand = hand.includes(card) ? hand.filter(c => c !== card) : [...hand, card];
    }
    drawHelper();
  }

  // Redraw, then keep keyboard focus on the button that was used.
  function drawHelper() {
    const focused = document.activeElement?.closest('#helper') && document.activeElement.textContent;
    const inside = focused && document.activeElement.parentElement.id;
    get('mode').replaceChildren(...[['top', 'Top card'], ['hand', 'My hand']].map(([m, t]) =>
      choice(t, mode === m, () => { mode = m; drawHelper(); })));
    get('suits').replaceChildren(...C.SUITS.map(s =>
      choice(C.SYMBOLS[s], shown === s, () => { shown = s; drawHelper(); }, C.NAMES[s], red('A' + s).trim())));
    get('ranks').replaceChildren(...C.RANKS.map(r => {
      const card = r + shown;
      const on = mode === 'top' ? top === card : hand.includes(card);
      const b = choice(r, on, () => tapCard(card), fullName(card));
      b.disabled = mode === 'hand' && top === card;
      return b;
    }));
    get('top-now').replaceChildren(top ? face(top) : make('span', 'Not chosen', 'note'));
    get('hand-now').replaceChildren(...(hand.length ? hand.map(face) : [make('span', 'No cards yet', 'note')]));
    const eight = Boolean(top) && C.rank(top) === '8';
    get('asked-box').hidden = !eight;
    get('asked').replaceChildren(...C.SUITS.map(s =>
      choice(C.SYMBOLS[s], asked === s, () => { remember(); asked = s; mode = 'hand'; drawHelper(); }, 'Ask for ' + C.NAMES[s], red('A' + s).trim())));
    drawAdvice(eight);
    if (inside) [...get(inside).children].find(b => b.textContent === focused)?.focus();
  }

  function drawAdvice(eight) {
    const out = get('advice');
    if (!top) return out.replaceChildren(make('p', 'Choose the top card of the pile.'));
    if (eight && !asked) return out.replaceChildren(make('p', 'Choose the suit that was asked for.'));
    if (!hand.length) return out.replaceChildren(make('p', 'Now tap the cards in your hand.'));
    const result = C.advise(hand, top, asked);
    const list = make('ul', '', 'moves');
    result.moves.forEach(m => {
      const li = make('li', '', m.card === result.best ? 'best' : '');
      li.append(face(m.card), make('span', m.reason));
      list.append(li);
    });
    const heading = make('strong', result.moves.length ? 'You can play ' + result.moves.length + (result.moves.length === 1 ? ' card' : ' cards') : 'Draw a card');
    out.replaceChildren(heading, make('p', result.tip), list);
  }

  get('clear').onclick = () => { remember(); mode = 'top'; top = asked = null; hand = []; drawHelper(); };
  // Used by the camera screen.
  window.Helper = {
    state: () => ({ top, asked, hand: [...hand] }),
    undo() {
      const before = past.pop();
      if (before) { ({ mode, top, asked, hand } = before); drawHelper(); }
      return Boolean(before);
    },
    setTop(card) { remember(); top = card; asked = null; hand = hand.filter(c => c !== card); mode = 'hand'; drawHelper(); },
    addHand(card) { remember(); if (card !== top && !hand.includes(card)) hand = [...hand, card]; drawHelper(); }
  };
  drawLesson();
  drawHelper();
})();
