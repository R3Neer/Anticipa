/* ================= INICIALIZACIÓN DE CARAS FIJAS EN EL DIARIO ================= */
function initDiaryFaces() {
  const ratings = ['Muy mal', 'Mal', 'Bien', 'Muy bien'];
  byId('diary-rating-options').innerHTML = ratings
    .map(
      (r, i) => `
    <label>
      ${emotionSVGs[r]}
      <span>${r}</span>
      <input type="radio" name="rating" value="${r}" ${i === 2 ? 'checked' : ''}>
    </label>
  `,
    )
    .join('');

  const emotions = ['Alegría', 'Tranquilidad', 'Nervios', 'Sorpresa'];
  byId('diary-emotions-options').innerHTML = emotions
    .map(
      (em) => `
    <label>
      <input type="checkbox" name="feeling" value="${em}">
      ${emotionSVGs[em]}
      <span>${em}</span>
    </label>
  `,
    )
    .join('');

  byId('diary-rating-options')
    .querySelectorAll('input')
    .forEach((inp) => {
      inp.addEventListener('change', renderDiary);
    });
}

const diaryTitles = [
  '¿Cómo te ha ido?',
  '¿Cómo te has sentido?',
  'Tu diario',
  'Resumen de tu diario',
];
const diarySections = [
  'diary-rating',
  'diary-feelings',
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
    note: saved?.note || '',
  };
  document.querySelectorAll('input[name="rating"]').forEach((input) => {
    input.checked = input.value === draft.rating;
  });
  document.querySelectorAll('input[name="feeling"]').forEach((input) => {
    input.checked = draft.feelings.includes(input.value);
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
  diaryIndex = index;
  byId('guided-body').scrollTop = 0;
  byId('diary-status').textContent = '';
  renderDiary();
  byId('diary-title').focus({preventScroll: true});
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

function renderDiary() {
  loadDiaryDraft();
  const {rating, feelings, note} = readDiaryDraft();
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
  byId('summary-note').textContent = diaryNotePreview(note);
  byId('prev').setAttribute('aria-disabled', String(diaryIndex === 0));
  byId('next').setAttribute('aria-disabled', 'false');
  setBtnLabel(
    byId('next'),
    diaryIndex === diarySections.length - 1 ? 'Guardar diario' : 'Siguiente',
  );
  byId('progress-label').innerHTML =
    `<strong>Diario · Paso ${diaryIndex + 1} / ${diarySections.length}</strong>`;
}
