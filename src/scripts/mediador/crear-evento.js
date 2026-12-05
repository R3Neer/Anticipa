/* CREACIÓN DE EVENTO (FASE 1: DATOS -> FASE 2: MATERIAL -> FASE 3: REVISIÓN) */
function renderCreateData() {
  moduleContent.innerHTML = `
    <ol class="phase-list">
      <li aria-current="step">Datos</li>
      <li>Material</li>
      <li>Revisión</li>
    </ol>
    <form id="f-data">
      <div class="form-grid">
        <div><label for="d-title">Título</label><input id="d-title" required value="${escapeHtml(draft.name)}" placeholder="Ej.: Visita al Planetario"></div>
        <div><label for="d-date">Fecha</label><input id="d-date" type="date" required value="${escapeHtml(draft.date)}"></div>
        <div><label for="d-who">Acompañantes</label><input id="d-who" required value="${escapeHtml(draft.who)}" placeholder="Ej.: Laura y tu grupo"></div>
      </div>
      <h3>Pasos (máximo 4 pasos iniciales)</h3>
      <div class="scroll-box" id="steps-container" style="max-height:17.5rem;"></div>
      <div class="actions" style="margin-top: .75rem;">
        <button type="button" class="action" id="add-step-btn">+ Añadir paso</button>
        <button type="submit" class="action primary">Siguiente: Material</button>
      </div>
    </form>
  `;

  const renderStepsList = () => {
    const cont = byId('steps-container');
    cont.innerHTML = draft.steps
      .map(
        (st, idx) => `
      <div class="step-builder-card">
        <div class="step-builder-head">
          <strong>Paso ${idx + 1}</strong>
          ${draft.steps.length > 1 ? `<button type="button" class="action" data-del-step="${idx}" style="min-height:34px;padding:.2rem .55rem;">Quitar</button>` : ''}
        </div>
        <div class="form-grid">
          <div>
            <label>Tipo de paso</label>
            <select data-st-field="type" data-idx="${idx}">
              <option value="actividad" ${st.type === 'actividad' ? 'selected' : ''}>Actividad</option>
              <option value="transporte" ${st.type === 'transporte' ? 'selected' : ''}>Transporte</option>
            </select>
          </div>
          <div><label>Descripción / Título</label><input data-st-field="title" data-idx="${idx}" required value="${escapeHtml(st.title)}" placeholder="Ej.: Cogemos el autobús"></div>
          <div><label>Hora inicio</label><input type="time" data-st-field="start" data-idx="${idx}" required value="${escapeHtml(st.start)}"></div>
          <div><label>Hora fin</label><input type="time" data-st-field="end" data-idx="${idx}" required value="${escapeHtml(st.end)}"></div>
        </div>
        ${
          st.type === 'transporte'
            ? `<div class="form-grid">
               <div><label>Dónde se coge el transporte</label><input data-st-field="origin" data-idx="${idx}" required value="${escapeHtml(st.origin)}" placeholder="Parada del centro"></div>
               <div><label>Destino</label><input data-st-field="dest" data-idx="${idx}" required value="${escapeHtml(st.dest)}" placeholder="Puerta del museo"></div>
             </div>`
            : `<div><label>Lugar de la actividad</label><input data-st-field="place" data-idx="${idx}" required value="${escapeHtml(st.place)}" placeholder="Sala principal"></div>`
        }
      </div>
    `,
      )
      .join('');

    cont.querySelectorAll('[data-st-field]').forEach((el) => {
      el.onchange = el.oninput = () => {
        draft.steps[+el.dataset.idx][el.dataset.stField] = el.value;
        if (el.dataset.stField === 'type') renderStepsList();
      };
    });
    cont.querySelectorAll('[data-del-step]').forEach((b) => {
      b.onclick = () => {
        draft.steps.splice(+b.dataset.delStep, 1);
        renderStepsList();
      };
    });
    byId('add-step-btn').disabled = draft.steps.length >= 4;
  };

  renderStepsList();
  byId('add-step-btn').onclick = () => {
    if (draft.steps.length < 4) {
      draft.steps.push(
        makeStep({
          start: '10:00',
          end: '11:00',
          aiNeedsReview: true,
          aiNote:
            'Revisar hora de inicio y apoyo visual recomendado para este paso.',
        }),
      );
      renderStepsList();
    }
  };
  byId('f-data').onsubmit = (e) => {
    e.preventDefault();
    draft.name = byId('d-title').value.trim();
    draft.date = byId('d-date').value;
    draft.who = byId('d-who').value.trim();
    renderCreateMaterial();
  };
}

