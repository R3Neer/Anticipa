/* ================= PANTALLA DE AYUDA: TEMAS + PREGUNTAS YA HECHAS ================= */
let helpSection = 'themes';
let activeThemeId = null;
let activeTopic = null;

function buildHelpThemes() {
  const s = stepDetails();
  const nextStepTitle =
    selectedEvent.steps[stepIndex + 1]?.title || 'Terminar el evento';
  const bathAns =
    selectedEvent.bath ||
    'Todavía no sabemos dónde hay un baño. Pregunta a tu acompañante.';
  const bringAns =
    selectedEvent.bring ||
    (selectedEvent.id === 'prado'
      ? 'Lleva agua y comida.'
      : 'Pregunta a tu acompañante qué debes llevar.');

  const rawThemes = [
    {
      id: 'compania',
      title: 'Compañía',
      term: 'grupo de personas',
      questions: [
        {
          id: 'person',
          title: '¿Con quién voy?',
          answer: s.who,
          source: 'Apartado Acompañantes.',
        },
        {
          id: 'who_lead',
          title: '¿Quién me acompaña?',
          answer: `En este paso vas ${s.who.toLowerCase()}`,
          source: 'Plan de acompañamiento.',
        },
      ],
    },
    {
      id: 'lugares',
      title: 'Lugares',
      term: 'lugar',
      questions: [
        {
          id: 'where_wait',
          title: '¿Dónde espero?',
          answer:
            stepIndex === 0 ? s.answer : `Estamos en ${s.where.toLowerCase()}`,
          source: 'Ficha del paso.',
        },
        {
          id: 'where_go',
          title: '¿Adónde vamos?',
          answer: `Vamos a ${s.where.toLowerCase()} para ${s.title.toLowerCase()}.`,
          source: 'Ruta del evento.',
        },
        {
          id: 'bath',
          title: '¿Dónde hay un baño?',
          answer: bathAns,
          source: selectedEvent.bath
            ? 'Dato completado por Laura.'
            : 'Sin información confirmada.',
        },
      ],
    },
    {
      id: 'hora',
      title: 'Hora',
      term: 'reloj',
      questions: [
        {
          id: 'time',
          title: '¿A qué hora es?',
          answer: s.time
            ? `Este paso es a las ${s.time} (${s.dayCue.toLowerCase()}).`
            : 'Todavía no sabemos la hora.',
          source:
            selectedEvent.steps[stepIndex].time !== undefined
              ? 'Hora actualizada por tu mediador.'
              : 'Horario de la actividad.',
        },
        {
          id: 'next',
          title: '¿Qué pasa después?',
          answer: `Después toca: ${nextStepTitle}.`,
          source: 'Secuencia del plan.',
        },
      ],
    },
    {
      id: 'actividad',
      title: 'Actividad',
      term: 'actividad',
      questions: [
        {
          id: 'what',
          title: '¿Qué vamos a hacer?',
          answer: `${s.title}.`,
          source: 'Descripción del paso.',
        },
        {
          id: 'step_q',
          title: s.question,
          answer: s.answer,
          source: 'Ficha de la actividad.',
        },
      ],
    },
    {
      id: 'llevar',
      title: 'Qué llevar',
      term: 'mochila',
      questions: [
        {
          id: 'bring',
          title: '¿Qué tengo que llevar?',
          answer: bringAns,
          source: 'Circular del evento.',
        },
      ],
    },
  ];

  return rawThemes.map((theme) => ({
    ...theme,
    questions: theme.questions.map((question) => ({
      ...question,
      themeId: theme.id,
    })),
  }));
}

function getAllQuestionsFlat() {
  return buildHelpThemes().flatMap((th) => th.questions);
}

function formatAnswer(f) {
  if (!activeTopic) return;
  document
    .querySelectorAll('[data-format]')
    .forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.format === f)),
    );
  const a = byId('adapted');
  a.replaceChildren();
  byId('answer-content').hidden = !['facil', 'audio'].includes(f);

  if (f === 'visual') {
    const d = document.createElement('div');
    d.className = 'visual-answer';
    d.append(
      slot(topicTerms[activeTopic.id] || 'preguntar'),
      document.createTextNode(activeTopic.answer),
    );
    a.append(d);
  } else if (f === 'steps') {
    const ol = document.createElement('ol');
    activeTopic.answer.split(/(?<=[.!?])\s+/).forEach((line) => {
      const cleanLine = line.trim();
      if (!cleanLine) return;
      const li = document.createElement('li');
      li.textContent = cleanLine;
      ol.append(li);
    });
    a.append(ol);
  }
}

