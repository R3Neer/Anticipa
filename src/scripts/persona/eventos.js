/* ================= EVENTOS Y PASOS (VISTA DI) ================= */
const list = byId('events');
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
      formatDateBold(ev.date) +
      (needsDiary ? ' · Diario por hacer' : '') +
      (active ? ' · Abierto' : '');
  }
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
  stepIndex = positionsByEvent.get(`${activeDI.id}:${event.id}`) || 0;
  updateListSelection();
  renderStep();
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

function stepDetails() {
  const step = selectedEvent.steps[stepIndex];
  const isReturn =
    selectedEvent.id === 'prado' &&
    stepIndex === selectedEvent.steps.length - 1;
  const time = isReturn
    ? publishedReturnTime
    : step.when.match(/\d{2}:\d{2}/)?.[0] || '11:00';
  const hour = time ? Number(time.slice(0, 2)) : NaN;
  const night = hour < 7 || hour >= 20;
  const dayCue = describeTimeOfDay(time, hour, night);
  return {
    ...step,
    time,
    when: time
      ? `${selectedEvent.date} a las ${time} (${dayCue.toLowerCase()}).`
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

function renderArc(step, count) {
  const arcEl = document.querySelector('.sky-arc');
  const w = arcEl?.clientWidth || 544;
  const h = arcEl?.clientHeight || 137.6;
  const insetX = 3;
  const insetY = 3;
  const rx = Math.max(10, w / 2 - insetX);
  const ry = Math.max(10, h - insetY);
  const cx = w / 2;
  const cy = h;

  const arcPoints = Array.from({length: count}, (_, index) => {
    const angle = count > 1 ? (Math.PI * index) / (count - 1) : Math.PI / 2;
    const px = cx - Math.cos(angle) * rx;
    const py = cy - Math.sin(angle) * ry;
    return [(px / w) * 100, (py / h) * 100];
  });
  const setPoint = (el, [x, y]) => {
    el.style.setProperty('--arc-x', x + '%');
    el.style.setProperty('--arc-y', y + '%');
  };
  const stops = arcPoints.map((point, index) => {
    const li = document.createElement('li');
    setPoint(li, point);
    if (index < stepIndex) li.dataset.completed = '';
    return li;
  });
  byId('arc-stations').replaceChildren(...stops);
  const marker = byId('arc-marker');
  marker.textContent = step.night ? '☾' : '☀';
  marker.dataset.night = String(step.night);
  setPoint(marker, arcPoints[stepIndex]);
  byId('timeline').style.setProperty(
    '--arc-position',
    arcPoints[stepIndex][0] + '%',
  );
}

function renderStep() {
  stopSpeech();
  if (!selectedEvent) return;
  const past = selectedEvent.kind === 'pasados';
  byId('event-title').textContent = selectedEvent.name;
  byId('step-view').hidden = past;
  byId('diary-view').hidden = !past;
  if (past) {
    renderDiary();
    return;
  }

  const step = stepDetails();
  const count = selectedEvent.steps.length;
  renderArc(step, count);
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

  const c = changes.get(`${activeDI.id}:${selectedEvent.id}`);
  byId('change-banner').hidden = !c || c.read;
  byId('change-copy').textContent = c
    ? `Antes: ${c.before}. Ahora: ${c.after}. No cambia: ${c.same}.`
    : '';

  byId('prev').setAttribute('aria-disabled', String(stepIndex === 0));
  byId('next').setAttribute('aria-disabled', String(stepIndex + 1 === count));
  setBtnLabel(byId('next'), 'Siguiente');
  byId('progress-label').innerHTML =
    `<strong>Paso ${stepIndex + 1} / ${count}</strong>`;
}

byId('ack-change').onclick = () => {
  changes.get(`${activeDI.id}:${selectedEvent.id}`).read = true;
  renderStep();
};

function moveStep(offset) {
  if (selectedEvent.kind === 'pasados') {
    if (offset > 0 && diaryIndex === diarySections.length - 1) {
      diaries.set(`${activeDI.id}:${selectedEvent.id}`, {
        userName: activeDI.name,
        name: selectedEvent.name,
        rating: byId('summary-rating').textContent,
        feelings: byId('summary-feelings').textContent,
        note: byId('summary-note').textContent,
      });
      byId('diary-status').textContent = '¡Diario guardado!';
      refreshEvents();
      return;
    }
    const updated = diaryIndex + offset;
    if (updated < 0) return;
    diaryIndex = updated;
    byId('diary-status').textContent = '';
    renderDiary();
    return;
  }
  const updated = stepIndex + offset;
  if (updated < 0 || updated >= selectedEvent.steps.length) return;
  stepIndex = updated;
  positionsByEvent.set(`${activeDI.id}:${selectedEvent.id}`, updated);
  renderStep();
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
      b.textContent = `${i + 1}. ${st.title} · ${st.when.match(/\d{2}:\d{2}/)?.[0] || 'Por confirmar'}`;
      b.onclick = () => {
        stepIndex = i;
        positionsByEvent.set(`${activeDI.id}:${selectedEvent.id}`, i);
        byId('plan-dialog').close();
        renderStep();
      };
      return b;
    }),
  );
  byId('plan-dialog').showModal();
};
byId('plan-close').onclick = () => byId('plan-dialog').close();
