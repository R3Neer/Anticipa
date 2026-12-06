const byId = (id) => document.getElementById(id);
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
  root.querySelectorAll('.field-error, .form-error-summary').forEach((el) => el.remove());
  root.querySelectorAll('[aria-invalid]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
}
function showErrorSummary(form, count) {
  const box = document.createElement('p');
  box.className = 'form-error-summary';
  box.setAttribute('role', 'alert');
  box.textContent =
    count === 1
      ? 'Hay 1 dato que revisar. Está marcado en rojo.'
      : `Hay ${count} datos que revisar. Están marcados en rojo.`;
  form.prepend(box);
  form.querySelector('[aria-invalid="true"]')?.focus();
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

/* Deshacer tras quitar algo (perdonar errores en vez de pedir confirmación). */
function offerUndo(statusEl, message, restore) {
  statusEl.replaceChildren(document.createTextNode(message + ' '));
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'action undo-btn';
  btn.textContent = 'Deshacer';
  btn.onclick = () => {
    restore();
    statusEl.textContent = 'Recuperado.';
  };
  statusEl.append(btn);
}

// Al corregir un campo marcado, su error desaparece en cuanto se escribe.
document.addEventListener('input', (event) => {
  const field = event.target;
  if (field.getAttribute?.('aria-invalid') !== 'true') return;
  if (field.hasAttribute('data-live-check')) return; // se valida en vivo aparte
  clearFieldError(field);
});

/* Actualiza el resumen de errores tras una validación en vivo. */
function refreshErrorSummary(form) {
  const count = form.querySelectorAll('[aria-invalid="true"]').length;
  const box = form.querySelector('.form-error-summary');
  if (!box) return;
  if (!count) box.remove();
  else
    box.textContent =
      count === 1
        ? 'Hay 1 dato que revisar. Está marcado en rojo.'
        : `Hay ${count} datos que revisar. Están marcados en rojo.`;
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