function showAnswer(topic, includeInTheme = false) {
  stopSpeech();
  const key = questionKey(topic);
  const oldRecord = records.get(key);
  const corrected = corrections.get(key);
  const changed =
    oldRecord?.seenAnswer !== undefined &&
    corrected &&
    oldRecord.seenAnswer !== corrected.answer;
  const themeIds = [
    ...new Set(
      [
        ...(oldRecord?.themeIds || []),
        topic.themeId,
        includeInTheme ? activeThemeId : null,
      ].filter(Boolean),
    ),
  ];

  activeTopic = {...topic, ...corrected};
  records.set(key, {
    id: topic.id,
    title: topic.title,
    answer: activeTopic.answer,
    source: activeTopic.source,
    themeIds,
    seenAnswer: activeTopic.answer,
    diId: activeDI.id,
    eventId: selectedEvent.id,
    event: selectedEvent.name,
    step: stepIndex + 1,
    stepId: stepKey(selectedEvent.steps[stepIndex], stepIndex),
    reviewed:
      Boolean(corrected) ||
      (oldRecord?.reviewed && oldRecord.answer === activeTopic.answer) ||
      false,
  });
  savePrototypeState();
  updateNotifications();
  refreshAnswerBadges();

  byId('answer-heading').textContent = topic.title;
  byId('answer-content').textContent = activeTopic.answer;
  byId('answer-source').textContent = activeTopic.source;
  byId('original-source').textContent =
    '«' + activeTopic.answer + '» — ' + activeTopic.source;
  byId('reliability').textContent = corrected
    ? 'Revisada por tu mediador.'
    : 'Información extraída del plan.';
  byId('answer-change').hidden = !changed;
  byId('answer-change').textContent = changed
    ? 'Tu mediador actualizó esta respuesta. Antes: ' + oldRecord.seenAnswer
    : '';
  byId('word-info').hidden = true;

  byId('help-response').hidden = false;
  byId('help-workspace').setAttribute('data-answer', '');
  const preferred =
    activeDI.profile.format === 'image' ? 'visual' : activeDI.profile.format;
  formatAnswer(preferred);
  renderHelpView();
  byId('answer-heading').focus();
}

function helpCard(label, iconTerm, activate) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.className = 'entry';
  button.type = 'button';
  const icon = document.createElement('span');
  icon.className = 'topic-icon';
  icon.setAttribute('aria-hidden', 'true');
  putPicto(icon, iconTerm);
  const text = document.createElement('strong');
  text.textContent = label;
  button.append(icon, text);
  button.onclick = activate;
  item.append(button);
  return item;
}

const questionDrafts = new Map();
const questionPanel = byId('ask-panel');
const questionInput = byId('free-question');
let openedQuestionKey;

function updateQuestionSubmit() {
  byId('ask-submit').disabled = !questionInput.value.trim();
}

function positionQuestionPanel() {
  const frame = byId('help-screen').getBoundingClientRect();
  const main = byId('main').getBoundingClientRect();
  const viewport = window.visualViewport;
  const viewportTop = viewport?.offsetTop ?? 0;
  const visibleBottom = viewportTop + (viewport?.height ?? window.innerHeight);
  const bottom = Math.min(frame.bottom, main.bottom, visibleBottom);
  const top = Math.max(frame.top, main.top, viewportTop);
  const left = Math.max(0, frame.left);
  const right = Math.max(0, window.innerWidth - frame.right);

  questionPanel.style.setProperty('--ask-left', left + 'px');
  questionPanel.style.setProperty('--ask-right', right + 'px');
  questionPanel.style.setProperty(
    '--ask-bottom',
    window.innerHeight - bottom + 'px',
  );
  questionPanel.style.setProperty(
    '--ask-height',
    Math.max(0, bottom - top) + 'px',
  );
}

