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

function renderDiary() {
  const rating =
    document.querySelector('input[name="rating"]:checked')?.value || 'Bien';
  const feelings = [
    ...document.querySelectorAll('input[name="feeling"]:checked'),
  ].map((el) => el.value);
  const note = byId('diary-text').value.trim();
  byId('diary-title').textContent = diaryTitles[diaryIndex];
  byId('diary-face-preview').innerHTML =
    emotionSVGs[rating] || emotionSVGs['Bien'];
  diarySections.forEach((id, idx) => {
    byId(id).hidden = idx !== diaryIndex;
  });
  byId('summary-rating').textContent = rating;
  byId('summary-feelings').textContent =
    feelings.join(', ') || 'Sin emociones anotadas';
  byId('summary-note').textContent = note || 'Sin nota';
  byId('prev').setAttribute('aria-disabled', String(diaryIndex === 0));
  byId('next').setAttribute('aria-disabled', 'false');
  setBtnLabel(
    byId('next'),
    diaryIndex === diarySections.length - 1 ? 'Guardar diario' : 'Siguiente',
  );
  byId('progress-label').innerHTML =
    `<strong>Diario · Paso ${diaryIndex + 1} / ${diarySections.length}</strong>`;
}
