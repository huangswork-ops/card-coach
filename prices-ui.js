'use strict';
(function () {
  const get = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const KEY = 'card-coach-prices';
  const cache = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  // Keeps the last 30 lookups for offline use.
  function keep(url, data) {
    const all = cache();
    delete all[url];
    all[url] = { at: Date.now(), data };
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-30)))); } catch { /* storage full */ }
  }
  // Returns { data, at, saved }. A copy under an hour old is reused.
  async function load(url, shrink) {
    const hit = cache()[url];
    if (hit && Date.now() - hit.at < 3600000) return { ...hit, saved: true };
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      // Scryfall says "nothing found" with 404, YGOPRODeck with 400.
      if (res.status === 404 || res.status === 400) return { data: shrink({}), at: Date.now() };
      if (!res.ok) throw new Error(res.status);
      const data = shrink(await res.json());
      keep(url, data);
      return { data, at: Date.now() };
    } catch (e) {
      if (hit) return { ...hit, saved: true };
      throw e;
    }
  }
  const when = at => new Date(at).toLocaleString();

  function row(card, source) {
    const li = make('li', '', 'result');
    li.append(make('strong', card.name), make('small', card.detail));
    if (card.price) li.append(make('span', card.price));
    if (card.id) {
      const b = make('button', 'Show price and card text', 'text-btn');
      b.type = 'button';
      b.onclick = async () => {
        b.disabled = true;
        try {
          const got = await load('https://api.tcgdex.net/v2/en/cards/' + encodeURIComponent(card.id), window.Prices.pokemonCard);
          const more = [make('small', got.data.detail), make('span', got.data.price), ...got.data.text.map(t => make('p', t)), make('small', source + ', fetched ' + when(got.at))];
          b.replaceWith(...more);
        } catch { b.disabled = false; b.textContent = 'Could not load. Tap to try again.'; }
      };
      li.append(b);
    }
    return li;
  }

  let run = 0;
  get('price-form').onsubmit = async e => {
    e.preventDefault();
    const q = get('price-name').value.trim(), source = window.Prices.SOURCES[get('price-game').value];
    const out = get('price-results'), status = get('price-status'), mine = ++run;
    out.replaceChildren();
    if (!q) { status.textContent = 'Type a card name.'; return; }
    status.textContent = 'Searching\u2026';
    try {
      const got = await load(source.url(q), data => source.read(data, q));
      if (mine !== run) return;
      status.textContent = got.data.length ? (got.saved ? 'Saved copy from ' : 'From ') + source.label + ', ' + when(got.at) + '. Recent prices, not live.' : 'No card found.';
      out.replaceChildren(...got.data.map(c => row(c, source.label)));
    } catch {
      if (mine === run) status.textContent = 'Could not reach ' + source.label + '. Check your internet and try again.';
    }
  };
})();
