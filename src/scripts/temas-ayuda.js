function defaultHelpThemes(event, index) {
  const s = stepDetails(event, index);
  const nextStepTitle = event.steps[index + 1]?.title || 'Terminar el evento';
  const bathAns =
    event.bath ||
    'Todavía no sabemos dónde hay un baño. Se lo hemos preguntado a tu mediador.';
  const bringAns =
    event.bring ||
    (event.id === 'prado'
      ? 'Lleva agua y comida.'
      : 'Todavía no sabemos qué tienes que llevar. Se lo hemos preguntado a tu mediador.');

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
            index === 0 ? s.answer : `Estamos en ${s.where.toLowerCase()}`,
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
          source: event.bath
            ? 'Dato completado por tu mediador.'
            : 'Sin información confirmada.',
          unknown: !event.bath,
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
            : 'Todavía no sabemos la hora. Se lo hemos preguntado a tu mediador.',
          unknown: !s.time,
          source:
            event.steps[index].time !== undefined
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
          unknown: !event.bring && event.id !== 'prado',
        },
      ],
    },
  ];

  return rawThemes;
}

function availableHelpThemes(event, stepId = null, previewIndex = 0) {
  return [
    ...defaultHelpThemes(event, previewIndex),
    ...(event.helpTopics || []).filter(
      (theme) => theme.stepId === null || theme.stepId === stepId,
    ),
  ];
}

function buildHelpThemes(event = selectedEvent, index = stepIndex) {
  const stepId = stepKey(event.steps[index], index);
  const authored = (event.helpQuestions || []).filter(
    (question) => question.stepId === null || question.stepId === stepId,
  );
  return availableHelpThemes(event, stepId, index)
    .map((theme) => ({
      ...theme,
      questions: [
        ...(theme.questions || []),
        ...authored.filter((question) => question.themeId === theme.id),
      ].map((question) => ({...question, themeId: theme.id})),
    }))
    .filter((theme) => theme.questions.length);
}

function publishedHelpQuestion(event, stepId, questionId, {fromHistory = false} = {}) {
  return event.helpQuestions?.find(
    (question) =>
      question.id === questionId &&
      (fromHistory || question.stepId === null || question.stepId === stepId),
  );
}
