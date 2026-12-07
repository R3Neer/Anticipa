const planBaselines = new Map();
const prototypeStateKey = 'anticipa_prototype_v1';
const demoBathQuestionKey = 'carlos:prado:paso-1:bath';
const demoBathAnswer = 'Todavía no sabemos dónde hay un baño. Pregunta a tu acompañante.';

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
  who: 'Con quién',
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
        who: step.who,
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
          previous[field] !== undefined &&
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
      questionStepId(event, record) === stepId &&
      wasQuestionConsulted(record),
  );
}

function wasQuestionConsulted(record) {
  return record.consulted ?? (record.seenAnswer !== null);
}

function questionRecordKey(event, stepId, questionId) {
  return [eventKey(event), stepId, questionId].join(':');
}

function questionKey(topic) {
  return questionRecordKey(
    selectedEvent,
    stepKey(selectedEvent.steps[stepIndex], stepIndex),
    topic.id,
  );
}

function questionStepId(event, record) {
  const index = Number(record.step) - 1;
  return record.stepId ?? (event.steps[index] && stepKey(event.steps[index], index));
}

function latestQuestionReview(event, key, record) {
  return corrections.get(key) ||
    publishedHelpQuestion(event, questionStepId(event, record), record.id, {fromHistory: true});
}

function seenQuestionAnswer(event, key, record) {
  if (!record) return undefined;
  if (!wasQuestionConsulted(record)) return null;
  if (record.seenAnswer !== undefined) return record.seenAnswer;
  // En registros antiguos ya corregidos no quedó guardada la respuesta original.
  return latestQuestionReview(event, key, record) ? null : record.answer;
}

function pendingAnswerChanges(event, stepId) {
  const eventRecords = [...records].filter(([, record]) =>
    record.diId === activeDI.id && record.eventId === event.id,
  );
  const pending = eventRecords.filter(([key, record]) => {
    if (stepId !== undefined && questionStepId(event, record) !== stepId) return false;
    const latest = latestQuestionReview(event, key, record);
    return latest && seenQuestionAnswer(event, key, record) !== latest.answer;
  });
  for (const question of event.helpQuestions ?? []) {
    if (!question.unreadEdit ||
        eventRecords.some(([, record]) => record.id === question.id && wasQuestionConsulted(record))) {
      continue;
    }
    // Una pregunta de todo el evento tiene un solo punto de entrada en el arco.
    const themeStep = event.helpTopics?.find((theme) => theme.id === question.themeId)?.stepId;
    const target = question.stepId ?? themeStep ?? stepKey(event.steps[0], 0);
    if (stepId !== undefined && stepId !== target) continue;
    const key = questionRecordKey(event, target, question.id);
    if (!pending.some(([pendingKey]) => pendingKey === key))
      pending.push([key, {id: question.id, stepId: target, consulted: false}]);
  }
  return pending;
}

function planChangeKind(changes) {
  return changes.some(({field}) => field === 'time') ? 'warning' : 'info';
}

function pendingEventNotice(event) {
  const changes = pendingPlanChanges(event);
  return {
    count: changes.length + pendingAnswerChanges(event).length,
    kind: planChangeKind(changes),
  };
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
    localStorage.setItem(prototypeStateKey, JSON.stringify(state));
  } catch (error) {
    console.warn(
      'Anticipa no ha podido guardar los cambios en este navegador.',
      error,
    );
  }
}

function restorePrototypeState() {
  try {
    const state = JSON.parse(localStorage.getItem(prototypeStateKey));
    if (!Array.isArray(state?.users) || state.users.length === 0) return false;
    const maps = [
      [eventAlerts, new Map(state.alerts?.map(([key, alert]) =>
        [key, Object.assign(eventAlerts.get(key) ?? {}, alert)],
      ))],
      [planBaselines, new Map(state.baselines)],
      [records, new Map(state.records)],
      [corrections, new Map(state.corrections)],
      [diaries, new Map(state.diaries)],
    ];
    const userId = activeDI.id;
    const eventId = selectedEvent?.id;
    // Conserva las referencias del editor y del panel abierto en otras pestañas.
    const users = state.users.map((stored) => {
      const current = diUsers.find((user) => user.id === stored.id);
      if (!current) return stored;
      const events = stored.events.map((event) => {
        const existing = current.events.find((item) => item.id === event.id);
        return existing ? Object.assign(existing, event) : event;
      });
      return Object.assign(current, stored, {events});
    });
    diUsers.splice(0, diUsers.length, ...users);
    activeDI = diUsers.find((user) => user.id === userId) ?? diUsers[0];
    selectedEvent = activeDI.events.find((event) => event.id === eventId) ?? activeDI.events[0];
    for (const [target, values] of maps) {
      target.clear();
      for (const [key, value] of values) target.set(key, value);
    }
    const demo = records.get(demoBathQuestionKey);
    if (demo && demo.consulted === undefined &&
        (demo.seenAnswer == null || demo.seenAnswer === demoBathAnswer)) {
      demo.consulted = false;
    }
    // Las versiones anteriores guardaban el paso sin el campo «Con quién».
    for (const user of diUsers) {
      for (const event of user.events) {
        const baseline = planBaselines.get(user.id + ':' + event.id);
        if (!baseline) continue;
        event.steps.forEach((step, index) => {
          const previous = baseline[stepKey(step, index)];
          if (previous && previous.who === undefined) previous.who = step.who;
        });
      }
    }
    return true;
  } catch (error) {
    console.warn(
      'Anticipa no ha podido recuperar los datos de este navegador.',
      error,
    );
    return false;
  }
}

function renderPendingBadge(container, count, label = 'cambios pendientes', kind = 'info') {
  container.querySelector(':scope > .change-count')?.remove();
  if (!count) return;
  const badge = document.createElement('span');
  badge.className = 'notif-badge change-count';
  badge.dataset.kind = kind;
  badge.textContent = count;
  badge.setAttribute('role', 'img');
  badge.title = label + ': ' + count + (kind === 'warning' ? '. Revisa la hora.' : '');
  badge.setAttribute('aria-label', badge.title);
  container.append(badge);
}
