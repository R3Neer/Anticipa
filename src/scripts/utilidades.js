const byId = (id) => document.getElementById(id);
const wizardSlides = new WeakMap();
const wizardReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function cancelWizardSlide(container) {
  const slide = wizardSlides.get(container);
  if (!slide) return;
  wizardSlides.delete(container);
  slide.animation.cancel();
  slide.viewport.removeAttribute('data-wizard-clipping');
}

function finishWizardSlide(container) {
  wizardSlides.get(container)?.animation.finish();
}

function slideWizardStep(container, direction, render, {
  exitDuration = 160,
  entryDuration = 240,
  pageSelector = '.wizard-page',
} = {}) {
  const page = container.querySelector(pageSelector);
  const start = page ? getComputedStyle(page).transform : 'none';
  cancelWizardSlide(container);
  if (!page || !direction || wizardReducedMotion.matches) {
    render();
    return;
  }
  const viewport = page.parentElement;
  viewport.setAttribute('data-wizard-clipping', '');
  const animation = page.animate([
    {transform: start},
    {transform: `translateX(${-direction * 101}%)`},
  ], {duration: exitDuration, easing: 'ease-in', fill: 'both'});
  const outgoing = {animation, viewport};
  wizardSlides.set(container, outgoing);
  animation.finished.then(() => {
    if (wizardSlides.get(container) !== outgoing) return;
    cancelWizardSlide(container);
    if (!page.isConnected || !page.getClientRects().length) return;
    render();
    const next = container.querySelector(pageSelector);
    if (!next || wizardReducedMotion.matches) return;
    const nextViewport = next.parentElement;
    nextViewport.setAttribute('data-wizard-clipping', '');
    const entrance = next.animate([
      {transform: `translateX(${direction * 101}%)`},
      {transform: 'none'},
    ], {duration: entryDuration, easing: 'ease-out', fill: 'both'});
    const incoming = {animation: entrance, viewport: nextViewport};
    wizardSlides.set(container, incoming);
    entrance.finished.then(() => {
      if (wizardSlides.get(container) === incoming) cancelWizardSlide(container);
    }, () => {});
  }, () => {});
}

const normalizeSearchText = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '')
    .trim();

