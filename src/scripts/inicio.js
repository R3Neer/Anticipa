// Los campos de texto reciben foco visible también al hacer clic en algunos navegadores.
document.addEventListener('pointerdown', () => {
  document.documentElement.dataset.pointerInput = '';
}, {capture: true});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') delete document.documentElement.dataset.pointerInput;
}, {capture: true});

/* DATOS INICIALES */
records.set(demoBathQuestionKey, {
  id: 'bath',
  title: '¿Dónde hay un baño?',
  answer: demoBathAnswer,
  consulted: false,
  seenAnswer: null,
  source: 'Sin información confirmada.',
  diId: 'carlos',
  eventId: 'prado',
  event: 'Excursión al Museo del Prado',
  step: 1,
  stepId: 'paso-1',
  themeIds: ['lugares'],
  reviewed: false,
});

restorePrototypeState();
addExampleForecasts();
initDiaryFaces();
populateDISelector();

/* Restaurar la sesión de la pestaña o la entrada de la persona en este navegador. */
const savedSession =
  sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey);
try {
  const parsed = JSON.parse(savedSession);
  if (
    parsed?.role === 'tutor' ||
    (parsed?.role === 'di' &&
      diUsers.some((user) => user.id === parsed.userId) &&
      participantAccess(parsed.userId) === 'approved')
  ) {
    loginAs(parsed.role, parsed.userId, parsed.tutorName);
  }
} catch (error) {
  console.warn('Anticipa no ha podido recuperar la sesión guardada.', error);
}
resumeParticipantAccess();