function detectResourceKind(val, hasDroppedFile = false) {
  if (hasDroppedFile) return 'Archivo';
  const v = (val || '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|www\.)/i.test(v)) return 'Enlace web';
  if (/^([a-zA-Z]:\\|\\\\|file:\/\/|\/|~\/|\.\.?\/)/.test(v)) return 'Archivo';
  if (/\.[a-z0-9]{2,5}$/i.test(v) && !/\.(com|es|org|net|edu|gov|io)$/i.test(v))
    return 'Archivo';
  if (/\.[a-z]{2,6}(\/|$)/i.test(v)) return 'Enlace web';
  return 'Archivo';
}

function renderCreateMaterial() {
  let stagedFile = null;

  moduleContent.innerHTML = `
    <ol class="phase-list">
      <li>Datos ✓</li>
      <li aria-current="step">Material</li>
      <li>Revisión</li>
    </ol>
    <div class="scroll-box" style="max-height: 24.5rem;">
      <div class="step-builder-card">
        <h3>Imagen o pictograma principal del evento</h3>
        <p style="font-size:.88rem;color:var(--sub);margin-bottom:.45rem;">Esta imagen aparecerá en la tarjeta del evento para que la persona lo identifique rápido.</p>
        <div class="form-grid">
          <div>
            <label for="m-cover-file">Subir imagen / pictograma (PNG, JPG)</label>
            <input type="file" id="m-cover-file" accept="image/*">
          </div>
          <div>
            <label for="m-cover-term">O buscar pictograma ARASAAC</label>
            <input id="m-cover-term" value="${escapeHtml(draft.coverTerm)}" placeholder="Ej.: museo, piscina, excursión...">
          </div>
        </div>
        <div id="m-cover-preview" style="margin-top:.35rem;font-size:.88rem;color:var(--accent);font-weight:650;">
          ${draft.coverImg ? '✓ Imagen personalizada cargada' : ''}
        </div>
      </div>

      <div class="step-builder-card">
        <h3>Añade material adicional</h3>
        <label for="m-title" style="margin-top:.25rem;">Título del recurso</label>
        <input id="m-title" placeholder="Ej.: Circular de la excursión o Mapa del museo">

        <label for="m-unified-ref">Archivo, ruta de tu ordenador o enlace web</label>
        <div class="unified-dropzone" id="m-dropzone">
          <div class="dropzone-top">
            <input type="text" id="m-unified-ref" placeholder="Arrastra un archivo aquí, pega una URL (https://...) o ruta (C:\... /Users/...)">
            <button type="button" class="action" id="m-browse-btn" style="min-height:42px;">Examinar archivo</button>
            <input type="file" id="m-hidden-file" hidden>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:.84rem;color:var(--sub);">
            <span>Puedes soltar el archivo directamente en este recuadro.</span>
            <span id="m-detected-badge" class="type-pill" hidden></span>
          </div>
        </div>

        <label for="m-extra">Información adicional para el análisis de IA</label>
        <textarea id="m-extra" rows="2" placeholder="Contexto sobre horarios, comida o normas..."></textarea>
        <button type="button" class="action" id="m-add-btn" style="margin-top:.55rem;">+ Añadir material</button>
      </div>

      <div id="m-list" style="display:grid; gap:.45rem;"></div>
    </div>
    <div class="actions" style="margin-top: .85rem;">
      <button type="button" class="action" id="m-back">Anterior</button>
      <button type="button" class="action primary" id="m-next">Siguiente: Revisión</button>
    </div>
  `;

  byId('m-cover-file').onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      draft.coverImg = reader.result;
      byId('m-cover-preview').textContent =
        `✓ Imagen «${file.name}» lista para la tarjeta del evento`;
    };
    reader.readAsDataURL(file);
  };
  byId('m-cover-term').oninput = (e) => {
    draft.coverTerm = e.target.value.trim();
  };

  const refInput = byId('m-unified-ref');
  const badge = byId('m-detected-badge');
  const dropzone = byId('m-dropzone');
  const hiddenFile = byId('m-hidden-file');

  const updateDetectedBadge = () => {
    const val = refInput.value.trim();
    const kind = detectResourceKind(val, Boolean(stagedFile));
    if (!kind) {
      badge.hidden = true;
      return;
    }
    badge.hidden = false;
    badge.dataset.kind = kind === 'Enlace web' ? 'link' : 'file';
    badge.textContent =
      kind === 'Enlace web' ? '🔗 Enlace detectado' : '📄 Archivo detectado';
  };

  refInput.oninput = () => {
    if (stagedFile && refInput.value.trim() !== stagedFile.name) {
      stagedFile = null;
    }
    updateDetectedBadge();
  };

  byId('m-browse-btn').onclick = () => hiddenFile.click();
  hiddenFile.onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    stagedFile = f;
    refInput.value = f.name;
    if (!byId('m-title').value.trim()) {
      byId('m-title').value = f.name.replace(/\.[^.]+$/, '');
    }
    updateDetectedBadge();
  };

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    });
  });
  dropzone.addEventListener('drop', (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (!f) return;
    stagedFile = f;
    refInput.value = f.name;
    if (!byId('m-title').value.trim()) {
      byId('m-title').value = f.name.replace(/\.[^.]+$/, '');
    }
    updateDetectedBadge();
  });

  const drawMats = () => {
    byId('m-list').innerHTML = draft.materials
      .map(
        (m, i) => `
      <div class="record" style="display:flex;justify-content:space-between;align-items:center;gap:.65rem;">
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;">
            <strong>${escapeHtml(m.title)}</strong>
            <span class="type-pill" data-kind="${m.type === 'Enlace web' ? 'link' : 'file'}">${m.type === 'Enlace web' ? '🔗 Enlace web' : '📄 Archivo'}</span>
          </div>
          <small style="color:var(--sub);display:block;margin-top:.2rem;overflow-wrap:anywhere;">Dirección: ${escapeHtml(m.ref)}</small>
          ${m.extra ? `<small style="display:block;margin-top:.15rem;">Nota IA: ${escapeHtml(m.extra)}</small>` : ''}
        </div>
        <button type="button" class="action" data-rm-mat="${i}" style="min-height:34px;flex-shrink:0;">Quitar</button>
      </div>
    `,
      )
      .join('');
    byId('m-list')
      .querySelectorAll('[data-rm-mat]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            draft.materials.splice(+b.dataset.rmMat, 1);
            drawMats();
          }),
      );
  };
  drawMats();

  byId('m-add-btn').onclick = () => {
    const rawRef = refInput.value.trim();
    if (!rawRef && !stagedFile) {
      refInput.focus();
      return;
    }
    const kind = detectResourceKind(rawRef, Boolean(stagedFile));
    const title =
      byId('m-title').value.trim() || (stagedFile ? stagedFile.name : rawRef);
    draft.materials.push({
      title,
      type: kind,
      ref: rawRef || stagedFile.name,
      extra: byId('m-extra').value.trim(),
    });
    stagedFile = null;
    hiddenFile.value = '';
    refInput.value = '';
    byId('m-title').value = '';
    byId('m-extra').value = '';
    updateDetectedBadge();
    drawMats();
  };
  byId('m-back').onclick = renderCreateData;
  byId('m-next').onclick = renderCreateReview;
}
