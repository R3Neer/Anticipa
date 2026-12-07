/* ================= INICIALIZACIÓN DE CARAS FIJAS EN EL DIARIO ================= */
function initDiaryFaces() {
  const ratings = ['Muy mal', 'Mal', 'Neutral', 'Bien', 'Muy bien'];
  byId('diary-rating-options').innerHTML = ratings
    .map(
      (r) => `
    <label class="paper-choice">
      ${emotionSVGs[r]}
      <span>${r}</span>
      <input class="sr-only" type="radio" name="rating" value="${r}" ${r === 'Bien' ? 'checked' : ''}>
      <span class="diary-choice-state" aria-hidden="true">Elegido</span>
    </label>
  `,
    )
    .join('');

  const emotions = ['Alegría', 'Tranquilidad', 'Nervios', 'Sorpresa'];
  byId('diary-emotions-options').innerHTML = emotions
    .map(
      (em) => `
    <label class="paper-choice">
      <input type="checkbox" name="feeling" value="${em}">
      ${emotionSVGs[em]}
      <span>${em}</span>
    </label>
  `,
    )
    .join('');

  byId('diary-missed-options').replaceChildren(
    ...missedOptions.map(([label, term]) => {
      const wrap = document.createElement('label');
      wrap.className = 'paper-choice';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'sr-only';
      input.name = 'missed';
      input.value = label;
      const icon = document.createElement('span');
      icon.className = 'missed-icon';
      icon.setAttribute('aria-hidden', 'true');
      putPicto(icon, term);
      const text = document.createElement('span');
      text.textContent = label;
      const state = document.createElement('span');
      state.className = 'diary-choice-state';
      state.setAttribute('aria-hidden', 'true');
      state.textContent = 'Elegido';
      wrap.append(input, icon, text, state);
      return wrap;
    }),
  );
  // «Nada» es excluyente con el resto de opciones.
  byId('diary-missed-options').addEventListener('change', (event) => {
    const input = event.target;
    if (input.name !== 'missed' || !input.checked) return;
    document.querySelectorAll('input[name="missed"]').forEach((other) => {
      if (other === input) return;
      if (input.value === missedNothing || other.value === missedNothing)
        other.checked = false;
    });
  });
  byId('diary-rating-options')
    .querySelectorAll('input')
    .forEach((inp) => {
      inp.addEventListener('change', renderDiary);
    });
}

const missedNothing = 'Nada, lo sabía todo';
const missedOptions = [
  ['Dónde comer', 'comer'],
  ['Si había baño', 'baño'],
  ['A qué hora volvía', 'reloj'],
  ['Qué tenía que llevar', 'mochila'],
  ['Quién venía', 'grupo de personas'],
  ['Qué íbamos a hacer', 'actividad'],
  [missedNothing, 'bien'],
];
const diaryTitles = [
  '¿Cómo te ha ido?',
  '¿Cómo te has sentido?',
  '¿Qué te habría gustado saber antes?',
  'Tu diario',
  'Resumen de tu diario',
];
const diarySections = [
  'diary-rating',
  'diary-feelings',
  'diary-missed',
  'diary-notes',
  'diary-summary',
];

const diaryDrafts = new Map();
let displayedDiaryKey;

function readDiaryDraft() {
  return {
    rating:
      document.querySelector('input[name="rating"]:checked')?.value || 'Bien',
    feelings: Array.from(
      document.querySelectorAll('input[name="feeling"]:checked'),
      (input) => input.value,
    ),
    missed: Array.from(
      document.querySelectorAll('input[name="missed"]:checked'),
      (input) => input.value,
    ),
    note: byId('diary-text').value,
  };
}

