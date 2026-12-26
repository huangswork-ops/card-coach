'use strict';
(function () {
  const get = id => document.getElementById(id);
  const synth = window.speechSynthesis;
  let last = null, speakHand = false; // hand advice stays on screen unless switched on

  const START = 'Tap a question, or type one below.';
  let waiting = 0;
  const note = text => document.querySelectorAll('.sound-note').forEach(n => { n.textContent = text; });
  const silent = 'No sound? Turn up media volume, and check the phone has a text-to-speech voice.';
  const hush = () => { clearTimeout(waiting); synth?.cancel(); };

  function speak(text) {
    if (!synth) return note('This screen cannot speak. Open the full app in Chrome.');
    const busy = synth.speaking || synth.pending;
    hush(); note('');
    const u = new SpeechSynthesisUtterance(window.Coach.spoken(text));
    // Prefer a voice stored on the phone, so no text leaves it.
    const voice = synth.getVoices().find(v => v.localService && v.lang.startsWith('en'));
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang.replace('_', '-') : 'en-US';
    u.onstart = () => clearTimeout(waiting);
    u.onerror = e => { if (!['canceled', 'interrupted'].includes(e.error)) note(silent); };
    const go = () => { synth.resume(); synth.speak(u); waiting = setTimeout(() => note(silent), 4000); };
    // Chrome on phones can drop speech that follows cancel() at once.
    if (busy) waiting = setTimeout(go, 150); else go();
  }
  function show(reply) {
    get('reply').textContent = reply.text;
    if (!reply.private || speakHand) return speak(reply.text);
    hush();
    note('Not read aloud, because it shows your cards. Tick the box below to hear it.');
  }
  function ask(kind) {
    if (kind === 'repeat') return last ? show(last) : show({ text: 'Nothing to repeat yet.', private: false });
    if (kind === 'undo') {
      const done = window.Helper.undo();
      return show({ text: done ? 'Undone.' : 'Nothing to undo.', private: false });
    }
    last = window.Coach.answer(kind, window.Helper.state());
    show(last);
  }

  window.speakText = speak;
  document.querySelectorAll('[data-ask]').forEach(b => { b.onclick = () => ask(b.dataset.ask); });
  const box = get('question');
  const send = () => { if (box.value.trim()) { ask(window.Coach.intent(box.value)); box.value = ''; } };
  get('send').onclick = send;
  box.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  get('speak-hand').onchange = e => { speakHand = e.target.checked; if (!speakHand) hush(); };
  get('quiet').onclick = hush;
  get('clear').addEventListener('click', () => {
    hush(); note(''); last = null; box.value = '';
    get('reply').textContent = START;
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  get('lesson-say').onclick = () => speak(get('lesson-title').textContent + '. ' + get('lesson-text').textContent);
  window.addEventListener('hashchange', () => { hush(); note(''); });
  if (!synth) get('lesson-say').hidden = true;
})();
