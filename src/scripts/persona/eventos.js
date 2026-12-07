/* ================= EVENTOS Y PASOS (VISTA DI) ================= */
const list = byId('events');
const eventPanel = byId('event-panel');
const eventWorkspace = byId('event-workspace');

function updateBubblePointer() {
  if (matchMedia('(max-width: 46rem)').matches) {
    eventPanel.style.removeProperty('--event-bubble-pointer-y');
    return;
  }

  const selectedButton = [...list.querySelectorAll('[data-event]')].find(
    (button) => button.dataset.event === selectedEvent?.id,
  );
  if (!selectedButton) {
    eventPanel.style.removeProperty('--event-bubble-pointer-y');
    return;
  }

  const buttonRect = selectedButton.getBoundingClientRect();
  const panelRect = eventPanel.getBoundingClientRect();
  const min = 16;
  const max = Math.max(min, panelRect.height - min);
  const center = buttonRect.top + buttonRect.height / 2 - panelRect.top;
  const top = Math.min(max, Math.max(min, center));
  eventPanel.style.setProperty('--event-bubble-pointer-y', `${top}px`);
}

eventWorkspace
  .querySelector('.rail')
  .addEventListener('scroll', updateBubblePointer, {passive: true});
window.addEventListener('resize', updateBubblePointer);
const bubblePointerObserver = new ResizeObserver(updateBubblePointer);
bubblePointerObserver.observe(eventWorkspace);
bubblePointerObserver.observe(eventPanel);

function inferEventCoverTerm(ev) {
  if (ev.coverTerm) return ev.coverTerm;
  const t = ev.name.toLowerCase();
  if (/museo|prado|cuadro/.test(t)) return 'museo';
  if (/parque/.test(t)) return 'parque';
  if (/biblioteca|libro/.test(t)) return 'biblioteca';
  if (/piscina|natación|nadar/.test(t)) return 'piscina';
  if (/cine|película/.test(t)) return 'cine';
  if (/planetario|estrella/.test(t)) return 'planeta';
  return 'calendario';
}

function createEventButton(event) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'entry';
  btn.dataset.event = event.id;
  btn.setAttribute('aria-controls', 'event-panel');
  const needsDiary =
    event.kind === 'pasados' && !diaries.has(`${activeDI.id}:${event.id}`);

  const textWrap = document.createElement('span');
  textWrap.className = 'entry-text';
  const titleEl = document.createElement('strong');
  titleEl.className = 'ev-title';
  titleEl.textContent = event.name;
  const subEl = document.createElement('small');
  subEl.innerHTML =
    formatDateBold(event.date) + (needsDiary ? ' · Diario por hacer' : '');
  textWrap.append(titleEl, subEl);

  const thumb = document.createElement('span');
  thumb.className = 'event-preview-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  if (event.coverImg) {
    const img = document.createElement('img');
    img.className = 'custom-ev-img';
    img.src = event.coverImg;
    img.alt = '';
    thumb.append(img);
  } else {
    thumb.append(slot(inferEventCoverTerm(event)));
  }

  btn.append(textWrap, thumb);
  const li = document.createElement('li');
  li.append(btn);
  return li;
}

function updateListSelection() {
  for (const btn of list.querySelectorAll('[data-event]')) {
    const ev = activeDI.events.find((c) => c.id === btn.dataset.event);
    if (!ev) continue;
    const active = ev === selectedEvent;
    const needsDiary =
      ev.kind === 'pasados' && !diaries.has(`${activeDI.id}:${ev.id}`);
    btn.setAttribute('aria-pressed', String(active));
    btn.querySelector('small').innerHTML =
      formatDateBold(ev.date) + (needsDiary ? ' · Diario por hacer' : '');
    renderPendingBadge(
      btn,
      pendingPlanChanges(ev).length + pendingAnswerChanges(ev).length,
    );
  }
  updateBubblePointer();
}

function refreshEvents() {
  const filtered = activeDI.events.filter((e) => e.kind === eventFilter);
  list.replaceChildren(...filtered.map(createEventButton));
  updateListSelection();
  updateNotifications();
}

function selectEvent(event) {
  if (!event) return;
  selectedEvent = event;
  rememberEvent(event);
  stepIndex = positionsByEvent.get(`${activeDI.id}:${event.id}`) || 0;
  updateListSelection();
  renderStep();
  updateBubblePointer();
}

