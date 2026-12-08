# Anticipa

[Abrir Anticipa en GitHub Pages](https://r3neer.github.io/Anticipa/)

Para previsualizar [`src/index.html`](src/index.html), usa **Live Preview** de Microsoft en VS Code. También puedes iniciar este servidor desde la carpeta de Anticipa:

```powershell
python -m http.server 8000 --bind 127.0.0.1 --directory src
```

Abre [Anticipa en el servidor local](http://127.0.0.1:8000/). La búsqueda de pictogramas de ARASAAC requiere conexión.

| Si quieres cambiar… | Abre… |
| --- | --- |
| La estructura de una pantalla | [`src/vistas/`](src/vistas/) |
| Colores, tipografía o estilos de una pantalla | [`src/estilos/`](src/estilos/) |
| Eventos, diario, ayuda o lectura en voz alta | [`src/scripts/persona/`](src/scripts/persona/) |
| Creación y revisión de eventos, respuestas o perfiles | [`src/scripts/mediador/`](src/scripts/mediador/) |
| Usuarios y eventos de ejemplo | [`src/scripts/datos.js`](src/scripts/datos.js) |
| Inicio de sesión y cuenta | [`src/scripts/sesion.js`](src/scripts/sesion.js) |

Cada vista guarda su marcado en un `<template data-vista>` de un archivo `.html`. `scripts/arranque.js` carga los archivos desde el mismo servidor, inserta solo el contenido de las plantillas y habilita la interfaz al terminar de cargar los controladores. Las versiones anteriores se pueden consultar en el historial de Git.

El prototipo conserva el plan, las preguntas y los avisos en el navegador. Para probar los cambios, entra como la persona, abre un evento y después vuelve como mediador. La previsión es un dato de ejemplo editable en **Ajustar evento**; no se consulta un servicio meteorológico.

Acceso de demostración: escribe **Carlos** o **María**. La primera vez, abre Anticipa en otra pestaña del mismo navegador y entra como mediador. En **Solicitudes de acceso**, confirma a la persona para que entre automáticamente. En ese navegador, la sesión se conserva al volver a abrir Anticipa. Si la persona cierra sesión, puede volver a entrar por nombre sin otra confirmación. La aprobación es local al navegador y forma parte del prototipo.

En **Ajustar evento → Temas y preguntas**, el mediador puede publicar contenido para todo el evento o para un paso. La vista previa muestra los temas y las preguntas que encontrará la persona. Las preguntas que ya hizo se siguen revisando desde **Respuestas**.

Guías de referencia para las contribuciones. [HTML y CSS](https://google.github.io/styleguide/htmlcssguide.html) · [JavaScript](https://google.github.io/styleguide/jsguide.html)