function openQuestionPanel() {
  if (questionPanel.open) return;
  const theme = buildHelpThemes().find((item) => item.id === activeThemeId);
  openedQuestionKey = questionKey({id: 'draft:' + (theme?.id || 'themes')});
  questionInput.value = questionDrafts.get(openedQuestionKey) || '';
  const themeLabel = byId('ask-theme');
  themeLabel.hidden = !theme;
  themeLabel.textContent = theme ? 'Tema: ' + theme.title : '';
  updateQuestionSubmit();

  positionQuestionPanel();
  questionPanel.showModal();
  byId('other-topic').setAttribute('aria-expanded', 'true');
}

function closeQuestionPanel() {
  if (!questionPanel.open) return;
  if (questionInput.value.trim())
    questionDrafts.set(openedQuestionKey, questionInput.value);
  else questionDrafts.delete(openedQuestionKey);
  questionPanel.close();
  byId('other-topic').setAttribute('aria-expanded', 'false');
}

function closeQuestionAndRestoreFocus() {
  closeQuestionPanel();
  byId('other-topic').focus();
}

function hideAnswer() {
  activeTopic = null;
  byId('help-response').hidden = true;
  byId('help-workspace').removeAttribute('data-answer');
}

function resetHelpSelection() {
  hideAnswer();
  closeQuestionPanel();
}

function showHelpSection(section, themeId = null) {
  stopSpeech();
  helpSection = section;
  activeThemeId = themeId;
  resetHelpSelection();
  renderHelpView();
  byId('help-questions-title').focus();
}

function renderHelpView() {
  const themes = buildHelpThemes();
  const mine = helpSection === 'mine';
  const history = questionsForStep(selectedEvent, stepIndex);
  const currentStepId = stepKey(selectedEvent.steps[stepIndex], stepIndex);
  const updated = new Set(
    pendingAnswerChanges(selectedEvent, currentStepId).map(([key]) => key),
  );
  const theme = themes.find((item) => item.id === activeThemeId);

  byId('help-tab-themes').setAttribute('aria-pressed', String(!mine));
  byId('help-tab-mine').setAttribute('aria-pressed', String(mine));
  renderPendingBadge(
    byId('help-tab-mine'),
    updated.size,
    'respuestas actualizadas',
  );
  byId('help-all-themes').hidden = !theme || mine;
  byId('other-topic').parentElement.hidden = mine;
  byId('help-no-history').hidden = !mine || history.length > 0;
  byId('help-questions-title').textContent = mine
    ? 'Mis preguntas de este paso'
    : theme
      ? theme.title + ' · Elige una pregunta'
      : 'Elige un tema';

  if (!mine && !theme) {
    byId('help-topics').replaceChildren(
      ...themes.map((item) =>
        helpCard(item.title, item.term, () =>
          showHelpSection('themes', item.id),
        ),
      ),
    );
    return;
  }
  const questions = mine
    ? history
    : [
        ...theme.questions,
        ...history.filter(
          (question) =>
            question.themeIds.includes(theme.id) &&
            !theme.questions.some(
              (predefined) => predefined.id === question.id,
            ),
        ),
      ];
  byId('help-topics').replaceChildren(
    ...questions.map((question) => {
      const item = helpCard(
        question.title,
        topicTerms[question.id] || theme?.term || 'preguntar',
        () => showAnswer(question),
      );
      const button = item.firstElementChild;
      button.dataset.questionId = question.id;
      button.setAttribute(
        'aria-pressed',
        String(activeTopic?.id === question.id),
      );
      if (updated.has(questionKey(question)))
        renderPendingBadge(button, 1, 'respuesta actualizada');
      return item;
    }),
  );
}

function openHelp() {
  stopSpeech();
  helpSection = 'themes';
  activeThemeId = null;
  resetHelpSelection();
  byId('event-workspace').hidden = true;
  byId('help-screen').hidden = false;
  byId('help-title').textContent = 'Ayuda sobre Paso ' + (stepIndex + 1);
  renderHelpView();
  byId('main').scrollTop = 0;
  byId('help-title').focus();
}

