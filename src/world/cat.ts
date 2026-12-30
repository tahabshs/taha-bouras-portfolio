import {
  CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3,
  type Raycaster,
} from 'three';
import { noiseGLSL } from './glsl';
import { palette } from './palette';

const TAIL_BEADS = 84;

function fur(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: '#060c0c', roughness: 0.72 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = Cat.rim;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace(
        '#include <opaque_fragment>',
        `float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.5);
         outgoingLight += uRim * rim;
         #include <opaque_fragment>`,
      );
  };
  return material;
}

/** A sitting black cat. Its eyes follow whoever is visiting. */
export class Cat {
  /** Shared rim-light colour, dimmed together with the rest of the scene. */
  static readonly rim = { value: new Color(0.16, 0.34, 0.36) };

  readonly group = new Group();
  readonly head = new Group();
  readonly eyes = {
    uTime: { value: 0 },
    uOpen: { value: 1 },
    uPupil: { value: 0.3 },
    uLook: { value: new Vector2() },
    uGlow: { value: 1.5 },
  };

  readonly tail: InstancedMesh;
  private readonly bead = new Object3D();
  private readonly tailRest: Vector3[];
  private readonly ears: Mesh[] = [];
  private readonly hit = new Mesh(new SphereGeometry(1.75, 12, 8), new MeshBasicMaterial({ visible: false }));
  private purring = 0;
  private nextBlink = 2.4;
  private blinkStart = -1;

  constructor() {
    const material = fur();
    const add = (parent: Group, mesh: Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const ball = new SphereGeometry(1, 28, 20);
    const blob = (parent: Group, sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
      const mesh = add(parent, new Mesh(ball, material), x, y, z);
      mesh.scale.set(sx, sy, sz);
      return mesh;
    };

    const profile = [[0, 0], [0.7, 0.02], [0.86, 0.32], [0.82, 0.8], [0.64, 1.3], [0.47, 1.72], [0.38, 2.02], [0, 2.14]];
    const torso = add(this.group, new Mesh(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 36), material), 0, 0, -0.1);
    torso.scale.z = 0.92;
    blob(this.group, 0.4, 0.62, 0.36, 0, 1.28, 0.24);
    const leg = new CapsuleGeometry(0.135, 1.02, 6, 14);
    for (const side of [-1, 1]) {
      blob(this.group, 0.36, 0.44, 0.5, side * 0.54, 0.4, 0.1);
      add(this.group, new Mesh(leg, material), side * 0.19, 0.64, 0.5).rotation.z = side * -0.035;
      blob(this.group, 0.175, 0.1, 0.25, side * 0.2, 0.09, 0.62);
      blob(this.group, 0.2, 0.1, 0.27, side * 0.58, 0.09, 0.46);
    }

    this.head.position.set(0, 2.36, 0.26);
    this.group.add(this.head);
    blob(this.head, 0.6, 0.5, 0.52, 0, 0, 0);
    blob(this.head, 0.2, 0.13, 0.15, 0, -0.2, 0.44);
    const ear = new ConeGeometry(0.235, 0.52, 28);
    for (const side of [-1, 1]) {
      blob(this.head, 0.25, 0.2, 0.22, side * 0.27, -0.14, 0.26);
      const mesh = add(this.head, new Mesh(ear, material), side * 0.35, 0.5, -0.02);
      mesh.scale.z = 0.5;
      mesh.rotation.z = side * -0.3;
      this.ears.push(mesh);
      add(this.head, new Mesh(new PlaneGeometry(0.39, 0.37), this.eyeMaterial(side)), side * 0.232, 0.035, 0.515);
    }

    const curve = new CatmullRomCurve3(
      [[0.42, 0.16, -0.62], [1.02, 0.15, -0.3], [1.24, 0.1, 0.42], [1.16, -0.42, 0.98], [1.02, -1.15, 1.06], [1.14, -1.85, 1.08], [1.44, -2.2, 1.1], [1.62, -1.98, 1.1]]
        .map(([x, y, z]) => new Vector3(x, y, z)),
    );
    this.tailRest = curve.getSpacedPoints(TAIL_BEADS - 1);
    this.tail = new InstancedMesh(new SphereGeometry(1, 14, 10), material, TAIL_BEADS);
    this.tail.frustumCulled = false;
    this.hit.position.y = 1.5;
    this.group.add(this.tail, this.hit);
  }

