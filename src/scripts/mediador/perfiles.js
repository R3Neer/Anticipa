/* VISTA LIMPIA INDEPENDIENTE PARA AÑADIR USUARIO DI (SIN DOBLE BARRA NI SELECTOR DE ACOMPAÑADO) */
function openStandaloneAddDI() {
  byId('tutor-di-selector').hidden = true;
  byId('tutor').querySelector('.screen-head').hidden = true;
  byId('tutor').querySelector('.workspace').hidden = true;

  let standSection = byId('standalone-add-di-view');
  if (!standSection) {
    standSection = document.createElement('section');
    standSection.id = 'standalone-add-di-view';
    standSection.className = 'panel';
    standSection.style.height = 'auto';
    standSection.style.minHeight = '34rem';
    byId('tutor').append(standSection);
  }
  standSection.hidden = false;

  standSection.innerHTML = `
    <div class="add-di-standalone">
      <div class="add-di-head">
        <h2>Registrar nuevo usuario con DI</h2>
        <button type="button" class="action" id="close-standalone-di">← Volver al espacio</button>
      </div>
      <p style="color:var(--sub);">Configura con la persona su nombre de usuario y su contraseña para que pueda entrar por su cuenta.</p>
      <form id="f-standalone-di" method="post" style="display:grid;gap:.75rem;">
        <div>
          <label for="s-di-name">Nombre de usuario</label>
          <input id="s-di-name" name="username" autocomplete="username" required placeholder="Ej.: Javier">
        </div>
        <div>
          <label for="s-di-password">Contraseña para este usuario</label>
          <input id="s-di-password" name="password" type="password"
            autocomplete="new-password" minlength="8" required aria-describedby="s-di-password-tip">
          <small id="s-di-password-tip">Al menos 8 caracteres. En esta demo, usa una contraseña de prueba.</small>
        </div>
        <div>
          <label for="s-di-format">Formato preferido de respuesta</label>
          <select id="s-di-format">
            <option value="facil">Lectura fácil (Texto)</option>
            <option value="visual">Pictogramas</option>
            <option value="audio">Audio</option>
          </select>
        </div>
        <div>
          <label for="s-di-size">Tamaño de texto</label>
          <select id="s-di-size">
            <option value="normal">Normal</option>
            <option value="grande" selected>Grande</option>
            <option value="muy-grande">Muy grande</option>
          </select>
        </div>
        <div class="actions" style="margin-top:.4rem;">
          <button type="submit" class="action primary">Guardar usuario DI</button>
        </div>
      </form>
      <p role="status" id="s-di-status" style="font-weight:700;color:var(--accent);"></p>
    </div>
  `;

  const exitStandalone = () => {
    standSection.hidden = true;
    byId('tutor').querySelector('.screen-head').hidden = false;
    byId('tutor').querySelector('.workspace').hidden = false;
    if (currentSession?.role === 'tutor')
      byId('tutor-di-selector').hidden = false;
    showModule('create');
  };

  byId('close-standalone-di').onclick = exitStandalone;
  byId('f-standalone-di').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const status = byId('s-di-status');
    const newName = byId('s-di-name').value.trim();
    const password = byId('s-di-password').value;
    if (!newName || button.disabled) return;
    if (findParticipant(newName)) {
      status.textContent = 'Este nombre de usuario ya está en uso.';
      return;
    }

    button.disabled = true;
    let credential;
    try {
      credential = await createParticipantCredential(password);
    } catch {
      status.textContent =
        'No se ha podido guardar la contraseña. Abre Anticipa desde el servidor local.';
      return;
    } finally {
      button.disabled = false;
    }

    const newUser = {
      id: 'di-' + crypto.randomUUID(),
      name: newName,
      credential,
      tutorName: currentSession?.tutorName || 'Laura',
      profile: {
        format: byId('s-di-format').value,
        textSize: byId('s-di-size').value,
        detail: 'simple',
        visual: 'si',
      },
      events: JSON.parse(JSON.stringify(diUsers[0].events)),
    };
    diUsers.push(newUser);
    savePrototypeState();
    switchActiveDI(newUser.id);
    byId('s-di-status').textContent =
      `✓ Usuario «${newName}» registrado y añadido a tu lista.`;
    byId('s-di-name').value = '';
    byId('s-di-password').value = '';
  };
}

