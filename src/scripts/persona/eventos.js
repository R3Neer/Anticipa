/* ================= EVENTOS Y PASOS (VISTA DI) ================= */
const list = byId('events');
const eventPanel = byId('event-panel');
const eventWorkspace = byId('event-workspace');
const eventRail = eventWorkspace.querySelector('.rail');
let reviewingPastPlan = false;

function isShowingDiary() {
  return selectedEvent.kind === 'pasados' && !reviewingPastPlan;
}

function updatePastPlanToggle() {
  const button = byId('past-plan-toggle');
  const {count, kind} = selectedEvent.kind === 'pasados'
    ? pendingEventNotice(selectedEvent)
    : {count: 0, kind: 'info'};
  button.hidden = !reviewingPastPlan && !count;
  button.textContent = reviewingPastPlan ? 'Volver al diario' : 'Ver cambios';
  renderPendingBadge(button, reviewingPastPlan ? 0 : count, undefined, kind);
}

const eventPanelPointer = createPanelPointer(
  byId('event-pointer'),
  eventPanel,
  () => [...list.querySelectorAll('[data-event]')].find(
    (button) => button.dataset.event === selectedEvent?.id,
  ),
);
const updateBubblePointer = eventPanelPointer.update;

eventRail.addEventListener('scroll', updateBubblePointer, {passive: true});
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
    const {count, kind} = active ? {count: 0} : pendingEventNotice(ev);
    renderPendingBadge(btn, count, undefined, kind);
  }
  updateParticipantFilterBadges();
  updateBubblePointer();
}

function refreshEvents() {
  const filtered = activeDI.events.filter((e) => e.kind === eventFilter);
  list.replaceChildren(...filtered.map(createEventButton));
  updateListSelection();
  updateNotifications();
}

function selectEvent(event, {refreshList = false} = {}) {
  if (!event) return;
  closeHelp(false);
  closePlanMenu();
  reviewingPastPlan = false;
  selectedEvent = event;
  rememberEvent(event);
  stepIndex = positionsByEvent.get(`${activeDI.id}:${event.id}`) || 0;
  if (refreshList) refreshEvents();
  else updateListSelection();
  renderStep();
  updateBubblePointer();
}

for (const btn of document.querySelectorAll('[data-filter]')) {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.filter;
    if (eventFilter === filter) {
      eventPanelPointer.cancelPending();
      return;
    }
    closeHelp(false);
    closePlanMenu();
    const firstEv = activeDI.events.find((e) => e.kind === filter);
    eventPanelPointer.change(() => {
      eventFilter = filter;
      eventRail.scrollTop = 0;
      if (firstEv) selectEvent(firstEv, {refreshList: true});
      else refreshEvents();
    }, {list, panelChanges: Boolean(firstEv && firstEv !== selectedEvent)});
  });
}