  private eyeMaterial(side: number): ShaderMaterial {
    return new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { ...this.eyes, uSide: { value: side }, uIris: { value: new Color(palette.saffron) } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime, uOpen, uPupil, uGlow, uSide;
        uniform vec2 uLook;
        uniform vec3 uIris;
        varying vec2 vUv;
        ${noiseGLSL}
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float a = 0.20 * uSide;
          vec2 e = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
          float x2 = clamp(e.x * e.x / 0.88, 0.0, 1.0);
          float top = 0.84 * pow(1.0 - x2, 0.52) * uOpen;
          float bottom = -0.74 * pow(1.0 - x2, 0.66) * uOpen;
          float aa = fwidth(e.y) * 1.2;
          float mask = smoothstep(0.0, aa, top - e.y) * smoothstep(0.0, aa, e.y - bottom) * step(0.02, uOpen);

          vec2 q = p - uLook * vec2(0.26, 0.20);
          float r = length(q * vec2(1.0, 0.92));
          float fibres = fbm(vec2(atan(q.y, q.x) * 6.0, r * 2.5));
          vec3 colour = mix(vec3(1.0, 0.80, 0.34), uIris, smoothstep(0.10, 0.45, r));
          colour = mix(colour, vec3(0.70, 0.19, 0.02), smoothstep(0.45, 1.0, r));
          colour *= 0.74 + 0.52 * fibres;
          colour *= 1.0 - 0.55 * smoothstep(0.42, 0.0, top - e.y);

          float wide = mix(0.085, 0.45, uPupil);
          float tall = mix(0.62, 0.50, uPupil);
          float edge = length(q / vec2(wide, tall)) - 1.0;
          colour = mix(vec3(0.0), colour, smoothstep(-0.02, fwidth(edge) * 1.5 + 0.03, edge));

          float glint = smoothstep(0.125, 0.10, length(p - vec2(-0.20, 0.27)));
          float glint2 = smoothstep(0.07, 0.05, length(p - vec2(0.20, -0.22)));
          colour = mix(colour * uGlow, vec3(0.80, 0.78, 0.70), max(glint, glint2 * 0.4));
          gl_FragColor = vec4(colour, mask);
        }
      `,
    });
  }

  isHitBy(raycaster: Raycaster): boolean {
    return raycaster.intersectObject(this.hit, false).length > 0;
  }

  /** A happy cat narrows its eyes and leans in. */
  purr(): void {
    this.purring = 1;
  }

  /** Closes the eyes for a moment. */
  blink(time: number): void {
    this.blinkStart = time;
  }

  update(time: number, look: Vector2, open: number): void {
    if (time > this.nextBlink) {
      this.blink(time);
      this.nextBlink = time + 2.6 + ((time * 7.13) % 3.4);
    }
    const t = (time - this.blinkStart) / 0.2;
    const lids = t >= 0 && t <= 1 ? Math.abs(t * 2 - 1) : 1;
    this.purring = Math.max(0, this.purring - 0.007);
    const happy = Math.min(1, this.purring * 2.2);
    this.eyes.uOpen.value = open * lids * (1 - happy * 0.72);
    this.eyes.uTime.value = time;
    this.eyes.uLook.value.copy(look);

    this.head.rotation.set(-look.y * 0.16, look.x * 0.3, Math.sin(time * 0.37) * 0.035 - look.x * 0.05 + happy * Math.sin(time * 9) * 0.05);
    const twitch = Math.max(0, Math.sin(time * 0.9) - 0.985) * 14;
    this.ears[0].rotation.z = 0.3 + twitch;
    this.ears[1].rotation.z = -0.3 - Math.max(0, Math.sin(time * 0.71 + 2) - 0.985) * 14;

    for (let i = 0; i < TAIL_BEADS; i++) {
      const k = i / (TAIL_BEADS - 1);
      const loose = Math.max(0, k - 0.34) / 0.66;
      const rest = this.tailRest[i];
      this.bead.position.set(
        rest.x + Math.sin(time * 1.15 - k * 2.4) * 0.46 * loose ** 1.4,
        rest.y + Math.cos(time * 0.9 - k * 2) * 0.09 * loose,
        rest.z,
      );
      this.bead.scale.setScalar(0.155 - 0.055 * k);
      this.bead.updateMatrix();
      this.tail.setMatrixAt(i, this.bead.matrix);
    }
    this.tail.instanceMatrix.needsUpdate = true;
  }
}