/* SECCIÓN INDEPENDIENTE Y ÚLTIMA DEL MENÚ: AJUSTAR PERFIL */
function renderProfileSettings() {
  const p = activeDI.profile;
  moduleContent.innerHTML = `
    <div class="settings-list">
      <div class="setting-row">
        <span class="setting-label" id="profile-format-label">¿Cómo quiere la respuesta?</span>
        <div class="pill-toggle-group" role="group" aria-labelledby="profile-format-label">
          <button type="button" class="action" data-p-fmt="audio" aria-pressed="${p.format === 'audio'}">Audio</button>
          <button type="button" class="action" data-p-fmt="facil" aria-pressed="${p.format === 'facil'}">Texto</button>
          <button type="button" class="action" data-p-fmt="visual" aria-pressed="${p.format === 'visual'}">Picto</button>
        </div>
      </div>
      <div class="setting-row">
        <label for="p-size">Tamaño texto</label>
        <select id="p-size">
          <option value="normal" ${p.textSize === 'normal' ? 'selected' : ''}>Normal</option>
          <option value="grande" ${p.textSize === 'grande' ? 'selected' : ''}>Grande</option>
          <option value="muy-grande" ${p.textSize === 'muy-grande' ? 'selected' : ''}>Muy grande</option>
        </select>
      </div>
      <div class="setting-row">
        <label for="p-detail">Nivel detalle</label>
        <select id="p-detail">
          <option value="simple" ${p.detail === 'simple' ? 'selected' : ''}>Simple</option>
          <option value="amplio" ${p.detail === 'amplio' ? 'selected' : ''}>Con contexto adicional</option>
        </select>
      </div>
      <div class="setting-row">
        <label for="p-vis">Apoyos visuales en los pasos</label>
        <select id="p-vis">
          <option value="si" ${p.visual === 'si' ? 'selected' : ''}>Mostrar pictogramas</option>
          <option value="no" ${p.visual === 'no' ? 'selected' : ''}>Solo texto</option>
        </select>
      </div>
    </div>
    <details class="profile-credential">
      <summary>Cambiar contraseña de acceso</summary>
      <form class="auth-form" id="profile-credential-form" method="post">
        <label for="profile-password">Nueva contraseña de prueba</label>
        <input id="profile-password" name="password" type="password"
          autocomplete="new-password" minlength="8" required>
        <button class="action" type="submit">Guardar contraseña</button>
        <p id="profile-credential-status" role="status"></p>
      </form>
    </details>
  `;

  const user = activeDI;
  byId('profile-credential-form').onsubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[role="status"]');
    if (button.disabled) return;

    button.disabled = true;
    try {
      user.credential = await createParticipantCredential(
        form.elements.password.value,
      );
      savePrototypeState();
      form.reset();
      status.textContent = 'Contraseña actualizada.';
    } catch {
      status.textContent =
        'No se ha podido guardar la contraseña. Abre Anticipa desde el servidor local.';
    } finally {
      button.disabled = false;
    }
  };

  moduleContent.querySelectorAll('[data-p-fmt]').forEach((btn) => {
    btn.onclick = () => {
      activeDI.profile.format = btn.dataset.pFmt;
      savePrototypeState();
      renderProfileSettings();
      moduleStatus.textContent = `Formato preferido actualizado para ${activeDI.name}.`;
    };
  });
  byId('p-size').onchange = (e) => {
    activeDI.profile.textSize = e.target.value;
    savePrototypeState();
    applyParticipantTextSize();
    moduleStatus.textContent = 'Tamaño de texto actualizado.';
  };
  byId('p-detail').onchange = (e) => {
    activeDI.profile.detail = e.target.value;
    savePrototypeState();
    moduleStatus.textContent = 'Nivel de detalle actualizado.';
  };
  byId('p-vis').onchange = (e) => {
    activeDI.profile.visual = e.target.value;
    savePrototypeState();
    renderStep();
    moduleStatus.textContent = 'Preferencia visual actualizada.';
  };
}
