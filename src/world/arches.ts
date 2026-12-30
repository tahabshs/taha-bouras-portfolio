import { Path, Shape } from 'three';
import { measureArch, type ArchSpec } from '../lib/arch';

/** Adds an arch to a path, from the bottom of the left side to the bottom of the right. */
export function traceArch(path: Path, spec: ArchSpec, x = 0, y = 0): void {
  const { half, offset, radius, centerY, apex } = measureArch(spec);
  const drop = Math.asin((centerY - spec.jamb) / radius);
  const crown = Math.atan2(apex - centerY, offset);
  path.lineTo(x - half, y + spec.jamb);
  path.absarc(x + offset, y + centerY, radius, Math.PI + drop, Math.PI - crown, true);
  path.absarc(x - offset, y + centerY, radius, crown, -drop, true);
  path.lineTo(x + half, y);
}

/** Same outline, walked the other way (used when the arch is cut out of a wall). */
export function traceArchReversed(path: Path, spec: ArchSpec, x = 0, y = 0): void {
  const { half, offset, radius, centerY, apex } = measureArch(spec);
  const drop = Math.asin((centerY - spec.jamb) / radius);
  const crown = Math.atan2(apex - centerY, offset);
  path.lineTo(x + half, y + spec.jamb);
  path.absarc(x - offset, y + centerY, radius, -drop, crown, false);
  path.absarc(x + offset, y + centerY, radius, Math.PI - crown, Math.PI + drop, false);
  path.lineTo(x - half, y);
}

export function archShape(spec: ArchSpec, x = 0, y = 0): Shape {
  const shape = new Shape();
  shape.moveTo(x - spec.width / 2, y);
  traceArch(shape, spec, x, y);
  shape.closePath();
  return shape;
}

export function archHole(spec: ArchSpec, x = 0, y = 0): Path {
  const hole = new Path();
  hole.moveTo(x - spec.width / 2, y);
  traceArch(hole, spec, x, y);
  hole.closePath();
  return hole;
}

/** Half of an arch, hinged on x = 0: one leaf of a double door. */
export function archLeaf(spec: ArchSpec, side: 'left' | 'right'): Shape {
  const { half, offset, radius, centerY, apex } = measureArch(spec);
  const drop = Math.asin((centerY - spec.jamb) / radius);
  const crown = Math.atan2(apex - centerY, offset);
  const shape = new Shape();
  if (side === 'left') {
    shape.moveTo(0, 0);
    shape.lineTo(0, spec.jamb);
    shape.absarc(half + offset, centerY, radius, Math.PI + drop, Math.PI - crown, true);
    shape.lineTo(half, 0);
  } else {
    shape.moveTo(-half, 0);
    shape.lineTo(-half, apex);
    shape.absarc(-half - offset, centerY, radius, crown, -drop, true);
    shape.lineTo(0, 0);
  }
  shape.closePath();
  return shape;
}
