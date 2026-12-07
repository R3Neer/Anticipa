/* ================= MENÚ DE CUENTA ================= */
const accountCard = byId('account-card');
const accountToggle = byId('account-toggle');
const accountReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let accountMotion;

function hideAccountCard() {
  accountCard.hidden = true;
  const btn = byId('logout-btn');
  if (btn?.dataset.confirm === 'true') {
    btn.dataset.confirm = 'false';
    btn.textContent = 'Cerrar sesión';
    byId('logout-note')?.remove();
  }
}

function setAccount(open) {
  const wasOpen = accountToggle.getAttribute('aria-expanded') === 'true';
  if (wasOpen === open) return;

  const start = accountMotion
    ? getComputedStyle(accountCard).clipPath
    : open ? paperRolledUp : openPaper;
  accountMotion?.cancel();
  accountMotion = undefined;
  accountCard.inert = !open;
  accountToggle.setAttribute('aria-expanded', String(open));
  if (open) accountCard.style.setProperty('--account-anchor', accountToggle.offsetWidth / 2 + 'px');
  if (accountReducedMotion.matches) {
    if (open) accountCard.hidden = false;
    else hideAccountCard();
    return;
  }
  if (open) accountCard.hidden = false;
  const animation = accountCard.animate([
    {clipPath: start}, {clipPath: open ? openPaper : paperRolledUp},
  ], {
    duration: 220,
    easing: open ? 'ease-out' : 'ease-in',
    fill: 'both',
  });
  accountMotion = animation;
  animation.finished.then(() => {
    if (accountMotion !== animation) return;
    if (!open) hideAccountCard();
    accountMotion = undefined;
    animation.cancel();
  }, () => {});
}
accountToggle.addEventListener('click', () => setAccount(accountToggle.getAttribute('aria-expanded') !== 'true'));
byId('account').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || accountToggle.getAttribute('aria-expanded') !== 'true') return;
  setAccount(false);
  accountToggle.focus();
});
accountReducedMotion.addEventListener('change', () => {
  if (accountReducedMotion.matches) accountMotion?.finish();
});

/* ================= LOGO COMO ESCAPE HATCH ================= */
byId('brand-escape-hatch').onclick = () => {
  eventPanelPointer.cancel();
  setAccount(false);
  stopSpeech();
  const planDlg = byId('plan-dialog');
  if (planDlg && planDlg.open) planDlg.close();

  if (!currentSession) {
    byId('tab-login-di').click();
    if (!currentSession && byId('di-waiting-box').hidden)
      byId('di-username-input').focus();
    return;
  }

  if (currentSession.role === 'di') {
    closeHelp(false);
    eventFilter = 'pendientes';
    document.querySelectorAll('[data-filter]').forEach((p) => {
      p.setAttribute('aria-pressed', String(p.dataset.filter === 'pendientes'));
    });
    const firstPending =
      activeDI.events.find((e) => e.kind === 'pendientes') ||
      activeDI.events[0];
    if (firstPending) {
      positionsByEvent.set(`${activeDI.id}:${firstPending.id}`, 0);
      selectedEvent = firstPending;
      rememberEvent(firstPending);
      stepIndex = 0;
    }
    diaryIndex = 0;
    refreshEvents();
    renderStep();
    byId('person-title').focus();
  } else {
    const stSec = byId('standalone-add-di-view');
    if (stSec) stSec.hidden = true;
    byId('tutor').querySelector('.workspace').hidden = false;
    byId('tutor-di-selector').hidden = false;
    showModule('create');
    byId('module-title').focus();
  }
};

/* ================= LOGIN, REGISTRO Y SESIÓN GUARDADA ================= */
function populateDISelector() {
  const sel = byId('active-di-select');
  sel.innerHTML =
    diUsers
      .map(
        (u) =>
          `<option value="${u.id}" ${u.id === activeDI.id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`,
      )
      .join('') + `<option value="__add_new__">+ Añadir usuario DI...</option>`;
  updateNotifications();
}

function participantTextSize(size) {
  return size === 'muy-grande' ? '115%' : size === 'grande' ? '105%' : '';
}

function applyParticipantTextSize() {
  const size = currentSession?.role === 'di' ? activeDI.profile.textSize : null;
  document.documentElement.style.fontSize = participantTextSize(size);
}

