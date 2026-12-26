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
check('every file the page loads is saved offline', refs.every(r => files.includes(r)));
for (const f of ['app.js', 'sw.js', 'version.js', 'rules/crazy8.js', 'crazy8-ui.js', 'vision.js', 'camera-ui.js', 'coach.js', 'coach-ui.js', 'rules/blackjack.js', 'rules/holdem.js', 'rules/packs.js', 'tables-ui.js']) {
  let ok = true; try { new vm.Script(read(f)); } catch { ok = false; }
  check(f + ' has no syntax errors', ok);
}
check('manifest is valid', JSON.parse(read('manifest.webmanifest')).icons.length === 2);
check('page loads nothing from other sites', !/https?:\/\//.test(html + read('styles.css') + read('app.js')));
failed += require('./rules.js')(check);
failed += require('./coach.js')(check);
failed += require('./tables.js')(check);
process.exit(failed ? 1 : 0);
