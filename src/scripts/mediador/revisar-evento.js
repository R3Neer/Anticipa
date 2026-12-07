/* FASE 3 DE NUEVO EVENTO: REVISIÓN IA INDEPENDIENTE DENTRO DE CADA PASO */
const reviewTabs = ['info', 'steps', 'materials'];
let reviewMainTab = 'info';
let reviewSelectedStepIdx = 0;
let reviewSelectedMatIdx = 0;

/* ===== ANÁLISIS SIMULADO: QUÉ FALTA Y QUÉ SE CONTRADICE =====
   En el sistema real, la IA compara los documentos aportados. Aquí se
   generan incidencias de ejemplo a partir del borrador del evento. */
const missedLabels = {
  aseos: 'Si había baño',
  comida: 'Dónde comer',
  vuelta: 'A qué hora volvía',
  llevar: 'Qué tenía que llevar',
};
function missedBefore(id) {
  const label = missedLabels[id];
  if (!label) return null;
  const hit = [...diaries.entries()].find(
    ([key, d]) => key.startsWith(activeDI.id + ':') && d.missed?.includes(label),
  );
  return hit ? hit[1].name : null;
}
function buildReviewChecks() {
  const docA = draft.materials[0]?.title || 'La circular';
  const docB = draft.materials[1]?.title || 'La web del lugar';
  const extra = draft.materials.map((m) => m.extra).join(' ');
  const foodNote = extra.match(/[^.]*\b(com(e|ida|emos)|almuerzo)\b[^.]*\./i)?.[0];
  const date = new Date(draft.date + 'T12:00:00');
  const checks = [
    {
      id: 'vuelta',
      kind: 'contradice',
      title: 'Hora de vuelta',
      detail: `«${docA}» dice que volvéis a las 14:00, pero «${docB}» dice que la recogida es a las 14:30.`,
      options: [
        {value: '14:00', from: docA},
        {value: '14:30', from: docB},
      ],
    },
  ];
  if (!isNaN(date) && date.getDay() === 1) {
    checks.push({
      id: 'cerrado',
      kind: 'contradice',
      title: 'Día de la visita',
      detail: `El evento es un lunes, pero «${docB}» dice que los lunes está cerrado.`,
      options: [
        {value: 'Mantener la fecha', from: 'Lo he comprobado y abre'},
        {value: 'Cambiar la fecha', from: 'Volver a Datos'},
      ],
    });
  }
  checks.push(
    {
      id: 'comida',
      kind: 'falta',
      title: 'Dónde se come',
      detail: 'Ningún documento dice dónde se come.',
      placeholder: 'Ej.: En la zona de descanso del museo',
      value: foodNote ? foodNote.trim() : null,
      auto: Boolean(foodNote),
    },
    {
      id: 'aseos',
      kind: 'falta',
      title: 'Aseos',
      detail: 'No se dice si hay aseos ni dónde están.',
      placeholder: 'Ej.: Hay aseos en la entrada, a la derecha',
    },
    {
      id: 'llevar',
      kind: 'falta',
      title: 'Qué llevar',
      detail: 'No se dice qué tiene que llevar la persona.',
      placeholder: 'Ej.: Agua, almuerzo y la tarjeta del autobús',
    },
  );
  return checks;
}
function ensureReviewChecks() {
  const sig = JSON.stringify([draft.date, draft.materials.map((m) => [m.title, m.extra])]);
  if (draft.checksSig === sig && draft.checks) return;
  const prev = new Map((draft.checks || []).map((c) => [c.id, c]));
  draft.checks = buildReviewChecks().map((c) => {
    const old = prev.get(c.id);
    return old && old.value && !old.auto ? {...c, value: old.value, auto: false} : c;
  });
  draft.checksSig = sig;
}
function pendingChecks() {
  return (draft.checks || []).filter((c) => !c.value).length;
}
function renderChecksPane() {
  return `
    <p class="checks-intro">La IA ha leído el material. Esto es lo que <strong>falta</strong> o <strong>se contradice</strong>. Resuélvelo para que ${escapeHtml(activeDI.name)} no reciba respuestas incompletas.</p>
    <div class="check-list">
      ${draft.checks
        .map((c) => {
          const state = c.value ? 'resuelto' : c.kind;
          const learned = missedBefore(c.id);
          const label = c.value ? '✓ Resuelto' : c.kind === 'contradice' ? '⇄ Se contradice' : '? Falta';
          return `
        <article class="check-card" data-state="${state}">
          <header><span class="check-pill">${label}</span><strong>${escapeHtml(c.title)}</strong></header>
          <p>${escapeHtml(c.detail)}</p>
          ${learned ? `<p class="check-learned">★ ${escapeHtml(activeDI.name)} echó de menos saberlo en «${escapeHtml(learned)}».</p>` : ''}
          ${
            c.kind === 'contradice'
              ? `<div class="check-options" role="group" aria-label="¿Qué dato es el correcto?">
                  ${c.options
                    .map(
                      (o) => `<button type="button" class="action" data-check="${c.id}" data-value="${escapeHtml(o.value)}" aria-pressed="${c.value === o.value}">
                        <strong>${escapeHtml(o.value)}</strong><small>${escapeHtml(o.from)}</small></button>`,
                    )
                    .join('')}
                </div>`
              : c.value
                ? `<p class="check-value">${c.auto ? 'Encontrado en tu información adicional: ' : ''}<strong>${escapeHtml(c.value)}</strong>
                    <button type="button" class="action" data-check-edit="${c.id}">Cambiar</button></p>`
                : `<div class="actions actions-end check-input">
                    <label class="sr-only" for="chk-${c.id}">${escapeHtml(c.title)}</label>
                    <input id="chk-${c.id}" placeholder="${escapeHtml(c.placeholder)}">
                    <button type="button" class="action primary" data-check-save="${c.id}">Guardar</button>
                  </div>`
          }
        </article>`;
        })
        .join('')}
    </div>`;
}
function bindChecksPane() {
  const find = (id) => draft.checks.find((c) => c.id === id);
  moduleContent.querySelectorAll('[data-check]').forEach((b) => {
    b.onclick = () => {
      const c = find(b.dataset.check);
      if (c.id === 'cerrado' && b.dataset.value === 'Cambiar la fecha') {
        c.value = null;
        moveCreateWizard(-1, renderCreateData);
        moduleStatus.textContent = 'Cambia la fecha del evento y vuelve a la revisión.';
        byId('d-date').focus();
        return;
      }
      c.value = b.dataset.value;
      renderCreateReview();
      moduleStatus.textContent = `${c.title}: has elegido «${c.value}».`;
    };
  });
  moduleContent.querySelectorAll('[data-check-save]').forEach((b) => {
    const id = b.dataset.checkSave;
    const input = byId('chk-' + id);
    const save = () => {
      if (!input.value.trim()) return input.focus();
      const c = find(id);
      c.value = input.value.trim();
      c.auto = false;
      renderCreateReview();
      moduleStatus.textContent = `${c.title}: dato guardado.`;
    };
    b.onclick = save;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        save();
      }
    };
  });
  moduleContent.querySelectorAll('[data-check-edit]').forEach((b) => {
    b.onclick = () => {
      const c = find(b.dataset.checkEdit);
      const old = c.value;
      c.value = null;
      c.auto = false;
      renderCreateReview();
      const input = byId('chk-' + c.id);
      input.value = old;
      input.focus();
    };
  });
}

