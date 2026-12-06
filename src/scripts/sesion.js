/* ================= MENÚ DE CUENTA ================= */
const accountCard = byId('account-card');
const accountToggle = byId('account-toggle');
function setAccount(open) {
  accountCard.hidden = !open;
  if (!open) {
    // Al cerrar el menú se cancela la confirmación de salida pendiente.
    const btn = byId('logout-btn');
    if (btn?.dataset.confirm === 'true') {
      btn.dataset.confirm = 'false';
      btn.textContent = 'Cerrar sesión';
      byId('logout-note')?.remove();
    }
  }
  accountToggle.setAttribute('aria-expanded', String(open));
}
accountToggle.addEventListener('click', () => setAccount(accountCard.hidden));
byId('account').addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || accountCard.hidden) return;
  setAccount(false);
  accountToggle.focus();
});

/* ================= LOGO COMO ESCAPE HATCH ================= */
byId('brand-escape-hatch').onclick = () => {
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
    byId('tutor').querySelector('.screen-head').hidden = false;
    byId('tutor').querySelector('.workspace').hidden = false;
    byId('tutor-di-selector').hidden = false;
    showModule('create');
    byId('tutor-title').focus();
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

function applyParticipantTextSize() {
  const size = currentSession?.role === 'di' ? activeDI.profile.textSize : null;
  document.documentElement.style.fontSize =
    size === 'muy-grande' ? '115%' : size === 'grande' ? '105%' : '';
}

function switchActiveDI(userId) {
  activeDI = diUsers.find((u) => u.id === userId) || diUsers[0];
  eventFilter = 'pendientes';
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
    byId('tutor-title').textContent = `Espacio de ${tutorName}`;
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
  applyParticipantTextSize();
  setAccount(false);
  closeHelp(false);
  stopSpeech();
  const stSec = byId('standalone-add-di-view');
  if (stSec) stSec.hidden = true;
  byId('tutor').querySelector('.screen-head').hidden = false;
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

/* Flujo Login y Registro Mediador con Enlace de Confirmación al Correo */
let pendingTutorName = 'Laura';

function resetTutorAuthForms() {
  byId('form-login-tutor').hidden = false;
  byId('form-register-tutor').hidden = true;
  byId('tutor-magic-link-box').hidden = true;
  byId('tutor-auth-heading').hidden = false;
  byId('tutor-auth-sub').hidden = false;
  byId('tutor-auth-heading').textContent = 'Zona de Mediadores';
  byId('tutor-auth-sub').textContent =
    'Introduce tu correo electrónico. Te enviaremos un enlace directo para entrar sin contraseña.';
}

function showMagicLinkSent(email, tutorName) {
  pendingTutorName = tutorName;
  byId('form-login-tutor').hidden = true;
  byId('form-register-tutor').hidden = true;
  byId('tutor-auth-heading').hidden = true;
  byId('tutor-auth-sub').hidden = true;
  byId('magic-link-email').textContent = email;
  byId('tutor-magic-link-box').hidden = false;
  byId('magic-link-title').focus();
}

byId('toggle-tutor-register').onclick = () => {
  byId('form-login-tutor').hidden = true;
  byId('form-register-tutor').hidden = false;
  byId('tutor-auth-heading').textContent = 'Crear cuenta de Mediador';
  byId('tutor-auth-sub').textContent =
    'Regístrate para crear y supervisar los planes de las personas a las que acompañas.';
};

byId('toggle-tutor-login').onclick = () => {
  resetTutorAuthForms();
};

byId('form-login-tutor').onsubmit = (e) => {
  e.preventDefault();
  const email = byId('tutor-email-input').value.trim();
  if (!email) return;
  const rawName = email.split('@')[0].split('.')[0];
  const tName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  showMagicLinkSent(email, tName || 'Laura');
};

byId('form-register-tutor').onsubmit = (e) => {
  e.preventDefault();
  const tName = byId('reg-tutor-name').value.trim() || 'Laura';
  const email = byId('reg-tutor-email').value.trim();
  if (!email) return;
  showMagicLinkSent(email, tName);
};

byId('btn-simulate-magic-link').onclick = () => {
  resetTutorAuthForms();
  loginAs('tutor', activeDI.id, pendingTutorName);
};

byId('btn-cancel-magic-link').onclick = () => {
  resetTutorAuthForms();
};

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