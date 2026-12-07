const moduleContent = byId('module-content');
const moduleStatus = byId('module-status');
const modulePanel = byId('module-panel');
const moduleWorkspace = byId('tutor').querySelector('.workspace');
const moduleNavigation = moduleWorkspace.querySelector('.module-navigation');

const selectedModuleButton = () =>
  moduleNavigation.querySelector('[data-module][aria-pressed="true"]');
const modulePanelPointer = createPanelPointer(
  byId('module-pointer'),
  modulePanel,
  selectedModuleButton,
);
const updateModuleBubblePointer = modulePanelPointer.update;

const modulePointerObserver = new ResizeObserver(updateModuleBubblePointer);
modulePointerObserver.observe(moduleWorkspace);
modulePointerObserver.observe(modulePanel);
modulePointerObserver.observe(moduleNavigation);
moduleWorkspace.querySelectorAll('[data-module]').forEach((button) => {
  modulePointerObserver.observe(button);
});
moduleNavigation.addEventListener('scroll', updateModuleBubblePointer, {passive: true});
window.addEventListener('resize', updateModuleBubblePointer);

function showModule(moduleId, {animate = false} = {}) {
  const previous = selectedModuleButton();
  if (animate && previous?.dataset.module === moduleId) {
    modulePanelPointer.cancelPending();
    return;
  }
  if (animate && previous && previous.dataset.module !== moduleId) {
    modulePanelPointer.change(() => renderModule(moduleId));
    return;
  }
  modulePanelPointer.cancel();
  renderModule(moduleId);
}

function landModulePage(render, focusSelector) {
  cancelWizardSlide(moduleContent);
  render();
  modulePanel.scrollTop = 0;
  landPaper(modulePanel.querySelector('[data-panel-sheet]'));
  if (focusSelector) moduleContent.querySelector(focusSelector)?.focus({preventScroll: true});
}

function slideModulePane(pageSelector, direction, render) {
  slideWizardStep(moduleContent, direction, render, {
    pageSelector,
    exitDuration: 110,
    entryDuration: 160,
  });
}

wizardReducedMotion.addEventListener('change', () => {
  if (wizardReducedMotion.matches) finishWizardSlide(moduleContent);
});

function renderModule(moduleId) {
  cancelWizardSlide(moduleContent);
  const previous = selectedModuleButton();
  if (previous?.dataset.module === 'profile') stopSpeech();

  document.querySelectorAll('[data-module]').forEach((button) => {
    const isActive = button.dataset.module === moduleId;
    button.setAttribute('aria-pressed', String(isActive));
  });
  moduleStatus.textContent = '';
  clearModuleNotices();
  modulePanel.scrollTop = 0;

  const modules = {
    create: {title: 'Nuevo evento', render: renderCreateData},
    adjust: {title: 'Ajustar evento', render: renderAdjustEvents},
    answers: {title: 'Respuestas', render: renderAnswersEvents},
    experience: {title: 'Diarios', render: renderUserDiaries},
    access: {title: 'Solicitudes de acceso', render: renderAccessRequests},
    profile: {
      title: 'Ajustar perfil de ' + activeDI.name,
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
      hint.className = 'access-request-hint';
      hint.textContent = `Pídele a ${user.name} el número que aparece en su pantalla y púlsalo para confirmar:`;
      info.append(name, hint);

      const challenge = getParticipantChallenge(user.id);
      const options = challenge?.options || [];

      const choicesWrap = document.createElement('div');
      choicesWrap.className = 'access-request-options';

      options.forEach((num) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'action primary access-request-option';
        btn.textContent = String(num);
        btn.setAttribute(
          'aria-label',
          `Confirmar número ${num} para ${user.name}`,
        );

        btn.onclick = async () => {
          if (row.inert) return;
          row.inert = true;
          const ok = verifyParticipantChallenge(user.id, num);
          updateNotifications();
          if (ok) {
            moduleStatus.textContent = `Número correcto. Acceso confirmado para ${user.name}.`;
          } else {
            moduleStatus.textContent = `Número incorrecto (${num}). Por seguridad, se ha bloqueado el acceso de ${user.name}.`;
          }
          byId('module-title').focus();
          await rollBlock(row, false);
          if (!row.isConnected) return;
          row.remove();
          if (!moduleContent.querySelector('.access-request')) renderAccessRequests();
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
    button.onclick = async () => {
      if (button.inert) return;
      button.inert = true;
      diaries.get(button.dataset.readDiary).pendingReview = false;
      savePrototypeState();
      updateNotifications();
      moduleStatus.textContent = 'Diario marcado como leído.';
      byId('module-title').focus();
      await rollBlock(button, false);
      button.remove();
    };
  });
}

document.querySelectorAll('[data-module]').forEach((button) => {
  button.onclick = () => showModule(button.dataset.module, {animate: true});
});
