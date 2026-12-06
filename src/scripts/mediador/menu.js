const moduleContent = byId('module-content');
const moduleStatus = byId('module-status');
const modulePanel = byId('module-panel');
const moduleWorkspace = byId('tutor').querySelector('.workspace');

function updateModuleBubblePointer() {
  const activeButton = moduleWorkspace.querySelector(
    '[data-module][aria-pressed="true"]',
  );
  if (!activeButton) return;

  const workspaceRect = moduleWorkspace.getBoundingClientRect();
  const panelRect = modulePanel.getBoundingClientRect();
  const mobile = matchMedia('(max-width: 46rem)').matches;
  const buttonRect = activeButton.getBoundingClientRect();
  const center = mobile
    ? panelRect.top - workspaceRect.top - 14
    : buttonRect.top + buttonRect.height / 2 - workspaceRect.top;
  const min = 16;
  const max = Math.max(min, workspaceRect.height - min);
  const top = Math.min(max, Math.max(min, center));
  moduleWorkspace.style.setProperty('--module-bubble-pointer-y', `${top}px`);
}

const modulePointerObserver = new ResizeObserver(updateModuleBubblePointer);
modulePointerObserver.observe(moduleWorkspace);
modulePointerObserver.observe(modulePanel);
modulePointerObserver.observe(moduleWorkspace.querySelector('.rail'));
moduleWorkspace.querySelectorAll('[data-module]').forEach((button) => {
  modulePointerObserver.observe(button);
});
moduleWorkspace
  .querySelector('.rail')
  .addEventListener('scroll', updateModuleBubblePointer, {passive: true});
window.addEventListener('resize', updateModuleBubblePointer);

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
    access: {title: 'Solicitudes de acceso', render: renderAccessRequests},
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
  updateModuleBubblePointer();
}

function renderAccessRequests() {
  const waiting = diUsers.filter(
    (user) => participantAccess(user.id) === 'pending',
  );
  if (waiting.length === 0) {
    moduleContent.innerHTML = '<p>No hay solicitudes de acceso pendientes.</p>';
    return;
  }
  moduleContent.replaceChildren(
    ...waiting.map((user) => {
      const row = document.createElement('article');
      row.className = 'record access-request';

      const info = document.createElement('div');
      const name = document.createElement('h3');
      name.textContent = `${user.name} quiere entrar`;

      const hint = document.createElement('p');
      hint.style.margin = '0.25rem 0 0';
      hint.style.fontSize = '0.95rem';
      hint.textContent = `Pídele a ${user.name} el número que aparece en su pantalla y púlsalo para confirmar:`;
      info.append(name, hint);

      const challenge = getParticipantChallenge(user.id);
      const options = challenge?.options || [];

      const choicesWrap = document.createElement('div');
      choicesWrap.style.display = 'flex';
      choicesWrap.style.gap = '0.65rem';
      choicesWrap.style.flexWrap = 'wrap';
      choicesWrap.style.marginTop = '0.5rem';

      options.forEach((num) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'action primary';
        btn.style.fontSize = '1.2rem';
        btn.style.fontWeight = '700';
        btn.style.minWidth = '64px';
        btn.textContent = String(num);
        btn.setAttribute(
          'aria-label',
          `Confirmar número ${num} para ${user.name}`,
        );

        btn.onclick = () => {
          const ok = verifyParticipantChallenge(user.id, num);
          renderAccessRequests();
          updateNotifications();
          if (ok) {
            moduleStatus.textContent = `Número correcto. Acceso confirmado para ${user.name}.`;
          } else {
            moduleStatus.textContent = `Número incorrecto (${num}). Por seguridad, se ha bloqueado el acceso de ${user.name}.`;
          }
          byId('module-title').focus();
        };
        choicesWrap.append(btn);
      });

      row.append(info, choicesWrap);
      return row;
    }),
  );
}

function renderUserDiaries() {
  const keyPrefix = activeDI.id + ':';
  const userDiaries = [...diaries].filter(([key]) => key.startsWith(keyPrefix));

  if (userDiaries.length === 0) {
    moduleContent.innerHTML =
      '<p>' +
      escapeHtml(activeDI.name) +
      ' todavía no ha guardado ningún diario en Hechos.</p>';
    return;
  }

  moduleContent.innerHTML = userDiaries
    .map(
      ([key, diary]) => `
    <article class="record">
      <h3>${escapeHtml(diary.name)}</h3>
      <p><strong>${escapeHtml(diary.rating)}</strong> · ${escapeHtml(diary.feelings)}</p>
      ${
        diary.missed?.length
          ? `<p class="diary-missed-note"><strong>Le habría gustado saber antes:</strong> ${escapeHtml(diary.missed.join(', '))}</p>
             ${diary.missed.includes('Nada, lo sabía todo') ? '' : `<p class="diary-missed-hint">Lo verás marcado con ★ al revisar los próximos eventos de ${escapeHtml(activeDI.name)}.</p>`}`
          : ''
      }
      <p>${escapeHtml(diary.note)}</p>
      ${
        diary.pendingReview
          ? `<button class="action" type="button" data-read-diary="${escapeHtml(key)}">Marcar como leído</button>`
          : ''
      }
    </article>
  `,
    )
    .join('');

  moduleContent.querySelectorAll('[data-read-diary]').forEach((button) => {
    button.onclick = () => {
      diaries.get(button.dataset.readDiary).pendingReview = false;
      savePrototypeState();
      updateNotifications();
      button.remove();
      moduleStatus.textContent = 'Diario marcado como leído.';
      byId('module-title').focus();
    };
  });
}

document.querySelectorAll('[data-module]').forEach((button) => {
  button.onclick = () => showModule(button.dataset.module);
});