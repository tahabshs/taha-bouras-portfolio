/**
 * Marks every [data-reveal] element with `data-seen` the first time it is on screen.
 * An attribute, not a class: React rewrites class names when a component updates.
 */
export function startReveals(): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute('data-seen', '');
        observer.unobserve(target);
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
  );
  document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
  return () => observer.disconnect();
}

/** Buttons marked [data-magnetic] lean towards the mouse. */
export function startMagnets(): () => void {
  if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return () => {};
  let held: HTMLElement | null = null;
  const release = () => {
    held?.style.removeProperty('translate');
    held = null;
  };
  const onMove = (event: PointerEvent) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-magnetic]') : null;
    if (held && held !== target) release();
    if (!target) return;
    held = target;
    const box = target.getBoundingClientRect();
    const [shiftX, shiftY] = (target.style.translate || '0px 0px').split(' ').map(parseFloat);
    const x = event.clientX - (box.left - shiftX + box.width / 2);
    const y = event.clientY - (box.top - (shiftY || 0) + box.height / 2);
    target.style.translate = `${(x * 0.16).toFixed(1)}px ${(y * 0.26).toFixed(1)}px`;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', release);
  return () => {
    release();
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', release);
  };
}
