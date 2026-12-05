/* RESPUESTAS */
function renderAnswersEvents() {
  const activeEvents = activeDI.events.filter((e) => e.kind === 'pendientes');
  moduleContent.innerHTML = `
    <h3>Eventos próximos de ${escapeHtml(activeDI.name)}</h3>
    <p>Elige un evento para revisar o editar sus preguntas y respuestas.</p>
    <div class="active-events-grid">
      ${activeEvents
        .map((ev) => {
          const unreviewed = [...records.values()].filter(
            (r) => r.diId === activeDI.id && r.eventId === ev.id && !r.reviewed,
          ).length;
          return `
          <button type="button" class="event-card-btn" data-ans-ev="${ev.id}">
            <div style="width:100%;display:flex;justify-content:space-between;align-items:start;gap:.5rem;">
              <strong>${escapeHtml(ev.name)}</strong>
              ${unreviewed ? `<span class="notif-badge" title="Consultas pendientes de revisión">${unreviewed}</span>` : ''}
            </div>
            <span>${escapeHtml(ev.date)} · ${ev.steps.length} pasos</span>
          </button>
        `;
        })
        .join('')}
    </div>
  `;
  moduleContent.querySelectorAll('[data-ans-ev]').forEach((btn) => {
    btn.onclick = () =>
      renderAnswersDetail(
        activeDI.events.find((e) => e.id === btn.dataset.ansEv),
      );
  });
}

function renderAnswersDetail(ev) {
  const evRecords = [...records.entries()].filter(
    ([, r]) => r.diId === activeDI.id && r.eventId === ev.id,
  );
  moduleContent.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.85rem;">
      <h3>${escapeHtml(ev.name)}</h3>
      <button type="button" class="action" id="ans-back">Volver</button>
    </div>
    <div class="scroll-box" id="ans-list">
      ${
        evRecords.length
          ? evRecords
              .map(
                ([key, r], idx) => `
        <article class="record">
          <p><strong>Pregunta:</strong> ${escapeHtml(r.title)} <small>(Paso ${r.step})</small> ${!r.reviewed ? `<span class="notif-badge" style="margin-left:.4rem;">Por revisar</span>` : ''}</p>
          <div class="answer-edit-box">
            <label for="ans-ta-${idx}" style="margin-top:0;">Respuesta:</label>
            <textarea id="ans-ta-${idx}" data-ans-key="${escapeHtml(key)}" rows="2">${escapeHtml(r.answer)}</textarea>
          </div>
        </article>
      `,
              )
              .join('')
          : '<p>Aún no se han hecho consultas en este evento.</p>'
      }
    </div>
    ${evRecords.length ? `<div class="actions" style="margin-top:.85rem;"><button type="button" class="action primary" id="ans-save-all">Guardar cambios</button></div>` : ''}
  `;
  byId('ans-back').onclick = renderAnswersEvents;
  const saveBtn = byId('ans-save-all');
  if (saveBtn) {
    saveBtn.onclick = () => {
      moduleContent.querySelectorAll('[data-ans-key]').forEach((ta) => {
        const key = ta.dataset.ansKey;
        const val = ta.value.trim();
        const record = records.get(key);
        if (!val || !record) return;
        if (val !== record.answer) {
          corrections.set(key, {
            answer: val,
            source: 'Editada por el mediador',
          });
          record.answer = val;
        }
        record.reviewed = true;
      });
      savePrototypeState();
      updateNotifications();
      moduleStatus.textContent = 'Cambios guardados y marcados como revisados.';
      renderAnswersDetail(ev);
    };
  }
}
