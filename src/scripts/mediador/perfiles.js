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
      <p style="color:var(--sub);">Crea la cuenta. Cuando la persona entre por primera vez, podrás confirmar su solicitud.</p>
      <form id="f-standalone-di" method="post" style="display:grid;gap:.75rem;">
        <div>
          <label for="s-di-name">Nombre de usuario</label>
          <input id="s-di-name" name="username" autocomplete="username" required placeholder="Ej.: Javier">
        </div>
        <div>
          <label for="s-di-format">Formato preferido de respuesta</label>
          <select id="s-di-format">
            <option value="facil">Lectura fácil (Texto)</option>
            <option value="visual">Pictogramas</option>
            <option value="audio">Audio</option>
            <option value="image">Imágenes</option>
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
  byId('f-standalone-di').onsubmit = (e) => {
    e.preventDefault();
    const status = byId('s-di-status');
    const newName = byId('s-di-name').value.trim();
    if (!newName) return;
    if (findParticipant(newName)) {
      status.textContent = 'Este nombre de usuario ya está en uso.';
      return;
    }

    const newUser = {
      id: 'di-' + crypto.randomUUID(),
      name: newName,
      tutorName: currentSession?.tutorName || 'Laura',
      profile: {
        format: byId('s-di-format').value,
        textSize: byId('s-di-size').value,
        detail: 'simple',
        visual: 'si',
      },
      events: structuredClone(exampleParticipantEvents),
    };
    diUsers.push(newUser);
    savePrototypeState();
    switchActiveDI(newUser.id);
    byId('s-di-status').textContent =
      `✓ Usuario «${newName}» registrado y añadido a tu lista.`;
    byId('s-di-name').value = '';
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
          <button type="button" class="action" data-p-fmt="image" aria-pressed="${p.format === 'image'}">Imágenes</button>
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
  `;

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