function closeHelp(restoreFocus = true) {
  if (byId('help-screen').hidden) return;
  closeQuestionPanel();
  stopSpeech();
  byId('help-screen').hidden = true;
  byId('event-workspace').hidden = false;
  renderArc(stepDetails(), selectedEvent.steps.length);
  if (restoreFocus) byId('help-open').focus();
}

byId('help-open').onclick = openHelp;
byId('help-list').onclick = () => {
  closeHelp(false);
  byId('events').querySelector('[aria-pressed="true"]')?.focus();
};
byId('help-tab-themes').onclick = () => showHelpSection('themes');
byId('help-tab-mine').onclick = () => showHelpSection('mine');
byId('help-all-themes').onclick = () => showHelpSection('themes');

byId('other-topic').onclick = openQuestionPanel;
byId('ask-close').onclick = closeQuestionAndRestoreFocus;
questionInput.addEventListener('input', updateQuestionSubmit);
questionPanel.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeQuestionAndRestoreFocus();
});
function repositionOpenQuestionPanel() {
  if (questionPanel.open) positionQuestionPanel();
}
window.addEventListener('resize', repositionOpenQuestionPanel);
window.visualViewport?.addEventListener('resize', repositionOpenQuestionPanel);
window.visualViewport?.addEventListener('scroll', repositionOpenQuestionPanel);

byId('ask-form').onsubmit = (event) => {
  event.preventDefault();
  const title = questionInput.value.trim();
  if (!title) return;
  questionInput.value = '';
  closeQuestionPanel();
  const normalized = normalizeSearchText(title);
  const match = getAllQuestionsFlat().find(
    (question) =>
      normalized && normalizeSearchText(question.title) === normalized,
  );
  const ownId =
    'own:' + title.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
  const known = questionsForStep(selectedEvent, stepIndex).find(
    (question) => question.id === ownId,
  );
  showAnswer(
    match ||
      known || {
        id: ownId,
        title,
        answer: 'Todavía no hay una respuesta.\nPregunta a tu mediador.',
        source: 'Pregunta libre de ' + activeDI.name + '.',
      },
    true,
  );
};

document
  .querySelectorAll('[data-format]')
  .forEach((b) => (b.onclick = () => formatAnswer(b.dataset.format)));
byId('answer-close').onclick = () => {
  const questionId = activeTopic?.id;
  stopSpeech();
  hideAnswer();
  renderHelpView();
  const question = [
    ...byId('help-topics').querySelectorAll('[data-question-id]'),
  ].find((button) => button.dataset.questionId === questionId);
  (question || byId('help-questions-title')).focus();
};
byId('answer-text').onclick = () => formatAnswer('facil');
byId('answer-audio').onclick = () => {
  if (activeTopic)
    speak(activeTopic.answer, byId('answer-audio'), byId('answer-status'));
};

byId('words').onclick = () => {
  const combined =
    `${activeTopic?.title || ''} ${activeTopic?.answer || ''}`.toLowerCase();
  const dict = [
    {key: 'aseos', word: 'Aseos', def: 'significa baños.'},
    {
      key: 'velázquez',
      word: 'Velázquez',
      def: 'es el nombre de una puerta del museo.',
    },
    {
      key: 'zona de descanso',
      word: 'Zona de descanso',
      def: 'es un lugar con bancos para sentarse y comer.',
    },
    {
      key: 'centro',
      word: 'Centro',
      def: 'es el lugar donde quedas con tu grupo.',
    },
    {
      key: 'bancos',
      word: 'Bancos',
      def: 'son asientos largos donde puedes sentarte a esperar.',
    },
    {
      key: 'acompañante',
      word: 'Acompañante',
      def: 'es la persona que va contigo.',
    },
  ];
  const found = dict.filter((item) => combined.includes(item.key));
  const infoEl = byId('word-info');
  if (found.length) {
    infoEl.innerHTML = found
      .map(
        (item) =>
          `<strong>${escapeHtml(item.word)}</strong> ${escapeHtml(item.def)}`,
      )
      .join(' ');
  } else {
    infoEl.innerHTML =
      'Todas las palabras de esta respuesta son <strong>sencillas</strong> y fáciles de entender.';
  }
  infoEl.hidden = false;
};
