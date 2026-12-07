const panelPointerVertical = matchMedia('(max-width: 46rem)');
const panelPointerReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const openPanelClip = 'inset(-2rem round 0.95rem)';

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

  function foldedPanelClip() {
    const lip = 'calc(100% - 0.5rem)';
    if (panelPointerVertical.matches) {
      const center = pointer.offsetLeft + pointer.offsetWidth / 2;
      return `inset(0 calc(100% - ${center + 14}px) ${lip} ${center - 14}px round 0.65rem)`;
    }

    const center = parseFloat(getComputedStyle(pointer).top);
    return `inset(${center - 14}px ${lip} calc(100% - ${center + 14}px) 0 round 0.65rem)`;
  }

  function pieces(list, panelChanges) {
    const parts = [];
    if (panelChanges) {
      parts.push({
        element: panel,
        closed: {clipPath: foldedPanelClip(), opacity: 0.15},
        open: {clipPath: openPanelClip, opacity: 1},
      }, {
        element: pointer,
        closed: {scale: panelPointerVertical.matches ? '1 0' : '0 1'},
        open: {scale: '1'},
      });
    }
    if (list) {
      parts.push({
        element: list,
        closed: {scale: '1 0.04', opacity: 0.15},
        open: {scale: '1', opacity: 1, translate: '0px'},
        settle: [
          {scale: '1 1.015', opacity: 1, translate: '0px 2px', offset: 0.78},
          {scale: '1 0.997', opacity: 1, translate: '0px -1px', offset: 0.91},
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
    const outgoing = pieces(list, panelChanges).map(({element, open, closed}) => {
      const style = getComputedStyle(element);
      const current = Object.fromEntries(
        Object.entries(open).map(([property, value]) => [
          property, style[property] === 'none' ? value : style[property],
        ]),
      );
      return {element, current, closed};
    });
    clearAnimations();

    const folding = {
      render,
      animations: outgoing.map(({element, current, closed}) =>
        element.animate([current, closed], {
          duration: 210, easing: 'ease-in', fill: 'both',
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
          duration: 350, easing: 'cubic-bezier(0.2, 0.75, 0.3, 1)',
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
