import { archPath, measureArch } from './arch';

/** The four gates of T-A-H-A as flat shapes: same proportions as the 3D letters. */
const WIDTH = 10;
const HEIGHT = 14;
const GAP = 1.6;
const doorway = { width: 4.4, jamb: 2.9, bulge: 0.1, point: 0.08 };

export const wordmarkSize = { width: WIDTH * 4 + GAP * 3, height: HEIGHT };

function letterT(x: number): string {
  const stem = 1.9;
  const centre = WIDTH / 2 + GAP / 2;
  const { offset, radius, centerY } = measureArch({ width: (centre - stem) * 2, jamb: 4.6, bulge: 0.08, point: 0.05 });
  const shoulder = HEIGHT - (centerY + Math.sqrt(radius ** 2 - (centre + offset - WIDTH / 2) ** 2));
  const r = radius.toFixed(2);
  const spring = HEIGHT - 4.6;
  return `M${x - stem - 0.4} ${HEIGHT}V${HEIGHT - 1}H${x - stem}V${spring}A${r} ${r} 0 0 0 ${x - 5} ${shoulder.toFixed(2)}V0H${x + 5}V${shoulder.toFixed(2)}A${r} ${r} 0 0 0 ${x + stem} ${spring}V${HEIGHT - 1}H${x + stem + 0.4}V${HEIGHT}Z`;
}

const letterA = (x: number) =>
  archPath({ width: WIDTH, jamb: 5.4, bulge: 0, point: 0.98 }, x, HEIGHT) +
  archPath(doorway, x, HEIGHT) +
  archPath({ width: 1.7, jamb: 1, bulge: 0.15 }, x, HEIGHT - 8.35);

const letterH = (x: number) => `M${x - 5} ${HEIGHT}V0H${x - 2.2}V5.2H${x + 2.2}V0H${x + 5}V${HEIGHT}Z${archPath(doorway, x, HEIGHT)}`;

const at = (index: number) => WIDTH / 2 + index * (WIDTH + GAP);

export const wordmarkLetters = [letterT(at(0)), letterA(at(1)), letterH(at(2)), letterA(at(3))];
