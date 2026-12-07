const eventReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const eventPointer = byId('event-pointer');
const eventPointerVertical = matchMedia('(max-width: 46rem)');
let pointerAnimation;
let pointerFolding = false;
let stepDetailMotion;

function createEventMotion(direction) {
  if (!direction || eventReducedMotion.matches) return null;
  return {direction, start: document.timeline.currentTime ?? performance.now(), duration: 620};
}

function animateEventPart(element, keyframes, motion, from, to, easing, fill = 'none') {
  const animation = element.animate(keyframes, {
    delay: motion.duration * from,
    duration: motion.duration * (to - from),
    easing,
    fill,
  });
  animation.startTime = motion.start;
  return animation;
}

async function refoldEventPointer(motion) {
  if (!motion) return;
  const scale = getComputedStyle(eventPointer).scale;
  const closed = eventPointerVertical.matches ? '1 0' : '0 1';
  pointerAnimation?.cancel();
  pointerFolding = true;
  const foldEnd = 0.4;
  const fold = animateEventPart(
    eventPointer, [{scale}, {scale: closed}], motion, 0, foldEnd, 'ease-in', 'forwards',
  );
  pointerAnimation = fold;
  try {
    await fold.finished;
  } catch {
    return;
  }
  if (pointerAnimation !== fold) return;
  pointerFolding = false;
  updateBubblePointer();
  fold.cancel();
  pointerAnimation = animateEventPart(
    eventPointer, [{scale: closed}, {scale: '1'}], motion, foldEnd, 1, 'ease-out', 'backwards',
  );
}

function clearStepDetailMotion() {
  if (!stepDetailMotion) return;
  const {animations, copies, windows} = stepDetailMotion;
  stepDetailMotion = undefined;
  animations.forEach((animation) => animation.cancel());
  copies.forEach((copy) => copy.remove());
  windows.forEach((window) => window.removeAttribute('data-sliding'));
}

function captureStepDetails(motion) {
  clearStepDetailMotion();
  if (!motion || byId('step-view').hidden ||
      !byId('step-view').getClientRects().length) return null;

  const windows = [byId('step-heading-window'), byId('step-facts-window')];
  const copies = windows.map((window) => {
    const copy = window.firstElementChild.cloneNode(true);
    copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    copy.classList.add('step-motion-copy');
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    return copy;
  });
  return {motion, windows, copies};
}

function slideStepDetails(snapshot) {
  if (!snapshot) return;
  const {motion, windows, copies} = snapshot;
  const {direction} = motion;
  const [title, facts] = windows.map((window, index) => {
    const content = window.firstElementChild;
    window.setAttribute('data-sliding', '');
    window.append(copies[index]);
    return content;
  });

  const underPanel = 'translateY(calc(100% + var(--activity-gap)))';
  const factsEnd = 0.72;
  const animations = [
    animateEventPart(copies[0], [{transform: 'none'}, {transform: underPanel}],
      motion, 0, 0.24, 'ease-in', 'forwards'),
    animateEventPart(copies[1], [{transform: 'none'}, {transform: `translateX(${-direction * 101}%)`}],
      motion, 0, 0.36, 'ease-in', 'forwards'),
    animateEventPart(facts, [{transform: `translateX(${direction * 101}%)`}, {transform: 'none'}],
      motion, 0.24, factsEnd, 'ease-out', 'backwards'),
    animateEventPart(title, [{transform: underPanel}, {transform: 'none'}],
      motion, factsEnd, 1, 'ease-out', 'backwards'),
  ];
  const active = {...snapshot, animations};
  stepDetailMotion = active;
  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    if (stepDetailMotion === active) clearStepDetailMotion();
  });
}

eventReducedMotion.addEventListener('change', () => {
  if (!eventReducedMotion.matches) return;
  pointerAnimation?.cancel();
  pointerFolding = false;
  updateBubblePointer();
  clearStepDetailMotion();
});