function renderCreateReview() {
  reviewSelectedStepIdx = Math.min(
    reviewSelectedStepIdx,
    Math.max(0, draft.steps.length - 1),
  );
  const activeSt = draft.steps[reviewSelectedStepIdx] || draft.steps[0];
  const pendingStepsCount = draft.steps.filter(
    (s) => s.aiNeedsReview && !s.aiResolved,
  ).length;

  const allMaterials = [
    {
      title: 'Portada del evento',
      type: draft.coverImg
        ? 'Archivo de imagen'
        : draft.coverTerm
          ? 'Pictograma ARASAAC'
          : 'Automática',
      ref: draft.coverImg
        ? 'Imagen subida por el mediador'
        : draft.coverTerm || `Asignada según «${draft.name || 'evento'}»`,
      extra: 'Se muestra en la tarjeta principal de eventos.',
      isCover: true,
    },
    ...draft.materials.map((m, i) => ({...m, origIdx: i, isCover: false})),
  ];
  reviewSelectedMatIdx = Math.min(
    reviewSelectedMatIdx,
    Math.max(0, allMaterials.length - 1),
  );
  const activeMat = allMaterials[reviewSelectedMatIdx];
  ensureReviewChecks();
  const pendingInfo = pendingChecks();

  moduleContent.innerHTML = `
    <ol class="phase-list" role="list" aria-label="Pasos para crear el evento">
      <li>Datos ✓</li>
      <li>Material ✓</li>
      <li aria-current="step">Revisión</li>
    </ol>

    <div class="review-heading">
      <h3>Revisión · ${escapeHtml(draft.name || 'Nuevo evento')}</h3>
      <span class="review-event-meta"><strong>${escapeHtml(draft.date || 'Sin fecha')}</strong> · ${escapeHtml(draft.who || 'Sin acompañante')}</span>
    </div>

    <!-- Pestañas principales: Pasos (con aviso si algún paso requiere revisión IA) y Materiales -->
    <div class="paper-segments review-main-tabs" role="group" aria-label="Apartados de revisión">
      <button type="button" class="action" data-rev-tab="info" aria-pressed="${reviewMainTab === 'info'}">
        <span>Falta o se contradice</span>
        ${pendingInfo ? `<span class="notif-badge" data-kind="warning" title="Datos por resolver">${pendingInfo}</span>` : ''}
      </button>
      <button type="button" class="action" data-rev-tab="steps" aria-pressed="${reviewMainTab === 'steps'}">
        <span>Pasos (${draft.steps.length})</span>
        ${pendingStepsCount ? `<span class="notif-badge" data-kind="warning" title="Pasos con revisión IA pendiente">${pendingStepsCount}</span>` : ''}
      </button>
      <button type="button" class="action" data-rev-tab="materials" aria-pressed="${reviewMainTab === 'materials'}">
        <span>Materiales (${allMaterials.length})</span>
      </button>
    </div>

    <div class="wizard-window module-pane-window">
      <div class="wizard-page" id="review-tab-page">
        <div id="rev-pane-info" ${reviewMainTab === 'info' ? '' : 'hidden'}>
          ${renderChecksPane()}
        </div>
        <!-- APARTADO 1: PASOS CON REVISIÓN IA INDEPENDIENTE EN CADA PASO -->
        <div id="rev-pane-steps" ${reviewMainTab === 'steps' ? '' : 'hidden'}>
          <div class="review-step-pills" role="group" aria-label="Seleccionar paso">
            ${draft.steps
              .map((s, i) => {
                const needsDot = s.aiNeedsReview && !s.aiResolved;
                return `
                <button type="button" class="action review-option-action" data-rev-step="${i}" aria-pressed="${i === reviewSelectedStepIdx}">
                  <span>Paso ${i + 1}: ${escapeHtml(s.title || 'Sin título')}</span>
                  ${needsDot ? `<span class="notif-badge" data-kind="warning" title="Este paso requiere revisión IA">!</span>` : ''}
                </button>
              `;
              })
              .join('')}
          </div>

          <div class="review-compact-card">
            <div class="review-step-heading">
              <strong>Paso ${reviewSelectedStepIdx + 1} · ${escapeHtml(activeSt.type === 'transporte' ? 'Transporte' : 'Actividad')}</strong>
              <span class="review-step-time">${escapeHtml(activeSt.start)} – ${escapeHtml(activeSt.end)}</span>
            </div>
            <p><strong>Título:</strong> ${escapeHtml(activeSt.title || '—')}</p>
            <p><strong>Lugar / Ruta:</strong> ${escapeHtml(activeSt.type === 'transporte' ? `${activeSt.origin || 'Origen'} → ${activeSt.dest || 'Destino'}` : activeSt.place || '—')}</p>

            ${
              activeSt.aiNeedsReview
                ? `
              <div class="step-ai-box" data-resolved="${String(activeSt.aiResolved)}">
                <strong>${activeSt.aiResolved ? '✓ Revisión IA aplicada en este paso (editable)' : '✦ Revisión IA sugerida para este paso'}</strong>
                <label for="step-ai-input" class="review-step-note-label">Sugerencia / detalle del paso</label>
                <input id="step-ai-input" value="${escapeHtml(activeSt.aiNote)}" class="review-step-note">
                <div class="actions actions-end review-note-actions">
                  <button type="button" class="action primary review-compact-action" id="btn-apply-step-ai">
                    ${activeSt.aiResolved ? 'Guardar cambio de este paso' : 'Aplicar sugerencia IA a este paso'}
                  </button>
                </div>
              </div>
            `
                : `
              <p class="review-note-empty">Sin revisiones IA pendientes en este paso.</p>
            `
            }
          </div>
        </div>

        <!-- APARTADO 2: MATERIALES INDEPENDIENTE -->
        <div id="rev-pane-materials" ${reviewMainTab === 'materials' ? '' : 'hidden'}>
          <div class="review-step-pills" role="group" aria-label="Seleccionar material">
            ${allMaterials
              .map(
                (m, i) => `
              <button type="button" class="action review-option-action" data-rev-mat="${i}" aria-pressed="${i === reviewSelectedMatIdx}">
                ${m.type === 'Enlace web' ? '🔗' : '📄'} ${escapeHtml(m.title)}
              </button>
            `,
              )
              .join('')}
          </div>

          <div class="review-compact-card">
            <div class="review-material-heading">
              <strong>${escapeHtml(activeMat.title)}</strong>
              <span class="type-pill" data-kind="${activeMat.type === 'Enlace web' ? 'link' : 'file'}">${escapeHtml(activeMat.type)}</span>
            </div>
            <p><strong>Dirección / Origen:</strong> ${escapeHtml(activeMat.ref)}</p>
            <p><strong>Detalle:</strong> ${escapeHtml(activeMat.extra || 'Sin notas adicionales.')}</p>
            <div class="actions review-material-actions">
              <button type="button" class="action review-compact-action" id="rev-edit-mat-btn">Editar materiales</button>
              ${!activeMat.isCover ? `<button type="button" class="action action-danger review-compact-action" id="rev-del-active-mat">Quitar este material</button>` : ''}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="actions actions-end review-footer-actions">
      <button type="button" class="action" id="r-back">Anterior</button>
      <button type="button" class="action primary" id="r-confirm">${pendingInfo && draft.confirmWarned ? 'Confirmar igualmente' : 'Confirmar evento'}</button>
    </div>
  `;

  mountCreateWizardPage();
  if (reviewMainTab === 'info') bindChecksPane();
  moduleContent.querySelectorAll('[data-rev-tab]').forEach((btn) => {
    btn.onclick = () => {
      const target = btn.dataset.revTab;
      showReviewTab(target, `[data-rev-tab="${target}"]`);
    };
  });

  moduleContent.querySelectorAll('[data-rev-step]').forEach((btn) => {
    btn.onclick = () => {
      const index = Number(btn.dataset.revStep);
      if (index === reviewSelectedStepIdx) return;
      reviewSelectedStepIdx = index;
      renderReviewSelection(`[data-rev-step="${index}"]`, '#rev-pane-steps .review-compact-card');
    };
  });

  if (byId('btn-apply-step-ai')) {
    byId('btn-apply-step-ai').onclick = () => {
      const noteVal = byId('step-ai-input').value.trim();
      activeSt.aiNote = noteVal || activeSt.aiNote;
      activeSt.aiResolved = true;
      renderReviewSelection('#btn-apply-step-ai', '#rev-pane-steps .review-compact-card');
      moduleStatus.textContent = `Revisión IA aplicada en el Paso ${reviewSelectedStepIdx + 1}.`;
    };
  }

  moduleContent.querySelectorAll('[data-rev-mat]').forEach((btn) => {
    btn.onclick = () => {
      const index = Number(btn.dataset.revMat);
      if (index === reviewSelectedMatIdx) return;
      reviewSelectedMatIdx = index;
      renderReviewSelection(`[data-rev-mat="${index}"]`, '#rev-pane-materials .review-compact-card');
    };
  });

  if (byId('rev-edit-mat-btn')) {
    byId('rev-edit-mat-btn').onclick = () => moveCreateWizard(-1, renderCreateMaterial);
  }
  if (byId('rev-del-active-mat') && !activeMat.isCover) {
    byId('rev-del-active-mat').onclick = async () => {
      const card = moduleContent.querySelector('#rev-pane-materials .review-compact-card');
      if (card.inert) return;
      card.inert = true;
      const i = activeMat.origIdx;
      const [removed] = draft.materials.splice(i, 1);
      reviewSelectedMatIdx = 0;
      const dismissal = rollBlock(card, false);
      offerUndo(`«${removed.title}» quitado.`, () => {
        draft.materials.splice(i, 0, removed);
        cancelWizardSlide(moduleContent);
        renderCreateReview();
        const restored = moduleContent.querySelector(`[data-rev-mat="${i + 1}"]`);
        if (restored) rollBlock(restored, true);
      });
      await dismissal;
      if (card.isConnected) {
        renderReviewSelection('[data-rev-mat="0"]', '#rev-pane-materials .review-compact-card');
      }
    };
  }

  byId('r-back').onclick = () => moveCreateWizard(-1, renderCreateMaterial);
  byId('r-confirm').onclick = () => {
    if (pendingInfo && !draft.confirmWarned) {
      showReviewTab('info', '#r-confirm', () => {
        draft.confirmWarned = true;
        moduleStatus.textContent = `Quedan ${pendingInfo} datos sin resolver. ${activeDI.name} verá «No sabemos la respuesta» en esas preguntas. Puedes resolverlos o confirmar igualmente.`;
      });
      return;
    }
    const checkValue = (id) => draft.checks?.find((c) => c.id === id)?.value;
    const dateObj = new Date(draft.date + 'T12:00:00');
    const formattedDate = isNaN(dateObj)
      ? 'Próximo evento'
      : dateObj.toLocaleDateString('es-ES', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        });
    const newEv = {
      id: 'ev-' + Date.now(),
      name: draft.name,
      date: formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1),
      day: draft.date ? draft.date.slice(-2) : '15',
      kind: 'pendientes',
      coverImg: draft.coverImg || '',
      coverTerm: draft.coverTerm || '',
      steps: draft.steps.map((s) => ({
        title: s.title,
        when: `${formattedDate} a las ${s.start}.`,
        where:
          s.aiResolved && s.aiNote
            ? `${s.place || 'Lugar'} · ${s.aiNote}`
            : s.place,
        who: draft.who,
        question: '¿Qué hacemos en este paso?',
        answer: `${s.title} (${s.start}).`,
      })),
    };
    if (checkValue('aseos')) newEv.bath = checkValue('aseos');
    if (checkValue('llevar')) newEv.bring = checkValue('llevar');
    if (checkValue('comida'))
      newEv.helpQuestions = [
        {
          id: 'food',
          title: '¿Dónde comemos?',
          answer: checkValue('comida'),
          source: 'Dato completado por tu mediador.',
          stepId: null,
          themeId: 'lugares',
        },
      ];
    if (checkValue('vuelta'))
      newEv.steps.push({
        title: 'Volvemos al centro',
        when: `${formattedDate} a las ${checkValue('vuelta')}.`,
        time: checkValue('vuelta'),
        where: draft.steps[0]?.place || 'Punto de encuentro.',
        who: draft.who,
        question: '¿Cómo volvemos?',
        answer: `Volvemos a las ${checkValue('vuelta')}.`,
      });
    activeDI.events.push(newEv);
    savePrototypeState();
    refreshEvents();
    draft = {
      name: '',
      date: '',
      who: '',
      coverImg: '',
      coverTerm: '',
      steps: [
        makeStep({
          title: 'Llegada y encuentro',
          start: '09:00',
          end: '09:30',
          place: 'Entrada principal',
          aiNeedsReview: true,
          aiResolved: false,
          aiNote:
            'Indicar punto de espera visible y aseos cercanos en la entrada.',
        }),
      ],
      materials: [],
      notes: '',
    };
    reviewMainTab = 'info';
    reviewSelectedStepIdx = 0;
    reviewSelectedMatIdx = 0;
    landModulePage(() => {
      moduleContent.innerHTML = `<div class="notice" tabindex="-1" data-state="confirmado"><strong>Evento confirmado</strong><p>Ya está disponible en los eventos próximos de ${escapeHtml(activeDI.name)}.</p></div>`;
    }, '[data-state="confirmado"]');
  };
}

function showReviewTab(target, focusSelector, beforeRender) {
  const direction = Math.sign(reviewTabs.indexOf(target) - reviewTabs.indexOf(reviewMainTab));
  if (!direction && !beforeRender) {
    cancelWizardSlide(moduleContent);
    return;
  }
  slideModulePane('#review-tab-page', direction, () => {
    reviewMainTab = target;
    beforeRender?.();
    renderCreateReview();
    moduleContent.querySelector(focusSelector)?.focus({preventScroll: true});
  });
}

function renderReviewSelection(focusSelector, motionSelector) {
  cancelWizardSlide(moduleContent);
  renderCreateReview();
  landPaper(moduleContent.querySelector(motionSelector), {shadow: false});
  moduleContent.querySelector(focusSelector)?.focus({preventScroll: true});
}
