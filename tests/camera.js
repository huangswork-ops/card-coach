// Feeds a drawn card to the browser's camera and reads it through the real screen.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let failed = 0;
const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failed++; };

// Draws card corners in fonts and suit glyphs that differ from the app's own starting shapes.
function paintCard([rank, suit, w, h, tilt, noise, font]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#3a5a40'; g.fillRect(0, 0, w, h);
  const bh = h * 0.4, bw = bh / 2;
  g.translate(w / 2, h / 2); g.rotate(tilt);
  g.fillStyle = '#f4f1ea'; g.fillRect(-bw * 0.47, -bh * 0.48, bw * 1.6, bh * 1.6);
  g.fillStyle = 'HD'.includes(suit) ? '#c4121f' : '#111';
  g.textAlign = 'center';
  g.font = `bold ${bh * 0.34}px "${font}"`;
  g.fillText(rank, 0, -bh * 0.08, bw * 0.75);
  g.font = `${bh * 0.34}px "DejaVu Sans"`;
  g.fillText({ S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' }[suit], 0, bh * 0.28);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const img = g.getImageData(0, 0, w, h);
  let seed = 7;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const n = (seed / 2147483647 - 0.5) * noise;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  return c;
}

(async () => {
  const server = http.createServer((req, res) => {
    const p = req.url.split('?')[0].slice(1) || 'index.html';
    const file = path.join(root, path.normalize(p));
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/plain' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;

  // One frame of video showing the 9 of hearts.
  const helper = await chromium.launch();
  const hp = await helper.newPage();
  const W = 640, H = 480;
  const data = await hp.evaluate(`Array.from((${paintCard})(['9', 'H', ${W}, ${H}, 0, 0, 'Liberation Serif']).getContext('2d').getImageData(0, 0, ${W}, ${H}).data)`);
  await helper.close();
  const y = Buffer.alloc(W * H), u = Buffer.alloc(W * H / 4), v = Buffer.alloc(W * H / 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [r, g, b] = data.slice((j * W + i) * 4, (j * W + i) * 4 + 3);
    y[j * W + i] = Math.round(16 + 0.257 * r + 0.504 * g + 0.098 * b);
    if (!(i % 2) && !(j % 2)) {
      const k = (j / 2) * (W / 2) + i / 2;
      u[k] = Math.round(128 - 0.148 * r - 0.291 * g + 0.439 * b);
      v[k] = Math.round(128 + 0.439 * r - 0.368 * g - 0.071 * b);
    }
  }
  const video = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cc-')), 'card.y4m');
  const frame = Buffer.concat([Buffer.from('FRAME\n'), y, u, v]);
  fs.writeFileSync(video, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), ...Array(5).fill(frame)]));

  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] });
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, permissions: ['camera'] })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url + '#camera');
  await page.click('#cam-start');
  await page.waitForSelector('#read:not([hidden])');
  await page.waitForTimeout(500);
  await page.click('#read');
  const status = await page.textContent('#cam-status');
  check('camera: reads the 9 of hearts (' + status + ')', await page.inputValue('#pick-rank') === '9' && await page.inputValue('#pick-suit') === 'H');
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/camera.png', fullPage: true });
  await page.click('#as-top');
  check('camera: top card reaches the helper', (await page.textContent('#top-now')).includes('9'));
  await page.click('#read');
  await page.selectOption('#pick-rank', 'K');
  await page.click('#as-hand');
  check('camera: correction reaches the hand', (await page.textContent('#hand-now')).includes('K'));
  await page.click('#read');
  check('camera: learns from the correction', await page.inputValue('#pick-rank') === 'K');
  await page.click('#forget');
  await page.click('#read');
  check('camera: forgetting resets it', await page.inputValue('#pick-rank') === '9');
  await page.click('a[href="#helper"].link');
  await page.waitForSelector('#helper:not([hidden])');
  check('camera: stops when you leave', await page.evaluate(() => document.getElementById('video').srcObject === null));

  // All 52 cards, with a little tilt and grain. This is a simulation, not a real deck.
  for (const [font, tilt, noise] of [['Liberation Serif', 0, 0], ['Liberation Sans', 0.05, 30], ['DejaVu Serif', -0.05, 30]]) {
    let right = 0; const wrong = [];
    for (const rank of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) for (const suit of 'SHDC') {
      // Painted and read inside the page, so no pixels are copied back and forth.
      const got = await page.evaluate(`window.readImage((${paintCard})(${JSON.stringify([rank, suit, 640, 480, tilt, noise, font])}))`);
      if (got === rank + suit) right++; else wrong.push(rank + suit + '>' + got);
    }
    console.log(`      ${font}: ${right}/52 ${wrong.join(' ')}`);
    check(`reader: at least 45 of 52 drawn cards (${font})`, right >= 45);
  }
  check('camera: no errors', errors.length === 0);
  if (errors.length) console.log(errors);
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
