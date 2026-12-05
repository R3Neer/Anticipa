/* ================= PESTAÑA AJUSTAR EVENTO (CON NOTIFICACIÓN DE INCIDENCIAS) ================= */
function renderAdjustEvents() {
  const activeEvents = activeDI.events.filter((e) => e.kind === 'pendientes');
  moduleContent.innerHTML = `
    <p style="color:var(--sub);">Selecciona un evento activo para modificar sus pasos o resolver incidencias detectadas en tiempo real.</p>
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

function renderAdjustDetail(ev) {
  const alertKey = `${activeDI.id}:${ev.id}`;
  const alert = eventAlerts.get(alertKey);
  const hasPendingAlert = alert && !alert.resolved;

  moduleContent.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem;">
      <h3>Ajustar: ${escapeHtml(ev.name)}</h3>
      <button type="button" class="action" id="adj-back">Volver</button>
    </div>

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
            ${ev.steps.map((s, i) => `<option value="${i}" ${alert && alert.stepIndex === i ? 'selected' : ''}>Paso ${i + 1}: ${escapeHtml(s.title)}</option>`).join('')}
          </select>
        </div>
        <div class="form-grid">
          <div>
            <label for="adj-step-title">Título del paso</label>
            <input id="adj-step-title" required>
          </div>
          <div>
            <label for="adj-step-time">Nueva hora</label>
            <input type="time" id="adj-step-time" required>
          </div>
        </div>
        <div>
          <label for="adj-step-where">Lugar / Punto de encuentro</label>
          <input id="adj-step-where" required>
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
    const currentT =
      ev.id === 'prado' && idx === ev.steps.length - 1 && publishedReturnTime
        ? publishedReturnTime
        : st.when.match(/\d{2}:\d{2}/)?.[0] || '12:00';
    byId('adj-step-time').value =
      hasPendingAlert && alert.stepIndex === idx
        ? alert.suggestedTime
        : currentT;
    byId('adj-step-where').value = st.where;
  };
  syncStepFields();
  byId('adj-step-select').onchange = syncStepFields;

  if (hasPendingAlert && byId('btn-apply-alert')) {
    byId('btn-apply-alert').onclick = () => {
      const idx = alert.stepIndex;
      const st = ev.steps[idx];
      const oldTime = st.when.match(/\d{2}:\d{2}/)?.[0] || '14:00';
      st.when = `${ev.date} a las ${alert.suggestedTime}.`;
      if (ev.id === 'prado' && idx === ev.steps.length - 1)
        publishedReturnTime = alert.suggestedTime;
      alert.resolved = true;
      changes.set(alertKey, {
        before: `${st.title} a las ${oldTime}`,
        after: `${st.title} a las ${alert.suggestedTime}`,
        same: alert.suggestedNote,
        read: false,
      });
      updateNotifications();
      renderStep();
      moduleStatus.textContent = `Ajuste aplicado. ${activeDI.name} verá el aviso del retraso del autobús en su pantalla.`;
      renderAdjustDetail(ev);
    };
  }

  byId('f-adjust-event').onsubmit = (e) => {
    e.preventDefault();
    const idx = +byId('adj-step-select').value;
    const st = ev.steps[idx];
    const oldTime = st.when.match(/\d{2}:\d{2}/)?.[0] || 'hora anterior';
    const newTitle = byId('adj-step-title').value.trim();
    const newTime = byId('adj-step-time').value;
    const newWhere = byId('adj-step-where').value.trim();

    st.title = newTitle;
    st.when = `${ev.date} a las ${newTime}.`;
    st.where = newWhere;
    if (ev.id === 'prado' && idx === ev.steps.length - 1)
      publishedReturnTime = newTime;

    if (alert && alert.stepIndex === idx) alert.resolved = true;
    changes.set(alertKey, {
      before: `${oldTime}`,
      after: `${newTitle} a las ${newTime} (${newWhere})`,
      same: byId('adj-keep-same').value.trim(),
      read: false,
    });
    updateNotifications();
    renderStep();
    moduleStatus.textContent = `Evento actualizado y aviso publicado para ${activeDI.name}.`;
    renderAdjustDetail(ev);
  };

  byId('adj-back').onclick = renderAdjustEvents;
}
