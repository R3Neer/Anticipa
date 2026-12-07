const panelPointerVertical = matchMedia('(max-width: 46rem)');
const panelPointerReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const openPaper = 'var(--paper-open-clip)';
const paperRolledLeft = 'var(--paper-rolled-left)';
const paperRolledUp = 'var(--paper-rolled-up)';
const panelRollDuration = 300;

function createPanelPointer(pointer, panel, selectedButton) {
  let transition;

  function update() {
    if (transition?.render) return;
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

  function clearAnimations() {
    const current = transition;
    transition = undefined;
    current?.animations.forEach((animation) => animation.cancel());
  }

  function cancel() {
    clearAnimations();
    update();
  }

  function cancelPending() {
    if (transition?.render) cancel();
  }

  function pieces(list, panelChanges) {
    const parts = [];
    if (panelChanges) {
      parts.push({
        element: panel,
        closed: {clipPath: paperRolledLeft},
        open: {clipPath: openPaper},
      }, {
        element: pointer,
        closed: {translate: panelPointerVertical.matches ? '0 -2.25rem' : '-2.25rem 0', opacity: 0},
        open: {translate: '0px', opacity: 1},
        hold: 0.78,
        settle: [{translate: '0px', opacity: 1, offset: 0.22}],
      });
    }
    if (list) {
      parts.push({
        element: list,
        closed: {clipPath: paperRolledUp, translate: '0px'},
        open: {clipPath: openPaper, translate: '0px'},
        settle: [
          {clipPath: openPaper, translate: '0px 2px', offset: 0.78},
          {clipPath: openPaper, translate: '0px -1px', offset: 0.91},
        ],
      });
    }
    return parts;
  }

  async function roll(render, {list, panelChanges = true} = {}) {
    if (panelPointerReducedMotion.matches || !panel.getClientRects().length) {
      cancel();
      render();
      update();
      return;
    }

    // Conserva la pose visible si hay una selección nueva durante el pliegue.
    const outgoing = pieces(list, panelChanges).map(({element, open, closed, hold}) => {
      const style = getComputedStyle(element);
      const current = Object.fromEntries(
        Object.entries(open).map(([property, value]) => [
          property, style[property] === 'none' ? value : style[property],
        ]),
      );
      const keyframes = hold ? [current, {...current, offset: hold}, closed] : [current, closed];
      return {element, keyframes};
    });
    clearAnimations();

    const folding = {
      render,
      animations: outgoing.map(({element, keyframes}) =>
        element.animate(keyframes, {
          duration: panelRollDuration, easing: 'ease-in', fill: 'both',
        }),
      ),
    };
    transition = folding;
    await Promise.allSettled(folding.animations.map((animation) => animation.finished));
    if (transition !== folding) return;

    clearAnimations();
    render();
    update();
    if (!panel.getClientRects().length || panelPointerReducedMotion.matches) return;

    const unfolding = {
      animations: pieces(list, panelChanges).map(({element, closed, open, settle = []}) =>
        element.animate([closed, ...settle, open], {
          duration: panelRollDuration, easing: 'ease-out',
        }),
      ),
    };
    transition = unfolding;
    await Promise.allSettled(unfolding.animations.map((animation) => animation.finished));
    if (transition === unfolding) clearAnimations();
  }

  function finish() {
    const render = transition?.render;
    clearAnimations();
    render?.();
    update();
  }

  panelPointerReducedMotion.addEventListener('change', () => {
    if (panelPointerReducedMotion.matches) finish();
  });
  panelPointerVertical.addEventListener('change', finish);
  return {update, roll, cancel, cancelPending};
}