for (const btn of document.querySelectorAll('[data-filter]')) {
  btn.addEventListener('click', () => {
    if (eventFilter === btn.dataset.filter) return;
    eventFilter = btn.dataset.filter;
    document
      .querySelectorAll('[data-filter]')
      .forEach((p) => p.setAttribute('aria-pressed', String(p === btn)));
    refreshEvents();
    const firstEv = activeDI.events.find((e) => e.kind === eventFilter);
    if (firstEv) selectEvent(firstEv);
  });
}

list.addEventListener('click', (e) => {
  const entry = e.target.closest('[data-event]');
  if (!entry || selectedEvent?.id === entry.dataset.event) return;
  selectEvent(activeDI.events.find((c) => c.id === entry.dataset.event));
});

function stepDetails(event = selectedEvent, index = stepIndex) {
  const step = event.steps[index];
  const time = plannedTime(event, index);
  const hour = time ? Number(time.slice(0, 2)) : NaN;
  const night = hour < 7 || hour >= 20;
  const dayCue = describeTimeOfDay(time, hour, night);
  return {
    ...step,
    time,
    when: time
      ? `${event.date} a las ${time} (${dayCue.toLowerCase()}).`
      : 'Hora por confirmar.',
    night,
    dayCue,
  };
}

function describeTimeOfDay(time, hour, night) {
  if (!time) return 'Por confirmar';
  if (night) return 'Por la noche';
  if (hour < 12) return 'Por la mañana';
  if (hour < 14) return 'Al mediodía';
  return 'Por la tarde';
}

function setBtnLabel(button, text) {
  const lbl = button.querySelector('.btn-label');
  if (lbl) lbl.textContent = text;
  else button.textContent = text;
}

const arc = document.querySelector('.sky-arc');
const arcWeather = byId('arc-weather');
const arcReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let arcPointAt;
let weatherAngle;
let weatherScale = 1;
let weatherFrame = null;

function positionArcWeather(angle, scale = 1) {
  weatherAngle = angle;
  weatherScale = scale;
  const [x, y] = arcPointAt(angle);
  arcWeather.style.setProperty('--arc-x', x + '%');
  arcWeather.style.setProperty('--arc-y', y + '%');
  arcWeather.style.setProperty('--weather-scale', scale);
}

function showArcWeather(icon) {
  if (arcWeather.firstElementChild?.dataset.weather !== icon) {
    arcWeather.replaceChildren(weatherIcon(icon));
  }
}

function cancelArcWeatherMotion() {
  if (weatherFrame !== null) cancelAnimationFrame(weatherFrame);
  weatherFrame = null;
  arc.removeAttribute('data-weather-travelling');
}

function renderArcWeather(icon, destination, animate) {
  cancelArcWeatherMotion();
  const currentIcon = arcWeather.firstElementChild?.dataset.weather;
  const start = weatherAngle;
  const distance = Math.abs(destination - start);
  const iconChanges = currentIcon !== icon;
  const travelTime = distance > 0.001 ? 230 + (distance / Math.PI) * 235 : 0;
  const shrinkTime = iconChanges ? 120 : 0;
  const expandTime = iconChanges ? 155 : 0;
  const startScale = weatherScale;
  const finish = () => {
    cancelArcWeatherMotion();
    showArcWeather(icon);
    positionArcWeather(destination);
  };
  if (!animate || arcReducedMotion.matches || !currentIcon || !travelTime) {
    finish();
    return;
  }

  const started = performance.now();
  arc.setAttribute('data-weather-travelling', '');
  function frame(now) {
    const elapsed = now - started;
    if (arcReducedMotion.matches || elapsed >= travelTime + shrinkTime + expandTime) {
      finish();
      return;
    }

    if (elapsed < travelTime) {
      const progress = elapsed / travelTime;
      const eased = progress * progress * (3 - 2 * progress);
      positionArcWeather(
        start + (destination - start) * eased,
        startScale + (1 - startScale) * Math.min(elapsed / 90, 1),
      );
    } else {
      // El icono solo cambia al estar sobre el punto de destino.
      arc.removeAttribute('data-weather-travelling');
      const morphTime = elapsed - travelTime;
      if (morphTime < shrinkTime) {
        positionArcWeather(destination, 1 - morphTime / shrinkTime);
      } else {
        showArcWeather(icon);
        positionArcWeather(destination, (morphTime - shrinkTime) / expandTime);
      }
    }
    weatherFrame = requestAnimationFrame(frame);
  }
  weatherFrame = requestAnimationFrame(frame);
}

