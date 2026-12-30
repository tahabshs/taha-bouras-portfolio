import {
  BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Mesh,
  MeshBasicMaterial, Object3D, ShaderMaterial, SphereGeometry, BufferGeometry, Float32BufferAttribute,
} from 'three';
import { noiseGLSL } from './glsl';
import { palette } from './palette';
import { seeded } from './random';

interface Block { x: number; z: number; w: number; h: number; d: number; walls: boolean; y?: number }

function layoutBlocks(): { blocks: Block[]; balls: Array<[number, number, number, number]> } {
  const random = seeded(2006);
  const blocks: Block[] = [];
  const balls: Array<[number, number, number, number]> = [];
  const rows = [
    { z: -30, low: 4, high: 9, wide: 9, spread: 150 },
    { z: -52, low: 7, high: 14, wide: 11, spread: 190 },
    { z: -82, low: 11, high: 21, wide: 14, spread: 250 },
    { z: -120, low: 16, high: 29, wide: 19, spread: 330 },
  ];
  for (const row of rows) {
    for (let x = -row.spread; x < row.spread; ) {
      const w = row.wide * (0.6 + random() * 0.9);
      const h = row.low + (row.high - row.low) * random();
      blocks.push({ x: x + w / 2, z: row.z - random() * 10, w: w * 1.03, h, d: 8, walls: random() > 0.55 });
      x += w * (0.82 + random() * 0.18);
    }
  }
  // Minarets: square tower, smaller lantern on top, three balls.
  for (const [x, z, h, w] of [[-30, -46, 31, 5.4], [41, -74, 37, 6.2], [-78, -100, 47, 8], [96, -112, 45, 8]]) {
    blocks.push({ x, z, w, h, d: w, walls: true });
    blocks.push({ x, z, w: w * 0.46, h: h * 0.2, d: w * 0.46, walls: true, y: h });
    [0.17, 0.12, 0.08].forEach((r, i) => balls.push([x, h * 1.2 + w * (0.18 + i * 0.27), z, w * r]));
  }
  return { blocks, balls };
}

