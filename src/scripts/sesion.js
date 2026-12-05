/* ================= MENÚ DE CUENTA ================= */
const accountCard = byId('account-card');
const accountToggle = byId('account-toggle');
function setAccount(open) {
  accountCard.hidden = !open;
  accountToggle.setAttribute('aria-expanded', String(open));
}
accountToggle.addEventListener('click', () => setAccount(accountCard.hidden));
byId('account-close').addEventListener('click', () => setAccount(false));

/* ================= LOGO COMO ESCAPE HATCH ================= */
byId('brand-escape-hatch').onclick = () => {
  setAccount(false);
  stopSpeech();
  const planDlg = byId('plan-dialog');
  if (planDlg && planDlg.open) planDlg.close();

  if (!currentSession) {
    byId('tab-login-di').click();
    byId('di-waiting-box').hidden = true;
    byId('form-login-di').hidden = false;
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
}

function switchActiveDI(userId) {
  activeDI = diUsers.find((u) => u.id === userId) || diUsers[0];
  eventFilter = 'pendientes';
  selectedEvent =
    activeDI.events.find((e) => e.kind === 'pendientes') || activeDI.events[0];
  stepIndex = 0;
  diaryIndex = 0;
  document.documentElement.style.fontSize =
    activeDI.profile.textSize === 'muy-grande'
      ? '115%'
      : activeDI.profile.textSize === 'grande'
        ? '105%'
        : '100%';
  byId('person-title').textContent = `Hola, ${activeDI.name}`;
  populateDISelector();
  refreshEvents();
  renderStep();
}

function loginAs(role, diId = 'carlos', tutorName = 'Laura') {
  currentSession = {role, userId: diId, tutorName};
  localStorage.setItem('anticipa_session', JSON.stringify(currentSession));

  byId('auth-screen').hidden = true;
  byId('main').hidden = false;
  byId('account').hidden = false;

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
  setAccount(false);
  closeHelp(false);
  stopSpeech();
  const stSec = byId('standalone-add-di-view');
  if (stSec) stSec.hidden = true;
  byId('tutor').querySelector('.screen-head').hidden = false;
  byId('tutor').querySelector('.workspace').hidden = false;
  byId('main').hidden = true;
  byId('account').hidden = true;
  byId('tutor-di-selector').hidden = true;
  byId('auth-screen').hidden = false;
  byId('di-waiting-box').hidden = true;
  byId('form-login-di').hidden = false;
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

/* Flujo Login Usuario DI con validación del tutor */
let pendingDIUser = null;
byId('form-login-di').onsubmit = (e) => {
  e.preventDefault();
  const rawName = byId('di-username-input').value.trim();
  if (!rawName) return;
  let found = diUsers.find(
    (u) => normalizeSearchText(u.name) === normalizeSearchText(rawName),
  );
  if (!found) {
    found = {
      id: 'di-' + Date.now(),
      name: rawName.charAt(0).toUpperCase() + rawName.slice(1),
      tutorName: 'Laura',
      profile: {
        format: 'facil',
        textSize: 'normal',
        detail: 'simple',
        visual: 'si',
      },
      events: JSON.parse(JSON.stringify(diUsers[0].events)),
    };
    diUsers.push(found);
  }
  pendingDIUser = found;
  byId('form-login-di').hidden = true;
  byId('waiting-user-label').textContent =
    `Esperando a que ${found.tutorName} valide a ${found.name}...`;
  byId('di-waiting-box').hidden = false;
};

byId('btn-trivial-continue').onclick = () => {
  if (pendingDIUser) loginAs('di', pendingDIUser.id, pendingDIUser.tutorName);
};
byId('btn-cancel-wait').onclick = () => {
  byId('di-waiting-box').hidden = true;
  byId('form-login-di').hidden = false;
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
    'Entra con tu cuenta para gestionar los planes y validar accesos.';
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