function renderArc(step, count, {animate = false, keepMotion = false} = {}) {
  const w = arc.clientWidth || 544;
  const h = arc.clientHeight || 192;
  const insetX = 25;
  const topClearance = 36;
  const bottomClearance = parseFloat(
    getComputedStyle(arc).getPropertyValue('--arc-end-clearance'),
  );
  const rx = Math.max(1, w / 2 - insetX);
  const ry = Math.max(1, h - topClearance - bottomClearance);
  const cx = w / 2;
  const cy = h - bottomClearance;
  byId('arc-cutout').setAttribute('viewBox', `0 0 ${w} ${h}`);
  byId('arc-cut-path').setAttribute(
    'd',
    `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`,
  );

  const angleForStep = (index) =>
    count > 1 ? (Math.PI * index) / (count - 1) : Math.PI / 2;
  arcPointAt = (angle) => {
    const px = cx - Math.cos(angle) * rx;
    const py = cy - Math.sin(angle) * ry;
    return [(px / w) * 100, (py / h) * 100];
  };
  const focusedStep = document.activeElement?.dataset.arcStep;
  const planChanges = pendingPlanChanges(selectedEvent);
  const answerChanges = pendingAnswerChanges(selectedEvent);
  const stops = Array.from({length: count}, (_, index) => {
    const [x, y] = arcPointAt(angleForStep(index));
    const li = document.createElement('li');
    li.style.setProperty('--arc-x', x + '%');
    li.style.setProperty('--arc-y', y + '%');
    li.toggleAttribute('data-completed', index < stepIndex);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'arc-station';
    button.dataset.arcStep = index;
    const eventStep = selectedEvent.steps[index];
    const id = stepKey(eventStep, index);
    const forecast = eventStep.forecast
      ? 'Previsión de ejemplo: ' + forecastLabel(eventStep.forecast)
      : '';
    const label = 'Paso ' + (index + 1) + ': ' + eventStep.title;
    button.setAttribute(
      'aria-label',
      forecast ? label + '. ' + forecast : label,
    );
    if (forecast) button.title = forecast;
    if (index === stepIndex) {
      button.setAttribute('aria-current', 'step');
      if (
        planChanges.some(
          (change) => change.stepId === id && change.field === 'forecast',
        )
      ) {
        button.setAttribute('aria-describedby', 'step-forecast-change');
      }
    }
    button.onclick = () => goToStep(index);
    const count =
      planChanges.filter((change) => change.stepId === id).length +
      answerChanges.filter(([, record]) => record.stepId === id).length;
    li.toggleAttribute('data-pending', count > 0);
    renderPendingBadge(button, count);
    li.append(button);
    return li;
  });
  const stations = byId('arc-stations');
  stations.replaceChildren(...stops);
  if (focusedStep !== undefined)
    stops[Number(focusedStep)]?.firstElementChild.focus({preventScroll: true});
  if (keepMotion && weatherFrame !== null) {
    positionArcWeather(weatherAngle, weatherScale);
  } else {
    renderArcWeather(stepWeatherIcon(step), angleForStep(stepIndex), animate);
  }
}

new ResizeObserver(() => {
  if (arc.clientWidth && selectedEvent?.steps.length) {
    renderArc(stepDetails(), selectedEvent.steps.length, {keepMotion: true});
  }
}).observe(arc);

function renderStep({animateArc = false} = {}) {
  stopSpeech();
  if (!selectedEvent) return;
  byId('guided-body').scrollTop = 0;
  const past = selectedEvent.kind === 'pasados';
  byId('event-title').textContent = selectedEvent.name;
  byId('step-view').hidden = past;
  byId('diary-view').hidden = !past;
  byId('overview').hidden = past;
  if (past) {
    cancelArcWeatherMotion();
    renderDiary();
    return;
  }

  const step = stepDetails();
  const count = selectedEvent.steps.length;
  renderArc(step, count, {animate: animateArc});
  byId('step-heading').textContent = step.title;
  byId('step-when').innerHTML = formatDateBold(step.when);
  byId('step-where').textContent = step.where;
  byId('step-who').textContent = step.who;

  const art = byId('step-art-box');
  art.hidden = activeDI.profile.visual === 'no';
  let holder = art.querySelector('.picto-slot');
  if (!holder) {
    holder = document.createElement('span');
    holder.className = 'picto-slot';
    art.append(holder);
  }
  putPicto(holder, activityTerm(step));

  renderStepChanges(step);
  byId('prev').setAttribute('aria-disabled', String(stepIndex === 0));
  byId('next').setAttribute('aria-disabled', String(stepIndex + 1 === count));
  setBtnLabel(byId('next'), 'Siguiente');
  byId('progress-label').innerHTML =
    `<strong>Paso ${stepIndex + 1} / ${count}</strong>`;
}

let displayedPlanChanges = [];