/** A frond is a curved rib with thin leaflets hanging from both sides. */
export function palmFrond(): BufferGeometry {
  const points: number[] = [];
  const rib = (t: number) => [t * 5.2, 1.15 * Math.sin(t * 2.2) - t * t * 3.1] as const;
  const leaflets = 17;
  for (let i = 0; i < leaflets; i++) {
    const t = 0.07 + (i / leaflets) * 0.93;
    const [x, y] = rib(t);
    const [nx, ny] = rib(Math.min(1, t + 0.05));
    points.push(...[x, y, 0.035], ...[x, y, -0.035], ...[nx, ny, 0]);
    const length = 1.35 * Math.sin(Math.PI * (0.16 + t * 0.8)) + 0.2;
    for (const side of [-1, 1]) {
      points.push(x, y, 0, nx, ny, 0, x + length * 0.62, y - length * 0.62, side * length * 0.62);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  return geometry;
}

/** The medina behind the name: flat silhouettes, lit windows, minarets, palms. */
export function createCity() {
  const group = new Group();
  const uniforms = {
    uTime: { value: 0 },
    uReveal: { value: 1 },
    uDay: { value: 0 },
    uLamp: { value: new Color(palette.saffron) },
  };

  const { blocks, balls } = layoutBlocks();
  const box = new BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const sizes = new Float32Array(blocks.length * 3);
  const seeds = new Float32Array(blocks.length * 2);
  const random = seeded(77);
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aSize;
      attribute vec2 aSeed;
      varying vec3 vLocal, vSize, vFace;
      varying vec2 vSeed;
      varying float vDepth;
      void main() {
        vLocal = position * aSize;
        vSize = aSize;
        vSeed = aSeed;
        vFace = normal;
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vDepth = clamp((-world.z - 24.0) / 100.0, 0.0, 1.0);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uReveal, uDay;
      uniform vec3 uLamp;
      varying vec3 vLocal, vSize, vFace;
      varying vec2 vSeed;
      varying float vDepth;
      ${noiseGLSL}
      void main() {
        float fromTop = vSize.y - vLocal.y;
        // Battlements are cut out of the top edge.
        if (vSeed.y > 0.5 && vFace.z > 0.5 && fromTop < 0.75 && fract(vLocal.x / 1.5) > 0.56) discard;

        float rise = clamp(vLocal.y / 26.0, 0.0, 1.0);
        vec3 night = mix(vec3(0.0020, 0.0165, 0.0165), vec3(0.0085, 0.066, 0.060), vDepth);
        night = mix(night * 1.9, night, smoothstep(0.0, 0.5, rise));
        vec3 dawn = mix(vec3(0.42, 0.115, 0.070), vec3(0.92, 0.37, 0.20), vDepth);
        dawn = mix(dawn * 1.22, dawn, smoothstep(0.0, 0.5, rise));
        vec3 colour = mix(night, dawn, uDay);

        float edge = vFace.y > 0.5 ? 1.0 : smoothstep(0.35, 0.0, fromTop) * 0.55;
        colour += edge * mix(vec3(0.020, 0.062, 0.064), vec3(0.42, 0.20, 0.09), uDay);
        if (abs(vFace.x) > 0.5) colour *= 0.72;

        if (vFace.z > 0.5) {
          vec2 grid = vec2(vLocal.x + vSize.x * 0.5, vLocal.y) / vec2(1.9, 2.5);
          vec2 id = floor(grid) + vSeed.x * 91.0;
          vec2 f = (fract(grid) - 0.5) * vec2(1.9, 2.5);
          float room = hash21(id);
          float roundTop = length(vec2(f.x, max(f.y - 0.12, 0.0)));
          float pane = smoothstep(0.31, 0.25, roundTop) * step(-0.46, f.y) * step(1.3, fromTop) * step(1.0, vLocal.y);
          float on = step(0.80, room) * step(fract(room * 37.0) * 0.8 + 0.15, uReveal);
          float flicker = 0.85 + 0.15 * sin(uTime * (0.8 + room * 2.0) + room * 60.0);
          colour = mix(colour, colour * 0.62, pane * 0.55);
          colour += pane * on * flicker * uLamp * mix(1.35, 0.55, vDepth) * (1.0 - uDay * 0.92);
        }
        gl_FragColor = vec4(colour * smoothstep(0.0, 0.8, uReveal), 1.0);
      }
    `,
  });

  const mesh = new InstancedMesh(box, material, blocks.length);
  const dummy = new Object3D();
  blocks.forEach((b, i) => {
    dummy.position.set(b.x, b.y ?? -0.5, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    sizes.set([b.w, b.h, b.d], i * 3);
    seeds.set([random(), b.walls ? 1 : 0], i * 2);
  });
  box.setAttribute('aSize', new InstancedBufferAttribute(sizes, 3));
  box.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 2));
  mesh.frustumCulled = false;
  group.add(mesh);

  const silhouette = new MeshBasicMaterial({ color: '#031110', side: DoubleSide });
  const sphere = new SphereGeometry(1, 12, 10);
  for (const [x, y, z, r] of balls) {
    const ball = new Mesh(sphere, silhouette);
    ball.position.set(x, y, z);
    ball.scale.setScalar(r);
    group.add(ball);
  }

  const frond = palmFrond();
  const trunk = new CylinderGeometry(0.16, 0.3, 1, 7);
  trunk.translate(0, 0.5, 0);
  const palms: Array<{ crown: Group; phase: number }> = [];
  for (const [x, z, h, s] of [[-31, -10, 13, 1.15], [-37, -15, 17.5, 1.3], [33, -13, 11.5, 1.1], [39.5, -18, 18.5, 1.35], [-13, -21, 17.2, 1], [55, -20, 14, 1.2], [-56, -22, 15, 1.3]]) {
    const palm = new Group();
    const stem = new Mesh(trunk, silhouette);
    stem.scale.set(s, h, s);
    palm.add(stem);
    const crown = new Group();
    crown.position.y = h;
    for (let i = 0; i < 15; i++) {
      const leaf = new Mesh(frond, silhouette);
      leaf.rotation.set(0, (i / 15) * Math.PI * 2 + (i % 2) * 0.2, (i % 3) * 0.24 - 0.1, 'YXZ');
      leaf.scale.setScalar(s * (0.85 + (i % 4) * 0.08));
      crown.add(leaf);
    }
    palm.add(crown);
    palm.position.set(x, -0.5, z);
    palms.push({ crown, phase: x });
    group.add(palm);
  }

  return {
    group,
    uniforms,
    silhouette,
    update(time: number) {
      uniforms.uTime.value = time;
      for (const { crown, phase } of palms) crown.rotation.z = Math.sin(time * 0.6 + phase) * 0.035;
    },
  };
}
