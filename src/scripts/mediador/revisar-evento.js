/* FASE 3 DE NUEVO EVENTO: REVISIÓN IA INDEPENDIENTE DENTRO DE CADA PASO */
let reviewMainTab = 'steps'; // "steps" | "materials"
let reviewSelectedStepIdx = 0;
let reviewSelectedMatIdx = 0;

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

  moduleContent.innerHTML = `
    <ol class="phase-list">
      <li>Datos ✓</li>
      <li>Material ✓</li>
      <li aria-current="step">Revisión</li>
    </ol>

    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;">
      <h3>Revisión · ${escapeHtml(draft.name || 'Nuevo evento')}</h3>
      <span style="font-size:.88rem;color:var(--sub);"><strong>${escapeHtml(draft.date || 'Sin fecha')}</strong> · ${escapeHtml(draft.who || 'Sin acompañante')}</span>
    </div>

    <!-- Pestañas principales: Pasos (con aviso si algún paso requiere revisión IA) y Materiales -->
    <div class="review-main-tabs" role="tablist" aria-label="Apartados de revisión" style="grid-template-columns: repeat(2, 1fr);">
      <button type="button" class="action" data-rev-tab="steps" aria-pressed="${reviewMainTab === 'steps'}">
        <span>Pasos (${draft.steps.length})</span>
        ${pendingStepsCount ? `<span class="notif-badge" title="Pasos con revisión IA pendiente">${pendingStepsCount}</span>` : ''}
      </button>
      <button type="button" class="action" data-rev-tab="materials" aria-pressed="${reviewMainTab === 'materials'}">
        <span>Materiales (${allMaterials.length})</span>
      </button>
    </div>

    <!-- APARTADO 1: PASOS CON REVISIÓN IA INDEPENDIENTE EN CADA PASO -->
    <div id="rev-pane-steps" ${reviewMainTab === 'steps' ? '' : 'hidden'}>
      <div class="review-step-pills" role="group" aria-label="Seleccionar paso">
        ${draft.steps
          .map((s, i) => {
            const needsDot = s.aiNeedsReview && !s.aiResolved;
            return `
            <button type="button" class="action" data-rev-step="${i}" aria-pressed="${i === reviewSelectedStepIdx}" style="min-height:38px;padding:.35rem .7rem;">
              <span>Paso ${i + 1}: ${escapeHtml(s.title || 'Sin título')}</span>
              ${needsDot ? `<span class="notif-badge" title="Este paso requiere revisión IA">!</span>` : ''}
            </button>
          `;
          })
          .join('')}
      </div>

      <div class="review-compact-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>Paso ${reviewSelectedStepIdx + 1} · ${escapeHtml(activeSt.type === 'transporte' ? 'Transporte' : 'Actividad')}</strong>
          <span style="font-weight:750;color:var(--accent);">${escapeHtml(activeSt.start)} – ${escapeHtml(activeSt.end)}</span>
        </div>
        <p><strong>Título:</strong> ${escapeHtml(activeSt.title || '—')}</p>
        <p><strong>Lugar / Ruta:</strong> ${escapeHtml(activeSt.type === 'transporte' ? `${activeSt.origin || 'Origen'} → ${activeSt.dest || 'Destino'}` : activeSt.place || '—')}</p>

        ${
          activeSt.aiNeedsReview
            ? `
          <div class="step-ai-box" data-resolved="${String(activeSt.aiResolved)}">
            <strong>${activeSt.aiResolved ? '✓ Revisión IA aplicada en este paso (editable)' : '✦ Revisión IA sugerida para este paso'}</strong>
            <label for="step-ai-input" style="margin-top:.15rem;">Sugerencia / detalle del paso</label>
            <input id="step-ai-input" value="${escapeHtml(activeSt.aiNote)}" style="background:#fff;min-height:38px;">
            <div class="actions" style="margin-top:.25rem;">
              <button type="button" class="action primary" id="btn-apply-step-ai" style="min-height:36px;font-size:.88rem;">
                ${activeSt.aiResolved ? 'Guardar cambio de este paso' : 'Aplicar sugerencia IA a este paso'}
              </button>
            </div>
          </div>
        `
            : `
          <p style="font-size:.88rem;color:var(--sub);margin-top:.25rem;">Sin revisiones IA pendientes en este paso.</p>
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
          <button type="button" class="action" data-rev-mat="${i}" aria-pressed="${i === reviewSelectedMatIdx}" style="min-height:38px;padding:.35rem .7rem;">
            ${m.type === 'Enlace web' ? '🔗' : '📄'} ${escapeHtml(m.title)}
          </button>
        `,
          )
          .join('')}
      </div>

      <div class="review-compact-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:.5rem;">
          <strong>${escapeHtml(activeMat.title)}</strong>
          <span class="type-pill" data-kind="${activeMat.type === 'Enlace web' ? 'link' : 'file'}">${escapeHtml(activeMat.type)}</span>
        </div>
        <p><strong>Dirección / Origen:</strong> ${escapeHtml(activeMat.ref)}</p>
        <p><strong>Detalle:</strong> ${escapeHtml(activeMat.extra || 'Sin notas adicionales.')}</p>
        <div class="actions" style="margin-top:.35rem;">
          <button type="button" class="action" id="rev-edit-mat-btn" style="min-height:36px;font-size:.88rem;">Editar materiales</button>
          ${!activeMat.isCover ? `<button type="button" class="action" id="rev-del-active-mat" style="min-height:36px;font-size:.88rem;border-color:#c94a4a;color:#9e2a2b;">Quitar este material</button>` : ''}
        </div>
      </div>
    </div>

    <div class="actions" style="margin-top: auto;padding-top:.75rem;">
      <button type="button" class="action" id="r-back">Anterior</button>
      <button type="button" class="action primary" id="r-confirm">Confirmar Evento</button>
    </div>
  `;

  moduleContent.querySelectorAll('[data-rev-tab]').forEach((btn) => {
    btn.onclick = () => {
      reviewMainTab = btn.dataset.revTab;
      renderCreateReview();
    };
  });

  moduleContent.querySelectorAll('[data-rev-step]').forEach((btn) => {
    btn.onclick = () => {
      reviewSelectedStepIdx = +btn.dataset.revStep;
      renderCreateReview();
    };
  });

  if (byId('btn-apply-step-ai')) {
    byId('btn-apply-step-ai').onclick = () => {
      const noteVal = byId('step-ai-input').value.trim();
      activeSt.aiNote = noteVal || activeSt.aiNote;
      activeSt.aiResolved = true;
      renderCreateReview();
      moduleStatus.textContent = `Revisión IA aplicada en el Paso ${reviewSelectedStepIdx + 1}.`;
    };
  }

  moduleContent.querySelectorAll('[data-rev-mat]').forEach((btn) => {
    btn.onclick = () => {
      reviewSelectedMatIdx = +btn.dataset.revMat;
      renderCreateReview();
    };
  });

  if (byId('rev-edit-mat-btn')) {
    byId('rev-edit-mat-btn').onclick = renderCreateMaterial;
  }
  if (byId('rev-del-active-mat') && !activeMat.isCover) {
    byId('rev-del-active-mat').onclick = () => {
      draft.materials.splice(activeMat.origIdx, 1);
      reviewSelectedMatIdx = 0;
      renderCreateReview();
    };
  }

  byId('r-back').onclick = renderCreateMaterial;
  byId('r-confirm').onclick = () => {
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
    reviewMainTab = 'steps';
    reviewSelectedStepIdx = 0;
    reviewSelectedMatIdx = 0;
    moduleContent.innerHTML = `<div class="notice" data-state="confirmado"><strong>Evento confirmado</strong><p>Ya está disponible en los eventos próximos de ${escapeHtml(activeDI.name)}.</p></div>`;
  };
}
