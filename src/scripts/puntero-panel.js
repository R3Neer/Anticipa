const panelPointerVertical = matchMedia('(max-width: 46rem)');
const panelPointerReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function createPanelPointer(pointer, panel, selectedButton) {
  let animation;
  let folding = false;

  function update() {
    if (folding) return;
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

  function finish() {
    animation?.cancel();
    animation = undefined;
    folding = false;
    update();
  }

  async function move({
    start = document.timeline.currentTime ?? performance.now(),
    duration = 620,
  } = {}) {
    if (panelPointerReducedMotion.matches || !pointer.getClientRects().length) return;

    const scale = getComputedStyle(pointer).scale;
    const closed = panelPointerVertical.matches ? '1 0' : '0 1';
    const foldDuration = duration * 0.4;
    animation?.cancel();
    folding = true;
    const fold = pointer.animate([{scale}, {scale: closed}], {
      duration: foldDuration,
      easing: 'ease-in',
      fill: 'forwards',
    });
    fold.startTime = start;
    animation = fold;

    try {
      await fold.finished;
    } catch {
      return;
    }
    if (animation !== fold) return;
    folding = false;
    update();
    fold.cancel();

    const unfold = pointer.animate([{scale: closed}, {scale: '1'}], {
      duration: duration - foldDuration,
      easing: 'ease-out',
      fill: 'backwards',
    });
    unfold.startTime = start + foldDuration;
    animation = unfold;
    unfold.finished.then(() => {
      if (animation === unfold) animation = undefined;
    }, () => {});
  }

  panelPointerReducedMotion.addEventListener('change', () => {
    if (panelPointerReducedMotion.matches) finish();
  });
  panelPointerVertical.addEventListener('change', finish);
  return {update, move};
}
