// Reads the corner of a playing card. Pure functions on pixels, no network, no model file.
(function (root) {
  const SIZE = 24;

  function components(ink, w, h) {
    const seen = new Uint8Array(w * h), found = [];
    for (let i = 0; i < w * h; i++) {
      if (!ink[i] || seen[i]) continue;
      const stack = [i], pixels = [];
      let x0 = w, y0 = h, x1 = 0, y1 = 0, edge = false;
      seen[i] = 1;
      while (stack.length) {
        const p = stack.pop(), x = p % w, y = (p - x) / w;
        pixels.push(p);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = x + dx, ny = y + dy, n = ny * w + nx;
          if (nx >= 0 && ny >= 0 && nx < w && ny < h && ink[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
        }
      }
      if (!edge && pixels.length > w * h * 0.002) found.push({ pixels, x0, y0, x1, y1 });
    }
    return found;
  }

  // Shrink one glyph into a SIZE x SIZE grid of 0..9 values, keeping its shape.
  function normalise(parts, w) {
    const x0 = Math.min(...parts.map(p => p.x0)), x1 = Math.max(...parts.map(p => p.x1));
    const y0 = Math.min(...parts.map(p => p.y0)), y1 = Math.max(...parts.map(p => p.y1));
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, side = Math.max(bw, bh);
    const ox = (side - bw) / 2, oy = (side - bh) / 2;
    const mask = new Set(parts.flatMap(p => p.pixels));
    let grid = '';
    for (let gy = 0; gy < SIZE; gy++) {
      for (let gx = 0; gx < SIZE; gx++) {
        let on = 0;
        for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
          const x = Math.floor((gx + (sx + 0.5) / 3) * side / SIZE - ox);
          const y = Math.floor((gy + (sy + 0.5) / 3) * side / SIZE - oy);
          if (x >= 0 && y >= 0 && x < bw && y < bh && mask.has((y + y0) * w + x + x0)) on++;
        }
        grid += on;
      }
    }
    return { grid, aspect: bw / bh };
  }

  // image: { data: RGBA bytes, width, height } of the corner only.
  function extract(image) {
    const { data, width: w, height: h } = image;
    const grey = new Uint8Array(w * h), hist = new Array(256).fill(0);
    for (let i = 0; i < w * h; i++) {
      grey[i] = (data[i * 4] * 299 + data[i * 4 + 1] * 587 + data[i * 4 + 2] * 114) / 1000;
      hist[grey[i]]++;
    }
    // Otsu: the threshold that best separates ink from paper.
    let total = 0;
    for (let v = 0; v < 256; v++) total += v * hist[v];
    let below = 0, sum = 0, best = 0, threshold = 0, gap = 0;
    for (let v = 0; v < 256; v++) {
      below += hist[v]; sum += v * hist[v];
      const above = w * h - below;
      if (!below || !above) continue;
      const diff = sum / below - (total - sum) / above;
      const score = below * above * diff * diff;
      if (score > best) { best = score; threshold = v; gap = -diff; }
    }
    if (gap < 40) return { error: 'No card found. Use better light and fill the box with the card\'s corner.' };
    const ink = grey.map(v => v <= threshold ? 1 : 0);
    // Group marks into rows from the top: first the rank, then the suit.
    const rows = [];
    for (const part of components(ink, w, h).sort((a, b) => a.y0 - b.y0)) {
      const row = rows[rows.length - 1];
      if (row && part.y0 <= row.y1 - (part.y1 - part.y0) * 0.3) { row.parts.push(part); row.y1 = Math.max(row.y1, part.y1); }
      else rows.push({ parts: [part], y1: part.y1 });
    }
    const big = rows.filter(r => r.y1 - Math.min(...r.parts.map(p => p.y0)) > h * 0.07);
    if (big.length < 2) return { error: 'I need both the rank and the suit inside the box. Hold the card upright.' };
    let red = 0, count = 0;
    for (const part of big[1].parts) for (const p of part.pixels) {
      const r = data[p * 4], g = data[p * 4 + 1], b = data[p * 4 + 2];
      count++; if (r > g * 1.35 && r > b * 1.2) red++;
    }
    return { rank: normalise(big[0].parts, w), suit: normalise(big[1].parts, w), red: red > count * 0.4 };
  }

  // 1 = identical shape. Compares the grids as correlated signals.
  function similarity(a, b) {
    let ma = 0, mb = 0;
    for (let i = 0; i < a.grid.length; i++) { ma += +a.grid[i]; mb += +b.grid[i]; }
    ma /= a.grid.length; mb /= b.grid.length;
    let top = 0, da = 0, db = 0;
    for (let i = 0; i < a.grid.length; i++) {
      const x = a.grid[i] - ma, y = b.grid[i] - mb;
      top += x * y; da += x * x; db += y * y;
    }
    return top / Math.sqrt(da * db || 1) - Math.min(0.3, Math.abs(a.aspect - b.aspect) * 0.4);
  }

  // samples: [{ label, shape, mine }]. The player's own deck counts for a little more.
  function match(shape, samples) {
    let label = null, score = -1;
    for (const s of samples) {
      const v = similarity(shape, s.shape) + (s.mine ? 0.05 : 0);
      if (v > score) { score = v; label = s.label; }
    }
    return { label, score };
  }

  function read(image, library) {
    const found = extract(image);
    if (found.error) return found;
    const suits = found.red ? ['H', 'D'] : ['S', 'C'];
    const rank = match(found.rank, library.ranks);
    const suit = match(found.suit, library.suits.filter(s => suits.includes(s.label)));
    return { card: rank.label + suit.label, sure: Math.min(rank.score, suit.score) > 0.75, found };
  }

  const api = { extract, match, similarity, read };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Vision = api;
})(this);
