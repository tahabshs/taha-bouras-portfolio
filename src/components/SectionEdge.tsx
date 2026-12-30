import { archPath } from '../lib/arch';

const COUNT = 61;
const HEIGHT = 100;

/** A row of arches: the wall is solid, the doorways show the scene behind. */
function arcade(): string {
  const pitch = 74;
  let d = `M${(-COUNT / 2) * pitch} 0H${(COUNT / 2) * pitch}V${HEIGHT + 1}H${(-COUNT / 2) * pitch}Z`;
  for (let i = 0; i < COUNT; i++) d += archPath({ width: 46, jamb: 34, bulge: 0.12, point: 0.06 }, (i - (COUNT - 1) / 2) * pitch, HEIGHT);
  return d;
}

/** Stepped merlons, like the top of the city walls of Meknes. */
function merlons(): string {
  const pitch = 110;
  const steps = [[0, 62], [12, 42], [26, 22], [40, 2]];
  let d = `M${(-COUNT / 2) * pitch} ${HEIGHT + 1}`;
  for (let i = 0; i < COUNT; i++) {
    const left = (i - COUNT / 2) * pitch;
    const right = left + 96;
    d += `V${steps[0][1]}`;
    for (const [inset, y] of steps) d += `H${left + inset}V${y}`;
    for (const [inset, y] of [...steps].reverse()) d += `V${y}H${right - inset}`;
    d += `V${HEIGHT - 12}H${left + pitch}`;
  }
  return `${d}V${HEIGHT + 1}Z`;
}

const shapes = { arcade: arcade(), merlons: merlons() };

/** The top edge of a flat section as it rises over a 3D scene. Takes the section's colour. */
export function SectionEdge({ shape }: { shape: keyof typeof shapes }) {
  return (
    <svg className={`edge edge--${shape}`} viewBox={`-2200 0 4400 ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d={shapes[shape]} fillRule="evenodd" />
    </svg>
  );
}