function loadDiaryDraft() {
  const key = eventKey(selectedEvent);
  if (displayedDiaryKey === key) return;
  if (displayedDiaryKey !== undefined)
    diaryDrafts.set(displayedDiaryKey, readDiaryDraft());
  displayedDiaryKey = key;
  const saved = diaries.get(key);
  const draft = diaryDrafts.get(key) || {
    rating: saved?.rating || 'Bien',
    feelings: saved?.feelings?.split(', ') || [],
    missed: saved?.missed || [],
    note: saved?.note || '',
  };
  document.querySelectorAll('input[name="rating"]').forEach((input) => {
    input.checked = input.value === draft.rating;
  });
  document.querySelectorAll('input[name="feeling"]').forEach((input) => {
    input.checked = draft.feelings.includes(input.value);
  });
  document.querySelectorAll('input[name="missed"]').forEach((input) => {
    input.checked = (draft.missed || []).includes(input.value);
  });
  byId('diary-text').value = draft.note;
}

const diaryNoteSegments = new Intl.Segmenter('es', {granularity: 'grapheme'});
const diaryNotePreviewLimit = 160;

function diaryNotePreview(note) {
  const oneLine = note.replace(/\s+/gu, ' ').trim();
  let length = 0;
  for (const {index} of diaryNoteSegments.segment(oneLine)) {
    if (++length > diaryNotePreviewLimit)
      return oneLine.slice(0, index).trimEnd() + '…';
  }
  return oneLine || 'Sin nota';
}

function goToDiaryStep(index) {
  if (
    index < 0 ||
    index >= diarySections.length ||
    selectedEvent.kind !== 'pasados'
  )
    return;
  slideWizardStep(byId('diary-view'), Math.sign(index - diaryIndex), () => {
    diaryIndex = index;
    byId('guided-body').scrollTop = 0;
    byId('diary-status').textContent = '';
    renderDiary({animateCounter: true});
    byId('diary-title').focus({preventScroll: true});
  });
}

document.querySelectorAll('[data-diary-step]').forEach((button) => {
  button.onclick = () => goToDiaryStep(Number(button.dataset.diaryStep));
});

const diaryTextarea = byId('diary-text');
const supportsFieldSizing = CSS.supports('field-sizing', 'content');

function fitDiaryTextarea() {
  if (supportsFieldSizing || !diaryTextarea.clientWidth) return;
  const scroll = diaryTextarea.scrollTop;
  diaryTextarea.style.blockSize = '0px';
  const border = diaryTextarea.offsetHeight - diaryTextarea.clientHeight;
  diaryTextarea.style.blockSize = diaryTextarea.scrollHeight + border + 'px';
  diaryTextarea.scrollTop = scroll;
}

if (!supportsFieldSizing) {
  diaryTextarea.addEventListener('input', fitDiaryTextarea);
  new ResizeObserver(fitDiaryTextarea).observe(byId('guided-body'));
}

function renderDiary({animateCounter = false} = {}) {
  loadDiaryDraft();
  const {rating, feelings, missed, note} = readDiaryDraft();
  byId('diary-title').textContent = diaryTitles[diaryIndex];
  document.querySelectorAll('.diary-phases li').forEach((phase, index) => {
    if (index === diaryIndex) phase.setAttribute('aria-current', 'step');
    else phase.removeAttribute('aria-current');
  });
  byId('diary-face-preview').innerHTML =
    emotionSVGs[rating] || emotionSVGs['Bien'];
  diarySections.forEach((id, idx) => {
    byId(id).hidden = idx !== diaryIndex;
  });
  fitDiaryTextarea();
  byId('summary-rating').textContent = rating;
  byId('summary-feelings').textContent =
    feelings.join(', ') || 'Sin emociones anotadas';
  byId('summary-missed').textContent =
    missed.join(', ') || 'Sin marcar';
  byId('summary-note').textContent = diaryNotePreview(note);
  byId('prev').setAttribute('aria-disabled', String(diaryIndex === 0));
  byId('next').setAttribute('aria-disabled', 'false');
  setBtnLabel(
    byId('next'),
    diaryIndex === diarySections.length - 1 ? 'Guardar diario' : 'Siguiente',
  );
  renderStepCounter(diaryIndex + 1, diarySections.length, {diary: true, animate: animateCounter});
}
