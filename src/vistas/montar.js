function montarVista(id, html) {
  const slot = document.getElementById(id);
  slot.innerHTML = html;
  slot.replaceWith(slot.content);
}

montarVista('vista-acceso', vistaAcceso);
montarVista('vista-persona', vistaPersona);
montarVista('vista-ayuda', vistaAyuda);
montarVista('vista-mediador', vistaMediador);
