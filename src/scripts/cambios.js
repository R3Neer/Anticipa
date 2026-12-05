const planBaselines = new Map();

function eventKey(event) {
  return activeDI.id + ':' + event.id;
}

function stepKey(step, index) {
  return step.id ?? 'paso-' + (index + 1);
}

function plannedTime(event, index) {
  const step = event.steps[index];
  if (step.time !== undefined) return step.time;
  if (event.id === 'prado' && index === event.steps.length - 1) return '';
  return step.when.match(/\d{2}:\d{2}/)?.[0] || '11:00';
}

const forecastOptions = {
  clear: 'Despejado',
  cloudy: 'Nublado',
  rain: 'Lluvia prevista',
  storm: 'Tormenta prevista',
  snow: 'Nieve prevista',
};

function forecastLabel(value) {
  return forecastOptions[value] ?? 'Sin previsión';
}

const planFields = {
  title: 'Actividad',
  time: 'Cuándo',
  where: 'Dónde',
  forecast: 'Tiempo previsto',
};

function planSnapshot(event) {
  return Object.fromEntries(
    event.steps.map((step, index) => [
      stepKey(step, index),
      {
        title: step.title,
        time: plannedTime(event, index),
        where: step.where,
        forecast: step.forecast || '',
      },
    ]),
  );
}

function rememberEvent(event) {
  if (currentSession?.role !== 'di' || planBaselines.has(eventKey(event)))
    return;
  planBaselines.set(eventKey(event), planSnapshot(event));
  savePrototypeState();
}

function pendingPlanChanges(event) {
  const before = planBaselines.get(eventKey(event));
  if (!before) return [];

  return Object.entries(planSnapshot(event)).flatMap(([stepId, current]) => {
    const previous = before[stepId];
    if (!previous) return [];
    return Object.keys(planFields)
      .filter(
        (field) =>
          current[field] !== previous[field] &&
          (field !== 'forecast' || previous[field]),
      )
      .map((field) => ({
        stepId,
        field,
        before: previous[field],
        after: current[field],
      }));
  });
}

function rememberFirstForecast(event, index) {
  const step = event.steps[index];
  const baseline = planBaselines.get(eventKey(event))?.[stepKey(step, index)];
  if (baseline && !baseline.forecast && step.forecast)
    baseline.forecast = step.forecast;
}

function acknowledgePlanChanges(event, changes) {
  const baseline = planBaselines.get(eventKey(event));
  for (const {stepId, field, after} of changes) baseline[stepId][field] = after;
  savePrototypeState();
}

function questionsForStep(event, index) {
  const stepId = stepKey(event.steps[index], index);
  return [...records.values()].filter(
    (record) =>
      record.diId === activeDI.id &&
      record.eventId === event.id &&
      record.stepId === stepId &&
      record.seenAnswer !== undefined,
  );
}

function questionKey(topic) {
  return [
    eventKey(selectedEvent),
    stepKey(selectedEvent.steps[stepIndex], stepIndex),
    topic.id,
  ].join(':');
}

function pendingAnswerChanges(event, stepId) {
  return [...records].filter(([key, record]) => {
    if (
      record.diId !== activeDI.id ||
      record.eventId !== event.id ||
      (stepId !== undefined && record.stepId !== stepId) ||
      record.seenAnswer === undefined
    )
      return false;
    const latest =
      corrections.get(key) ||
      publishedHelpQuestion(event, record.stepId, record.id);
    return latest && record.seenAnswer !== latest.answer;
  });
}

function savePrototypeState() {
  const state = {
    users: diUsers,
    alerts: [...eventAlerts],
    baselines: [...planBaselines],
    records: [...records],
    corrections: [...corrections],
    diaries: [...diaries],
  };
  try {
    localStorage.setItem('anticipa_prototype_v1', JSON.stringify(state));
  } catch (error) {
    console.warn(
      'Anticipa no ha podido guardar los cambios en este navegador.',
      error,
    );
  }
}

function restorePrototypeState() {
  try {
    const state = JSON.parse(localStorage.getItem('anticipa_prototype_v1'));
    if (!Array.isArray(state?.users) || state.users.length === 0) return;
    const maps = [
      [eventAlerts, new Map(state.alerts)],
      [planBaselines, new Map(state.baselines)],
      [records, new Map(state.records)],
      [corrections, new Map(state.corrections)],
      [diaries, new Map(state.diaries)],
    ];
    diUsers.splice(0, diUsers.length, ...state.users);
    activeDI = diUsers[0];
    selectedEvent = activeDI.events[0];
    for (const [target, values] of maps) {
      target.clear();
      for (const [key, value] of values) target.set(key, value);
    }
  } catch (error) {
    console.warn(
      'Anticipa no ha podido recuperar los datos de este navegador.',
      error,
    );
  }
}

function renderPendingBadge(container, count, label = 'cambios pendientes') {
  container.querySelector(':scope > .change-count')?.remove();
  if (!count) return;
  const badge = document.createElement('span');
  badge.className = 'notif-badge change-count';
  badge.textContent = count;
  badge.setAttribute('aria-label', count + ' ' + label);
  badge.title = count + ' ' + label;
  container.append(badge);
}
