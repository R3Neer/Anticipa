/* VISTA LIMPIA INDEPENDIENTE PARA AÑADIR USUARIO DI */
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

  // Estado inicial por defecto para los botones
  let selectedFormat = 'facil';
  let selectedSize = 'grande';

  standSection.innerHTML = `
    <div class="add-di-standalone">
      <div class="add-di-head">
        <h2>Crear cuenta nueva</h2>
        <button type="button" class="action" id="close-standalone-di">← Volver</button>
      </div>
      <p style="color:var(--sub);">Escribe un nombre y elige cómo prefiere ver la información.</p>
      
      <form id="f-standalone-di" method="post" style="display:grid;gap:1.1rem;">
        <div>
          <label for="s-di-name" style="display:block;margin-bottom:.35rem;font-weight:600;">Nombre</label>
          <input id="s-di-name" name="username" autocomplete="username" required placeholder="Ejemplo: Javier">
        </div>

        <div>
          <span id="s-fmt-label" style="display:block;margin-bottom:.35rem;font-weight:600;">¿Cómo prefiere las respuestas?</span>
          <div class="pill-toggle-group" role="group" aria-labelledby="s-fmt-label">
            <button type="button" class="action" data-s-fmt="facil" aria-pressed="true">Texto fácil</button>
            <button type="button" class="action" data-s-fmt="visual" aria-pressed="false">Pictogramas</button>
            <button type="button" class="action" data-s-fmt="audio" aria-pressed="false">Audio</button>
            <button type="button" class="action" data-s-fmt="image" aria-pressed="false">Imágenes</button>
          </div>
        </div>

        <div>
          <span id="s-size-label" style="display:block;margin-bottom:.35rem;font-weight:600;">Tamaño de la letra</span>
          <div class="pill-toggle-group" role="group" aria-labelledby="s-size-label">
            <button type="button" class="action" data-s-size="normal" aria-pressed="false">Normal</button>
            <button type="button" class="action" data-s-size="grande" aria-pressed="true">Grande</button>
            <button type="button" class="action" data-s-size="muy-grande" aria-pressed="false">Muy grande</button>
          </div>
        </div>

        <div class="actions" style="margin-top:.5rem;">
          <button type="submit" class="action primary">Guardar cuenta</button>
        </div>
      </form>
      <p role="status" id="s-di-status" style="font-weight:700;color:var(--accent);"></p>
    </div>
  `;

  // Lógica de selección para botones de formato
  standSection.querySelectorAll('[data-s-fmt]').forEach((btn) => {
    btn.onclick = () => {
      selectedFormat = btn.dataset.sFmt;
      standSection.querySelectorAll('[data-s-fmt]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
    };
  });

  // Lógica de selección para botones de tamaño
  standSection.querySelectorAll('[data-s-size]').forEach((btn) => {
    btn.onclick = () => {
      selectedSize = btn.dataset.sSize;
      standSection.querySelectorAll('[data-s-size]').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
    };
  });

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
      status.textContent = 'Ese nombre ya existe. Escribe otro.';
      return;
    }

    const newUser = {
      id: 'di-' + crypto.randomUUID(),
      name: newName,
      tutorName: currentSession?.tutorName || 'Laura',
      profile: {
        format: selectedFormat,
        textSize: selectedSize,
        detail: 'simple',
        visual: 'si',
      },
      events: structuredClone(exampleParticipantEvents),
    };

    diUsers.push(newUser);
    savePrototypeState();
    switchActiveDI(newUser.id);
    status.textContent = `✓ Cuenta de ${newName} guardada.`;
    byId('s-di-name').value = '';
  };
}

/* SECCIÓN INDEPENDIENTE Y ÚLTIMA DEL MENÚ: AJUSTAR PERFIL */
function renderProfileSettings() {
  const p = activeDI.profile;

  moduleContent.innerHTML = `
    <div class="settings-list">
      <div class="setting-row">
        <span class="setting-label" id="profile-format-label">¿Cómo prefiere las respuestas?</span>
        <div class="pill-toggle-group" role="group" aria-labelledby="profile-format-label">
          <button type="button" class="action" data-p-fmt="facil" aria-pressed="${p.format === 'facil'}">Texto fácil</button>
          <button type="button" class="action" data-p-fmt="visual" aria-pressed="${p.format === 'visual'}">Pictogramas</button>
          <button type="button" class="action" data-p-fmt="audio" aria-pressed="${p.format === 'audio'}">Audio</button>
          <button type="button" class="action" data-p-fmt="image" aria-pressed="${p.format === 'image'}">Imágenes</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label" id="profile-size-label">Tamaño de la letra</span>
        <div class="pill-toggle-group" role="group" aria-labelledby="profile-size-label">
          <button type="button" class="action" data-p-size="normal" aria-pressed="${p.textSize === 'normal'}">Normal</button>
          <button type="button" class="action" data-p-size="grande" aria-pressed="${p.textSize === 'grande'}">Grande</button>
          <button type="button" class="action" data-p-size="muy-grande" aria-pressed="${p.textSize === 'muy-grande'}">Muy grande</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label" id="profile-detail-label">Cantidad de información</span>
        <div class="pill-toggle-group" role="group" aria-labelledby="profile-detail-label">
          <button type="button" class="action" data-p-detail="simple" aria-pressed="${p.detail === 'simple'}">Corta y directa</button>
          <button type="button" class="action" data-p-detail="amplio" aria-pressed="${p.detail === 'amplio'}">Más explicada</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label" id="profile-vis-label">Dibujos en los pasos</span>
        <div class="pill-toggle-group" role="group" aria-labelledby="profile-vis-label">
          <button type="button" class="action" data-p-vis="si" aria-pressed="${p.visual === 'si'}">Con dibujos</button>
          <button type="button" class="action" data-p-vis="no" aria-pressed="${p.visual === 'no'}">Solo texto</button>
        </div>
      </div>
    </div>
  `;

  moduleContent.querySelectorAll('[data-p-fmt]').forEach((btn) => {
    btn.onclick = () => {
      activeDI.profile.format = btn.dataset.pFmt;
      savePrototypeState();
      renderProfileSettings();
      moduleStatus.textContent = 'Formato guardado.';
    };
  });

  moduleContent.querySelectorAll('[data-p-size]').forEach((btn) => {
    btn.onclick = () => {
      activeDI.profile.textSize = btn.dataset.pSize;
      savePrototypeState();
      applyParticipantTextSize();
      renderProfileSettings();
      moduleStatus.textContent = 'Tamaño de letra guardado.';
    };
  });

  moduleContent.querySelectorAll('[data-p-detail]').forEach((btn) => {
    btn.onclick = () => {
      activeDI.profile.detail = btn.dataset.pDetail;
      savePrototypeState();
      renderProfileSettings();
      moduleStatus.textContent = 'Cantidad de información guardada.';
    };
  });

  moduleContent.querySelectorAll('[data-p-vis]').forEach((btn) => {
    btn.onclick = () => {
      activeDI.profile.visual = btn.dataset.pVis;
      savePrototypeState();
      renderStep();
      renderProfileSettings();
      moduleStatus.textContent = 'Opción de dibujos guardada.';
    };
  });
}