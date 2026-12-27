'use strict';
// Hands-free questions, only where the browser can recognise speech on the device itself.
// Audio is never sent away: without on-device support this stays hidden.
(function () {
  const get = id => document.getElementById(id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const options = { langs: ['en-US'], processLocally: true };
  const button = get('listen'), note = get('listen-note');
  let rec = null, state = 'unavailable';

  function stop(message) {
    const old = rec;
    rec = null;
    old?.abort();
    button.textContent = state === 'downloadable' || state === 'downloading' ? 'Get the offline voice pack' : 'Listen hands-free';
    if (message !== undefined) note.textContent = message;
  }

  function start() {
    const r = new SR();
    r.lang = 'en-US';
    r.processLocally = true;
    r.continuous = true;
    r.onresult = e => {
      // Skips the app's own voice and table chatter that is not a question.
      if (window.speechSynthesis?.speaking) return;
      const heard = e.results[e.results.length - 1][0].transcript.trim();
      if (!window.Coach.intent(heard)) return;
      get('question').value = heard;
      get('send').click();
    };
    r.onerror = e => { if (!['no-speech', 'aborted'].includes(e.error)) stop('Listening stopped. Check the microphone is allowed.'); };
    r.onend = () => { if (rec === r) try { r.start(); } catch { stop('Listening stopped.'); } };
    rec = r;
    button.textContent = 'Stop listening';
    note.textContent = 'Listening on this device. Try \u201cwhat can I play?\u201d';
    try { r.start(); } catch { stop('Could not start listening.'); }
  }

  button.onclick = async () => {
    if (rec) return stop('');
    if (state === 'available') return start();
    // Asked only after a tap: some browsers fail if asked while the page loads.
    if (state === 'unavailable') {
      state = await SR.available(options).catch(() => 'unavailable');
      if (state === 'available') return start();
      return stop(state === 'unavailable' ? 'This device cannot listen privately. Use the keyboard mic.' : 'Tap again to download the offline voice pack.');
    }
    note.textContent = 'Downloading the voice pack\u2026';
    const ok = await SR.install(options).catch(() => false);
    if (ok) state = 'available';
    stop(ok ? 'Voice pack ready. Tap to listen.' : 'The download did not work. Use the keyboard mic.');
  };
  get('clear').addEventListener('click', () => stop(''));
  window.addEventListener('hashchange', () => stop(''));

  // Android Chrome has no on-device recognition yet, so the button is left out there.
  button.hidden = !SR?.available || /Android/i.test(navigator.userAgent);
})();
