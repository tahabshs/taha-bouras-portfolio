const SVG = 'http://www.w3.org/2000/svg';
const HEART = 'M12 21C5 15 2 11.5 2 7.8 2 4.9 4.3 3 6.8 3 8.900 3 10.900 4.200 12 6.200 13.100 4.200 15.100 3 17.200 3 19.700 3 22 4.900 22 7.800 22 11.500 19 15 12 21Z';

/** A few hearts float up from a point on the screen. */
export function floatHearts(x: number, y: number): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 6; i++) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('heart');
    svg.style.left = `${x}px`;
    svg.style.top = `${y}px`;
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', HEART);
    svg.append(path);
    document.body.append(svg);
    const drift = (Math.random() - 0.5) * 120;
    const size = 0.6 + Math.random() * 0.8;
    svg
      .animate(
        [
          { transform: `translate(-50%, -50%) scale(0)`, opacity: 1 },
          { transform: `translate(calc(-50% + ${drift * 0.5}px), -90px) scale(${size})`, opacity: 1, offset: 0.45 },
          { transform: `translate(calc(-50% + ${drift}px), -190px) scale(${size * 0.7})`, opacity: 0 },
        ],
        { duration: 1300 + Math.random() * 700, delay: i * 70, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' },
      )
      .finished.then(() => svg.remove(), () => svg.remove());
  }
}
