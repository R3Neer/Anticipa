const panelPointerVertical = matchMedia('(max-width: 46rem)');
const panelPointerReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const openPaper = 'var(--paper-open-clip)';
const paperRolledUp = 'var(--paper-rolled-up)';
const paperChangeDuration = 200;

function createPanelPointer(pointer, panel, selectedButton) {
  const sheet = panel.querySelector('[data-panel-sheet]');
  const footer = panel.querySelector('.main-actions');
  let transition;

  function update() {
    const button = selectedButton();
    if (!button || panelPointerVertical.matches) {
      pointer.style.removeProperty('--panel-pointer-y');
      return;
    }

    const anchor = button.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    const center = anchor.top + anchor.height / 2 - bounds.top;
    const inset = 16;
    const top = Math.max(inset, Math.min(center, bounds.height - inset));
    pointer.style.setProperty('--panel-pointer-y', top + 'px');
  }

  function clearTransition() {
    const current = transition;
    if (!current) return;
    transition = undefined;
    current.view?.skipTransition();
    current.animations?.forEach((animation) => animation.cancel());
    for (const [element] of current.parts) {
      element.style.removeProperty('view-transition-name');
      element.removeAttribute('data-paper-part');
    }
    document.documentElement.removeAttribute('data-paper-transition');
  }

  function cancel() {
    clearTransition();
    update();
  }

  function cancelPending() {
    if (transition && !transition.applied) cancel();
  }

  function change(render, {list, panelChanges = true, heading} = {}) {
    cancel();
    if (panelPointerReducedMotion.matches || !panel.getClientRects().length) {
      render();
      update();
      return;
    }

    const parts = [];
    if (panelChanges) {
      parts.push([sheet, 'sheet'], [pointer, 'tab']);
      if (footer) parts.push([footer, 'detail']);
      if (heading) parts.push([heading, 'detail']);
    }
    if (list) parts.push([list, 'list']);

    const current = {render, parts, applied: false};
    transition = current;
    const apply = () => {
      current.applied = true;
      render();
      update();
    };
    const cleanup = () => {
      if (transition === current) clearTransition();
    };

    if (document.startViewTransition && CSS.supports('view-transition-class', 'paper-sheet')) {
      // Los recortes del navegador evitan duplicar el DOM y conservan el texto y su escala.
      const capture = (side) => {
        parts.forEach(([element, kind], index) => {
          element.dataset.paperPart = kind;
          element.style.viewTransitionName = `paper-${side}-${index}`;
        });
      };
      document.documentElement.setAttribute('data-paper-transition', '');
      capture('old');
      const view = document.startViewTransition(() => {
        if (transition !== current) return;
        apply();
        capture('new');
      });
      current.view = view;
      view.ready.catch(() => {});
      view.finished.then(cleanup, cleanup);
      return;
    }

    // Los navegadores sin capturas pueden mostrar la entrada sobre el mismo panel.
    apply();
    current.animations = parts.map(([element, kind]) => {
      const start = kind === 'list'
        ? {clipPath: paperRolledUp}
        : {opacity: 0, translate: kind === 'tab'
          ? panelPointerVertical.matches ? '0 -6px' : '-6px 0'
          : '8px 0'};
      const end = kind === 'list' ? {clipPath: openPaper} : {opacity: 1, translate: '0px'};
      return element.animate([start, end], {
        duration: paperChangeDuration, easing: 'ease-out',
      });
    });
    Promise.allSettled(current.animations.map((animation) => animation.finished)).then(cleanup);
  }

  function finish() {
    const pending = transition && !transition.applied ? transition.render : null;
    clearTransition();
    pending?.();
    update();
  }

  panelPointerReducedMotion.addEventListener('change', () => {
    if (panelPointerReducedMotion.matches) finish();
  });
  panelPointerVertical.addEventListener('change', finish);
  return {update, change, cancel, cancelPending};
}
