/* ================= CATÁLOGO ARASAAC ================= */
const pictoCache = new Map();
const topicTerms = {
  step: 'preguntar',
  time: 'reloj',
  person: 'grupo de personas',
  place: 'lugar',
  what: 'actividad',
  next: 'después',
  bath: 'baño',
  bring: 'mochila',
  historial: 'reloj',
  own: 'preguntar',
};

function pictoURL(term) {
  if (!pictoCache.has(term)) {
    pictoCache.set(
      term,
      (async () => {
        const r = await fetch(
          'https://api.arasaac.org/api/pictograms/es/search/' +
            encodeURIComponent(term),
        );
        if (!r.ok) throw Error('No disponible');
        const rows = await r.json();
        const exact = rows.find((x) =>
          x.keywords?.some(
            (k) => k.keyword.toLowerCase() === term.toLowerCase(),
          ),
        );
        const id = (exact || rows[0])?._id;
        if (!id) throw Error('Sin pictograma');
        return `https://static.arasaac.org/pictograms/${id}/${id}_500.png`;
      })().catch(() => null),
    );
  }
  return pictoCache.get(term);
}

function putPicto(el, term) {
  el.replaceChildren();
  const fallback = document.createElement('span');
  fallback.className = 'picto-fallback';
  fallback.textContent = term;
  el.append(fallback);
  el.dataset.picto = term;
  pictoURL(term).then((url) => {
    if (!url || el.dataset.picto !== term) return;
    const img = new Image();
    img.className = 'arasaac-picto';
    img.alt = '';
    img.onload = () => {
      if (el.dataset.picto === term) el.replaceChildren(img);
    };
    img.src = url;
  });
}

function slot(term) {
  const el = document.createElement('span');
  el.className = 'picto-slot';
  el.setAttribute('aria-hidden', 'true');
  putPicto(el, term);
  return el;
}

function activityTerm(st) {
  const t = st.title.toLowerCase();
  if (/cuadro/.test(t)) return 'cuadro';
  if (/comemos|comida/.test(t)) return 'comer';
  if (/museo/.test(t)) return 'museo';
  if (/parque|luces/.test(t)) return 'parque';
  if (/biblioteca/.test(t)) return 'biblioteca';
  if (/piscina|natación/.test(t)) return 'nadar';
  if (/cine|película/.test(t)) return 'cine';
  if (/llegamos|volvemos|autobús|bus/.test(t)) return 'autobús';
  if (/encontramos/.test(t)) return 'grupo de personas';
  return 'actividad';
}
