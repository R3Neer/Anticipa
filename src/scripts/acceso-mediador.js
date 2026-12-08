// Las cuentas del prototipo y el correo simulado solo existen en este navegador.
const tutorAccountPrefix = 'anticipa_tutor_account_v1:';
const defaultTutorAccount = {
  email: 'laura@centro.org',
  name: 'Laura Gómez',
  password: '123456',
};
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
  return String(value ?? '').trim().toLowerCase();
}

function isValidTutorEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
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

async function ensureDefaultTutorAccount() {
  if (getTutorAccount(defaultTutorAccount.email)) return;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await deriveTutorPassword(defaultTutorAccount.password, salt);
  if (getTutorAccount(defaultTutorAccount.email)) return;
  localStorage.setItem(
    tutorAccountPrefix + defaultTutorAccount.email,
    JSON.stringify({
      name: defaultTutorAccount.name,
      salt: Array.from(salt),
      hash,
    }),
  );
}
const defaultTutorReady = ensureDefaultTutorAccount();

function restoreTutorFieldDescribedBy() {
  byId('tutor-email-input')?.setAttribute('aria-describedby', 'tutor-demo-hint');
  byId('new-tutor-password')?.setAttribute('aria-describedby', 'tutor-password-hint');
  byId('otp-grid')?.parentElement?.setAttribute('aria-describedby', 'tutor-code-hint');
}

function setTutorFieldError(input, message) {
  setFieldError(input, message);
  const hintMap = {
    'tutor-email-input': 'tutor-demo-hint',
    'new-tutor-password': 'tutor-password-hint',
  };
  const extraHint = hintMap[input.id];
  if (extraHint) {
    input.setAttribute('aria-describedby', `${input.id}-error ${extraHint}`);
  }
}

const otpInputs = Array.from({length: 6}, (_, index) => byId(`otp-digit-${index}`));

function syncOtpCodeValue() {
  byId('recovery-tutor-code').value = otpInputs.map((input) => input.value).join('');
}

function clearOtpFieldError() {
  byId('otp-grid-error')?.remove();
  tutorAuthError.textContent = '';
  otpInputs.forEach((input) => {
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  });
  restoreTutorFieldDescribedBy();
}

function setOtpFieldError(message) {
  const grid = byId('otp-grid');
  let msg = byId('otp-grid-error');
  if (!msg) {
    msg = document.createElement('p');
    msg.id = 'otp-grid-error';
    msg.className = 'field-error';
    grid.insertAdjacentElement('afterend', msg);
  }
  msg.textContent = message;
  grid.parentElement.setAttribute('aria-describedby', 'otp-grid-error tutor-code-hint');
  otpInputs.forEach((input) => {
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'otp-grid-error tutor-code-hint');
  });
}

otpInputs.forEach((input, index) => {
  input.addEventListener('beforeinput', (event) => {
    if (event.inputType === 'insertText' && event.data && /\D/.test(event.data)) {
      event.preventDefault();
    }
  });
  input.addEventListener('input', () => {
    const clean = input.value.replace(/\D/g, '');
    clearOtpFieldError();
    if (clean.length > 1) {
      clean.slice(0, 6).split('').forEach((digit, offset) => {
        if (otpInputs[offset]) otpInputs[offset].value = digit;
      });
      syncOtpCodeValue();
      const target = Math.min(clean.length, 5);
      otpInputs[target].focus();
      return;
    }
    input.value = clean;
    syncOtpCodeValue();
    if (clean && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus();
    }
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Backspace') {
      clearOtpFieldError();
      if (input.value) {
        input.value = '';
        syncOtpCodeValue();
        event.preventDefault();
      } else if (index > 0) {
        otpInputs[index - 1].value = '';
        syncOtpCodeValue();
        otpInputs[index - 1].focus();
        event.preventDefault();
      }
      return;
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      otpInputs[index - 1].focus();
      return;
    }
    if (event.key === 'ArrowRight' && index < otpInputs.length - 1) {
      event.preventDefault();
      otpInputs[index + 1].focus();
      return;
    }
    if (
      /^[0-9]$/.test(event.key) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      clearOtpFieldError();
      input.value = event.key;
      syncOtpCodeValue();
      event.preventDefault();
      if (index < otpInputs.length - 1) {
        otpInputs[index + 1].focus();
      }
    }
  });
  input.addEventListener('paste', (event) => {
    const pasted = (event.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    clearOtpFieldError();
    const start = pasted.length >= 6 ? 0 : index;
    pasted.split('').forEach((digit, offset) => {
      if (otpInputs[start + offset]) otpInputs[start + offset].value = digit;
    });
    syncOtpCodeValue();
    const nextFocus = Math.min(start + pasted.length, otpInputs.length - 1);
    otpInputs[nextFocus].focus();
  });
  input.addEventListener('focus', () => input.select());
});

