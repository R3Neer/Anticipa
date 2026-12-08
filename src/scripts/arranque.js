const views = ['acceso', 'persona', 'ayuda', 'mediador'];
const scripts = [
  'utilidades.js',
  'puntero-panel.js',
  'contador-pasos.js',
  'datos.js',
  'acceso-persona.js',
  'cambios.js',
  'iconos.js',
  'sesion.js',
  'acceso-mediador.js',
  'notificaciones.js',
  'pictogramas.js',
  'persona/movimiento-evento.js',
  'persona/eventos.js',
  'temas-ayuda.js',
  'persona/diario.js',
  'persona/voz.js',
  'persona/ayuda.js',
  'mediador/menu.js',
  'mediador/crear-evento.js',
  'mediador/revisar-evento.js',
  'mediador/ajustar-evento.js',
  'mediador/temas-preguntas.js',
  'mediador/respuestas.js',
  'mediador/perfiles.js',
  'inicio.js',
];

const cacheBust = '?v=20261208b';

async function loadView(name) {
  const response = await fetch('vistas/' + name + '.html' + cacheBust, {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(
      'No se pudo cargar la vista ' + name + ': ' + response.status,
    );
  }
  const source = new DOMParser().parseFromString(
    await response.text(),
    'text/html',
  );
  const template = source.querySelector('template[data-vista]');
  if (!template) {
    throw new Error('No se encontró la plantilla de la vista ' + name);
  }
  return template.content;
}

function mountView(name, content) {
  const slot = document.getElementById('vista-' + name);
  const elements = [...content.children];
  elements.forEach((element) => {
    element.inert = true;
  });
  slot.replaceWith(content);
  return elements;
}

function loadScript(filename) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'scripts/' + filename + cacheBust;
    // Descarga en paralelo, ejecución en el orden de inserción.
    script.async = false;
    script.onload = resolve;
    script.onerror = () => reject(new Error('No se pudo cargar ' + filename));
    document.head.append(script);
  });
}

async function start() {
  const errorMessage = document.getElementById('error-arranque');

  if (location.protocol === 'file:') {
    errorMessage.textContent =
      'Abre Anticipa desde Live Preview o desde un servidor local.';
    errorMessage.hidden = false;
    return;
  }

  try {
    const markup = await Promise.all(views.map(loadView));
    const elements = views.flatMap((name, index) =>
      mountView(name, markup[index]),
    );
    await Promise.all(scripts.map(loadScript));
    elements.forEach((element) => {
      element.inert = false;
    });
  } catch (error) {
    errorMessage.textContent =
      'Anticipa no se ha podido cargar. Recarga la página.';
    errorMessage.hidden = false;
    console.error(error);
  }
}

start();
