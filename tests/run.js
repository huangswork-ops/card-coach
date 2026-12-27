// Static checks, no dependencies.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let failed = 0;
const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failed++; };

const ctx = { self: {} }; vm.runInNewContext(read('version.js'), ctx);
const files = ctx.self.APP_FILES;
check('every offline file exists', files.every(f => f === './' || fs.existsSync(path.join(root, f))));
const html = read('index.html');
const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m => m[1]);
check('every file the page loads is saved offline', refs.filter(r => !r.startsWith('https://')).every(r => files.includes(r)));
for (const f of ['app.js', 'sw.js', 'version.js', 'rules/crazy8.js', 'crazy8-ui.js', 'vision.js', 'camera-ui.js', 'coach.js', 'coach-ui.js', 'listen.js', 'rules/blackjack.js', 'rules/holdem.js', 'rules/packs.js', 'tables-ui.js', 'chips-ui.js', 'prices.js', 'prices-ui.js', 'rules/more.js', 'rules/tcg.js', 'tcg-ui.js']) {
  let ok = true; try { new vm.Script(read(f)); } catch { ok = false; }
  check(f + ' has no syntax errors', ok);
}
const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
check('no id is used twice', new Set(ids).size === ids.length);
check('manifest is valid', JSON.parse(read('manifest.webmanifest')).icons.length === 2);
// Ordinary links may point elsewhere; nothing may be loaded from elsewhere.
check('page loads nothing from other sites', !/(<(script|img|iframe)[^>]+src|<link[^>]+href)="https?:/.test(html) && !/https?:\/\//.test(read('styles.css') + read('app.js')));
const allowed = html.match(/connect-src ([^;"]+)/)[1];
check('only the three price sources can be contacted', allowed === "'self' https://api.scryfall.com https://api.tcgdex.net https://db.ygoprodeck.com");
failed += require('./rules.js')(check);
failed += require('./coach.js')(check);
failed += require('./tables.js')(check);
{
  const P = require('../prices.js');
  check('prices: reads Scryfall', P.SOURCES.magic.read({ data: [{ name: 'A', set_name: 'S', collector_number: '1', prices: { usd: '2.5', eur: null } }] })[0].price === 'USD $2.50');
  check('prices: reads YGOPRODeck', P.SOURCES.yugioh.read({ data: [{ name: 'A', card_prices: [{ tcgplayer_price: '0.10', cardmarket_price: '0.00' }] }] })[0].price === 'TCGplayer $0.10');
  check('prices: reads TCGdex card', P.pokemonCard({ localId: '1', set: { name: 'S' }, pricing: { tcgplayer: { unit: 'USD', normal: { marketPrice: 0.09 } }, cardmarket: null } }).price === 'normal $0.09');
  check('prices: empty answers give no cards', !P.SOURCES.magic.read({}).length && !P.SOURCES.pokemon.read({}).length);
  check('prices: exact name comes first', P.SOURCES.magic.read({ data: [{ name: 'Sol Ringer' }, { name: 'Sol Ring' }] }, 'sol ring')[0].name === 'Sol Ring');
  check('packs.json is valid', require('../packs.json').every(p => require('../rules/packs.js').clean(p)));
}
process.exit(failed ? 1 : 0);