function changeValue(field, value) {
  if (field === 'forecast') return forecastLabel(value);
  return value || 'Por confirmar';
}

function renderChangeSummary(summary, change, prefix = '') {
  summary.hidden = !change;
  summary.textContent = change
    ? prefix +
      'Antes: ' +
      changeValue(change.field, change.before) +
      ' · Ahora: ' +
      changeValue(change.field, change.after)
    : '';
}

function renderStepChanges(step) {
  const changeTargets = {
    title: 'step-title-badge',
    time: 'step-when-label',
    where: 'step-where-label',
  };
  const id = stepKey(step, stepIndex);
  displayedPlanChanges = pendingPlanChanges(selectedEvent).filter(
    (change) => change.stepId === id,
  );
  const byField = new Map(
    displayedPlanChanges.map((change) => [change.field, change]),
  );
  for (const [field, target] of Object.entries(changeTargets)) {
    const change = byField.get(field);
    renderPendingBadge(byId(target), Number(Boolean(change)));
    renderChangeSummary(byId('step-' + field + '-change'), change);
  }
  renderChangeSummary(
    byId('step-forecast-change'),
    byField.get('forecast'),
    'Cambió la previsión. ',
  );
  byId('change-banner').hidden = !displayedPlanChanges.length;
  const note = byId('change-copy');
  note.hidden = !step.unchangedNote;
  note.textContent = step.unchangedNote
    ? 'Qué se mantiene: ' + step.unchangedNote
    : '';

  refreshAnswerBadges();
}

function refreshAnswerBadges() {
  const id = stepKey(selectedEvent.steps[stepIndex], stepIndex);
  renderPendingBadge(
    byId('help-open'),
    pendingAnswerChanges(selectedEvent, id).length,
    'respuestas actualizadas',
  );
  renderPendingBadge(
    byId('overview'),
    pendingPlanChanges(selectedEvent).length +
      pendingAnswerChanges(selectedEvent).length,
  );
  updateListSelection();
}

byId('ack-change').onclick = () => {
  acknowledgePlanChanges(selectedEvent, displayedPlanChanges);
  renderStep();
  byId('step-heading').focus();
};

function goToStep(index) {
  const animateArc = index !== stepIndex;
  stepIndex = index;
  positionsByEvent.set(eventKey(selectedEvent), index);
  renderStep({animateArc});
}

function moveStep(offset) {
  if (selectedEvent.kind === 'pasados') {
    if (offset > 0 && diaryIndex === diarySections.length - 1) {
      const key = eventKey(selectedEvent);
      const previous = diaries.get(key);
      const entry = {
        userName: activeDI.name,
        name: selectedEvent.name,
        rating: byId('summary-rating').textContent,
        feelings: byId('summary-feelings').textContent,
        missed: readDiaryDraft().missed,
        note: readDiaryDraft().note,
      };
      const changed =
        !previous ||
        entry.rating !== previous.rating ||
        entry.feelings !== previous.feelings ||
        String(entry.missed) !== String(previous.missed) ||
        entry.note !== previous.note;
      diaries.set(key, {
        ...entry,
        pendingReview: changed || Boolean(previous?.pendingReview),
      });
      savePrototypeState();
      byId('diary-status').textContent = '¡Diario guardado!';
      refreshEvents();
      return;
    }
    goToDiaryStep(diaryIndex + offset);
    return;
  }
  const updated = stepIndex + offset;
  if (updated < 0 || updated >= selectedEvent.steps.length) return;
  goToStep(updated);
}
byId('prev').addEventListener('click', () => moveStep(-1));
byId('next').addEventListener('click', () => moveStep(1));

/* DIÁLOGO TODO EL PLAN */
byId('overview').onclick = () => {
  const l = byId('plan-list');
  l.replaceChildren(
    ...selectedEvent.steps.map((st, i) => {
      const b = document.createElement('button');
      b.className = 'action';
      b.textContent =
        i +
        1 +
        '. ' +
        st.title +
        ' · ' +
        (plannedTime(selectedEvent, i) || 'Por confirmar');
      const id = stepKey(st, i);
      const count =
        pendingPlanChanges(selectedEvent).filter(
          (change) => change.stepId === id,
        ).length + pendingAnswerChanges(selectedEvent, id).length;
      renderPendingBadge(b, count);
      b.onclick = () => {
        byId('plan-dialog').close();
        if (selectedEvent.kind !== 'pasados') goToStep(i);
      };
      return b;
    }),
  );
  byId('plan-dialog').showModal();
};
byId('plan-close').onclick = () => byId('plan-dialog').close();
