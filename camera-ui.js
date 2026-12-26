'use strict';
(function () {
  const C = window.Crazy8, V = window.Vision;
  const get = id => document.getElementById(id);
  const KEY = 'card-coach-deck';
  const W = 120, H = 240; // size the corner is shrunk to before reading

  // Starting shapes, drawn on the phone. Corrections add shapes from the real deck.
  function drawn(paint) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#000';
    paint(g);
    return g.getImageData(0, 0, W, H);
  }
  function suitPath(g, s, x, y, r) {
    const dot = (cx, cy, rad) => { g.beginPath(); g.arc(x + cx * r, y + cy * r, rad * r, 0, 7); g.fill(); };
    const shape = points => { g.beginPath(); points(); g.closePath(); g.fill(); };
    const curve = (...p) => g.bezierCurveTo(...p.map((v, i) => (i % 2 ? y : x) + v * r));
    const move = (a, b) => g.moveTo(x + a * r, y + b * r);
    const line = (a, b) => g.lineTo(x + a * r, y + b * r);
    const stem = () => shape(() => { move(-0.1, 0.3); line(0.1, 0.3); line(0.35, 1); line(-0.35, 1); });
    if (s === 'H') shape(() => { move(0, 1); curve(-1.5, -0.1, -0.8, -1.3, 0, -0.45); curve(0.8, -1.3, 1.5, -0.1, 0, 1); });
    if (s === 'D') shape(() => { move(0, -1); line(0.75, 0); line(0, 1); line(-0.75, 0); });
    if (s === 'S') { shape(() => { move(0, -1); curve(1.5, 0.1, 0.8, 1.1, 0, 0.35); curve(-0.8, 1.1, -1.5, 0.1, 0, -1); }); stem(); }
    if (s === 'C') { dot(0, -0.5, 0.45); dot(-0.5, 0.2, 0.45); dot(0.5, 0.2, 0.45); dot(0, 0.1, 0.3); stem(); }
  }
  function starters() {
    const ranks = [], suits = [];
    for (const font of ['bold 90px serif', 'bold 90px sans-serif', '90px serif']) {
      for (const label of C.RANKS) {
        const found = V.extract(drawn(g => {
          g.font = font; g.textAlign = 'center';
          g.fillText(label, W / 2, 100, W * 0.8);
          suitPath(g, 'D', W / 2, 160, 28);
        }));
        if (!found.error) ranks.push({ label, shape: found.rank });
      }
    }
    for (const label of C.SUITS) {
      const found = V.extract(drawn(g => {
        g.font = 'bold 90px serif'; g.textAlign = 'center';
        g.fillText('A', W / 2, 100);
        suitPath(g, label, W / 2, 160, 32);
      }));
      if (!found.error) suits.push({ label, shape: found.suit });
    }
    return { ranks, suits };
  }

  let base = null;
  let learned = { ranks: [], suits: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.ranks && saved?.suits) learned = saved;
  } catch { /* start fresh */ }
  function library() {
    base = base || starters();
    return { ranks: [...base.ranks, ...learned.ranks], suits: [...base.suits, ...learned.suits] };
  }
  // Keep the three newest samples of each rank and suit. Only tiny shapes are stored, never photos.
  function learn(found, card) {
    for (const [kind, label, shape] of [['ranks', C.rank(card), found.rank], ['suits', C.suit(card), found.suit]]) {
      // The latest correction wins over an older, near-identical sample.
      const kept = learned[kind].filter(s => s.label === label || V.similarity(shape, s.shape) < 0.97);
      const same = kept.filter(s => s.label === label).slice(-2);
      learned[kind] = [...kept.filter(s => s.label !== label), ...same, { label, shape, mine: true }];
    }
    try { localStorage.setItem(KEY, JSON.stringify(learned)); } catch { /* kept until the app closes */ }
  }

  const video = get('video'), guide = get('guide');
  let stream = null, last = null, starting = false;
  const say = text => { get('cam-status').textContent = text; };

  async function start() {
    if (stream || starting) return;
    if (!navigator.mediaDevices?.getUserMedia) return say('The camera is not available here. Use the full app in Chrome.');
    starting = true;
    say('Allow the camera when your phone asks.');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      if (location.hash !== '#camera') { s.getTracks().forEach(t => t.stop()); return; }
      stream = s;
      video.srcObject = s;
      await video.play();
      get('viewfinder').hidden = false;
      get('cam-start').hidden = true;
      get('read').hidden = false;
      say('Fill the box with the top-left corner of one card: rank above suit.');
    } catch (e) {
      stop();
      say(e.name === 'NotAllowedError' ? 'Camera permission was refused. Allow it in your browser\'s site settings.' : 'The camera could not start. Close other camera apps and try again.');
    } finally { starting = false; }
  }
  function stop() {
    stream?.getTracks().forEach(t => t.stop());
    stream = null;
    video.srcObject = null;
    get('viewfinder').hidden = true;
    get('cam-start').hidden = false;
    get('read').hidden = true;
    get('result').hidden = true;
  }

  // Cuts out the area inside the guide box and shrinks it.
  function corner(source, vw, vh) {
    const bh = vh * 0.4, bw = bh / 2;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, (vw - bw) / 2, (vh - bh) / 2, bw, bh, 0, 0, W, H);
    return { c, g };
  }
  window.readImage = img => V.read(corner(img, img.width, img.height).g.getImageData(0, 0, W, H), library()).card;

  function capture() {
    if (!video.videoWidth) return say('The camera is still starting.');
    const { c, g } = corner(video, video.videoWidth, video.videoHeight);
    const result = V.read(g.getImageData(0, 0, W, H), library());
    get('seen').getContext('2d').drawImage(c, 0, 0);
    if (result.error) { get('result').hidden = true; return say(result.error); }
    last = result;
    get('pick-rank').value = C.rank(result.card);
    get('pick-suit').value = C.suit(result.card);
    get('result').hidden = false;
    say((result.sure ? 'I read ' : 'Not sure. My best guess is ') + C.label(result.card) + '. Check it below.');
  }

  function use(as) {
    const card = get('pick-rank').value + get('pick-suit').value;
    learn(last.found, card);
    window.Helper[as](card);
    get('result').hidden = true;
    say(C.label(card) + (as === 'setTop' ? ' is the top card.' : ' added to your hand.') + ' Show the next card.');
  }

  get('pick-rank').replaceChildren(...C.RANKS.map(r => new Option(r, r)));
  get('pick-suit').replaceChildren(...C.SUITS.map(s => new Option(C.SYMBOLS[s] + ' ' + C.NAMES[s], s)));
  video.addEventListener('loadedmetadata', () => {
    guide.style.width = (video.videoHeight * 0.2 / video.videoWidth * 100) + '%';
  });
  get('cam-start').onclick = start;
  get('read').onclick = capture;
  get('as-hand').onclick = () => use('addHand');
  get('as-top').onclick = () => use('setTop');
  get('forget').onclick = () => {
    learned = { ranks: [], suits: [] };
    try { localStorage.removeItem(KEY); } catch { /* nothing saved */ }
    say('Your deck has been forgotten.');
  };
  // Never leave the camera running in the background.
  window.addEventListener('hashchange', () => { if (location.hash !== '#camera') stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  window.cardReaderSelfTest = () => {
    const lib = library();
    return lib.suits.length >= 4 && V.match(lib.ranks[0].shape, lib.ranks).label === 'A';
  };
})();
