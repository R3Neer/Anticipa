/* ================= PANTALLA DE AYUDA: TEMAS + PREGUNTAS YA HECHAS ================= */
let helpSection = 'themes';
let activeThemeId = null;
let activeTopic = null;

function getAllQuestionsFlat() {
  return buildHelpThemes().flatMap((th) => th.questions);
}

const answerFormat = byId('answer-format');
const answerPanel = byId('help-response');
const helpWorkspace = byId('help-workspace');
const answerWords = byId('answer-words');
const answerRolledUp = 'var(--answer-rolled-up)';
const answerUnrolled = 'var(--paper-open-clip)';
let answerMotion;

function formatAnswer(preferred) {
  if (!activeTopic) return;
  answerFormat.value = preferred;
  if (!answerFormat.value) answerFormat.value = 'facil';
  const format = answerFormat.value;
  byId('answer-content').hidden = format !== 'facil';
  const photo = format === 'image' ? placePhoto(activeTopic) : null;
  const content = adaptedAnswer(format, activeTopic, photo);
  byId('adapted').replaceChildren(...(content ? [content] : []));
}

function adaptedAnswer(format, topic, photo) {
  if (format === 'visual') {
    const d = document.createElement('div');
    d.className = 'visual-answer';
    d.append(
      slot(topicTerms[topic.id] || 'preguntar'),
      document.createTextNode(topic.answer),
    );
    return d;
  }
  if (format === 'image') {
    const fig = document.createElement('figure');
    fig.className = 'image-answer';
    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.alt;
    const cap = document.createElement('figcaption');
    cap.textContent = topic.answer;
    const note = document.createElement('small');
    note.textContent = 'Foto: ' + photo.alt + '.';
    fig.append(img, cap, note);
    return fig;
  }
  if (format === 'steps') {
    const ol = document.createElement('ol');
    topic.answer.split(/(?<=[.!?])\s+/).forEach((line) => {
      const cleanLine = line.trim();
      if (!cleanLine) return;
      const li = document.createElement('li');
      li.textContent = cleanLine;
      ol.append(li);
    });
    return ol;
  }
}

/* Foto del lugar (simulada): el mediador aporta fotos con el material del
   evento. En el prototipo se eligen ilustraciones locales por palabra clave. */
const placePhotos = [
  [/baño|aseo/, 'aseo', 'los aseos'],
  [/autobús|autobus|volvemos|vuelta|regreso/, 'autobus', 'el autobús de la excursión'],
  [/velázquez|entramos en el museo|puerta del museo|museo del prado/, 'museo', 'la Puerta de Velázquez del museo'],
  [/cuadros|salas/, 'sala', 'una sala del museo con cuadros'],
  [/descanso|comemos|comida|comer/, 'descanso', 'la zona de descanso con bancos y mesa'],
  [/parque|estanque|luces/, 'parque', 'el parque'],
  [/biblioteca|libros/, 'biblioteca', 'la biblioteca'],
  [/centro|bancos|entrada/, 'entrada', 'la entrada del centro con los bancos'],
];
function placePhoto(topic) {
  const step = selectedEvent.steps[stepIndex];
  const texts = [
    topic.title + ' ' + topic.answer,
    step.title + ' ' + step.where,
    selectedEvent.name,
  ].map((t) => t.toLowerCase());
  for (const text of texts) {
    const hit = placePhotos.find(([re]) => re.test(text));
    if (hit) return {src: 'img/fotos/' + hit[1] + '.svg', alt: hit[2]};
  }
  return {src: 'img/fotos/entrada.svg', alt: 'el punto de encuentro'};
}

/* Texto original simulado del documento que aportó el mediador. */
function originalDocument(topic) {
  const step = selectedEvent.steps[stepIndex];
  if (topic.reliability === 'alta' && topic.editedBy)
    return 'Respuesta escrita por ' + activeDI.tutorName + ', tu mediadora.';
  const doc = /hora|horario/i.test(topic.source)
    ? 'Horario de la actividad'
    : /circular/i.test(topic.source)
      ? 'Circular de la excursión'
      : 'Ficha del evento «' + selectedEvent.name + '»';
  return doc + ' · Paso ' + (stepIndex + 1) + ': ' + step.title + '.';
}

