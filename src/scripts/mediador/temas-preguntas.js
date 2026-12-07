function helpTextKey(text) {
  return normalizeSearchText(text) || text.normalize('NFC').toLowerCase();
}

function renderHelpEditor(event, initialIndex = 0) {
  clearModuleNotices();
  const stepOptions = event.steps
    .map(
      (step, index) =>
        `<option value="${index}">Paso ${index + 1}: ${escapeHtml(step.title)}</option>`,
    )
    .join('');

  moduleContent.innerHTML = `
    <header class="adjust-event-head">
      <h3>Temas y preguntas · ${escapeHtml(event.name)}</h3>
      <button type="button" class="action" id="help-editor-back">Volver a los eventos</button>
    </header>
    ${adjustEventSections('help')}

    <div class="wizard-window adjust-event-window">
      <div class="wizard-page" id="adjust-event-page">
        <div class="help-editor">
          <div class="help-editor-forms">
            <div>
              <label for="help-editor-scope">Dónde aparece</label>
              <select id="help-editor-scope">
                <option value="all">Todo el evento</option>
                ${stepOptions}
              </select>
            </div>

            <form class="help-editor-card" id="help-editor-topic-form">
              <h4>Añadir tema</h4>
              <label for="help-editor-topic-name">Nombre del tema</label>
              <input id="help-editor-topic-name" required placeholder="Ejemplo: Antes de salir">
              <div class="actions actions-end">
                <button type="submit" class="action" disabled>Añadir tema</button>
              </div>
            </form>

            <form class="help-editor-card" id="help-editor-question-form">
              <h4 id="help-editor-question-heading" tabindex="-1">Añadir pregunta</h4>
              <label for="help-editor-topic">Tema</label>
              <select id="help-editor-topic" required></select>
              <label for="help-editor-question">Pregunta</label>
              <input id="help-editor-question" required>
              <label for="help-editor-answer">Respuesta</label>
              <textarea id="help-editor-answer" rows="3" required></textarea>
              <label for="help-editor-source">Fuente (opcional)</label>
              <input id="help-editor-source">
              <div class="actions actions-end">
                <button type="button" class="action" id="help-editor-cancel" hidden>Cancelar edición</button>
                <button type="submit" class="action primary" id="help-editor-publish" disabled>Publicar pregunta</button>
              </div>
            </form>
          </div>

          <section class="help-editor-card help-editor-preview" aria-labelledby="help-editor-preview-heading">
            <h4 id="help-editor-preview-heading">Vista de la persona</h4>
            <div id="help-editor-preview-control">
              <label for="help-editor-preview-step">Ver ayuda de</label>
              <select id="help-editor-preview-step">${stepOptions}</select>
            </div>
            <div id="help-editor-preview"></div>
          </section>
        </div>
      </div>
    </div>
  `;

  const scope = byId('help-editor-scope');
  const previewStep = byId('help-editor-preview-step');
  const topicForm = byId('help-editor-topic-form');
  const topicName = byId('help-editor-topic-name');
  const questionForm = byId('help-editor-question-form');
  const themeSelect = byId('help-editor-topic');
  const title = byId('help-editor-question');
  const answer = byId('help-editor-answer');
  const source = byId('help-editor-source');
  const publish = byId('help-editor-publish');
  const cancel = byId('help-editor-cancel');
  const preview = byId('help-editor-preview');
  let editing = null;
  const answerHint = document.createElement('p');
  answerHint.className = 'field-hint';
  answerHint.setAttribute('aria-live', 'polite');
  answer.after(answerHint);
  answer.addEventListener('input', () => {
    answerHint.textContent = longSentenceHint(answer.value);
  });

  previewStep.value = String(initialIndex);
  const scopeStepId = () =>
    scope.value === 'all'
      ? null
      : stepKey(event.steps[Number(scope.value)], Number(scope.value));
  const previewIndex = () =>
    Number(scope.value === 'all' ? previewStep.value : scope.value);

  function updateButtons() {
    topicForm.querySelector('button').disabled = !topicName.value.trim();
    publish.disabled =
      !themeSelect.value || !title.value.trim() || !answer.value.trim();
  }

  function renderEditor({animate = true} = {}) {
    const currentTheme = themeSelect.value;
    const themes = availableHelpThemes(event, scopeStepId(), previewIndex());
    themeSelect.replaceChildren(
      ...themes.map((theme) => new Option(theme.title, theme.id)),
    );
    if (themes.some((theme) => theme.id === currentTheme))
      themeSelect.value = currentTheme;
    byId('help-editor-preview-control').hidden = scope.value !== 'all';
    byId('help-editor-question-heading').textContent = editing
      ? 'Editar pregunta'
      : 'Añadir pregunta';
    publish.textContent = editing ? 'Guardar pregunta' : 'Publicar pregunta';
    cancel.hidden = !editing;
    updateButtons();

    preview.innerHTML = buildHelpThemes(event, previewIndex())
      .map(
        (theme) => `
      <section class="help-preview-topic">
        <h5>${escapeHtml(theme.title)}</h5>
        ${theme.questions
          .map(
            (question) => `
          <details class="paper-disclosure help-preview-question">
            <summary>${escapeHtml(question.title)}</summary>
            <p>${escapeHtml(question.answer)}</p>
            <small>${escapeHtml(question.source)}</small>
            ${
              question.stepId !== undefined
                ? `
              <button type="button" class="action" data-edit-help-question="${escapeHtml(question.id)}">Editar pregunta</button>
            `
                : ''
            }
          </details>
        `,
          )
          .join('')}
      </section>
    `,
      )
      .join('');
    if (animate) landPaper(preview, {shadow: false});
  }

  function resetQuestion() {
    editing = null;
    title.value = '';
    answer.value = '';
    source.value = '';
    answerHint.textContent = '';
    title.setCustomValidity('');
  }

  function editQuestion(id) {
    const question = event.helpQuestions?.find((item) => item.id === id);
    if (!question) return;
    editing = question;
    scope.value =
      question.stepId === null
        ? 'all'
        : String(
            event.steps.findIndex(
              (step, index) => stepKey(step, index) === question.stepId,
            ),
          );
    title.value = question.title;
    answer.value = question.answer;
    source.value = question.source || '';
    renderEditor();
    themeSelect.value = question.themeId;
    updateButtons();
    title.focus();
  }

  byId('help-editor-back').onclick = () => returnToAdjustEvents(event);
  bindAdjustEventSections(event, initialIndex);
  scope.onchange = () => {
    resetQuestion();
    topicName.setCustomValidity('');
    renderEditor();
  };
  previewStep.onchange = () => renderEditor();
  topicName.oninput = () => {
    topicName.setCustomValidity('');
    updateButtons();
  };
  questionForm.oninput = () => {
    title.setCustomValidity('');
    updateButtons();
  };
  cancel.onclick = () => {
    resetQuestion();
    renderEditor();
    title.focus();
  };
  preview.onclick = (event) => {
    const button = event.target.closest('[data-edit-help-question]');
    if (button) editQuestion(button.dataset.editHelpQuestion);
  };

  topicForm.onsubmit = (submit) => {
    submit.preventDefault();
    const name = topicName.value.trim();
    if (!name) return;
    const stepId = scopeStepId();
    const themes = availableHelpThemes(event, stepId, previewIndex());
    if (stepId === null)
      themes.push(
        ...(event.helpTopics || []).filter((theme) => theme.stepId !== null),
      );
    const repeated = themes.some(
      (theme) => helpTextKey(theme.title) === helpTextKey(name),
    );
    if (repeated) {
      topicName.setCustomValidity(
        'Ya existe un tema con este nombre en ese alcance.',
      );
      topicName.reportValidity();
      return;
    }
    const theme = {
      id: 'theme-' + crypto.randomUUID(),
      title: name,
      term: name,
      stepId,
    };
    (event.helpTopics ??= []).push(theme);
    savePrototypeState();
    topicName.value = '';
    renderEditor();
    themeSelect.value = theme.id;
    moduleStatus.textContent =
      'Tema guardado. Aparecerá en Ayuda al publicar una pregunta en él.';
    updateButtons();
    title.focus();
  };

  questionForm.onsubmit = (submit) => {
    submit.preventDefault();
    if (publish.disabled) return;
    const stepId = scopeStepId();
    const questionTitle = title.value.trim();
    const themeId = themeSelect.value;
    const conflict = (event.helpQuestions || []).some(
      (question) =>
        question.stepId === stepId &&
        question.themeId === themeId &&
        question.id !== editing?.id &&
        helpTextKey(question.title) === helpTextKey(questionTitle),
    );
    if (conflict) {
      title.setCustomValidity(
        'Ya existe una pregunta con ese texto en este tema.',
      );
      title.reportValidity();
      return;
    }
    const fields = {
      themeId,
      stepId,
      title: questionTitle,
      answer: answer.value.trim(),
      source: source.value.trim() || 'Publicada por el mediador.',
    };
    if (editing) {
      const previousThemeId = editing.themeId;
      const current = event.helpQuestions.find((question) => question.id === editing.id);
      if (!current) return;
      if (current.answer !== fields.answer) current.unreadEdit = true;
      Object.assign(current, fields);
      updatePublishedQuestionRecords(event, current, previousThemeId);
    } else {
      (event.helpQuestions ??= []).push({
        id: 'question-' + crypto.randomUUID(),
        ...fields,
      });
    }
    savePrototypeState();
    resetQuestion();
    renderEditor();
    updateNotifications();
    moduleStatus.textContent = 'Pregunta publicada en Ayuda.';
    byId('help-editor-question-heading').focus();
  };
  renderEditor({animate: false});
}

function updatePublishedQuestionRecords(event, question, previousThemeId) {
  for (const [key, record] of records) {
    if (
      record.diId !== activeDI.id ||
      record.eventId !== event.id ||
      record.id !== question.id ||
      corrections.has(key)
    )
      continue;
    record.title = question.title;
    record.answer = question.answer;
    record.source = question.source;
    record.themeIds = [
      ...new Set([
        question.themeId,
        ...(record.themeIds || []).filter((id) => id !== previousThemeId),
      ]),
    ];
    record.reviewed = true;
  }
}