list.addEventListener('click', (e) => {
  const entry = e.target.closest('[data-event]');
  if (!entry) return;
  const event = activeDI.events.find((item) => item.id === entry.dataset.event);
  if (!event) return;
  closePlanMenu();
  if (event === selectedEvent) {
    eventPanelPointer.cancelPending();
    closeHelp();
    return;
  }
  closeHelp(false);
  eventPanelPointer.change(() => selectEvent(event));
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

function prepareStepArtwork(art, term) {
  if (!term || art.firstElementChild?.dataset.picto === term) return null;
  const picto = document.createElement('span');
  picto.className = 'picto-slot';
  putPicto(picto, term);
  return picto;
}

function renderArcWeather(icon, destination, {travel, motion, term}) {
  cancelArcWeatherMotion();
  const art = byId('step-art-box');
  const nextPicto = prepareStepArtwork(art, term);
  const currentIcon = arcWeather.firstElementChild?.dataset.weather;
  const start = weatherAngle;
  const iconChanges = currentIcon !== icon;
  const pictoChanges = Boolean(nextPicto && art.firstElementChild && !art.hidden);
  const moves = travel && Math.abs(destination - start) > 0.001;
  const morphs = iconChanges || pictoChanges;
  const startScale = weatherScale;
  const setArtScale = (scale) => art.style.setProperty('--step-art-scale', Math.max(0.04, scale));
  const swapArtwork = () => {
    if (nextPicto && art.firstElementChild !== nextPicto) art.replaceChildren(nextPicto);
  };
  const finish = () => {
    cancelArcWeatherMotion();
    showArcWeather(icon);
    positionArcWeather(destination);
    swapArtwork();
    art.style.removeProperty('--step-art-scale');
  };
  if (!motion || eventReducedMotion.matches || !currentIcon || !(moves || morphs)) {
    finish();
    return;
  }

  const travelTime = moves ? motion.duration * (morphs ? 0.56 : 1) : 0;
  const shrinkTime = (motion.duration - travelTime) * 0.44;
  const expandTime = motion.duration - travelTime - shrinkTime;
  if (travelTime) arc.setAttribute('data-weather-travelling', '');
  else positionArcWeather(destination);
  function frame(now) {
    const elapsed = Math.max(0, now - motion.start);
    if (eventReducedMotion.matches || elapsed >= motion.duration) {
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
      art.style.removeProperty('--step-art-scale');
    } else {
      // El icono solo cambia al estar sobre el punto de destino.
      arc.removeAttribute('data-weather-travelling');
      const morphTime = elapsed - travelTime;
      if (morphTime < shrinkTime) {
        const scale = 1 - morphTime / shrinkTime;
        positionArcWeather(destination, iconChanges ? scale : 1);
        if (pictoChanges) setArtScale(scale);
      } else {
        const scale = (morphTime - shrinkTime) / expandTime;
        showArcWeather(icon);
        positionArcWeather(destination, iconChanges ? scale : 1);
        swapArtwork();
        if (pictoChanges) setArtScale(scale);
      }
    }
    weatherFrame = requestAnimationFrame(frame);
  }
  weatherFrame = requestAnimationFrame(frame);
}

function renderArc(step, count, {travel = false, motion = null, keepMotion = false} = {}) {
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
  const stations = byId('arc-stations');
  const placeStation = (station, index) => {
    const [x, y] = arcPointAt(angleForStep(index));
    station.style.setProperty('--arc-x', x + '%');
    station.style.setProperty('--arc-y', y + '%');
  };
  if (keepMotion && stations.children.length === count) {
    [...stations.children].forEach(placeStation);
    if (weatherFrame !== null) positionArcWeather(weatherAngle, weatherScale);
    else positionArcWeather(angleForStep(stepIndex));
    return;
  }

  const focusedStep = document.activeElement?.dataset.arcStep;
  const planChanges = pendingPlanChanges(selectedEvent);
  const answerChanges = pendingAnswerChanges(selectedEvent);
  const stops = Array.from({length: count}, (_, index) => {
    const li = document.createElement('li');
    placeStation(li, index);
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
    const stepChanges = planChanges.filter((change) => change.stepId === id);
    const count = stepChanges.length +
      answerChanges.filter(([, record]) => questionStepId(selectedEvent, record) === id).length;
    const pending = index === stepIndex ? 0 : count;
    const kind = planChangeKind(stepChanges);
    const label = 'Paso ' + (index + 1) + ': ' + eventStep.title +
      (pending ? '. Cambios pendientes: ' + pending : '') +
      (pending && kind === 'warning' ? '. Revisa la hora.' : '');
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
    li.toggleAttribute('data-pending', pending > 0);
    renderPendingBadge(button, pending, undefined, kind);
    li.append(button);
    return li;
  });
  stations.replaceChildren(...stops);
  if (focusedStep !== undefined)
    stops[Number(focusedStep)]?.firstElementChild.focus({preventScroll: true});
  renderArcWeather(stepWeatherIcon(step), angleForStep(stepIndex), {
    travel,
    motion,
    term: activityTerm(step),
  });
}

new ResizeObserver(() => {
  if (arc.clientWidth && selectedEvent?.steps.length) {
    renderArc(stepDetails(), selectedEvent.steps.length, {keepMotion: true});
  }
}).observe(arc);

function renderStep({animateArc = false, motion = null} = {}) {
  stopSpeech();
  if (!selectedEvent) return;
  cancelWizardSlide(byId('diary-view'));
  const previousDetails = captureStepDetails(motion);
  byId('guided-body').scrollTop = 0;
  const diary = isShowingDiary();
  byId('event-title').textContent = selectedEvent.name;
  byId('step-view').hidden = diary;
  byId('diary-view').hidden = !diary;
  byId('overview').hidden = diary;
  updatePastPlanToggle();
  if (diary) {
    cancelArcWeatherMotion();
    byId('step-art-box').style.removeProperty('--step-art-scale');
    renderDiary();
    return;
  }

  const step = stepDetails();
  const count = selectedEvent.steps.length;
  byId('step-art-box').hidden = activeDI.profile.visual === 'no';
  renderArc(step, count, {travel: animateArc, motion});
  byId('step-heading').textContent = step.title;
  byId('step-when').innerHTML = formatDateBold(step.when);
  byId('step-where').textContent = step.where;
  byId('step-who').textContent = step.who;

  renderStepChanges(step);
  slideStepDetails(previousDetails);
  byId('prev').setAttribute('aria-disabled', String(stepIndex === 0));
  byId('next').setAttribute('aria-disabled', String(stepIndex + 1 === count));
  setBtnLabel(byId('next'), 'Siguiente');
  renderStepCounter(stepIndex + 1, count, {animate: animateArc});
}

let displayedPlanChanges = [];

function changeValue(field, value) {
  if (field === 'forecast') return forecastLabel(value);
  return value || 'Por confirmar';
}

function renderChangeSummary(summary, change, prefix = '') {
  summary.hidden = !change;
  summary.dataset.kind = change?.field === 'time' ? 'warning' : 'info';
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
    who: 'step-who-label',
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
    const kind = field === 'time' ? 'warning' : 'info';
    renderPendingBadge(byId(target), Number(Boolean(change)), undefined, kind);
    renderChangeSummary(byId('step-' + field + '-change'), change);
  }
  renderChangeSummary(
    byId('step-forecast-change'),
    byField.get('forecast'),
    'Cambió la previsión. ',
  );
  renderPendingBadge(byId('step-forecast-change'), Number(byField.has('forecast')));
  const banner = byId('change-banner');
  banner.hidden = !displayedPlanChanges.length;
  banner.dataset.kind = planChangeKind(displayedPlanChanges);
  byId('change-title').textContent = byField.has('time')
    ? 'Ha cambiado la hora de este paso'
    : 'Este paso ha cambiado';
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
  updateListSelection();
}

byId('ack-change').onclick = () => {
  acknowledgePlanChanges(selectedEvent, displayedPlanChanges);
  renderStep();
  byId('step-heading').focus();
};

byId('past-plan-toggle').onclick = () => {
  eventPanelPointer.change(() => {
    reviewingPastPlan = !reviewingPastPlan;
    renderStep();
    const heading = isShowingDiary() ? 'diary-title' : 'step-heading';
    byId(heading).focus({preventScroll: true});
  });
};

function goToStep(index) {
  const direction = Math.sign(index - stepIndex);
  const motion = createEventMotion(direction);
  stepIndex = index;
  positionsByEvent.set(eventKey(selectedEvent), index);
  renderStep({animateArc: true, motion});
}

function moveStep(offset) {
  if (isShowingDiary()) {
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

/* Desplegable «Todo el plan» */
const planMenu = byId('plan-menu');
const planTrigger = byId('overview');

function closePlanMenu() {
  if (planMenu.matches(':popover-open')) planMenu.hidePopover();
}

function positionPlanMenu() {
  const anchor = planTrigger.getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const viewportWidth = document.documentElement.clientWidth;
  const gutter = 0.75 * rem;
  const width = Math.min(23 * rem, viewportWidth - 2 * gutter);
  const left = Math.max(gutter, Math.min(anchor.right - width, viewportWidth - gutter - width));
  const top = anchor.bottom + 0.65 * rem;
  const arrow = Math.min(width - gutter, Math.max(gutter, anchor.left + anchor.width / 2 - left));

  planMenu.style.setProperty('--plan-left', left + 'px');
  planMenu.style.setProperty('--plan-top', top + 'px');
  planMenu.style.setProperty('--plan-width', width + 'px');
  planMenu.style.setProperty('--plan-height', Math.max(0, window.innerHeight - top - gutter) + 'px');
  planMenu.style.setProperty('--plan-arrow', arrow + 'px');
}

planMenu.addEventListener('beforetoggle', (event) => {
  if (event.newState !== 'open') return;
  if (!selectedEvent || isShowingDiary()) {
    event.preventDefault();
    return;
  }

  if (window.innerHeight - planTrigger.getBoundingClientRect().bottom < 160) {
    planTrigger.scrollIntoView({block: 'center', behavior: 'instant'});
  }
  positionPlanMenu();
  const changes = pendingPlanChanges(selectedEvent);
  const items = selectedEvent.steps.map((step, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.className = 'action';
    button.type = 'button';
    const time = plannedTime(selectedEvent, index) || 'Por confirmar';
    button.textContent = `${index + 1}. ${step.title} · ${time}`;
    if (index === stepIndex) button.setAttribute('aria-current', 'step');

    const id = stepKey(step, index);
    const stepChanges = changes.filter((change) => change.stepId === id);
    const count = stepChanges.length + pendingAnswerChanges(selectedEvent, id).length;
    renderPendingBadge(button, count, undefined, planChangeKind(stepChanges));
    button.onclick = () => {
      closePlanMenu();
      goToStep(index);
      byId('step-heading').focus({preventScroll: true});
    };
    item.append(button);
    return item;
  });
  byId('plan-list').replaceChildren(...items);
});

function syncPlanMenuPosition() {
  if (planMenu.matches(':popover-open')) positionPlanMenu();
}

window.addEventListener('resize', syncPlanMenuPosition);
window.addEventListener('scroll', syncPlanMenuPosition, {capture: true, passive: true});
