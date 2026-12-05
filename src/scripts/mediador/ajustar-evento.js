/* ================= PESTAÑA AJUSTAR EVENTO (CON NOTIFICACIÓN DE INCIDENCIAS) ================= */
function renderAdjustEvents() {
  const activeEvents = activeDI.events.filter((e) => e.kind === 'pendientes');
  moduleContent.innerHTML = `
    <p style="color:var(--sub);">Selecciona un evento activo para modificar sus pasos o resolver las incidencias del plan.</p>
    <div class="active-events-grid">
      ${activeEvents
        .map((ev) => {
          const alert = eventAlerts.get(`${activeDI.id}:${ev.id}`);
          const hasPendingAlert = alert && !alert.resolved;
          return `
          <button type="button" class="event-card-btn" data-adj-ev="${ev.id}" style="${hasPendingAlert ? 'border-color:#d9383a;background:#fff8f8;' : ''}">
            <div style="width:100%;display:flex;justify-content:space-between;align-items:start;gap:.5rem;">
              <strong>${escapeHtml(ev.name)}</strong>
              ${hasPendingAlert ? `<span class="notif-badge" title="Incidencia detectada">!</span>` : ''}
            </div>
            <span>${escapeHtml(ev.date)} · ${ev.steps.length} pasos</span>
            ${hasPendingAlert ? `<small style="color:#b82e2e;font-weight:750;margin-top:.35rem;">⚠ ${escapeHtml(alert.title)}</small>` : ''}
          </button>
        `;
        })
        .join('')}
    </div>
  `;
  moduleContent.querySelectorAll('[data-adj-ev]').forEach((btn) => {
    btn.onclick = () =>
      renderAdjustDetail(
        activeDI.events.find((e) => e.id === btn.dataset.adjEv),
      );
  });
}

function renderAdjustDetail(ev, selectedIndex) {
  const alertKey = `${activeDI.id}:${ev.id}`;
  const alert = eventAlerts.get(alertKey);
  const hasPendingAlert = alert && !alert.resolved;

  moduleContent.innerHTML = `
    <div class="adjust-event-head">
      <h3>Ajustar: ${escapeHtml(ev.name)}</h3>
      <button type="button" class="action" id="adj-back">Volver</button>
    </div>

    ${adjustEventSections('data')}

    <div class="scroll-box" style="max-height: 25.5rem;">
      ${
        hasPendingAlert
          ? `
        <div class="notice" id="adj-alert-box">
          <strong>⚠ Notificación: ${escapeHtml(alert.title)}</strong>
          <p>${escapeHtml(alert.detail)}</p>
          <div class="actions" style="margin-top:.55rem;">
            <button type="button" class="action primary" id="btn-apply-alert">Aplicar ajuste sugerido (${escapeHtml(alert.suggestedTime)})</button>
          </div>
        </div>
      `
          : alert
            ? `
        <div class="notice" data-state="resuelto">
          <strong>✓ Incidencia resuelta y comunicada a ${escapeHtml(activeDI.name)}</strong>
          <p>${escapeHtml(alert.title)} actualizada.</p>
        </div>
      `
            : ''
      }

      <form id="f-adjust-event" style="display:grid;gap:.75rem;">
        <div>
          <label for="adj-step-select">Paso a modificar</label>
          <select id="adj-step-select">
            ${ev.steps.map((s, i) => `<option value="${i}" ${(selectedIndex ?? alert?.stepIndex ?? 0) === i ? 'selected' : ''}>Paso ${i + 1}: ${escapeHtml(s.title)}</option>`).join('')}
          </select>
        </div>
        <div class="form-grid">
          <div>
            <label for="adj-step-title">Título del paso</label>
            <input id="adj-step-title" required>
          </div>
          <div>
            <label for="adj-step-time">Nueva hora</label>
            <input type="time" id="adj-step-time">
          </div>
        </div>
        <div>
          <label for="adj-step-where">Lugar / Punto de encuentro</label>
          <input id="adj-step-where" required>
        </div>
        <div>
          <label for="adj-step-forecast">Previsión de ejemplo</label>
          <select id="adj-step-forecast">
            <option value="">Sin previsión</option>
            ${Object.entries(forecastOptions)
              .map(
                ([value, label]) =>
                  `<option value="${value}">${label}</option>`,
              )
              .join('')}
          </select>
        </div>
        <div>
          <label for="adj-keep-same">Mensaje de tranquilidad para ${escapeHtml(activeDI.name)} (qué se mantiene igual)</label>
          <input id="adj-keep-same" required value="Sigues acompañado por Laura y tu grupo.">
        </div>
        <div class="actions">
          <button type="submit" class="action primary">Guardar ajuste y avisar a ${escapeHtml(activeDI.name)}</button>
        </div>
      </form>
    </div>
  `;

  const syncStepFields = () => {
    const idx = +byId('adj-step-select').value;
    const st = ev.steps[idx];
    if (!st) return;
    byId('adj-step-title').value = st.title;
    byId('adj-step-time').value = plannedTime(ev, idx);
    byId('adj-step-where').value = st.where;
    byId('adj-step-forecast').value = st.forecast || '';
    byId('adj-keep-same').value =
      st.unchangedNote || 'Sigues acompañado por Laura y tu grupo.';
  };
  syncStepFields();
  byId('adj-step-select').onchange = syncStepFields;

  if (hasPendingAlert && byId('btn-apply-alert')) {
    byId('btn-apply-alert').onclick = () => {
      const idx = alert.stepIndex;
      const st = ev.steps[idx];
      st.time = alert.suggestedTime;
      st.unchangedNote = alert.suggestedNote;
      alert.resolved = true;
      savePrototypeState();
      updateNotifications();
      renderStep();
      moduleStatus.textContent = `Ajuste aplicado. ${activeDI.name} verá el aviso del retraso del autobús en su pantalla.`;
      renderAdjustDetail(ev, idx);
    };
  }

  byId('f-adjust-event').onsubmit = (e) => {
    e.preventDefault();
    const idx = +byId('adj-step-select').value;
    const st = ev.steps[idx];
    st.title = byId('adj-step-title').value.trim();
    st.time = byId('adj-step-time').value;
    st.where = byId('adj-step-where').value.trim();
    st.forecast = byId('adj-step-forecast').value;
    st.unchangedNote = byId('adj-keep-same').value.trim();
    rememberFirstForecast(ev, idx);
    if (alert?.stepIndex === idx) alert.resolved = true;
    savePrototypeState();
    updateNotifications();
    renderStep();
    moduleStatus.textContent = `Evento actualizado y aviso publicado para ${activeDI.name}.`;
    renderAdjustDetail(ev, idx);
  };

  byId('adj-back').onclick = renderAdjustEvents;
  bindAdjustEventSections(ev, Number(byId('adj-step-select').value));
}

function adjustEventSections(current) {
  return `<nav class="actions adjust-event-sections" aria-label="Apartados del evento">
    <button class="action" type="button" id="adj-show-data" aria-pressed="${current === 'data'}">Datos del paso</button>
    <button class="action" type="button" id="adj-show-help" aria-pressed="${current === 'help'}">Temas y preguntas</button>
  </nav>`;
}

function bindAdjustEventSections(event, index) {
  byId('adj-show-data').onclick = () => {
    moduleStatus.textContent = '';
    renderAdjustDetail(event, index);
    byId('adj-show-data').focus();
  };
  byId('adj-show-help').onclick = () => {
    const step = byId('adj-step-select');
    moduleStatus.textContent = '';
    renderHelpEditor(event, step ? Number(step.value) : index);
    byId('adj-show-help').focus();
  };
}
