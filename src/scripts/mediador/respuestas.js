/* RESPUESTAS */
function renderAnswersEvents() {
  clearModuleNotices();
  const queriedEvents = new Set(
    [...records.values()].filter((record) => record.diId === activeDI.id)
      .map((record) => record.eventId),
  );
  const events = activeDI.events.filter((event) =>
    event.kind === 'pendientes' || queriedEvents.has(event.id),
  );
  moduleContent.innerHTML = `
    <p>Elige un evento para revisar sus respuestas.</p>
    <div class="active-events-grid">
      ${events
        .map((ev) => {
          const unreviewed = [...records.values()].filter(
            (r) => r.diId === activeDI.id && r.eventId === ev.id && !r.reviewed,
          ).length;
          return `
          <button type="button" class="action event-card-btn" data-ans-ev="${ev.id}">
            <div class="event-card-heading">
              <strong>${escapeHtml(ev.name)}</strong>
              ${unreviewed ? `<span class="notif-badge" data-kind="warning" title="Consultas pendientes de revisión">${unreviewed}</span>` : ''}
            </div>
            <span class="event-card-meta">${escapeHtml(ev.date)} · ${ev.steps.length} pasos</span>
          </button>
        `;
        })
        .join('')}
    </div>
  `;
  moduleContent.querySelectorAll('[data-ans-ev]').forEach((btn) => {
    btn.onclick = () => {
      const event = activeDI.events.find((item) => item.id === btn.dataset.ansEv);
      landModulePage(() => renderAnswersDetail(event), '.answer-panel-heading h3');
    };
  });
}

function renderAnswersDetail(ev) {
  const evRecords = [...records.entries()].filter(
    ([, r]) => r.diId === activeDI.id && r.eventId === ev.id,
  );
  moduleContent.innerHTML = `
    <div class="answer-panel-heading">
      <h3 tabindex="-1">${escapeHtml(ev.name)}</h3>
      <button type="button" class="action" id="ans-back">Volver</button>
    </div>
    <div class="scroll-box" id="ans-list">
      ${
        evRecords.length
          ? evRecords
              .map(
                ([key, r], idx) => `
        <article class="record">
          <p><strong>Pregunta:</strong> ${escapeHtml(r.title)} <small>(Paso ${r.step})</small> ${!r.reviewed ? `<span class="notif-badge answer-review-badge" data-kind="warning">Por revisar</span>` : ''}</p>
          ${r.flagged ? `<p class="answer-flag" data-kind="flag">⚑ ${escapeHtml(activeDI.name)} avisa de que esta respuesta puede estar mal.</p>` : ''}
          ${r.unknown && !corrections.has(key) ? `<p class="answer-flag" data-kind="unknown">? El sistema no encontró la respuesta en el material. Escríbela tú.</p>` : ''}
          <div class="answer-edit-box">
            <label for="ans-ta-${idx}" class="answer-label">Respuesta:</label>
            <textarea id="ans-ta-${idx}" data-ans-key="${escapeHtml(key)}" rows="2">${escapeHtml(r.answer)}</textarea>
          </div>
        </article>
      `,
              )
              .join('')
          : '<p>Aún no se han hecho consultas en este evento.</p>'
      }
    </div>
    ${evRecords.length ? `
      <footer class="actions actions-end module-save-actions">
        <button type="button" class="action primary" id="ans-save-all">Guardar cambios</button>
      </footer>
    ` : ''}
  `;
  byId('ans-back').onclick = () =>
    landModulePage(renderAnswersEvents, `[data-ans-ev="${CSS.escape(ev.id)}"]`);
  // Aviso de Lectura Fácil mientras se escribe (no impide guardar).
  moduleContent.querySelectorAll('[data-ans-key]').forEach((ta) => {
    const hint = document.createElement('p');
    hint.className = 'field-hint';
    hint.setAttribute('aria-live', 'polite');
    ta.after(hint);
    const update = () => (hint.textContent = longSentenceHint(ta.value));
    ta.addEventListener('input', update);
    update();
  });
  const saveBtn = byId('ans-save-all');
  if (saveBtn) {
    saveBtn.onclick = () => {
      const list = byId('ans-list');
      clearFieldErrors(list);
      const empty = [...moduleContent.querySelectorAll('[data-ans-key]')].filter(
        (ta) => !ta.value.trim(),
      );
      empty.forEach((ta) =>
        setFieldError(ta, `Escribe una respuesta. Si no la sabes, di a ${activeDI.name} a quién puede preguntar.`),
      );
      if (empty.length) {
        showErrorSummary(list, empty.length);
        return;
      }
      moduleContent.querySelectorAll('[data-ans-key]').forEach((ta) => {
        const key = ta.dataset.ansKey;
        const val = ta.value.trim();
        const record = records.get(key);
        if (!val || !record) return;
        if (val !== record.answer) {
          record.seenAnswer = seenQuestionAnswer(ev, key, record);
          corrections.set(key, {
            answer: val,
            source: 'Editada por el mediador',
          });
          record.answer = val;
        }
        record.reviewed = true;
        record.flagged = false;
      });
      savePrototypeState();
      updateNotifications();
      refreshErrorSummary(list);
      moduleStatus.textContent = 'Cambios guardados y marcados como revisados.';
      renderAnswersDetail(ev);
      landPaper(byId('ans-list'), {shadow: false});
      byId('ans-save-all')?.focus({preventScroll: true});
    };
  }
}