function switchActiveDI(userId) {
  eventPanelPointer.cancel();
  modulePanelPointer.cancel();
  activeDI = diUsers.find((u) => u.id === userId) || diUsers[0];
  eventFilter = 'pendientes';
  reviewingPastPlan = false;
  selectedEvent =
    activeDI.events.find((e) => e.kind === 'pendientes') || activeDI.events[0];
  stepIndex = 0;
  diaryIndex = 0;
  applyParticipantTextSize();
  rememberEvent(selectedEvent);
  byId('person-title').textContent = `Hola, ${activeDI.name}`;
  populateDISelector();
  refreshEvents();
  renderStep();
}

function loginAs(role, diId = 'carlos', tutorName = 'Laura') {
  if (role === 'di' && participantAccess(diId) !== 'approved') return;
  currentSession = {role, userId: diId, tutorName};
  saveLoginSession(currentSession);

  byId('auth-screen').hidden = true;
  byId('main').hidden = false;
  byId('account').hidden = false;
  byId('person-title').hidden = role !== 'di';

  if (role === 'di') {
    switchActiveDI(diId);
    byId('persona').hidden = false;
    byId('tutor').hidden = true;
    byId('tutor-di-selector').hidden = true;
    byId('header-avatar').textContent = activeDI.name.charAt(0).toUpperCase();
    byId('header-username').textContent = activeDI.name;
    byId('account-name').textContent = activeDI.name;
    byId('account-role').textContent = 'Usuario con DI';
  } else {
    switchActiveDI(diId);
    byId('persona').hidden = true;
    byId('tutor').hidden = false;
    byId('tutor-di-selector').hidden = false;
    byId('header-avatar').textContent = tutorName.charAt(0).toUpperCase();
    byId('header-username').textContent = tutorName;
    byId('account-name').textContent = tutorName;
    byId('account-role').textContent = 'Mediador / Tutor';
    showModule('create');
  }
  updateNotifications();
}

byId('logout-btn').onclick = () => {
  const btn = byId('logout-btn');
  // Para la persona con DI, salir le obliga a pedir paso al mediador otra vez:
  // se pide confirmación para evitar salidas sin querer.
  if (currentSession?.role === 'di' && btn.dataset.confirm !== 'true') {
    btn.dataset.confirm = 'true';
    btn.textContent = 'Sí, quiero salir';
    let note = byId('logout-note');
    if (!note) {
      note = document.createElement('p');
      note.id = 'logout-note';
      note.className = 'field-hint';
      note.setAttribute('role', 'status');
      btn.parentElement.after(note);
    }
    note.textContent = 'Para volver a entrar, tu mediador tendrá que darte paso.';
    return;
  }
  btn.dataset.confirm = 'false';
  btn.textContent = 'Cerrar sesión';
  byId('logout-note')?.remove();
  endLoginSession(currentSession);
  currentSession = null;
  eventPanelPointer.cancel();
  modulePanelPointer.cancel();
  applyParticipantTextSize();
  setAccount(false);
  closeHelp(false);
  stopSpeech();
  const stSec = byId('standalone-add-di-view');
  if (stSec) stSec.hidden = true;
  byId('tutor').querySelector('.workspace').hidden = false;
  byId('main').hidden = true;
  byId('person-title').hidden = true;
  byId('account').hidden = true;
  byId('tutor-di-selector').hidden = true;
  byId('auth-screen').hidden = false;
  byId('di-login-error').hidden = true;
  byId('tab-login-di').click();
};

/* Navegación asimétrica entre Acceso Persona DI y Zona Mediadores */
byId('tab-login-di').onclick = () => {
  if (!byId('panel-login-tutor').hidden) resetTutorAuthForms();
  byId('panel-login-di').hidden = false;
  byId('panel-login-tutor').hidden = true;
  resumeParticipantAccess();
};

byId('tab-login-tutor').onclick = () => {
  byId('panel-login-di').hidden = true;
  byId('panel-login-tutor').hidden = false;
  resetTutorAuthForms();
};

function openParticipantSession(user) {
  loginAs('di', user.id, user.tutorName);
  byId('person-title').focus();
}

