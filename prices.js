// Card price lookups. Only the card name typed here is sent, to the source for that game.
(function (root) {
  const money = (sign, v) => v === null || v === undefined || v === '' || Number(v) <= 0 ? '' : sign + Number(v).toFixed(2);
  const line = parts => parts.filter(p => p[1]).map(p => p[0] + ' ' + p[1]).join(' \u00b7 ') || 'No price listed';
  // Cards named exactly what was typed come first.
  const exactFirst = (list, q = '') => {
    const exact = c => c.name.toLowerCase() === q.toLowerCase();
    return [...list.filter(exact), ...list.filter(c => !exact(c))];
  };
  const SOURCES = {
    magic: {
      label: 'Scryfall',
      url: q => 'https://api.scryfall.com/cards/search?unique=prints&q=' + encodeURIComponent(q + ' game:paper'),
      read: (data, q) => exactFirst(data.data || [], q).slice(0, 30).map(c => ({
        name: c.name, detail: c.set_name + ' \u00b7 ' + c.collector_number,
        price: line([['USD', money('$', c.prices?.usd)], ['Foil', money('$', c.prices?.usd_foil)], ['EUR', money('\u20ac', c.prices?.eur)]])
      }))
    },
    pokemon: {
      label: 'TCGdex',
      url: q => 'https://api.tcgdex.net/v2/en/cards?name=' + encodeURIComponent(q),
      read: (data, q) => exactFirst(Array.isArray(data) ? data : [], q).slice(0, 30).map(c => ({ name: c.name, detail: 'Card ' + c.id, id: c.id }))
    },
    yugioh: {
      label: 'YGOPRODeck',
      url: q => 'https://db.ygoprodeck.com/api/v7/cardinfo.php?num=15&offset=0&fname=' + encodeURIComponent(q),
      read: data => (data.data || []).map(c => ({
        name: c.name, detail: 'Lowest across printings',
        price: line([['TCGplayer', money('$', c.card_prices?.[0]?.tcgplayer_price)], ['Cardmarket', money('\u20ac', c.card_prices?.[0]?.cardmarket_price)]])
      }))
    }
  };
  // One Pokemon card: exact printing, prices and card text.
  function pokemonCard(c) {
    const tcg = c.pricing?.tcgplayer || {}, market = c.pricing?.cardmarket;
    const prices = Object.entries(tcg).filter(([, v]) => v && typeof v === 'object').map(([kind, v]) => [kind, money('$', v.marketPrice)]);
    prices.push(['Cardmarket trend', money('\u20ac', market?.trend)]);
    const text = [...(c.abilities || []).map(a => a.name + ': ' + (a.effect || '')), ...(c.attacks || []).map(a => a.name + (a.damage ? ' ' + a.damage : '') + (a.effect ? ': ' + a.effect : '')), c.effect || ''].filter(Boolean);
    return { detail: (c.set?.name || '') + ' \u00b7 ' + c.localId, price: line(prices), text };
  }
  const api = { SOURCES, pokemonCard };
  if (typeof module !== 'undefined') module.exports = api; else root.Prices = api;
})(this);
