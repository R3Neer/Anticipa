# Anticipa

Abre [`src/index.html`](src/index.html) en el navegador o usa **Open in Integrated Browser** en VS Code. El prototipo se ejecuta sin instalación ni compilación. La búsqueda de pictogramas de ARASAAC requiere conexión.

| Si quieres cambiar… | Abre… |
| --- | --- |
| La estructura de una pantalla | [`src/vistas/`](src/vistas/) |
| Colores, tipografía o estilos de una pantalla | [`src/estilos/`](src/estilos/) |
| Eventos, diario, ayuda o lectura en voz alta | [`src/scripts/persona/`](src/scripts/persona/) |
| Creación y revisión de eventos, respuestas o perfiles | [`src/scripts/mediador/`](src/scripts/mediador/) |
| Usuarios y eventos de ejemplo | [`src/scripts/datos.js`](src/scripts/datos.js) |
| Inicio de sesión y cuenta | [`src/scripts/sesion.js`](src/scripts/sesion.js) |

El índice carga las vistas antes de los controladores y ejecuta `inicio.js` al final. Las vistas estáticas se guardan como plantillas en archivos JavaScript para que el navegador pueda abrir `index.html` desde el disco con `file://`. Las versiones anteriores se pueden consultar en el historial de Git.

Guías de referencia para las contribuciones. [HTML y CSS](https://google.github.io/styleguide/htmlcssguide.html) · [JavaScript](https://google.github.io/styleguide/jsguide.html)