function resumeParticipantAccess(focus = false) {
  if (currentSession || byId('panel-login-di').hidden) return;
  const user = waitingParticipant();
  if (user && participantAccess(user.id) === 'approved') {
    openParticipantSession(user);
    return;
  }

  // Si el mediador rechazó o pulsó el número incorrecto
  if (user && participantAccess(user.id) !== 'pending') {
    sessionStorage.removeItem(waitingParticipantKey);
    byId('form-login-di').hidden = false;
    byId('di-waiting-box').hidden = true;
    const error = byId('di-login-error');
    error.textContent =
      'El número no coincidía. Vuelve a intentarlo con tu mediador.';
    error.hidden = false;
    return;
  }

  byId('form-login-di').hidden = Boolean(user);
  byId('di-waiting-box').hidden = !user;
  if (user) {
    const challenge = getParticipantChallenge(user.id);
    if (challenge && byId('di-challenge-number')) {
      byId('di-challenge-number').textContent = challenge.correct;
    }
    byId('waiting-user-label').textContent =
      `Tu número de verificación es ${challenge?.correct || ''}. Díselo a tu mediador.`;
    if (focus) byId('waiting-title').focus();
  }
}

byId('form-login-di').onsubmit = (event) => {
  event.preventDefault();
  const error = byId('di-login-error');
  error.hidden = true;
  const name = byId('di-username-input').value.trim();
  if (!name) return;
  const user = findParticipant(name);
  if (!user) {
    error.textContent =
      'No encontramos ese nombre. Comprueba cómo está escrito o pide ayuda a tu mediador.';
    error.hidden = false;
    return;
  }
  if (participantAccess(user.id) === 'approved') {
    openParticipantSession(user);
    return;
  }
  requestParticipantAccess(user.id);
  resumeParticipantAccess(true);
};

byId('btn-cancel-wait').onclick = () => {
  const user = waitingParticipant();
  if (user) {
    localStorage.removeItem(accessKeyPrefix + user.id);
    localStorage.removeItem(accessChallengePrefix + user.id);
  }
  sessionStorage.removeItem(waitingParticipantKey);
  resumeParticipantAccess();
  byId('di-username-input').focus();
};

window.addEventListener('storage', (event) => {
  if (event.storageArea === localStorage && event.key === prototypeStateKey) {
    syncPrototypeView();
    return;
  }
  if (
    !event.key?.startsWith(accessKeyPrefix) &&
    !event.key?.startsWith(accessChallengePrefix)
  )
    return;
  if (currentSession?.role === 'tutor') {
    if (document.querySelector('[data-module="access"][aria-pressed="true"]'))
      renderAccessRequests();
    updateNotifications();
  } else {
    resumeParticipantAccess();
  }
});

function syncPrototypeView() {
  if (!restorePrototypeState()) return;
  addExampleForecasts();
  if (!currentSession) return;
  updateNotifications();
  if (currentSession.role === 'tutor') {
    const answers = document.querySelector('[data-module="answers"][aria-pressed="true"]');
    if (answers && !byId('ans-list')) renderAnswersEvents();
    return;
  }

  const focused = document.activeElement?.dataset;
  refreshEvents();
  if (!byId('help-screen').hidden) {
    refreshAnswerBadges();
    renderHelpView();
    if (focused?.questionId || focused?.themeId) {
      const field = focused.questionId ? 'questionId' : 'themeId';
      [...byId('help-topics').querySelectorAll('[data-question-id], [data-theme-id]')]
        .find((button) => button.dataset[field] === focused[field])
        ?.focus({preventScroll: true});
    }
  } else if (isShowingDiary()) {
    updatePastPlanToggle();
  } else {
    const body = byId('guided-body');
    const scroll = body.scrollTop;
    renderStep();
    body.scrollTop = scroll;
  }
  if (focused?.event) {
    [...byId('events').querySelectorAll('[data-event]')]
      .find((button) => button.dataset.event === focused.event)
      ?.focus({preventScroll: true});
  }
}

/* Selector de DI arriba a la izquierda en modo Tutor */
byId('active-di-select').onchange = (e) => {
  if (e.target.value === '__add_new__') {
    e.target.value = activeDI.id;
    openStandaloneAddDI();
    return;
  }
  switchActiveDI(e.target.value);
  const currentMod =
    document.querySelector("[data-module][aria-pressed='true']")?.dataset
      .module || 'create';
  showModule(currentMod);
};
