/**
 * The horseshoe arch is the one shape the whole site is built from: the letters
 * of the name, the page transitions, the doors.
 * This file holds only the maths, so both the DOM and the 3D world can use it.
 */
export interface ArchSpec {
  /** Clear width between the two straight sides. */
  width: number;
  /** Height at which the sides end and the curve begins. */
  jamb: number;
  /** How far the curve swells past the sides. 0 gives a plain arch. */
  bulge?: number;
  /** How pointed the crown is. 0 gives a round crown. */
  point?: number;
}

export interface ArchMetrics {
  half: number;
  offset: number;
  radius: number;
  centerY: number;
  apex: number;
}

export function measureArch({ width, jamb, bulge = 0.1, point = 0.08 }: ArchSpec): ArchMetrics {
  const half = width / 2;
  const offset = half * point;
  const radius = half * (1 + bulge) + offset;
  const drop = Math.sqrt(radius ** 2 - (half + offset) ** 2);
  const centerY = jamb + drop;
  const apex = centerY + Math.sqrt(radius ** 2 - offset ** 2);
  return { half, offset, radius, centerY, apex };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** SVG path of an arch standing on `baseY`, centred on `cx` (y grows downwards). */
export function archPath(spec: ArchSpec, cx = 0, baseY = 0): string {
  const { half, radius, apex } = measureArch(spec);
  const [left, right, spring, top, r] = [
    cx - half,
    cx + half,
    baseY - spec.jamb,
    baseY - apex,
    radius,
  ].map(round);
  return `M${left} ${round(baseY)}V${spring}A${r} ${r} 0 0 1 ${round(cx)} ${top}A${r} ${r} 0 0 1 ${right} ${spring}V${round(baseY)}Z`;
}

/** The sixteen corners of an eight-pointed zellige star (two overlapping squares). */
export function starCorners(cx: number, cy: number, radius: number): Array<[number, number]> {
  const inner = (radius * Math.SQRT1_2) / Math.cos(Math.PI / 8);
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (i * Math.PI) / 8;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  });
}

export function starPath(cx: number, cy: number, radius: number): string {
  return `M${starCorners(cx, cy, radius).map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}Z`;
}

/** Outlines of the wedge stones around an arch that stands on y = 0, centred on x = 0. */
export function archStones(spec: ArchSpec, thickness: number, perSide: number): string[] {
  const { offset, radius, centerY, apex } = measureArch(spec);
  const drop = Math.asin((centerY - spec.jamb) / radius);
  const crown = Math.atan2(apex - centerY, offset);
  const outer = radius + thickness;
  const f = (n: number) => n.toFixed(4);
  const paths: string[] = [];
  for (let i = 0; i < perSide * 2; i++) {
    const side = i < perSide ? -1 : 1;
    const k = i < perSide ? i : perSide * 2 - 1 - i;
    const [from, to] = [k, k + 1].map((n) => -drop + ((crown + drop) * n) / perSide);
    const point = (r: number, a: number) => `${f((Math.cos(a) * r - offset) * side)} ${f(-centerY - Math.sin(a) * r)}`;
    const sweep = side === 1 ? 0 : 1;
    paths.push(
      `M${point(radius, from)}A${f(radius)} ${f(radius)} 0 0 ${sweep} ${point(radius, to)}L${point(outer, to)}A${f(outer)} ${f(outer)} 0 0 ${1 - sweep} ${point(outer, from)}Z`,
    );
  }
  return paths;
}

/** The wedge at the crown that locks the two halves together. It stands a little proud. */
export function keystone(spec: ArchSpec, thickness: number): string {
  const { apex } = measureArch(spec);
  const f = (n: number) => (n * spec.width).toFixed(4);
  const low = -apex + spec.width * 0.012;
  const high = -apex - thickness * 1.3;
  return `M${f(-0.042)} ${low}L${f(-0.072)} ${high}H${f(0.072)}L${f(0.042)} ${low}Z`;
}