const htmlEntities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text) {
  return String(text ?? '').replace(
    /[&<>"']/g,
    (character) => htmlEntities[character],
  );
}

function formatDateBold(text) {
  const escaped = escapeHtml(text);
  return escaped.replace(
    /\b(lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|\d{1,2}(?::\d{2})?)\b/gi,
    '<strong>$1</strong>',
  );
}

/* ================= VALIDACIÓN DE FORMULARIOS =================
   Mensajes de error junto al campo (no solo con color): aria-invalid,
   aria-describedby y un resumen anunciado con role="alert". */
function setFieldError(input, message) {
  if (!input.id) input.id = 'campo-' + crypto.randomUUID();
  const errorId = input.id + '-error';
  let msg = byId(errorId);
  if (!msg) {
    msg = document.createElement('p');
    msg.id = errorId;
    msg.className = 'field-error';
    input.insertAdjacentElement('afterend', msg);
  }
  msg.textContent = message;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', errorId);
}
function clearFieldErrors(root) {
  root.querySelectorAll('.field-error').forEach((el) => el.remove());
  root.querySelectorAll('[aria-invalid]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
}
const errorSummaries = new WeakMap();
const reviewCountText = (count) =>
  count === 1 ? 'Hay 1 dato que revisar' : `Hay ${count} datos que revisar`;

function showErrorSummary(form, count, {focus = true} = {}) {
  const notice = errorSummaries.get(form);
  if (hasErrorSummary(form)) notice.setMessage(reviewCountText(count));
  else errorSummaries.set(form, showNotice(reviewCountText(count), {kind: 'error'}));
  if (focus) form.querySelector('[aria-invalid="true"]')?.focus();
}

function hasErrorSummary(form) {
  const element = errorSummaries.get(form)?.element;
  return Boolean(element?.isConnected && !element.inert);
}
/** "09:30" -> 570. Devuelve NaN si no hay hora. */
function toMinutes(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}
function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
/** Lectura Fácil: avisa de frases largas (aviso, no bloquea). */
function longSentenceHint(text, max = 15) {
  const longest = (text || '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim().split(/\s+/).filter(Boolean).length)
    .reduce((a, b) => Math.max(a, b), 0);
  return longest > max
    ? `Hay una frase de ${longest} palabras. En Lectura Fácil es mejor usar frases de ${max} palabras o menos.`
    : '';
}

const blockRolls = new WeakMap();

function rollBlock(element, opening, {delay = 0} = {}) {
  const style = getComputedStyle(element);
  const open = {
    blockSize: style.blockSize,
    paddingBlockStart: style.paddingBlockStart,
    paddingBlockEnd: style.paddingBlockEnd,
    clipPath: style.clipPath === 'none' ? openPaper : style.clipPath,
  };
  const rolled = {
    blockSize: '0px',
    paddingBlockStart: '0px',
    paddingBlockEnd: '0px',
    clipPath: paperRolledUp,
  };
  blockRolls.get(element)?.cancel();
  if (wizardReducedMotion.matches) {
    blockRolls.delete(element);
    element.removeAttribute('data-rolling');
    return Promise.resolve();
  }

  element.setAttribute('data-rolling', '');
  const animation = element.animate(opening ? [rolled, open] : [open, rolled], {
    delay, duration: 230, easing: opening ? 'ease-out' : 'ease-in', fill: 'both',
  });
  blockRolls.set(element, animation);
  return animation.finished.then(() => {
    blockRolls.delete(element);
    element.removeAttribute('data-rolling');
    animation.cancel();
  }, () => {});
}

function clearModuleNotices() {
  byId('module-notices').replaceChildren();
}

function showNotice(message, {kind = 'info', duration, action} = {}) {
  const stack = byId('module-notices');
  const previousFocus = document.activeElement;
  const notice = document.createElement('div');
  notice.className = 'stacked-notice';
  notice.dataset.kind = kind;
  const text = document.createElement('span');
  text.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  notice.append(text);
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'action notice-dismiss';
  dismiss.textContent = '×';
  dismiss.setAttribute('aria-label', 'Cerrar aviso');
  notice.append(dismiss);
  stack.append(notice);
  let timer;
  const setMessage = (value) => {
    text.textContent = value;
    dismiss.setAttribute('aria-label', 'Cerrar aviso: ' + value);
  };
  setMessage(message);

  async function close() {
    if (notice.inert || !notice.isConnected) return;
    clearTimeout(timer);
    if (notice.contains(document.activeElement)) {
      const target = previousFocus?.isConnected && previousFocus !== document.body
        ? previousFocus
        : byId('module-title');
      target?.focus({preventScroll: true});
    }
    notice.inert = true;
    await rollBlock(notice, false);
    notice.remove();
  }

  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'action notice-action';
    button.textContent = action.label;
    notice.insertBefore(button, dismiss);
    button.onclick = () => action.run({close, setMessage});
  }
  dismiss.onclick = close;
  rollBlock(notice, true);
  if (duration) timer = setTimeout(close, duration);
  return {element: notice, close, setMessage};
}

function offerUndo(message, restore) {
  showNotice(message, {
    action: {
      label: 'Deshacer',
      run: ({close, setMessage}) => {
        const reason = restore();
        if (reason) {
          setMessage(reason);
          return;
        }
        close();
        showNotice('Recuperado.', {kind: 'success', duration: 2000});
      },
    },
  });
}

// Al corregir un campo marcado, su error desaparece en cuanto se escribe.
document.addEventListener('input', (event) => {
  const field = event.target;
  if (field.getAttribute?.('aria-invalid') !== 'true') return;
  if (field.hasAttribute('data-live-check')) return; // se valida en vivo aparte
  clearFieldError(field);
  refreshErrorSummary(field.form || field.closest('#ans-list'));
});

/* Actualiza el resumen de errores tras una validación en vivo. */
function refreshErrorSummary(form) {
  if (!form || !hasErrorSummary(form)) return;
  const count = form.querySelectorAll('[aria-invalid="true"]').length;
  const notice = errorSummaries.get(form);
  if (count) notice.setMessage(reviewCountText(count));
  else notice.close();
}
function clearFieldError(input) {
  // Solo se borran los mensajes de error; las ayudas (p. ej. el rango) se quedan.
  const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/);
  ids.push(input.id + '-error');
  ids.forEach((id) => {
    const el = id ? byId(id) : null;
    if (el?.classList.contains('field-error')) el.remove();
  });
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
}
