/* ================= PESTAÑA AJUSTAR EVENTO (CON NOTIFICACIÓN DE INCIDENCIAS) ================= */
function renderAdjustEvents() {
  clearModuleNotices();
  const activeEvents = activeDI.events.filter((e) => e.kind === 'pendientes');
  moduleContent.innerHTML = `
    <p class="module-description">Elige el evento que quieres ajustar.</p>
    <div class="active-events-grid">
      ${activeEvents
        .map((ev) => {
          const alert = eventAlerts.get(`${activeDI.id}:${ev.id}`);
          const hasPendingAlert = alert && !alert.resolved;
          return `
          <button type="button" class="action event-card-btn" data-adj-ev="${ev.id}">
            <div class="event-card-heading">
              <strong>${escapeHtml(ev.name)}</strong>
              ${hasPendingAlert ? `<span class="notif-badge" data-kind="error" title="Incidencia detectada">!</span>` : ''}
            </div>
            <span class="event-card-meta">${escapeHtml(ev.date)} · ${ev.steps.length} pasos</span>
            ${hasPendingAlert ? `<small class="event-alert-label">⚠ ${escapeHtml(alert.title)}</small>` : ''}
          </button>
        `;
        })
        .join('')}
    </div>
  `;
  moduleContent.querySelectorAll('[data-adj-ev]').forEach((btn) => {
    btn.onclick = () => {
      const event = activeDI.events.find((item) => item.id === btn.dataset.adjEv);
      landModulePage(() => renderAdjustDetail(event), '.adjust-event-head h3');
    };
  });
}

const adjustPending = new Map(); // id de evento -> cambios sin guardar por paso

