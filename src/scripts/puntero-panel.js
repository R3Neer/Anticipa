const panelPointerVertical = matchMedia('(max-width: 46rem)');
const panelPointerReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const openPaper = 'var(--paper-open-clip)';
const paperRolledUp = 'var(--paper-rolled-up)';
const paperLanding = {duration: 160, easing: 'cubic-bezier(0.2, 0, 0.2, 1)'};

const paperLandings = new WeakMap();

function landPaper(element, {shadow = true} = {}) {
  paperLandings.get(element)?.cancel();
  if (panelPointerReducedMotion.matches) return;
  const start = {translate: '0 -4px'};
  const end = {translate: '0 0'};
  if (shadow) {
    start.boxShadow = 'var(--paper-sheet-shadow)';
    end.boxShadow = getComputedStyle(element).boxShadow;
    start.borderRadius = end.borderRadius = 'var(--small-radius)';
  }
  const motion = element.animate([start, end], paperLanding);
  paperLandings.set(element, motion);
  const cleanup = () => {
    if (paperLandings.get(element) === motion) paperLandings.delete(element);
  };
  motion.finished.then(cleanup, cleanup);
  return motion;
}

function createPanelPointer(pointer, panel, selectedButton) {
  const sheet = panel.querySelector('[data-panel-sheet]');
  const details = panel.querySelectorAll(':scope > :is(.event-top-bar, .main-actions)');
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
    current.animations.forEach((animation) => animation.cancel());
    if (current.list && current.view) {
      current.list.style.removeProperty('view-transition-name');
      document.documentElement.removeAttribute('data-paper-list-transition');
    }
  }

  function cancel() {
    clearTransition();
    update();
  }

  function cancelPending() {
    if (transition && !transition.applied) cancel();
  }

  function change(render, {list, panelChanges = true} = {}) {
    cancel();
    if (panelPointerReducedMotion.matches || !panel.getClientRects().length) {
      render();
      update();
      return;
    }

    const current = {render, list, animations: [], applied: false};
    transition = current;
    const apply = () => {
      current.applied = true;
      render();
      update();
      if (panelChanges) {
        const movingParts = [landPaper(sheet), ...[pointer, ...details].map(
          (element) => landPaper(element, {shadow: false}),
        )];
        current.animations.push(...movingParts.filter(Boolean));
      }
    };
    const cleanup = () => {
      if (transition === current) clearTransition();
    };

    // Solo la lista conserva una captura anterior para su pliegue de salida.
    if (list && document.startViewTransition && CSS.supports('view-transition-class', 'paper-list')) {
      document.documentElement.setAttribute('data-paper-list-transition', '');
      list.style.viewTransitionName = 'paper-list-old';
      current.view = document.startViewTransition(() => {
        if (transition !== current) return;
        apply();
        list.style.viewTransitionName = 'paper-list-new';
      });
      current.view.ready.catch(() => {});
      current.view.finished.then(cleanup, cleanup);
      return;
    }

    apply();
    if (list) {
      current.animations.push(list.animate([
        {clipPath: paperRolledUp},
        {clipPath: openPaper, translate: '0 2px', offset: 0.8},
        {clipPath: openPaper, translate: '0 0'},
      ], {duration: 200, easing: 'ease-out'}));
    }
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