function showTutorAuth(formName, title, description) {
  tutorAuthVersion++;
  clearFieldErrors(byId('panel-login-tutor'));
  restoreTutorFieldDescribedBy();
  for (const [name, form] of Object.entries(tutorAuthForms)) {
    form.hidden = name !== formName;
  }
  byId('tutor-password').value = '';
  tutorAuthForms.password.reset();
  tutorAuthForms.code.reset();
  byId('recovery-tutor-code').value = '';
  clearOtpFieldError();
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
  if (!byId('tutor-email-input').value) {
    byId('tutor-email-input').value = defaultTutorAccount.email;
    byId('tutor-password').value = defaultTutorAccount.password;
  }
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
      : 'Elige una contraseña nueva para entrar, o entra sin actualizarla.',
  );
  byId('save-tutor-password').textContent =
    creating ? 'Crear mi cuenta' : 'Actualizar contraseña y entrar';
  byId('skip-tutor-password').hidden = creating;
}

byId('fill-demo-tutor').onclick = async () => {
  await defaultTutorReady;
  await ensureDefaultTutorAccount();
  clearFieldErrors(tutorAuthForms.login);
  restoreTutorFieldDescribedBy();
  tutorAuthError.textContent = '';
  byId('tutor-email-input').value = defaultTutorAccount.email;
  byId('tutor-password').value = defaultTutorAccount.password;
  tutorAuthStatus.textContent =
    'Cuenta de prueba rellenada (laura@centro.org). Pulsa Entrar para acceder.';
  tutorAuthForms.login.querySelector('button[type="submit"]').focus();
};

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
byId('skip-tutor-password').onclick = async () => {
  if (!tutorRecovery) return;
  await defaultTutorReady;
  const account = getTutorAccount(tutorRecovery.email);
  if (Date.now() >= tutorRecovery.expires || !account) {
    showTutorRecovery();
    tutorAuthError.textContent = 'El código ha caducado. Pide otro para continuar.';
    return;
  }
  const displayName = account.name;
  resetTutorAuthForms();
  loginAs('tutor', activeDI.id, displayName);
  byId('module-title').focus();
};

function onTutorSubmit(formName, submit) {
  const form = tutorAuthForms[formName];
  form.onsubmit = async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    clearFieldErrors(form);
    restoreTutorFieldDescribedBy();
    tutorAuthError.textContent = '';
    tutorAuthStatus.textContent = '';
    const version = tutorAuthVersion;
    const current = () => tutorAuthVersion === version;
    button.disabled = true;
    try {
      await defaultTutorReady;
      await ensureDefaultTutorAccount();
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
  const password = String(data.get('password') ?? '');
  const emailInput = byId('tutor-email-input');
  const passwordInput = byId('tutor-password');
  let firstError = null;
  if (!email) {
    setTutorFieldError(emailInput, 'Escribe tu correo electrónico.');
    firstError = firstError || emailInput;
  } else if (!isValidTutorEmail(email)) {
    setTutorFieldError(emailInput, 'Escribe un correo válido, por ejemplo laura@centro.org.');
    firstError = firstError || emailInput;
  }
  if (!password) {
    setTutorFieldError(passwordInput, 'Escribe tu contraseña.');
    firstError = firstError || passwordInput;
  }
  if (firstError) {
    tutorAuthError.textContent = 'Revisa los datos marcados para entrar.';
    firstError.focus();
    return;
  }
  const account = getTutorAccount(email);
  const hash = account
    ? await deriveTutorPassword(
        password,
        new Uint8Array(account.salt),
      )
    : null;
  if (!current()) return;
  if (!hash || String(hash) !== String(getTutorAccount(email)?.hash)) {
    setTutorFieldError(passwordInput, 'El correo o la contraseña no coinciden.');
    tutorAuthError.textContent = 'El correo o la contraseña no coinciden.';
    passwordInput.focus();
    return;
  }
  loginAs('tutor', activeDI.id, account.name);
  resetTutorAuthForms();
  byId('module-title').focus();
});