function renderAdjustDetail(ev, selectedIndex) {
  const alertKey = `${activeDI.id}:${ev.id}`;
  const alert = eventAlerts.get(alertKey);
  const hasPendingAlert = alert && !alert.resolved;

  moduleContent.innerHTML = `
    <div class="adjust-event-head">
      <h3 tabindex="-1">${escapeHtml(ev.name)}</h3>
      <button type="button" class="action" id="adj-back">Volver</button>
    </div>

    ${adjustEventSections('data')}

    <div class="wizard-window adjust-event-window">
      <div class="wizard-page" id="adjust-event-page">
        <div class="scroll-box adjust-event-scroll">
          ${
            hasPendingAlert
              ? `
            <div class="notice" data-kind="error" id="adj-alert-box">
              <strong>⚠ Notificación: ${escapeHtml(alert.title)}</strong>
              <p>${escapeHtml(alert.detail)}</p>
              <div class="actions adjust-step-actions">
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

          <form id="f-adjust-event" novalidate class="adjust-event-form">
            <div>
              <label for="adj-step-select">Paso a modificar</label>
              <select id="adj-step-select">
                ${ev.steps.map((s, i) => `<option value="${i}" ${(selectedIndex ?? alert?.stepIndex ?? 0) === i ? 'selected' : ''}>Paso ${i + 1}: ${escapeHtml(s.title)}</option>`).join('')}
              </select>
            </div>
            <div class="adjust-event-fields" id="adj-step-fields">
              <div class="form-grid">
                <div>
                  <label for="adj-step-title">Título del paso</label>
                  <input id="adj-step-title" required>
                </div>
                <div>
                  <label for="adj-step-time">Nueva hora</label>
                  <input type="time" id="adj-step-time" data-live-check aria-describedby="adj-time-range">
                  <p class="field-range" id="adj-time-range"></p>
                </div>
              </div>
              <div>
                <label for="adj-step-where">Lugar / Punto de encuentro</label>
                <input id="adj-step-where" required>
              </div>
              <div>
                <label for="adj-step-who">Con quién</label>
                <input id="adj-step-who" required>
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
            </div>
          </form>
        </div>
        <footer class="actions actions-end module-save-actions">
          <button type="submit" form="f-adjust-event" class="action primary">Guardar ajuste y avisar</button>
        </footer>
      </div>
    </div>
  `;

  /* ---- Coherencia de horas entre pasos ----
     Cada paso se comprueba contra el paso anterior y el siguiente que tengan
     hora. Los cambios sin guardar de un paso se conservan al cambiar de paso. */
  // índice de paso -> valores sin guardar (se conservan al volver a pintar)
  if (!adjustPending.has(ev.id)) adjustPending.set(ev.id, new Map());
  const pendingEdits = adjustPending.get(ev.id);
  let currentIdx = +byId('adj-step-select').value;
  const defaultKeep = 'Sigues acompañado por Laura y tu grupo.';
  const savedValues = (idx) => {
    const st = ev.steps[idx];
    return {
      title: st.title,
      time: plannedTime(ev, idx),
      where: st.where,
      who: st.who,
      forecast: st.forecast || '',
      keep: st.unchangedNote || defaultKeep,
    };
  };
  const readValues = () => ({
    title: byId('adj-step-title').value.trim(),
    time: byId('adj-step-time').value,
    where: byId('adj-step-where').value.trim(),
    who: byId('adj-step-who').value.trim(),
    forecast: byId('adj-step-forecast').value,
    keep: byId('adj-keep-same').value.trim(),
  });
  const sameValues = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);
  const timeBounds = (idx) => {
    let prev = null;
    let next = null;
    for (let j = idx - 1; j >= 0 && !prev; j--)
      if (!isNaN(toMinutes(plannedTime(ev, j)))) prev = {n: j + 1, time: plannedTime(ev, j)};
    for (let j = idx + 1; j < ev.steps.length && !next; j++)
      if (!isNaN(toMinutes(plannedTime(ev, j)))) next = {n: j + 1, time: plannedTime(ev, j)};
    return {prev, next};
  };
  const timeError = (idx, value) => {
    const t = toMinutes(value);
    if (isNaN(t)) return '';
    const {prev, next} = timeBounds(idx);
    if (prev && t <= toMinutes(prev.time))
      return `Es antes que el paso ${prev.n} (${prev.time}). Elige una hora después de las ${prev.time}.`;
    if (next && t >= toMinutes(next.time))
      return `Es después que el paso ${next.n} (${next.time}). Elige una hora antes de las ${next.time} o cambia primero el paso ${next.n}.`;
    return '';
  };
  const renderTimeRange = (idx) => {
    const {prev, next} = timeBounds(idx);
    byId('adj-time-range').textContent =
      prev && next
        ? `Entre las ${prev.time} (paso ${prev.n}) y las ${next.time} (paso ${next.n}).`
        : prev
          ? `Después de las ${prev.time} (paso ${prev.n}).`
          : next
            ? `Antes de las ${next.time} (paso ${next.n}).`
            : 'Puede ser cualquier hora.';
  };
  const checkTime = () => {
    const input = byId('adj-step-time');
    clearFieldError(input);
    const msg = timeError(currentIdx, input.value);
    if (msg) setFieldError(input, msg);
    // El campo describe siempre el rango y, si lo hay, el error.
    input.setAttribute(
      'aria-describedby',
      msg ? input.id + '-error adj-time-range' : 'adj-time-range',
    );
    refreshErrorSummary(byId('f-adjust-event'));
    return !msg;
  };
  const renderStepOptions = () => {
    [...byId('adj-step-select').options].forEach((opt, i) => {
      const edit = pendingEdits.get(i);
      const mark = !edit ? '' : timeError(i, edit.time) ? ' · ⚠ hora con error, sin guardar' : ' · sin guardar';
      opt.textContent = `Paso ${i + 1}: ${ev.steps[i].title}${mark}`;
    });
  };
  const renderPendingNotice = () => {
    let box = byId('adj-pending');
    const others = [...pendingEdits.keys()].filter((i) => i !== currentIdx);
    if (!others.length) {
      box?.remove();
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.id = 'adj-pending';
      box.className = 'notice';
      box.dataset.kind = 'warning';
      box.setAttribute('role', 'status');
      byId('f-adjust-event').prepend(box);
    }
    box.innerHTML = others
      .map((i) => {
        const err = timeError(i, pendingEdits.get(i).time);
        return `<p><strong>Paso ${i + 1}:</strong> tiene cambios sin guardar${err ? ' y <strong>un error en la hora</strong>' : ''}.
          <button type="button" class="action" data-goto-step="${i}">Volver al paso ${i + 1}</button>
          <button type="button" class="action" data-discard-step="${i}">Descartar</button></p>`;
      })
      .join('');
    box.querySelectorAll('[data-goto-step]').forEach((b) => {
      b.onclick = () => {
        byId('adj-step-select').value = b.dataset.gotoStep;
        changeStep();
        byId('adj-step-time').focus();
      };
    });
    box.querySelectorAll('[data-discard-step]').forEach((b) => {
      b.onclick = () => {
        pendingEdits.delete(+b.dataset.discardStep);
        renderStepOptions();
        renderPendingNotice();
        moduleStatus.textContent = `Cambios del paso ${+b.dataset.discardStep + 1} descartados.`;
      };
    });
  };
  const fillFields = (v) => {
    byId('adj-step-title').value = v.title;
    byId('adj-step-time').value = v.time;
    byId('adj-step-where').value = v.where;
    byId('adj-step-who').value = v.who;
    byId('adj-step-forecast').value = v.forecast;
    byId('adj-keep-same').value = v.keep;
  };
  const changeStep = () => {
    // Guarda lo que se estaba editando en el paso que se deja.
    const leaving = readValues();
    if (sameValues(leaving, savedValues(currentIdx))) pendingEdits.delete(currentIdx);
    else pendingEdits.set(currentIdx, leaving);
    const nextIndex = Number(byId('adj-step-select').value);
    const changed = nextIndex !== currentIdx;
    currentIdx = nextIndex;
    const form = byId('f-adjust-event');
    clearFieldErrors(form);
    fillFields(pendingEdits.get(currentIdx) || savedValues(currentIdx));
    renderTimeRange(currentIdx);
    checkTime();
    renderStepOptions();
    renderPendingNotice();
    if (changed) landPaper(byId('adj-step-fields'), {shadow: false});
  };
  fillFields(pendingEdits.get(currentIdx) || savedValues(currentIdx));
  renderTimeRange(currentIdx);
  if (pendingEdits.has(currentIdx)) checkTime();
  renderStepOptions();
  renderPendingNotice();
  byId('adj-step-select').onchange = changeStep;
  byId('adj-step-time').addEventListener('input', checkTime);

  if (hasPendingAlert && byId('btn-apply-alert')) {
    byId('btn-apply-alert').onclick = () => {
      const idx = alert.stepIndex;
      const st = ev.steps[idx];
      adjustPending.get(ev.id)?.delete(idx);
      st.time = alert.suggestedTime;
      st.unchangedNote = alert.suggestedNote;
      alert.resolved = true;
      savePrototypeState();
      updateNotifications();
      renderStep();
      moduleStatus.textContent = `Ajuste aplicado. ${activeDI.name} verá el aviso del retraso del autobús en su pantalla.`;
      renderAdjustDetail(ev, idx);
      landPaper(byId('adjust-event-page'), {shadow: false});
    };
  }

  byId('f-adjust-event').onsubmit = (e) => {
    e.preventDefault();
    const idx = +byId('adj-step-select').value;
    const st = ev.steps[idx];
    const form = byId('f-adjust-event');
    clearFieldErrors(form);
    let errors = 0;
    const fail = (id, msg) => {
      setFieldError(byId(id), msg);
      errors++;
    };
    if (!byId('adj-step-title').value.trim()) fail('adj-step-title', 'Escribe qué se hace en este paso.');
    if (!byId('adj-step-where').value.trim()) fail('adj-step-where', 'Indica dónde es este paso.');
    if (!byId('adj-step-who').value.trim()) fail('adj-step-who', 'Indica quién acompaña a la persona.');
    if (!byId('adj-keep-same').value.trim())
      fail('adj-keep-same', `Escribe qué se mantiene igual. Ayuda a que ${activeDI.name} esté tranquilo.`);
    const newTime = byId('adj-step-time').value;
    const tErr = timeError(idx, newTime);
    if (tErr) fail('adj-step-time', tErr);
    if (errors) {
      showErrorSummary(form, errors);
      byId('adj-step-time').setAttribute('aria-describedby',
        byId('adj-step-time').getAttribute('aria-invalid') ? 'adj-step-time-error adj-time-range' : 'adj-time-range');
      return;
    }
    refreshErrorSummary(form);
    if (sameValues(readValues(), savedValues(idx))) {
      moduleStatus.textContent = `No has cambiado nada en este paso. No se envía ningún aviso a ${activeDI.name}.`;
      return;
    }
    st.title = byId('adj-step-title').value.trim();
    st.time = byId('adj-step-time').value;
    st.where = byId('adj-step-where').value.trim();
    st.who = byId('adj-step-who').value.trim();
    st.forecast = byId('adj-step-forecast').value;
    st.unchangedNote = byId('adj-keep-same').value.trim();
    rememberFirstForecast(ev, idx);
    pendingEdits.delete(idx);
    if (alert?.stepIndex === idx) alert.resolved = true;
    savePrototypeState();
    updateNotifications();
    renderStep();
    moduleStatus.textContent = `Evento actualizado y aviso publicado para ${activeDI.name}.`;
    renderAdjustDetail(ev, idx);
    landPaper(byId('adjust-event-page'), {shadow: false});
  };

  byId('adj-back').onclick = () => returnToAdjustEvents(ev);
  bindAdjustEventSections(ev, Number(byId('adj-step-select').value));
}

function adjustEventSections(current) {
  return `<nav class="actions adjust-event-sections" aria-label="Apartados del evento">
    <button class="action" type="button" id="adj-show-data" aria-pressed="${current === 'data'}">Datos del paso</button>
    <button class="action" type="button" id="adj-show-help" aria-pressed="${current === 'help'}">Temas y preguntas</button>
  </nav>`;
}

function returnToAdjustEvents(event) {
  landModulePage(renderAdjustEvents, `[data-adj-ev="${CSS.escape(event.id)}"]`);
}

function bindAdjustEventSections(event, index) {
  const tabs = [
    {id: 'adj-show-data', render: () => renderAdjustDetail(event, index)},
    {
      id: 'adj-show-help',
      render: () => {
        const step = byId('adj-step-select');
        renderHelpEditor(event, step ? Number(step.value) : index);
      },
    },
  ];
  tabs.forEach(({id, render}, position) => {
    byId(id).onclick = () => {
      if (byId(id).getAttribute('aria-pressed') === 'true') {
        cancelWizardSlide(moduleContent);
        return;
      }
      slideModulePane('#adjust-event-page', position ? 1 : -1, () => {
        moduleStatus.textContent = '';
        render();
        byId(id).focus({preventScroll: true});
      });
    };
  });
}
