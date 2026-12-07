/* CREACIÓN DE EVENTO (FASE 1: DATOS -> FASE 2: MATERIAL -> FASE 3: REVISIÓN) */
function mountCreateWizardPage() {
  const phases = moduleContent.firstElementChild;
  const viewport = document.createElement('div');
  viewport.className = 'wizard-window';
  const page = document.createElement('div');
  page.className = 'wizard-page';
  while (phases.nextSibling) page.append(phases.nextSibling);
  viewport.append(page);
  moduleContent.append(viewport);
}

function moveCreateWizard(direction, render) {
  slideWizardStep(moduleContent, direction, () => {
    clearModuleNotices();
    render();
    const phase = moduleContent.querySelector('.phase-list [aria-current="step"]');
    if (phase) {
      phase.tabIndex = -1;
      phase.focus({preventScroll: true});
    }
  });
}

function revealNewStep(container, card) {
  const header = card.querySelector('.step-builder-head');
  if (!wizardReducedMotion.matches) {
    const fields = card.querySelector('.step-builder-fields');
    const travelDuration = 180;
    fields.inert = true;
    card.animate([{translate: '105% 0'}, {translate: '0px'}], {
      duration: travelDuration, easing: 'ease-out',
    });
    rollBlock(fields, true, {delay: travelDuration}).then(() => {
      fields.inert = false;
    });
  }
  const bounds = container.getBoundingClientRect();
  const heading = header.getBoundingClientRect();
  if (heading.bottom > bounds.bottom) {
    container.scrollTop += heading.bottom - bounds.bottom + 8;
  } else if (heading.top < bounds.top) {
    container.scrollTop += heading.top - bounds.top;
  }
}

