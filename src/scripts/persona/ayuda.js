/* ================= PANTALLA DE AYUDA: TEMAS + PREGUNTAS YA HECHAS ================= */
let activeThemeId = null;
let activeTopic = null;
const topicKey = () => `${activeDI.id}:${selectedEvent.id}:${stepIndex}`;
const seenTopics = () => topicsByStep.get(topicKey()) || [];

function buildHelpThemes() {
  const s = stepDetails();
  const nextStepTitle =
    selectedEvent.steps[stepIndex + 1]?.title || 'Terminar el evento';
  const bathAns =
    selectedEvent.bath ||
    (selectedEvent.id === 'prado' && bathroomInfo
      ? bathroomInfo
      : 'Todavía no sabemos dónde hay un baño. Pregunta a tu acompañante.');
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
          source:
            bathroomInfo || selectedEvent.bath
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
            publishedReturnTime &&
            selectedEvent.id === 'prado' &&
            stepIndex === 4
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

  return rawThemes.map((th) => ({
    ...th,
    questions: th.questions.map((q) => {
      const corr = corrections.get(
        `${activeDI.id}:${selectedEvent.id}:${stepIndex}:${normalizeSearchText(q.title)}`,
      );
      return corr ? {...q, ...corr} : q;
    }),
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

function showAnswer(topic) {
  stopSpeech();
  const key = `${topicKey()}:${normalizeSearchText(topic.title)}`;
  const corrected = corrections.get(key);
  topic = corrected ? {...topic, ...corrected} : topic;
  activeTopic = topic;

  const past = seenTopics();
  if (!past.some((i) => i.title === topic.title))
    topicsByStep.set(topicKey(), [...past, topic]);

  records.set(key, {
    ...topic,
    diId: activeDI.id,
    eventId: selectedEvent.id,
    event: selectedEvent.name,
    step: stepIndex + 1,
    reviewed: Boolean(corrected),
  });
  updateNotifications();

  byId('answer-heading').textContent = topic.title;
  byId('answer-content').textContent = topic.answer;
  byId('answer-source').textContent = topic.source;
  byId('original-source').textContent = `«${topic.answer}» — ${topic.source}`;
  byId('reliability').textContent = corrected
    ? 'Revisada y validada por Laura.'
    : 'Información extraída del plan.';
  byId('word-info').hidden = true;

  byId('help-response').hidden = false;
  byId('help-workspace').setAttribute('data-answer', '');
  const prefFmt =
    activeDI.profile.format === 'image' ? 'visual' : activeDI.profile.format;
  formatAnswer(prefFmt);
  renderHelpView();
}

function renderHelpView() {
  const themes = buildHelpThemes();
  const grid = byId('help-topics');
  const items = [];

  if (!activeThemeId) {
    byId('help-questions-title').textContent = 'Elige un tema';
    themes.forEach((th) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.className = 'entry';
      btn.type = 'button';
      const icon = document.createElement('span');
      icon.className = 'topic-icon';
      putPicto(icon, th.term);
      const strong = document.createElement('strong');
      strong.textContent = th.title;
      btn.append(icon, strong);
      btn.onclick = () => {
        activeThemeId = th.id;
        activeTopic = null;
        byId('help-response').hidden = true;
        byId('help-workspace').removeAttribute('data-answer');
        renderHelpView();
      };
      li.append(btn);
      items.push(li);
    });

    if (seenTopics().length) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.className = 'entry';
      btn.type = 'button';
      const icon = document.createElement('span');
      icon.className = 'topic-icon';
      putPicto(icon, 'historial');
      const strong = document.createElement('strong');
      strong.textContent = 'Preguntas ya hechas';
      btn.append(icon, strong);
      btn.onclick = () => {
        activeThemeId = 'historial';
        activeTopic = null;
        byId('help-response').hidden = true;
        byId('help-workspace').removeAttribute('data-answer');
        renderHelpView();
      };
      li.append(btn);
      items.push(li);
    }
  } else {
    const isHistory = activeThemeId === 'historial';
    const theme = isHistory
      ? {
          id: 'historial',
          title: 'Preguntas ya hechas',
          term: 'historial',
          questions: seenTopics(),
        }
      : themes.find((t) => t.id === activeThemeId) || themes[0];

    byId('help-questions-title').textContent = isHistory
      ? 'Preguntas ya hechas'
      : `${theme.title} · Elige una pregunta`;

    const backLi = document.createElement('li');
    const backBtn = document.createElement('button');
    backBtn.className = 'entry';
    backBtn.type = 'button';
    const backIcon = document.createElement('span');
    backIcon.className = 'topic-icon';
    putPicto(backIcon, 'volver');
    const backStrong = document.createElement('strong');
    backStrong.textContent = '← Todos los temas';
    backBtn.append(backIcon, backStrong);
    backBtn.onclick = () => {
      activeThemeId = null;
      activeTopic = null;
      byId('help-response').hidden = true;
      byId('help-workspace').removeAttribute('data-answer');
      renderHelpView();
    };
    backLi.append(backBtn);
    items.push(backLi);

    theme.questions.forEach((q) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.className = 'entry';
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(activeTopic?.title === q.title));
      const icon = document.createElement('span');
      icon.className = 'topic-icon';
      putPicto(icon, topicTerms[q.id] || theme.term);
      const strong = document.createElement('strong');
      strong.textContent = q.title;
      btn.append(icon, strong);
      btn.onclick = () => showAnswer(q);
      li.append(btn);
      items.push(li);
    });
  }

  grid.replaceChildren(...items);
}

function openHelp() {
  stopSpeech();
  activeThemeId = null;
  activeTopic = null;
  byId('event-workspace').hidden = true;
  byId('person-head').hidden = true;
  byId('help-response').hidden = true;
  byId('help-workspace').removeAttribute('data-answer');
  byId('ask-form').hidden = true;
  byId('help-screen').hidden = false;
  byId('help-title').textContent = `Ayuda sobre Paso ${stepIndex + 1}`;
  renderHelpView();
}

function closeHelp(restoreFocus = true) {
  if (byId('help-screen').hidden) return;
  stopSpeech();
  byId('help-screen').hidden = true;
  byId('event-workspace').hidden = false;
  byId('person-head').hidden = false;
  if (restoreFocus) byId('help-open').focus();
}

byId('help-open').onclick = openHelp;
byId('help-back').onclick = () => closeHelp();
byId('help-list').onclick = () => closeHelp(false);

byId('other-topic').onclick = () => {
  const f = byId('ask-form');
  f.hidden = !f.hidden;
  byId('other-topic').setAttribute('aria-expanded', String(!f.hidden));
  if (!f.hidden) byId('free-question').focus();
};

byId('ask-form').onsubmit = (e) => {
  e.preventDefault();
  const title = byId('free-question').value.trim();
  if (!title) return;
  byId('ask-form').hidden = true;
  const match = getAllQuestionsFlat().find(
    (t) => normalizeSearchText(t.title) === normalizeSearchText(title),
  );
  if (match) {
    showAnswer(match);
    return;
  }
  showAnswer({
    id: 'own',
    title,
    answer:
      'Todavía no tengo información para responder a esa pregunta. Pregunta a tu mediador.',
    source: `Pregunta libre de ${activeDI.name}.`,
  });
};

document
  .querySelectorAll('[data-format]')
  .forEach((b) => (b.onclick = () => formatAnswer(b.dataset.format)));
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