function reliabilityOf(topic, reviewed) {
  if (topic.unknown && !reviewed) return 'ninguna';
  if (reviewed) return 'alta';
  return 'media';
}
const reliabilityTexts = {
  alta: 'Muy fiable. Tu mediador la ha comprobado.',
  media: 'Sacada del plan. Puede tener algún error.',
  ninguna: 'No sabemos la respuesta. No nos la inventamos.',
};

function showAnswer(topic, includeInTheme = false) {
  stopSpeech();
  const changedQuestion = activeTopic?.id !== topic.id;
  const key = questionKey(topic);
  const oldRecord = records.get(key);
  const published = publishedHelpQuestion(
    selectedEvent,
    stepKey(selectedEvent.steps[stepIndex], stepIndex),
    topic.id,
    {fromHistory: Boolean(oldRecord)},
  );
  const corrected = corrections.get(key);
  const reviewedAnswer = corrected || published;
  const previousAnswer = seenQuestionAnswer(selectedEvent, key, oldRecord);
  const changed = reviewedAnswer && (oldRecord
    ? previousAnswer !== reviewedAnswer.answer
    : published?.unreadEdit);
  if (published?.unreadEdit) published.unreadEdit = false;
  const themeIds = [
    ...new Set(
      [
        ...(oldRecord?.themeIds || []),
        topic.themeId,
        includeInTheme ? activeThemeId : null,
      ].filter(Boolean),
    ),
  ];

  activeTopic = {...topic, ...published, ...corrected};
  records.set(key, {
    id: topic.id,
    title: activeTopic.title,
    answer: activeTopic.answer,
    source: activeTopic.source,
    unknown: Boolean(topic.unknown),
    flagged: oldRecord?.flagged && oldRecord.answer === activeTopic.answer,
    themeIds,
    consulted: true,
    seenAnswer: activeTopic.answer,
    diId: activeDI.id,
    eventId: selectedEvent.id,
    event: selectedEvent.name,
    step: stepIndex + 1,
    stepId: stepKey(selectedEvent.steps[stepIndex], stepIndex),
    reviewed:
      !(oldRecord?.flagged && oldRecord.answer === activeTopic.answer) &&
      (Boolean(reviewedAnswer) ||
        (oldRecord?.reviewed && oldRecord.answer === activeTopic.answer) ||
        false),
  });
  savePrototypeState();
  updateNotifications();
  refreshAnswerBadges();

  byId('answer-heading').textContent = activeTopic.title;
  byId('answer-content').textContent = activeTopic.answer;
  const level = reliabilityOf(activeTopic, Boolean(reviewedAnswer));
  activeTopic.reliability = level;
  activeTopic.editedBy = Boolean(corrected);
  byId('answer-source-box').dataset.level = level;
  byId('reliability-text').textContent = reliabilityTexts[level];
  byId('answer-source').textContent =
    level === 'ninguna'
      ? 'Tu pregunta ha llegado a ' + activeDI.tutorName + '. Te avisaremos cuando conteste.'
      : 'Sale de: ' + activeTopic.source;
  byId('original-box').hidden = level === 'ninguna';
  byId('original-box').open = false;
  byId('original-doc').textContent = originalDocument(activeTopic);
  byId('original-source').textContent = '«' + activeTopic.answer + '»';
  const flagged = Boolean(records.get(key)?.flagged);
  byId('report-answer').hidden = level === 'ninguna';
  byId('report-answer').setAttribute('aria-pressed', String(flagged));
  byId('report-status').textContent = flagged
    ? 'Has avisado a ' + activeDI.tutorName + '. Lo va a revisar.'
    : '';
  byId('answer-change').hidden = !changed;
  byId('answer-change').textContent = changed
    ? previousAnswer == null
      ? 'Tu mediador ha respondido a esta pregunta.'
      : 'Tu mediador actualizó esta respuesta. Antes: ' + previousAnswer
    : '';
  answerWords.open = false;
  renderWordExplanations(activeTopic);

  const updateAnswer = () => {
    openAnswerPanel(changedQuestion);
    answerPanel.scrollTop = 0;
    formatAnswer(activeDI.profile.format);
    renderHelpView();
  };
  if (helpWorkspace.hasAttribute('data-answer')) updateAnswer();
  else reflowQuestions(updateAnswer, 190);
  byId('answer-heading').focus({preventScroll: true});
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
const questionTrigger = byId('other-topic');
const questionPanelBelow = 'translateY(calc(100% + var(--ask-bottom, 0px)))';
let openedQuestionKey;
let questionMotion;
let questionClosing = false;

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

function cancelQuestionMotion() {
  const previous = questionMotion;
  questionMotion = undefined;
  previous?.cancel();
}

async function animateQuestionPart(element, keyframes, duration, easing) {
  cancelQuestionMotion();
  const animation = element.animate(keyframes, {duration, easing, fill: 'both'});
  questionMotion = animation;
  try {
    await animation.finished;
  } catch {
    return false;
  }
  if (questionMotion !== animation) return false;
  cancelQuestionMotion();
  return true;
}

async function openQuestionPanel() {
  if (questionPanel.open || questionMotion) return;
  if (!eventReducedMotion.matches) {
    const pressed = await animateQuestionPart(questionTrigger, [
      {transform: 'none', opacity: 1},
      {transform: 'translateY(5px) scale(0.82)', opacity: 1, offset: 0.4},
      {transform: 'translateY(12px) scale(0.04)', opacity: 0},
    ], 175, 'ease-in');
    if (!pressed) return;
  }
  const theme = buildHelpThemes().find((item) => item.id === activeThemeId);
  openedQuestionKey = questionKey({id: 'draft:' + (theme?.id || 'themes')});
  questionInput.value = questionDrafts.get(openedQuestionKey) || '';
  const themeLabel = byId('ask-theme');
  themeLabel.hidden = !theme;
  themeLabel.textContent = theme ? 'Tema: ' + theme.title : '';
  updateQuestionSubmit();

  positionQuestionPanel();
  questionTrigger.setAttribute('aria-expanded', 'true');
  questionPanel.showModal();
  if (!eventReducedMotion.matches) {
    await animateQuestionPart(
      questionPanel,
      [{transform: questionPanelBelow}, {transform: 'none'}],
      285,
      'cubic-bezier(0.2, 0.75, 0.3, 1)',
    );
  }
}

function closeQuestionPanel() {
  cancelQuestionMotion();
  questionClosing = false;
  if (!questionPanel.open) return;
  if (questionInput.value.trim())
    questionDrafts.set(openedQuestionKey, questionInput.value);
  else questionDrafts.delete(openedQuestionKey);
  questionTrigger.setAttribute('aria-expanded', 'false');
  questionPanel.close();
}

async function dismissQuestionPanel({clearDraft = false} = {}) {
  if (!questionPanel.open || questionClosing) return false;
  questionClosing = true;
  if (!eventReducedMotion.matches) {
    const currentPosition = getComputedStyle(questionPanel).transform;
    const closed = await animateQuestionPart(
      questionPanel,
      [{transform: currentPosition}, {transform: questionPanelBelow}],
      240,
      'ease-in',
    );
    if (!closed) return false;
  }
  if (clearDraft) questionInput.value = '';
  closeQuestionPanel();
  return true;
}

async function closeQuestionAndRestoreFocus() {
  if (await dismissQuestionPanel()) questionTrigger.focus();
}

function openAnswerPanel(changedQuestion) {
  if (!answerPanel.hidden && !answerPanel.inert) {
    if (changedQuestion && !eventReducedMotion.matches && answerMotion?.playState !== 'running') {
      answerMotion = answerPanel.animate(
        [{translate: '0 -4px', opacity: 0.75}, {translate: '0px', opacity: 1}],
        {duration: 150, easing: 'ease-out'},
      );
    }
    return;
  }

  const start = answerPanel.hidden ? answerRolledUp : getComputedStyle(answerPanel).clipPath;
  answerMotion?.cancel();
  answerPanel.hidden = false;
  answerPanel.inert = false;
  helpWorkspace.dataset.answer = '';
  if (!eventReducedMotion.matches) {
    answerMotion = answerPanel.animate(
      [{clipPath: start}, {clipPath: answerUnrolled}],
      {duration: 190, easing: 'ease-out'},
    );
  }
}

function hideAnswer(afterClose) {
  const start = answerPanel.hidden ? answerUnrolled : getComputedStyle(answerPanel).clipPath;
  answerMotion?.cancel();
  answerMotion = null;

  const expandQuestions = () => {
    activeTopic = null;
    delete helpWorkspace.dataset.answer;
    if (afterClose) renderHelpView();
  };
  const finish = () => {
    answerMotion = null;
    answerPanel.hidden = true;
    answerPanel.inert = false;
    afterClose?.();
  };

  if (!afterClose || answerPanel.hidden || eventReducedMotion.matches) {
    cancelQuestionReflow();
    expandQuestions();
    finish();
    return;
  }

  helpWorkspace.focus({preventScroll: true});
  answerPanel.inert = true;
  reflowQuestions(expandQuestions, 160);
  answerMotion = answerPanel.animate(
    [{clipPath: start === 'none' ? answerUnrolled : start}, {clipPath: answerRolledUp}],
    {duration: 160, easing: 'ease-in'},
  );
  answerMotion.onfinish = finish;
}

function resetHelpSelection() {
  hideAnswer();
  closeQuestionPanel();
}

const helpQuestionPage = byId('help-question-page');
const helpQuestionList = helpQuestionPage.querySelector('.help-question-list');
const helpTopics = byId('help-topics');
let questionReflow;

function cancelQuestionReflow() {
  const previous = questionReflow;
  questionReflow = null;
  previous?.forEach((animation) => animation.cancel());
  helpQuestionList.style.removeProperty('--question-grid-overflow');
  delete helpWorkspace.dataset.questionReflow;
}

// Las tarjetas usan la cuadrícula nueva, pero se pintan primero en su posición anterior.
function reflowQuestions(render, duration) {
  if (eventReducedMotion.matches) {
    cancelQuestionReflow();
    render();
    return;
  }

  const cards = () => [...helpTopics.querySelectorAll('[data-question-id]')];
  const before = new Map(cards().map((button) => [
    button.dataset.questionId, button.parentElement.getBoundingClientRect(),
  ]));
  const oldWidth = helpQuestionList.getBoundingClientRect().width;
  cancelQuestionReflow();
  render();

  const newWidth = helpQuestionList.getBoundingClientRect().width;
  if (!oldWidth || !newWidth) return;

  // Deja espacio para que las tarjetas que vienen de la derecha crucen el borde de la lista.
  if (oldWidth > newWidth) {
    helpWorkspace.dataset.questionReflow = '';
    helpQuestionList.style.setProperty('--question-grid-overflow', oldWidth - newWidth + 'px');
  }
  const moves = cards().flatMap((button) => {
    const from = before.get(button.dataset.questionId);
    if (!from?.width || !from.height) return [];
    const card = button.parentElement;
    const to = card.getBoundingClientRect();
    const x = from.left - to.left;
    const y = from.top - to.top;
    if (!x && !y && from.width === to.width && from.height === to.height) return [];
    return [{card, x, y, scaleX: from.width / to.width, scaleY: from.height / to.height}];
  });

  const animations = moves.map(({card, x, y, scaleX, scaleY}) => card.animate([
    {transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`, transformOrigin: 'top left'},
    {transform: 'none', transformOrigin: 'top left'},
  ], {duration, easing: 'ease-out'}));
  questionReflow = animations;
  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    if (questionReflow === animations) cancelQuestionReflow();
  });
}

function showHelpSection(section, themeId = null, {focusHeading = true} = {}) {
  const sectionChanged = section !== helpSection;
  const themeChanged = themeId !== activeThemeId;
  const forward = sectionChanged ? section === 'mine' : Boolean(themeId);
  const direction = sectionChanged || themeChanged ? (forward ? 1 : -1) : 0;
  slideWizardStep(helpWorkspace, direction, () => {
    stopSpeech();
    helpSection = section;
    activeThemeId = themeId;
    resetHelpSelection();
    renderHelpView();
    if (direction) helpQuestionList.scrollTop = 0;
    if (focusHeading) byId('help-questions-title').focus({preventScroll: true});
  }, {exitDuration: 110, entryDuration: 160});
}

function closeSelectedAnswer() {
  const questionId = activeTopic?.id;
  stopSpeech();
  hideAnswer(() => {
    const question = [...helpTopics.querySelectorAll('[data-question-id]')]
      .find((button) => button.dataset.questionId === questionId);
    (question || byId('help-questions-title')).focus();
  });
}

function renderHelpView() {
  const themes = buildHelpThemes();
  const mine = helpSection === 'mine';
  const history = questionsForStep(selectedEvent, stepIndex);
  const currentStepId = stepKey(selectedEvent.steps[stepIndex], stepIndex);
  const updatedHistory = new Set();
  const updatedTopics = new Set();
  for (const [key, record] of pendingAnswerChanges(selectedEvent, currentStepId)) {
    (wasQuestionConsulted(record) ? updatedHistory : updatedTopics).add(key);
  }
  const themeCounts = new Map(themes.map((item) => [
    item.id,
    item.questions.filter((question) => updatedTopics.has(questionKey(question))).length,
  ]));
  const theme = themes.find((item) => item.id === activeThemeId);

  byId('help-tab-themes').setAttribute('aria-pressed', String(!mine));
  byId('help-tab-mine').setAttribute('aria-pressed', String(mine));
  renderPendingBadge(
    byId('help-tab-mine'),
    mine ? 0 : updatedHistory.size,
    'respuestas actualizadas',
  );
  renderPendingBadge(byId('help-tab-themes'), mine ? updatedTopics.size : 0, 'respuestas actualizadas');
  renderPendingBadge(
    byId('help-all-themes'),
    !mine && theme ? updatedTopics.size - themeCounts.get(theme.id) : 0,
    'respuestas actualizadas en otros temas',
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
    helpTopics.replaceChildren(
      ...themes.map((item) => {
        const card = helpCard(item.title, item.term, () =>
          showHelpSection('themes', item.id),
        );
        card.firstElementChild.dataset.themeId = item.id;
        renderPendingBadge(card.firstElementChild, themeCounts.get(item.id), 'respuestas actualizadas');
        return card;
      }),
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
  helpTopics.replaceChildren(
    ...questions.map((question) => {
      const item = helpCard(
        question.title,
        topicTerms[question.id] || theme?.term || 'preguntar',
        () => {
          if (question.id === activeTopic?.id) closeSelectedAnswer();
          else showAnswer(question);
        },
      );
      const button = item.firstElementChild;
      button.dataset.questionId = question.id;
      button.setAttribute(
        'aria-pressed',
        String(activeTopic?.id === question.id),
      );
      if ((mine ? updatedHistory : updatedTopics).has(questionKey(question)))
        renderPendingBadge(button, 1, 'respuesta actualizada');
      return item;
    }),
  );
}

const helpScreen = byId('help-screen');
const helpTrigger = byId('help-open');
const eventSheet = eventPanel.querySelectorAll(
  ':scope > :is(.event-top-bar, .guided-body, .main-actions)',
);
let helpMotion;

function openHelp() {
  stopSpeech();
  closePlanMenu();
  cancelWizardSlide(helpWorkspace);
  helpSection = 'themes';
  activeThemeId = null;
  resetHelpSelection();
  helpQuestionList.scrollTop = 0;
  for (const section of eventSheet) section.inert = true;
  helpScreen.hidden = false;
  helpTrigger.setAttribute('aria-expanded', 'true');
  byId('help-title').textContent = 'Ayuda sobre el paso ' + (stepIndex + 1);
  renderHelpView();
  byId('help-title').focus({preventScroll: true});
  if (!eventReducedMotion.matches) {
    helpMotion = helpScreen.animate(
      [{transform: 'translateY(-100%)'}, {transform: 'none'}],
      {duration: 220, easing: 'ease-out'},
    );
  }
}

function closeHelp(returnToStep = true) {
  if (helpScreen.hidden) return;
  cancelWizardSlide(helpWorkspace);
  const transform = getComputedStyle(helpScreen).transform;
  helpMotion?.cancel();
  closeQuestionPanel();
  stopSpeech();
  helpTrigger.setAttribute('aria-expanded', 'false');

  const finish = () => {
    helpMotion = null;
    hideAnswer();
    helpScreen.hidden = true;
    helpScreen.inert = false;
    for (const section of eventSheet) section.inert = false;
    if (returnToStep) {
      renderStep();
      helpTrigger.focus({preventScroll: true});
    }
  };

  if (!returnToStep || eventReducedMotion.matches) {
    finish();
    return;
  }

  helpScreen.inert = true;
  helpMotion = helpScreen.animate(
    [{transform}, {transform: 'translateY(-100%)'}],
    {duration: 170, easing: 'ease-in'},
  );
  helpMotion.onfinish = finish;
}

helpTrigger.onclick = openHelp;
byId('help-list').onclick = () => closeHelp();
byId('help-tab-themes').onclick = () => showHelpSection('themes', null, {focusHeading: false});
byId('help-tab-mine').onclick = () => showHelpSection('mine', null, {focusHeading: false});
byId('help-all-themes').onclick = () => showHelpSection('themes');

questionTrigger.onclick = openQuestionPanel;
byId('ask-close').onclick = closeQuestionAndRestoreFocus;
questionInput.addEventListener('input', updateQuestionSubmit);
questionPanel.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeQuestionAndRestoreFocus();
});
eventReducedMotion.addEventListener('change', () => {
  if (!eventReducedMotion.matches) return;
  questionMotion?.finish();
  helpMotion?.finish();
  answerMotion?.finish();
  finishWizardSlide(helpWorkspace);
  cancelQuestionReflow();
});
function repositionOpenQuestionPanel() {
  if (questionPanel.open) positionQuestionPanel();
}
window.addEventListener('resize', repositionOpenQuestionPanel);
window.visualViewport?.addEventListener('resize', repositionOpenQuestionPanel);
window.visualViewport?.addEventListener('scroll', repositionOpenQuestionPanel);

byId('ask-form').onsubmit = async (event) => {
  event.preventDefault();
  const title = questionInput.value.trim();
  if (!title || !(await dismissQuestionPanel({clearDraft: true}))) return;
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
        answer: 'Todavía no sabemos la respuesta.\nSe la hemos preguntado a tu mediador.',
        unknown: true,
        source: 'Pregunta libre de ' + activeDI.name + '.',
      },
    true,
  );
};

answerFormat.addEventListener('change', () => formatAnswer(answerFormat.value));
byId('answer-close').onclick = closeSelectedAnswer;
byId('answer-audio').onclick = () => {
  if (activeTopic)
    speak(activeTopic.answer, byId('answer-audio'), byId('answer-status'));
};

function renderWordExplanations(topic) {
  const combined = `${topic.title} ${topic.answer}`.toLowerCase();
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
}

byId('report-answer').onclick = () => {
  if (!activeTopic) return;
  const record = records.get(questionKey(activeTopic));
  if (!record) return;
  record.flagged = true;
  record.reviewed = false;
  savePrototypeState();
  updateNotifications();
  byId('report-answer').setAttribute('aria-pressed', 'true');
  byId('report-status').textContent =
    'Has avisado a ' + activeDI.tutorName + '. Lo va a revisar.';
};
