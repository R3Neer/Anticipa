/* DATOS INICIALES */
records.set('carlos:prado:paso-1:bath', {
  id: 'bath',
  title: '¿Dónde hay un baño?',
  answer: 'Todavía no sabemos dónde hay un baño. Pregunta a tu acompañante.',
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

/* Restaurar sesión guardada si existe */
const savedSession = localStorage.getItem('anticipa_session');
if (savedSession) {
  try {
    const parsed = JSON.parse(savedSession);
    if (
      parsed.role === 'tutor' ||
      (parsed.role === 'di' &&
        parsed.authVersion === participantSessionVersion &&
        diUsers.some((user) => user.id === parsed.userId))
    ) {
      loginAs(parsed.role, parsed.userId, parsed.tutorName);
    } else {
      localStorage.removeItem('anticipa_session');
    }
  } catch {
    localStorage.removeItem('anticipa_session');
  }
}
