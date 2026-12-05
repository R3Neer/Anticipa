/* ================= LECTURA EN VOZ ALTA ================= */
let currentSpeech = null;
function stopSpeech(msg = '') {
  if (currentSpeech && 'speechSynthesis' in window)
    window.speechSynthesis.cancel();
  setBtnLabel(byId('listen'), 'Audio');
  setBtnLabel(byId('answer-audio'), 'Audio');
  if (currentSpeech?.status) currentSpeech.status.textContent = msg;
  currentSpeech = null;
}

function speak(text, button, status) {
  if (currentSpeech?.button === button) {
    stopSpeech('Lectura detenida.');
    return;
  }
  stopSpeech();
  if (!('speechSynthesis' in window)) {
    status.textContent = 'Voz no disponible en este navegador.';
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-ES';
  u.rate = 0.85;
  currentSpeech = {button, status};
  setBtnLabel(button, 'Detener');
  status.textContent = 'Leyendo...';
  u.onend = () => stopSpeech('');
  u.onerror = () => stopSpeech('No se pudo reproducir el audio.');
  window.speechSynthesis.speak(u);
}

byId('listen').addEventListener('click', () => {
  const s = stepDetails();
  speak(
    `${s.title}. ${s.when} ${s.where} ${s.who}`,
    byId('listen'),
    byId('audio-status'),
  );
});
