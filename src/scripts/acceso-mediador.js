// Las cuentas del prototipo y el correo simulado solo existen en este navegador.
const tutorAccountPrefix = 'anticipa_tutor_account_v1:';
const tutorAuthForms = {
  login: byId('form-login-tutor'),
  register: byId('form-register-tutor'),
  recover: byId('form-recover-tutor'),
  code: byId('form-code-tutor'),
  password: byId('form-password-tutor'),
};
const tutorAuthError = byId('tutor-auth-error');
const tutorAuthStatus = byId('tutor-auth-status');
let tutorAuthVersion = 0;
let tutorRegistration = null;
let tutorRecovery = null;

function tutorEmail(value) {
  return value.trim().toLowerCase();
}

function getTutorAccount(email) {
  return JSON.parse(localStorage.getItem(tutorAccountPrefix + email));
}

async function deriveTutorPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000},
    key,
    256,
  );
  return Array.from(new Uint8Array(bits));
}

function showTutorAuth(formName, title, description) {
  tutorAuthVersion++;
  for (const [name, form] of Object.entries(tutorAuthForms)) {
    form.hidden = name !== formName;
  }
  byId('tutor-password').value = '';
  tutorAuthForms.password.reset();
  tutorAuthForms.code.reset();
  byId('tutor-demo-mail').open = false;
  byId('tutor-demo-code').textContent = '';
  tutorAuthError.textContent = '';
  tutorAuthStatus.textContent = '';
  const heading = byId('tutor-auth-heading');
  heading.textContent = title;
  byId('tutor-auth-sub').textContent = description;
  if (!byId('panel-login-tutor').hidden) heading.focus();
}

function resetTutorAuthForms() {
  tutorRegistration = null;
  tutorRecovery = null;
  showTutorAuth(
    'login',
    'Zona de mediadores',
    'Entra con tu correo electrónico y tu contraseña.',
  );
}

function showTutorRegistration() {
  tutorRecovery = null;
  showTutorAuth(
    'register',
    'Crear cuenta de mediador',
    'Introduce tus datos. La cuenta de prueba se guardará en este navegador.',
  );
}

function showTutorRecovery() {
  const email = tutorRecovery?.email || byId('tutor-email-input').value;
  tutorRegistration = null;
  tutorRecovery = null;
  byId('recovery-tutor-email').value = email;
  showTutorAuth(
    'recover',
    'Recuperar contraseña',
    'Introduce el correo de tu cuenta para pedir un código.',
  );
}

function showTutorPassword() {
  const creating = tutorRegistration !== null;
  showTutorAuth(
    'password',
    creating ? 'Crea tu contraseña' : 'Cambia tu contraseña',
    creating
      ? `Estás creando una cuenta para ${tutorRegistration.email}.`
      : 'Elige una contraseña para volver a entrar.',
  );
  byId('save-tutor-password').textContent =
    creating ? 'Crear mi cuenta' : 'Guardar contraseña';
}

const tutorAuthNavigation = {
  login: resetTutorAuthForms,
  register: showTutorRegistration,
  recover: showTutorRecovery,
};
document.querySelectorAll('[data-tutor-auth]').forEach((button) => {
  button.onclick = tutorAuthNavigation[button.dataset.tutorAuth];
});
byId('cancel-tutor-password').onclick = () => {
  if (tutorRegistration) showTutorRegistration();
  else showTutorRecovery();
};

function onTutorSubmit(formName, submit) {
  const form = tutorAuthForms[formName];
  form.onsubmit = async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    tutorAuthError.textContent = '';
    tutorAuthStatus.textContent = '';
    const version = tutorAuthVersion;
    const current = () => tutorAuthVersion === version;
    button.disabled = true;
    try {
      await submit(new FormData(form), current);
    } catch (error) {
      if (current()) {
        tutorAuthError.textContent = 'No se pudo completar la operación en este navegador. Vuelve a intentarlo.';
      }
      console.error(error);
    } finally {
      button.disabled = false;
    }
  };
}

onTutorSubmit('login', async (data, current) => {
  const email = tutorEmail(data.get('username'));
  const account = getTutorAccount(email);
  const hash = account
    ? await deriveTutorPassword(
        data.get('password'),
        new Uint8Array(account.salt),
      )
    : null;
  if (!current()) return;
  if (!hash || String(hash) !== String(getTutorAccount(email)?.hash)) {
    tutorAuthError.textContent = 'El correo o la contraseña no coinciden.';
    return;
  }
  loginAs('tutor', activeDI.id, account.name);
  resetTutorAuthForms();
  byId('tutor-title').focus();
});

onTutorSubmit('register', (data) => {
  const email = tutorEmail(data.get('email'));
  const name = data.get('name').trim();
  if (!name) {
    tutorAuthError.textContent = 'Escribe tu nombre.';
    return;
  }
  if (getTutorAccount(email)) {
    tutorAuthError.textContent = 'Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.';
    return;
  }
  tutorRegistration = {email, name, role: data.get('role')};
  showTutorPassword();
});

onTutorSubmit('recover', (data) => {
  const email = tutorEmail(data.get('email'));
  const account = getTutorAccount(email);
  if (!account) {
    tutorAuthError.textContent = 'No encontramos una cuenta con ese correo en este navegador.';
    return;
  }
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  const code = String(random % 1_000_000).padStart(6, '0');
  tutorRecovery = {email, account, code, expires: Date.now() + 10 * 60_000};
  showTutorAuth(
    'code',
    'Introduce el código',
    `En esta demo puedes ver el mensaje para ${email} en el correo simulado.`,
  );
  byId('tutor-demo-code').textContent = code;
});

onTutorSubmit('code', (data) => {
  if (!tutorRecovery?.code || Date.now() >= tutorRecovery.expires) {
    tutorAuthError.textContent = 'El código ha caducado. Pide otro.';
    return;
  }
  if (data.get('code').trim() !== tutorRecovery.code) {
    tutorAuthError.textContent = 'El código no coincide. Comprueba las seis cifras.';
    return;
  }
  tutorRecovery.code = null;
  showTutorPassword();
});

onTutorSubmit('password', async (data, current) => {
  const password = data.get('password');
  if (password !== data.get('confirmation')) {
    tutorAuthError.textContent = 'Las contraseñas no coinciden. Escríbelas de nuevo.';
    return;
  }

  const registration = tutorRegistration;
  const recovery = tutorRecovery;
  const email = registration?.email ?? recovery.email;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriveTutorPassword(password, salt);
  if (!current()) return;
  const existing = getTutorAccount(email);
  if (registration && existing) {
    tutorAuthError.textContent = 'Ya hay una cuenta con ese correo. Vuelve al acceso.';
    return;
  }
  if (
    !registration &&
    (Date.now() >= recovery.expires ||
      String(existing?.hash) !== String(recovery.account.hash))
  ) {
    showTutorRecovery();
    tutorAuthError.textContent = 'Pide otro código para cambiar la contraseña.';
    return;
  }
  localStorage.setItem(
    tutorAccountPrefix + email,
    JSON.stringify({
      name: registration?.name ?? existing.name,
      role: registration?.role ?? existing.role,
      salt: Array.from(salt),
      hash,
    }),
  );
  tutorAuthForms.register.reset();
  byId('tutor-email-input').value = email;
  resetTutorAuthForms();
  tutorAuthStatus.textContent = registration
    ? 'Cuenta creada. Ya puedes entrar.'
    : 'Contraseña guardada. Entra con la nueva contraseña.';
});
