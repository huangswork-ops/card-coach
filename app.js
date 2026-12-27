'use strict';
const $ = id => document.getElementById(id);
const screens = [...document.querySelectorAll('main > section')];

function show() {
  const wanted = location.hash.slice(1);
  const screen = screens.find(s => s.id === wanted) || screens[0];
  screens.forEach(s => { s.hidden = s !== screen; });
  $('title').textContent = screen.dataset.title;
  $('back').hidden = screen.id === 'home';
  $('back').href = '#' + (screen.dataset.parent || 'home');
  $('back').setAttribute('aria-label', 'Back');
  $('diag-link').hidden = screen.id === 'diagnostics';
  window.scrollTo(0, 0);
  if (screen.id === 'diagnostics') runChecks();
}

async function offlineFiles() {
  const cache = await caches.open('card-coach-' + APP_VERSION);
  const found = await Promise.all(APP_FILES.map(f => cache.match(f)));
  return found.every(Boolean);
}

// Each check returns true (pass), false (fail) or a string (information only).
const CHECKS = [
  ['Secure connection', () => window.isSecureContext],
  ['Saving on this device', () => {
    localStorage.setItem('card-coach-test', '1');
    const ok = localStorage.getItem('card-coach-test') === '1';
    localStorage.removeItem('card-coach-test');
    return ok;
  }],
  ['Offline support running', async () => Boolean((await navigator.serviceWorker.getRegistration())?.active)],
  ['All app files saved offline', offlineFiles],
  ['Crazy Eights rules', () => Crazy8.advise(['8S', '2H', '3C'], '9H').moves.length === 2],
  ['Card reader', () => window.cardReaderSelfTest()],
  ['Camera', () => navigator.mediaDevices?.getUserMedia ? 'Available' : 'Not available'],
  ['Coach answers', () => Coach.answer(Coach.intent('how do eights work'), {}).text.startsWith('An 8')],
  ['Spoken answers', () => 'speechSynthesis' in window ? 'Available' : 'Not available'],
  ['Voice questions', () => document.getElementById('listen').hidden ? 'Use keyboard mic' : 'Hands-free on this device'],
  ['Blackjack advice', () => Blackjack.advise(['10S', '6H'], '10D').move === 'Hit'],
  ['Hold\u2019em hands', () => Holdem.advise(['AS', 'KS'], ['QS', 'JS', '10S']).best === 'Straight flush'],
  ['Game library', () => Packs.BUILT_IN.every(p => Packs.clean(p))],
  ['Card game guides', () => Object.keys(Tcg.GUIDES).length === 24],
  ['Price reader', () => Prices.SOURCES.magic.read({ data: [{ name: 'x', prices: { usd: '1' } }] })[0].price === 'USD $1.00'],
  ['Price sources', () => navigator.onLine ? 'Search to test' : 'Need internet'],
  ['Network', () => navigator.onLine ? 'Online' : 'Offline']
];

let run = 0;
async function runChecks() {
  const mine = ++run;
  $('summary').textContent = 'Running checks\u2026';
  // On a first visit, give the files time to finish saving before judging.
  if ('serviceWorker' in navigator) {
    await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 8000))]);
  }
  const results = await Promise.all(CHECKS.map(async ([name, check]) => {
    try { return [name, await check()]; } catch { return [name, false]; }
  }));
  if (mine !== run) return;
  $('checks').replaceChildren(...results.map(([name, result]) => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    const state = document.createElement('span');
    label.textContent = name;
    state.textContent = result === true ? 'Pass' : result === false ? 'Fail' : result;
    state.className = 'state ' + (result === true ? 'ok' : result === false ? 'fail' : 'later');
    li.append(label, state);
    return li;
  }));
  const failed = results.filter(r => r[1] === false).length;
  $('summary').textContent = failed ? failed + ' check(s) failed. Connect to the internet, reopen the app and run again.' : 'All required checks passed.';
  $('version').textContent = 'Card Coach version ' + APP_VERSION;
}

async function startOffline() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const offer = worker => {
    if (!worker || !navigator.serviceWorker.controller) return;
    $('update').hidden = false;
    $('reload').onclick = () => {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
      worker.postMessage('update');
    };
  };
  offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    next.addEventListener('statechange', () => { if (next.state === 'installed') offer(next); });
  });
}

window.addEventListener('hashchange', () => { show(); $('title').focus(); });
$('rerun').addEventListener('click', runChecks);
show();
startOffline().catch(() => {});
