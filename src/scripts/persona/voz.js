/* ================= LECTURA EN VOZ ALTA ================= */
let currentSpeech = null;
function stopSpeech(msg = '') {
  const speech = currentSpeech;
  currentSpeech = null;
  if (!speech) return;
  window.speechSynthesis.cancel();
  setBtnLabel(speech.button, 'Audio');
  speech.status.textContent = msg;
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
  const speech = {button, status};
  currentSpeech = speech;
  setBtnLabel(button, 'Detener');
  status.textContent = 'Leyendo...';
  u.onend = () => {
    if (currentSpeech === speech) stopSpeech();
  };
  u.onerror = () => {
    if (currentSpeech === speech) stopSpeech('No se pudo reproducir el audio.');
  };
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
