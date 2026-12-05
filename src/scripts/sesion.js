/* ================= MENÚ DE CUENTA ================= */
const accountCard = byId('account-card');
const accountToggle = byId('account-toggle');
function setAccount(open) {
  accountCard.hidden = !open;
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
  currentSession = {
    role,
    userId: diId,
    tutorName,
    authVersion: participantSessionVersion,
  };
  localStorage.setItem('anticipa_session', JSON.stringify(currentSession));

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
  localStorage.removeItem('anticipa_session');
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
  byId('di-password-input').value = '';
  byId('di-login-error').hidden = true;
  setPasswordVisible(
    byId('di-password-input'),
    byId('di-password-toggle'),
    false,
  );
};

/* Tabs del login */
byId('tab-login-di').onclick = () => {
  byId('tab-login-di').setAttribute('aria-pressed', 'true');
  byId('tab-login-tutor').setAttribute('aria-pressed', 'false');
  byId('panel-login-di').hidden = false;
  byId('panel-login-tutor').hidden = true;
};
byId('tab-login-tutor').onclick = () => {
  byId('tab-login-di').setAttribute('aria-pressed', 'false');
  byId('tab-login-tutor').setAttribute('aria-pressed', 'true');
  byId('panel-login-di').hidden = true;
  byId('panel-login-tutor').hidden = false;
};

const participantPassword = byId('di-password-input');
const participantPasswordToggle = byId('di-password-toggle');
participantPasswordToggle.onclick = () => {
  setPasswordVisible(
    participantPassword,
    participantPasswordToggle,
    participantPassword.type === 'password',
  );
};

byId('form-login-di').onsubmit = async (event) => {
  event.preventDefault();

  const submit = event.currentTarget.querySelector('button[type="submit"]');
  if (submit.disabled) return;
  const error = byId('di-login-error');
  error.hidden = true;
  submit.disabled = true;

  try {
    const user = findParticipant(byId('di-username-input').value.trim());
    const valid =
      user && (await checkParticipantPassword(user, participantPassword.value));
    if (byId('panel-login-di').hidden) return;
    if (valid) {
      loginAs('di', user.id, user.tutorName);
      byId('person-title').focus();
      return;
    }
    error.textContent =
      'El nombre de usuario o la contraseña no coincide. Vuelve a intentarlo.';
    error.hidden = false;
  } catch {
    error.textContent =
      'No se ha podido comprobar la contraseña. Abre Anticipa desde el servidor local.';
    error.hidden = false;
  } finally {
    submit.disabled = false;
  }
};

/* Flujo Login y Registro Mediador */
byId('toggle-tutor-register').onclick = () => {
  byId('form-login-tutor').hidden = true;
  byId('form-register-tutor').hidden = false;
  byId('tutor-auth-heading').textContent = 'Registro de Mediador';
  byId('tutor-auth-sub').textContent =
    'Crea tu cuenta para registrar y acompañar a usuarios con DI.';
};
byId('toggle-tutor-login').onclick = () => {
  byId('form-register-tutor').hidden = true;
  byId('form-login-tutor').hidden = false;
  byId('tutor-auth-heading').textContent = 'Acceso Mediador';
  byId('tutor-auth-sub').textContent =
    'Entra con tu cuenta para gestionar los planes y las cuentas.';
};
byId('form-login-tutor').onsubmit = (e) => {
  e.preventDefault();
  const tName = byId('tutor-name-input').value.trim() || 'Laura';
  loginAs('tutor', activeDI.id, tName);
};
byId('form-register-tutor').onsubmit = (e) => {
  e.preventDefault();
  const tName = byId('reg-tutor-name').value.trim() || 'Laura';
  loginAs('tutor', activeDI.id, tName);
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
