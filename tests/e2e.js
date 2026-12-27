// Test run in a real browser at phone size: screens, diagnostics, offline.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/card-coach\//, '');
  const file = path.join(root, path.normalize(p || 'index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  if (bump && p === 'version.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' });
    return res.end(fs.readFileSync(file, 'utf8').replace(/APP_VERSION = '[^']+'/, "APP_VERSION = '9.9.9'"));
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/plain' }); fs.createReadStream(file).pipe(res);
});
let failed = 0, bump = false;
const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failed++; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/card-coach/`;
  const browser = await chromium.launch();
  const shots = process.env.SHOTS;
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: scheme });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    await page.goto(url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    for (const [id, title] of [['games', 'Card Games'], ['tcg', 'Trading Card Games'], ['prices', 'Card Prices']]) {
      await page.click(`a.card[href="#${id}"]`);
      await page.waitForSelector(`#${id}:not([hidden])`);
      check(`${scheme}: ${title} opens`, await page.textContent('#title') === title);
      await page.click('#back');
      await page.waitForSelector('#home:not([hidden])');
    }
    if (shots) await page.screenshot({ path: `${shots}/home-${scheme}.png` });
    for (const id of ['games', 'crazy8', 'lesson']) { await page.click(`a.card[href="#${id}"]`); await page.waitForSelector(`#${id}:not([hidden])`); }
    for (let i = 0; i < 6; i++) await page.click('#lesson-next');
    check(`${scheme}: lesson reaches step 7`, await page.textContent('#lesson-count') === 'Step 7 of 7');
    await page.click('#back');
    await page.click('a.card[href="#helper"]');
    const pick = async (suit, rank) => { await page.click(`#suits [aria-label="${suit}"]`); await page.click(`#ranks [aria-label="${rank} of ${suit}"]`); };
    await pick('hearts', '9');
    await pick('hearts', '2'); await pick('clubs', '9'); await pick('spades', '8'); await pick('clubs', '3');
    check(`${scheme}: helper finds 3 moves`, (await page.textContent('#advice strong')) === 'You can play 3 cards');
    check(`${scheme}: helper advises saving the 8`, (await page.textContent('#advice p')).includes('Save your 8'));
    if (shots) await page.screenshot({ path: `${shots}/helper-${scheme}.png`, fullPage: true });
    await page.click('#clear');
    await pick('spades', '8');
    await page.click('#asked [aria-label="Ask for diamonds"]');
    await pick('clubs', '3');
    check(`${scheme}: after an 8, no match means draw`, (await page.textContent('#advice strong')) === 'Draw a card');
    // Record what would be spoken instead of playing it.
    await page.evaluate(() => { window.said = []; speechSynthesis.speak = u => window.said.push(u.text); });
    await page.click('[data-ask="options"]');
    check(`${scheme}: coach answers on screen`, (await page.textContent('#reply')).includes('draw'));
    check(`${scheme}: hand advice is not spoken by default`, await page.evaluate(() => said.length === 0));
    await page.fill('#question', 'how do eights work?'); await page.press('#question', 'Enter');
    check(`${scheme}: rules are spoken`, await page.evaluate(() => said.length === 1 && said[0].startsWith('An 8')));
    await page.check('#speak-hand'); await page.click('[data-ask="why"]');
    check(`${scheme}: advice spoken once switched on`, await page.evaluate(() => said.length === 2));
    await page.click('[data-ask="undo"]');
    check(`${scheme}: undo removes the last card`, (await page.textContent('#hand-now')).includes('No cards'));
    await page.click('#clear');
    check(`${scheme}: clear resets and returns to the top`, await page.evaluate(() => scrollY === 0 && document.querySelector('#top-now').textContent === 'Not chosen' && document.querySelector('#reply').textContent.startsWith('Tap a question')));
    await page.click('#ranks [aria-label="4 of clubs"]');
    check(`${scheme}: screen still works after clear`, (await page.textContent('#top-now')).includes('4'));
    await page.click('#ranks [aria-label="5 of clubs"]'); await page.uncheck('#speak-hand'); await page.click('[data-ask="options"]');
    check(`${scheme}: says why it stays quiet`, (await page.textContent('#helper .sound-note')).includes('Not read aloud'));
    if (shots) await page.screenshot({ path: `${shots}/coach-${scheme}.png`, fullPage: true });
    await page.goto(url + '#blackjack');
    for (const n of ['10 of spades', '6 of spades']) await page.click(`#bj-table [aria-label="${n}"]`);
    await page.click('#bj-table [aria-label="9 of spades"]');
    check(`${scheme}: blackjack gives advice`, (await page.textContent('#bj-table .reply')).startsWith('Hit'));
    await page.goto(url + '#holdem');
    for (const n of ['A of spades', 'K of spades', 'Q of spades', 'J of spades', '10 of spades']) await page.click(`#he-table [aria-label="${n}"]`);
    check(`${scheme}: holdem names the hand`, (await page.textContent('#he-table .reply')).includes('Straight flush'));
    await page.goto(url + '#teach');
    for (const f of ['name', 'goal', 'setup', 'turn', 'win']) await page.fill('#t-' + f, 'Test ' + f);
    await page.click('#teach-form button[type=submit]');
    check(`${scheme}: taught game opens`, (await page.textContent('#game-name')) === 'Test name');
    await page.goto(url + '#library'); await page.reload();
    check(`${scheme}: taught game is saved`, (await page.textContent('#my-games')).includes('Test name'));
    for (const id of ['games', 'blackjack', 'holdem', 'library', 'game', 'teach']) {
      await page.goto(url + '#' + id);
      check(`${scheme}: ${id} fits`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (shots) await page.screenshot({ path: `${shots}/${id}-${scheme}.png`, fullPage: true });
    }
    await page.goto(url + '#blackjack');
    await page.click('#chip-lose');
    check(`${scheme}: chips count down`, (await page.textContent('#chip-count')).endsWith(' 90'));
    await page.click('#chip-reset');
    await page.goto(url + '#library'); await page.click('#get-packs');
    await page.waitForFunction(() => document.querySelector('#my-games').textContent.includes('Cheat'));
    check(`${scheme}: extra games download`, true);
    await context.route('https://api.scryfall.com/**', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ data: [{ name: 'Test Card', set_name: 'Test Set', collector_number: '7', prices: { usd: '1.25' } }] }) }));
    await page.goto(url + '#prices');
    await page.selectOption('#price-game', 'magic'); await page.fill('#price-name', 'test'); await page.press('#price-name', 'Enter');
    await page.waitForSelector('#price-results li');
    check(`${scheme}: price search shows the price and source`, (await page.textContent('#price-results')).includes('$1.25') && (await page.textContent('#price-status')).includes('Scryfall'));
    for (const id of ['tcg', 'pokemon', 'prices', 'about', 'blackjack']) {
      await page.goto(url + '#' + id);
      check(`${scheme}: ${id} fits after update`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (shots) await page.screenshot({ path: `${shots}/${id}-${scheme}.png`, fullPage: true });
    }
    await page.goto(url + '#tcg');
    await page.click('#guided a:has-text("One Piece")');
    check(`${scheme}: trading card guide opens`, (await page.textContent('#guide-name')) === 'One Piece');
    const names = await page.$$eval('#guided a strong', els => els.map(e => e.textContent));
    const broken = [];
    for (const name of names) {
      await page.goto(url + '#tcg'); await page.click(`#guided a:has(strong:text-is("${name}"))`);
      if (await page.textContent('#guide-name') !== name || !await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) broken.push(name);
    }
    check(`${scheme}: all ${names.length} guides open and fit ${broken.join(', ')}`, names.length === 24 && !broken.length);
    await page.goto(url + '#prices');
    await page.selectOption('#price-game', { label: 'Gundam' }); await page.fill('#price-name', 'Zaku II');
    const hrefs = await page.$$eval('#price-links a', els => els.map(a => a.href));
    check(`${scheme}: price pages follow the game and card`, hrefs.length === 3 && hrefs.every(h => h.includes('Zaku%20II')) && hrefs[2].includes('Gundam') && await page.isHidden('#price-search'));
    check(`${scheme}: price pages fit`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/links-${scheme}.png`, fullPage: true });
    await page.selectOption('#price-game', 'pokemon');
    const ear = await context.newPage();
    await ear.addInitScript(() => {
      window.SpeechRecognition = class { static available() { return Promise.resolve('available'); } start() { window.ear = this; } abort() {} };
      speechSynthesis.speak = () => {};
    });
    await ear.goto(url + '#helper'); await ear.click('#listen');
    await ear.evaluate(() => window.ear.onresult({ results: [[{ transcript: 'how do eights work' }]] }));
    check(`${scheme}: hands-free question is answered on the device`, (await ear.textContent('#reply')).includes('8') && await ear.evaluate(() => window.ear.processLocally === true));
    await ear.evaluate(() => window.ear.onresult({ results: [[{ transcript: 'pass the snacks' }]] }));
    check(`${scheme}: chatter is ignored`, (await ear.textContent('#reply')).includes('8'));
    await ear.click('#listen');
    check(`${scheme}: listening stops`, await ear.textContent('#listen') === 'Listen hands-free');
    await ear.close();
    await page.goto(url + '#holdem'); await page.click('#he-chip-lose');
    check(`${scheme}: holdem chips count down`, (await page.textContent('#he-chip-count')).endsWith(' 90'));
    await page.click('#he-chip-win');
    for (const id of ['tcg', 'starter', 'library', 'holdem']) {
      await page.goto(url + '#' + id);
      check(`${scheme}: ${id} fits with everything added`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (shots) await page.screenshot({ path: `${shots}/${id}-${scheme}.png`, fullPage: true });
    }
    await page.goto(url + '#helper');
    check(`${scheme}: helper fits the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(url);
    await context.setOffline(true);
    await page.reload();
    check(`${scheme}: opens with no internet`, await page.isVisible('#home'));
    await page.click('#diag-link');
    await page.waitForFunction(() => document.getElementById('summary').textContent.startsWith('All'), null, { timeout: 5000 }).catch(() => {});
    check(`${scheme}: diagnostics pass offline`, (await page.textContent('#summary')) === 'All required checks passed.');
    if (shots) await page.screenshot({ path: `${shots}/diag-${scheme}.png`, fullPage: true });
    check(`${scheme}: no sideways scrolling`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    check(`${scheme}: no errors`, errors.length === 0);
    if (errors.length) console.log(errors);
    await context.close();
  }
  const fresh = await (await browser.newContext()).newPage();
  await fresh.goto(url + '#diagnostics');
  await fresh.waitForFunction(() => !document.getElementById('summary').textContent.startsWith('Running'), null, { timeout: 15000 });
  check('first visit: diagnostics pass', (await fresh.textContent('#summary')) === 'All required checks passed.');
  bump = true;
  await fresh.reload();
  await fresh.waitForSelector('#update:not([hidden])', { timeout: 15000 }).catch(() => {});
  check('new version is offered', await fresh.isVisible('#update'));
  await fresh.click('#reload', { timeout: 3000 }).catch(() => {});
  await fresh.waitForFunction(() => window.APP_VERSION === '9.9.9', null, { timeout: 15000 }).catch(() => {});
  check('Update button installs it', await fresh.evaluate(() => APP_VERSION) === '9.9.9');
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
