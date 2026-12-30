import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Path, Shape, SphereGeometry, type BufferGeometry } from 'three';
import { measureArch } from '../lib/arch';
import { archHole, traceArch, traceArchReversed } from './arches';
import { palette } from './palette';
import { doorway, facadeTextures, letterSize, lightwell, lightwellY, plasterTexture, type Letter } from './textures';

const { width: W, height: H, depth: D } = letterSize;
export const letterGap = 1.6;
export const wordWidth = W * 4 + letterGap * 3;
/** Centre of each letter in T-A-H-A. */
export const letterX = [0, 1, 2, 3].map((i) => -wordWidth / 2 + W / 2 + i * (W + letterGap));
/** Top of the bar inside the H, where the cat sits. */
export const ledgeY = 8.8;

/** T: a column that opens into half an arch on each side, so its neighbours complete it. */
function shapeT(): Shape {
  const stem = 1.9;
  const archCentre = W / 2 + letterGap / 2;
  const side = { width: (archCentre - stem) * 2, jamb: 4.6, bulge: 0.08, point: 0.05 };
  const { offset, radius, centerY } = measureArch(side);
  const drop = Math.asin((centerY - side.jamb) / radius);
  const cut = Math.acos((archCentre + offset - W / 2) / radius);
  const shape = new Shape();
  shape.moveTo(-stem - 0.45, 0);
  shape.lineTo(-stem - 0.45, 0.8);
  shape.lineTo(-stem, 1.1);
  shape.lineTo(-stem, side.jamb);
  shape.absarc(-archCentre - offset, centerY, radius, -drop, cut, false);
  shape.lineTo(-W / 2, H);
  shape.lineTo(W / 2, H);
  shape.absarc(archCentre + offset, centerY, radius, Math.PI - cut, Math.PI + drop, false);
  shape.lineTo(stem, 1.1);
  shape.lineTo(stem + 0.45, 0.8);
  shape.lineTo(stem + 0.45, 0);
  shape.closePath();
  return shape;
}

/** A: a pointed gate. The doorway makes the legs, the small window makes the counter. */
function shapeA(): Shape {
  const shape = new Shape();
  shape.moveTo(-W / 2, 0);
  traceArch(shape, { width: W, jamb: 5.4, bulge: 0, point: 0.98 });
  shape.lineTo(doorway.width / 2, 0);
  traceArchReversed(shape, doorway);
  shape.closePath();
  shape.holes.push(archHole(lightwell, 0, lightwellY) as Path);
  return shape;
}

/** H: two towers and a bridge. */
function shapeH(): Shape {
  const inner = doorway.width / 2;
  const shape = new Shape();
  shape.moveTo(-W / 2, 0);
  shape.lineTo(-W / 2, H);
  shape.lineTo(-inner, H);
  shape.lineTo(-inner, ledgeY);
  shape.lineTo(inner, ledgeY);
  shape.lineTo(inner, H);
  shape.lineTo(W / 2, H);
  shape.lineTo(W / 2, 0);
  shape.lineTo(inner, 0);
  traceArchReversed(shape, doorway);
  shape.closePath();
  return shape;
}

const shapes: Record<Letter, () => Shape> = { T: shapeT, A: shapeA, H: shapeH };

/** Stretches one facade drawing over the whole front, and tiles plaster on the sides. */
function projectUVs(geometry: BufferGeometry): void {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(normal.getZ(i)) > 0.9) {
      uv.setXY(i, position.getX(i) / W + 0.5, position.getY(i) / H);
    } else {
      uv.setXY(i, position.getZ(i) / 8, (position.getY(i) + position.getX(i) * 0.5) / 8);
    }
  }
}

/** Stepped battlement, as on the walls of Meknes. */
export function merlonGeometry(): ExtrudeGeometry {
  const shape = new Shape();
  const steps: Array<[number, number]> = [[0.75, 0], [0.75, 0.45], [0.5, 0.45], [0.5, 0.85], [0.24, 0.85], [0.24, 1.25]];
  shape.moveTo(-0.75, 0);
  [...steps].reverse().forEach(([x, y]) => shape.lineTo(-x, y));
  steps.reverse().forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
}

export function createWord(detail: number): Group {
  const word = new Group();
  const side = new MeshStandardMaterial({ map: plasterTexture(palette.clay), roughness: 0.92 });
  const trim = new MeshStandardMaterial({ color: palette.clay, roughness: 0.9 });
  const brass = new MeshStandardMaterial({ color: '#f0b24a', roughness: 0.32, metalness: 0.85 });
  const merlon = merlonGeometry();
  const ball = new SphereGeometry(1, 20, 14);

  const fronts = (['T', 'A', 'H'] as const).reduce(
    (all, letter) => {
      const { map, bumpMap } = facadeTextures(letter, detail);
      all[letter] = new MeshStandardMaterial({ map, bumpMap, bumpScale: 3.2, roughness: 0.84 });
      return all;
    },
    {} as Record<Letter, MeshStandardMaterial>,
  );

  (['T', 'A', 'H', 'A'] as const).forEach((letter, index) => {
    const group = new Group();
    group.position.x = letterX[index];
    const geometry = new ExtrudeGeometry(shapes[letter](), {
      depth: D,
      curveSegments: 40,
      bevelEnabled: true,
      bevelSize: 0.1,
      bevelOffset: -0.1,
      bevelThickness: 0.1,
      bevelSegments: 2,
    });
    geometry.translate(0, 0, -D);
    projectUVs(geometry);
    group.add(new Mesh(geometry, [fronts[letter], side]));

    const battlements = letter === 'T' ? [-4.1, -2.05, 0, 2.05, 4.1] : letter === 'H' ? [-3.6, 3.6] : [];
    for (const x of battlements) {
      const mesh = new Mesh(merlon, trim);
      mesh.position.set(x, H, -0.85);
      group.add(mesh);
    }
    if (letter === 'A') {
      // Brass finial: three spheres, largest at the bottom.
      [[0.34, 0.2], [0.24, 0.72], [0.15, 1.08]].forEach(([radius, y]) => {
        const sphere = new Mesh(ball, brass);
        sphere.scale.setScalar(radius);
        sphere.position.set(0, H + y, -D / 2);
        group.add(sphere);
      });
    }
    word.add(group);
  });
  return word;
}
