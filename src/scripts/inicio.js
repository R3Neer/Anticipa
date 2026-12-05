/* DATOS INICIALES */
records.set(`carlos:prado:0:${normalizeSearchText('¿Dónde hay un baño?')}`, {
  id: 'bath',
  title: '¿Dónde hay un baño?',
  answer: 'Todavía no sabemos dónde hay un baño. Pregunta a tu acompañante.',
  source: 'Sin información confirmada.',
  diId: 'carlos',
  eventId: 'prado',
  event: 'Excursión al Museo del Prado',
  step: 1,
  reviewed: false,
});

initDiaryFaces();
populateDISelector();

/* Restaurar sesión guardada si existe */
const savedSession = localStorage.getItem('anticipa_session');
if (savedSession) {
  try {
    const parsed = JSON.parse(savedSession);
    loginAs(parsed.role, parsed.userId, parsed.tutorName);
  } catch {
    localStorage.removeItem('anticipa_session');
  }
}
