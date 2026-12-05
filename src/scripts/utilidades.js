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
