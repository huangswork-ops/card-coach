'use strict';
(function () {
  const get = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const link = (text, href, cls) => {
    const a = make('a', text, cls);
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  };
  const { GUIDES, LISTED } = window.Tcg;
  let current = 'magic';

  function draw() {
    const g = GUIDES[current];
    const list = (items, tag, cls) => { const el = make(tag, '', cls); el.append(...items.map(t => make('li', t))); return el; };
    get('guide-name').textContent = g.name;
    get('guide-body').replaceChildren(
      make('h2', 'Set up'), list(g.setup, 'ol', 'steps'),
      make('h2', 'Your turn'), list(g.turn, 'ol', 'steps'),
      make('h2', 'Easy to miss'), list(g.watch, 'ul', 'list'),
      make('h2', 'Winning'), make('p', g.win),
      make('p', 'Card text can change these rules. If unsure, check the official rules.', 'note'),
      link(g.find ? 'Find official rules' : 'Official rules', g.official, 'btn wide link'));
  }

  function entry([key, g]) {
    const a = make('a', '', 'card');
    a.href = '#starter';
    const mark = make('span', g.name[0].toUpperCase(), 'mark');
    mark.setAttribute('aria-hidden', 'true');
    const text = make('span');
    text.append(make('strong', g.name), make('small', 'Setup and turns, step by step'));
    a.append(mark, text);
    a.onclick = () => { current = key; draw(); };
    return a;
  }
  // Games without a group sit under the first heading, with Pok\u00e9mon.
  const all = Object.entries(GUIDES);
  const groups = [...new Set(all.map(([, g]) => g.group || ''))];
  get('guided').append(...groups.flatMap(name => [...(name ? [make('h2', name)] : []), ...all.filter(([, g]) => (g.group || '') === name).map(entry)]));
  get('listed').append(...LISTED.flatMap(([group, names]) => {
    const ul = make('ul', '', 'list');
    ul.append(...names.map(n => {
      const li = make('li');
      const q = encodeURIComponent(n + ' trading card game official rules');
      li.append(make('span', n), link('Find rules', 'https://duckduckgo.com/?q=' + q, 'find'));
      return li;
    }));
    return [make('h2', group), ul];
  }));
  draw();
})();
