const progressReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function renderStepCounter(step, total, {diary = false, animate = false} = {}) {
  const caption = byId('progress-caption');
  const number = byId('step-number');
  const totalNumber = byId('step-total');
  const slot = number.parentElement;
  const prefix = diary ? 'Diario · Paso' : 'Paso';
  const previous = Number(number.textContent);

  if (totalNumber.textContent !== String(total)) {
    totalNumber.textContent = total;
    slot.style.minInlineSize = String(total).length + 'ch';
  }
  if (previous === step && caption.textContent === prefix) return;

  slot.querySelector('.progress-number-outgoing')?.remove();
  number.getAnimations().forEach((animation) => animation.cancel());
  caption.textContent = prefix;
  number.textContent = step;

  if (!animate || previous === step || progressReducedMotion.matches) return;
  const direction = Math.sign(step - previous);
  const outgoing = document.createElement('span');
  outgoing.className = 'progress-number-outgoing';
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.textContent = previous;
  slot.append(outgoing);

  const timing = {duration: 220, easing: 'ease-out'};
  const motion = outgoing.animate([
    {translate: '0px', opacity: 1},
    {translate: `0 ${-direction * 110}%`, opacity: 0},
  ], timing);
  number.animate([
    {translate: `0 ${direction * 110}%`, opacity: 0},
    {translate: '0px', opacity: 1},
  ], timing);
  motion.finished.then(() => outgoing.remove(), () => outgoing.remove());
}
