'use strict';
(function () {
  const get = id => document.getElementById(id);
  const synth = window.speechSynthesis;
  let last = null, speakHand = false; // hand advice stays on screen unless switched on

  function speak(text) {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(window.Coach.spoken(text));
    const voices = synth.getVoices();
    // Prefer a voice stored on the phone, so no text leaves it.
    u.voice = voices.find(v => v.localService && v.lang.startsWith('en')) || null;
    u.lang = 'en-US';
    synth.speak(u);
  }
  function show(reply) {
    get('reply').textContent = reply.text;
    if (!reply.private || speakHand) speak(reply.text);
    else synth?.cancel();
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

  document.querySelectorAll('[data-ask]').forEach(b => { b.onclick = () => ask(b.dataset.ask); });
  const box = get('question');
  const send = () => { if (box.value.trim()) { ask(window.Coach.intent(box.value)); box.value = ''; } };
  get('send').onclick = send;
  box.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  get('speak-hand').onchange = e => { speakHand = e.target.checked; if (!speakHand) synth?.cancel(); };
  get('quiet').onclick = () => synth?.cancel();
  get('lesson-say').onclick = () => speak(get('lesson-title').textContent + '. ' + get('lesson-text').textContent);
  window.addEventListener('hashchange', () => synth?.cancel());
  if (!synth) get('lesson-say').hidden = true;
})();