function renderCreateData() {
  moduleContent.innerHTML = `
    <ol class="phase-list" role="list" aria-label="Pasos para crear el evento">
      <li aria-current="step">Datos</li>
      <li>Material</li>
      <li>Revisión</li>
    </ol>
    <form id="f-data" novalidate>
      <div class="form-grid">
        <div><label for="d-title">Título</label><input id="d-title" required value="${escapeHtml(draft.name)}" placeholder="Ej.: Visita al Planetario"></div>
        <div><label for="d-date">Fecha</label><input id="d-date" type="date" required min="${todayISO()}" value="${escapeHtml(draft.date)}"></div>
        <div><label for="d-who">Acompañantes</label><input id="d-who" required value="${escapeHtml(draft.who)}" placeholder="Ej.: Laura y tu grupo"></div>
      </div>
      <h3>Pasos (máximo 4 pasos iniciales)</h3>
      <div class="notice step-time-alert" id="steps-time-alert" role="status" hidden></div>
      <div class="scroll-box create-steps-scroll" id="steps-container"></div>
      <div class="actions actions-end create-data-actions">
        <button type="button" class="action" id="add-step-btn">+ Añadir paso</button>
        <button type="submit" class="action primary">Siguiente: Material</button>
      </div>
    </form>
  `;

  mountCreateWizardPage();
  const form = byId('f-data');
  const cont = byId('steps-container');
  const addStep = byId('add-step-btn');
  let removingStep;
  const renderStepsList = (enteringIndex = -1) => {
    cont.innerHTML = draft.steps
      .map(
        (st, idx) => `
      <div class="step-builder-card">
        <div class="step-builder-head">
          <strong>Paso ${idx + 1}</strong>
          ${draft.steps.length > 1 ? `<button type="button" class="action remove-step-action" data-del-step="${idx}">Quitar</button>` : ''}
        </div>
        <div class="step-builder-fields">
          <div class="form-grid">
            <div>
              <label for="st-${idx}-type">Tipo de paso</label>
              <select id="st-${idx}-type" data-st-field="type" data-idx="${idx}">
                <option value="actividad" ${st.type === 'actividad' ? 'selected' : ''}>Actividad</option>
                <option value="transporte" ${st.type === 'transporte' ? 'selected' : ''}>Transporte</option>
              </select>
            </div>
            <div><label for="st-${idx}-title">Descripción / Título</label><input id="st-${idx}-title" data-st-field="title" data-idx="${idx}" required value="${escapeHtml(st.title)}" placeholder="Ej.: Cogemos el autobús"></div>
            <div><label for="st-${idx}-start">Hora inicio</label><input id="st-${idx}-start" type="time" data-live-check data-st-field="start" data-idx="${idx}" required value="${escapeHtml(st.start)}"></div>
            <div><label for="st-${idx}-end">Hora fin</label><input id="st-${idx}-end" type="time" data-live-check data-st-field="end" data-idx="${idx}" required value="${escapeHtml(st.end)}"></div>
          </div>
          ${
            st.type === 'transporte'
              ? `<div class="form-grid">
                 <div><label for="st-${idx}-origin">Dónde se coge el transporte</label><input id="st-${idx}-origin" data-st-field="origin" data-idx="${idx}" required value="${escapeHtml(st.origin)}" placeholder="Parada del centro"></div>
                 <div><label for="st-${idx}-dest">Destino</label><input id="st-${idx}-dest" data-st-field="dest" data-idx="${idx}" required value="${escapeHtml(st.dest)}" placeholder="Puerta del museo"></div>
               </div>`
              : `<div><label for="st-${idx}-place">Lugar de la actividad</label><input id="st-${idx}-place" data-st-field="place" data-idx="${idx}" required value="${escapeHtml(st.place)}" placeholder="Sala principal"></div>`
          }
        </div>
      </div>
    `,
      )
      .join('');

    cont.querySelectorAll('[data-st-field]').forEach((el) => {
      el.onchange = el.oninput = () => {
        draft.steps[+el.dataset.idx][el.dataset.stField] = el.value;
        if (el.dataset.stField === 'type') renderStepsList();
        if (el.dataset.stField === 'start' || el.dataset.stField === 'end') {
          // Revisa en vivo todas las horas: un cambio puede arreglar o crear
          // un conflicto con el paso anterior o el siguiente.
          checkStepTimes();
          refreshErrorSummary(byId('f-data'));
        }
      };
    });
    cont.querySelectorAll('[data-del-step]').forEach((b) => {
      b.onclick = async () => {
        if (removingStep) return;
        const i = +b.dataset.delStep;
        const before = draft.steps[i - 1];
        const after = draft.steps[i + 1];
        const hadFocus = document.activeElement === b;
        const [removed] = draft.steps.splice(i, 1);
        cont.inert = true;
        addStep.disabled = true;
        removingStep = rollBlock(b.closest('.step-builder-card'), false);
        await removingStep;
        if (!form.isConnected) return;
        removingStep = undefined;
        cont.inert = false;
        renderStepsList();
        if (hadFocus && document.activeElement === document.body) {
          addStep.focus({preventScroll: true});
        }
        offerUndo(`Paso ${i + 1} quitado.`, () => {
          if (removingStep) return 'El paso anterior se está quitando. Vuelve a pulsar Deshacer.';
          if (draft.steps.length >= 4) return 'Quita un paso antes de recuperar este.';
          const next = draft.steps.indexOf(after);
          const previous = draft.steps.indexOf(before);
          const index = next >= 0 ? next : previous >= 0 ? previous + 1 : Math.min(i, draft.steps.length);
          draft.steps.splice(index, 0, removed);
          renderStepsList(index);
        });
      };
    });
    addStep.disabled = draft.steps.length >= 4;
    if (hasErrorSummary(form)) {
      validateEventData(form, {focus: false});
    }
    if (enteringIndex >= 0) revealNewStep(cont, cont.children[enteringIndex]);
  };

  renderStepsList();
  addStep.onclick = () => {
    if (!removingStep && draft.steps.length < 4) {
      // El nuevo paso empieza cuando termina el anterior (buen valor por defecto).
      const last = draft.steps[draft.steps.length - 1];
      const startMin = toMinutes(last?.end) || 600;
      const hhmm = (m) =>
        String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
      draft.steps.push(
        makeStep({
          start: hhmm(startMin),
          end: hhmm(startMin + 60),
          aiNeedsReview: true,
          aiNote:
            'Revisar hora de inicio y apoyo visual recomendado para este paso.',
        }),
      );
      renderStepsList(draft.steps.length - 1);
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (removingStep) await removingStep;
    if (!form.isConnected || !validateEventData(form)) return;
    moduleStatus.textContent = '';
    draft.name = byId('d-title').value.trim();
    draft.date = byId('d-date').value;
    draft.who = byId('d-who').value.trim();
    moveCreateWizard(1, renderCreateMaterial);
  };
}

/* Comprobaciones de la fase Datos: obligatorios, fecha futura y horas en orden. */
function validateEventData(form, {focus = true} = {}) {
  clearFieldErrors(form);
  let errors = 0;
  const fail = (input, msg) => {
    setFieldError(input, msg);
    errors++;
  };
  const required = {
    'd-title': 'Escribe el título del evento.',
    'd-date': 'Elige la fecha del evento.',
    'd-who': 'Indica quién acompaña a la persona.',
  };
  for (const [id, msg] of Object.entries(required))
    if (!byId(id).value.trim()) fail(byId(id), msg);
  const date = byId('d-date').value;
  if (date && date < todayISO())
    fail(byId('d-date'), 'Esa fecha ya ha pasado. Elige hoy o un día posterior.');
  draft.steps.forEach((st, i) => {
    const n = i + 1;
    const field = (name) => byId(`st-${i}-${name}`);
    if (!st.title.trim()) fail(field('title'), `Escribe qué se hace en el paso ${n}.`);
    const placeFields =
      st.type === 'transporte' ? ['origin', 'dest'] : ['place'];
    placeFields.forEach((f) => {
      if (!st[f]?.trim()) fail(field(f), 'Este dato es obligatorio.');
    });
    if (
      st.type === 'transporte' &&
      st.origin.trim() &&
      normalizeSearchText(st.origin) === normalizeSearchText(st.dest)
    )
      fail(field('dest'), 'El destino es igual que el origen.');
  });
  errors += checkStepTimes();
  if (errors) showErrorSummary(form, errors, {focus});
  else refreshErrorSummary(form);
  return errors === 0;
}

/* Horas de los pasos: cada paso termina después de empezar y empieza cuando
   el anterior ya ha terminado. Se usa al enviar y en vivo al cambiar una hora. */
function checkStepTimes() {
  let errors = 0;
  draft.steps.forEach((st, i) => {
    ['start', 'end'].forEach((f) => {
      const el = byId(`st-${i}-${f}`);
      if (el) clearFieldError(el);
    });
  });
  draft.steps.forEach((st, i) => {
    const field = (name) => byId(`st-${i}-${name}`);
    const fail = (input, msg) => {
      if (input.getAttribute('aria-invalid') === 'true') return;
      setFieldError(input, msg);
      errors++;
    };
    const start = toMinutes(st.start);
    const end = toMinutes(st.end);
    if (isNaN(start)) fail(field('start'), 'Indica la hora de inicio.');
    if (isNaN(end)) fail(field('end'), 'Indica la hora de fin.');
    if (!isNaN(start) && !isNaN(end) && end <= start)
      fail(field('end'), `Termina (${st.end}) antes de empezar (${st.start}).`);
    const prev = draft.steps[i - 1];
    if (prev && !isNaN(start) && start < toMinutes(prev.end))
      fail(
        field('start'),
        `Empieza a las ${st.start}, antes de que termine el paso ${i} (${prev.end}). Los pasos deben ir en orden.`,
      );
  });
  renderStepTimeAlert();
  return errors;
}

/* Aviso visible encima de la lista de pasos: qué pasos tienen la hora mal,
   aunque estén fuera de la vista. Desaparece cuando ya no hay conflictos. */
function renderStepTimeAlert() {
  const box = byId('steps-time-alert');
  if (!box) return;
  const bad = draft.steps
    .map((st, i) => i)
    .filter((i) =>
      ['start', 'end'].some(
        (f) => byId(`st-${i}-${f}`)?.getAttribute('aria-invalid') === 'true',
      ),
    );
  box.hidden = !bad.length;
  if (!bad.length) {
    box.replaceChildren();
    return;
  }
  const label =
    bad.length === 1
      ? `Hay un error en la hora del paso ${bad[0] + 1}.`
      : `Hay errores en la hora de los pasos ${bad.map((i) => i + 1).join(', ').replace(/, (\d+)$/, ' y $1')}.`;
  box.replaceChildren(document.createTextNode(label + ' '));
  bad.forEach((i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'action';
    b.textContent = `Ir al paso ${i + 1}`;
    b.onclick = () => {
      const f = ['start', 'end']
        .map((n) => byId(`st-${i}-${n}`))
        .find((el) => el.getAttribute('aria-invalid') === 'true');
      f.scrollIntoView({block: 'center'});
      f.focus();
    };
    box.append(b);
  });
}

// El error se muestra bajo el recuadro, pero lo anuncia el campo de texto.
function linkFieldError(input, box) {
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', box.id + '-error');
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
    <ol class="phase-list" role="list" aria-label="Pasos para crear el evento">
      <li>Datos ✓</li>
      <li aria-current="step">Material</li>
      <li>Revisión</li>
    </ol>
    <div class="scroll-box create-material-scroll">
      <div class="step-builder-card">
        <h3>Imagen o pictograma principal del evento</h3>
        <p class="cover-description">Esta imagen aparecerá en la tarjeta del evento para que la persona lo identifique rápido.</p>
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
        <div id="m-cover-preview" class="cover-preview">
          ${draft.coverImg ? '✓ Imagen personalizada cargada' : ''}
        </div>
      </div>

      <div class="step-builder-card">
        <h3>Añade material adicional</h3>
        <label for="m-title" class="material-title-label">Título del recurso</label>
        <input id="m-title" placeholder="Ej.: Circular de la excursión o Mapa del museo">

        <label for="m-unified-ref">Archivo, ruta de tu ordenador o enlace web</label>
        <div class="unified-dropzone" id="m-dropzone">
          <div class="dropzone-top">
            <input type="text" id="m-unified-ref" placeholder="Arrastra un archivo aquí, pega una URL (https://...) o ruta (C:\... /Users/...)">
            <button type="button" class="action browse-material-action" id="m-browse-btn">Examinar archivo</button>
            <input type="file" id="m-hidden-file" hidden>
          </div>
          <div class="material-file-info">
            <span>Puedes soltar el archivo directamente en este recuadro.</span>
            <span id="m-detected-badge" class="type-pill" hidden></span>
          </div>
        </div>

        <label for="m-extra">Información adicional para el análisis de IA</label>
        <textarea id="m-extra" rows="2" placeholder="Contexto sobre horarios, comida o normas..."></textarea>
        <button type="button" class="action add-material-action" id="m-add-btn">+ Añadir material</button>
      </div>

      <div id="m-list" class="material-list"></div>
    </div>
    <div class="actions actions-end material-actions">
      <button type="button" class="action" id="m-back">Anterior</button>
      <button type="button" class="action primary" id="m-next">Siguiente: Revisión</button>
    </div>
  `;

  mountCreateWizardPage();
  byId('m-cover-file').onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    clearFieldErrors(e.target.parentElement);
    if (!file.type.startsWith('image/')) {
      setFieldError(e.target, `«${file.name}» no es una imagen. Elige un archivo PNG o JPG.`);
      e.target.value = '';
      return;
    }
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
    clearFieldErrors(refInput.closest('.step-builder-card'));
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

  const materialList = byId('m-list');
  const drawMats = (enteringIndex = -1) => {
    materialList.innerHTML = draft.materials
      .map(
        (m, i) => `
      <div class="record material-record">
        <div class="material-description">
          <div class="material-record-title">
            <strong>${escapeHtml(m.title)}</strong>
            <span class="type-pill" data-kind="${m.type === 'Enlace web' ? 'link' : 'file'}">${m.type === 'Enlace web' ? '🔗 Enlace web' : '📄 Archivo'}</span>
          </div>
          <small class="material-address">Dirección: ${escapeHtml(m.ref)}</small>
          ${m.extra ? `<small class="material-note">Nota IA: ${escapeHtml(m.extra)}</small>` : ''}
        </div>
        <button type="button" class="action remove-material-action" data-rm-mat="${i}">Quitar</button>
      </div>
    `,
      )
      .join('');
    materialList.querySelectorAll('[data-rm-mat]').forEach((button) => {
      const material = draft.materials[Number(button.dataset.rmMat)];
      button.onclick = async () => {
        const card = button.closest('.material-record');
        const index = draft.materials.indexOf(material);
        if (card.inert || index < 0) return;
        const hadFocus = document.activeElement === button;
        draft.materials.splice(index, 1);
        card.inert = true;
        await rollBlock(card, false);
        if (!materialList.isConnected) return;
        if (card.isConnected) drawMats();
        if (hadFocus && document.activeElement === document.body) {
          byId('m-add-btn').focus({preventScroll: true});
        }
        offerUndo(`«${material.title}» quitado.`, () => {
          draft.materials.splice(index, 0, material);
          drawMats(index);
        });
      };
    });
    if (enteringIndex >= 0) rollBlock(materialList.children[enteringIndex], true);
  };
  drawMats();

  byId('m-add-btn').onclick = () => {
    const rawRef = refInput.value.trim();
    const card = refInput.closest('.step-builder-card');
    clearFieldErrors(card);
    if (!rawRef && !stagedFile) {
      setFieldError(dropzone, 'Arrastra un archivo, pulsa «Examinar archivo» o pega un enlace.');
      linkFieldError(refInput, dropzone);
      refInput.focus();
      return;
    }
    const kind = detectResourceKind(rawRef, Boolean(stagedFile));
    if (kind === 'Enlace web' && !stagedFile) {
      let valid = false;
      try {
        const url = new URL(/^https?:\/\//i.test(rawRef) ? rawRef : 'https://' + rawRef);
        valid = url.hostname.includes('.') && !url.hostname.endsWith('.');
      } catch {}
      if (!valid) {
        setFieldError(dropzone, 'El enlace no es válido. Cópialo entero desde el navegador.');
      linkFieldError(refInput, dropzone);
        refInput.focus();
        return;
      }
    }
    if (draft.materials.some((m) => m.ref === (rawRef || stagedFile?.name))) {
      setFieldError(dropzone, 'Este material ya está añadido.');
      linkFieldError(refInput, dropzone);
      refInput.focus();
      return;
    }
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
    drawMats(draft.materials.length - 1);
  };
  byId('m-back').onclick = () => moveCreateWizard(-1, renderCreateData);
  byId('m-next').onclick = () => {
    moduleStatus.textContent = '';
    moveCreateWizard(1, renderCreateReview);
  };
}
