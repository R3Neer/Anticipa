const moduleContent = byId('module-content');
const moduleStatus = byId('module-status');

function showModule(moduleId) {
  document.querySelectorAll('[data-module]').forEach((button) => {
    const isActive = button.dataset.module === moduleId;
    button.setAttribute('aria-pressed', String(isActive));
  });
  moduleStatus.textContent = '';

  const name = activeDI.name;
  const modules = {
    create: {title: 'Nuevo Evento para ' + name, render: renderCreateData},
    adjust: {title: 'Ajustar evento · ' + name, render: renderAdjustEvents},
    answers: {title: 'Respuestas · ' + name, render: renderAnswersEvents},
    experience: {title: 'Diarios de ' + name, render: renderUserDiaries},
    profile: {
      title: 'Ajustar perfil de ' + name,
      render: renderProfileSettings,
    },
  };
  const selectedModule = Object.hasOwn(modules, moduleId)
    ? modules[moduleId]
    : null;
  byId('module-title').textContent =
    selectedModule?.title ?? 'Espacio del mediador';
  selectedModule?.render();

  updateNotifications();
}

function renderUserDiaries() {
  const keyPrefix = activeDI.id + ':';
  const userDiaries = [...diaries]
    .filter(([key]) => key.startsWith(keyPrefix))
    .map(([, diary]) => diary);

  if (userDiaries.length === 0) {
    moduleContent.innerHTML =
      '<p>' +
      escapeHtml(activeDI.name) +
      ' todavía no ha guardado ningún diario en Hechos.</p>';
    return;
  }

  moduleContent.innerHTML = userDiaries
    .map(
      (diary) => `
    <article class="record">
      <h3>${escapeHtml(diary.name)}</h3>
      <p><strong>${escapeHtml(diary.rating)}</strong> · ${escapeHtml(diary.feelings)}</p>
      <p>${escapeHtml(diary.note)}</p>
    </article>
  `,
    )
    .join('');
}

document.querySelectorAll('[data-module]').forEach((button) => {
  button.onclick = () => showModule(button.dataset.module);
});