onTutorSubmit('register', (data) => {
  const email = tutorEmail(data.get('email'));
  const name = String(data.get('name') ?? '').trim();
  const nameInput = byId('reg-tutor-name');
  const emailInput = byId('reg-tutor-email');
  let firstError = null;
  if (!name) {
    setTutorFieldError(nameInput, 'Escribe tu nombre completo.');
    firstError = firstError || nameInput;
  }
  if (!email) {
    setTutorFieldError(emailInput, 'Escribe tu correo electrónico.');
    firstError = firstError || emailInput;
  } else if (!isValidTutorEmail(email)) {
    setTutorFieldError(emailInput, 'Escribe un correo válido, por ejemplo laura@centro.org.');
    firstError = firstError || emailInput;
  }
  if (firstError) {
    tutorAuthError.textContent = 'Revisa los datos marcados para continuar.';
    firstError.focus();
    return;
  }
  if (getTutorAccount(email)) {
    setTutorFieldError(emailInput, 'Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.');
    tutorAuthError.textContent = 'Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.';
    emailInput.focus();
    return;
  }
  tutorRegistration = {email, name};
  showTutorPassword();
});

onTutorSubmit('recover', (data) => {
  const email = tutorEmail(data.get('email'));
  const emailInput = byId('recovery-tutor-email');
  if (!email || !isValidTutorEmail(email)) {
    setTutorFieldError(emailInput, 'Escribe un correo válido, por ejemplo laura@centro.org.');
    tutorAuthError.textContent = 'Revisa el correo electrónico.';
    emailInput.focus();
    return;
  }
  const account = getTutorAccount(email);
  if (!account) {
    setTutorFieldError(emailInput, 'No encontramos una cuenta con ese correo en este navegador.');
    tutorAuthError.textContent = 'No encontramos una cuenta con ese correo en este navegador.';
    emailInput.focus();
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
  syncOtpCodeValue();
  const code = String(data.get('code') ?? '').trim();
  const firstEmpty = otpInputs.find((input) => !input.value) || otpInputs[0];
  if (!tutorRecovery?.code || Date.now() >= tutorRecovery.expires) {
    tutorAuthError.textContent = 'El código ha caducado. Pide otro.';
    return;
  }
  if (!/^\d{6}$/.test(code)) {
    setOtpFieldError('Escribe las seis cifras del código.');
    tutorAuthError.textContent = 'Escribe las seis cifras del código.';
    firstEmpty.focus();
    return;
  }
  if (code !== tutorRecovery.code) {
    setOtpFieldError('El código no coincide. Comprueba las seis cifras.');
    tutorAuthError.textContent = 'El código no coincide. Comprueba las seis cifras.';
    otpInputs[0].focus();
    return;
  }
  tutorRecovery.code = null;
  showTutorPassword();
});

onTutorSubmit('password', async (data, current) => {
  const password = String(data.get('password') ?? '');
  const confirmation = String(data.get('confirmation') ?? '');
  const passInput = byId('new-tutor-password');
  const confirmInput = byId('confirm-tutor-password');
  if (password.length < 6) {
    setTutorFieldError(passInput, 'La contraseña debe tener al menos 6 caracteres.');
    tutorAuthError.textContent = 'Usa al menos 6 caracteres en la contraseña.';
    passInput.focus();
    return;
  }
  if (password !== confirmation) {
    setTutorFieldError(confirmInput, 'Las contraseñas no coinciden. Escríbelas de nuevo.');
    tutorAuthError.textContent = 'Las contraseñas no coinciden. Escríbelas de nuevo.';
    confirmInput.focus();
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
  const accountName = registration?.name ?? existing.name;
  localStorage.setItem(
    tutorAccountPrefix + email,
    JSON.stringify({
      name: accountName,
      salt: Array.from(salt),
      hash,
    }),
  );
  if (!registration) {
    resetTutorAuthForms();
    loginAs('tutor', activeDI.id, accountName);
    byId('module-title').focus();
    return;
  }
  tutorAuthForms.register.reset();
  byId('tutor-email-input').value = email;
  resetTutorAuthForms();
  tutorAuthStatus.textContent = 'Cuenta creada. Ya puedes entrar.';
});
