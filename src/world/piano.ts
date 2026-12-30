import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, ExtrudeGeometry, Group,
  HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  PointLight, Points, Raycaster, Scene, ShaderMaterial, Shape, SpotLight, Vector2, Vector3, type WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { code, FRONT, proof, skillName, tools } from '../content/skills';
import { BLACK_AFTER, WHITE_MIDI } from '../lib/keyboard';
import { archHole } from './arches';
import { Cat } from './cat';
import { createLantern } from './lantern';
import { palette } from './palette';
import { createSky } from './sky';
import type { Frame, StageScene } from './stage';
import { studioReflections } from './studio';
import { makeCanvas, plasterTexture, toTexture } from './textures';
import { keyAt, pianoOverview, pianoWalk } from './walks';

const { lerp, clamp, degToRad } = MathUtils;
const smooth = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

const KEY = { pitch: 2.36, width: 2.28, length: 14, height: 1.3 };
const COLUMN_HEIGHT = 9.4;
const SPARKS = 160;

/** Where a white key stands. Black keys use halves. */
const keyX = (index: number) => (index - (code.length - 1) / 2) * KEY.pitch;
interface Key {
  midi: number;
  /** Index into `skills`. */
  skill: number;
  pivot: Group;
  material: MeshStandardMaterial;
  depth: number;
  releaseAt: number;
  glow: number;
}

interface Column {
  mesh: Mesh<BoxGeometry, ShaderMaterial>;
  wash: Mesh<PlaneGeometry, ShaderMaterial>;
  height: number;
  light: number;
}

function labelTexture(text: string, ink: string) {
  const [canvas, ctx] = makeCanvas(1024, 256);
  let size = 170;
  const font = () => `${size}px "Dela Gothic One", sans-serif`;
  ctx.font = font();
  while (ctx.measureText(text).width > 980 && size > 60) {
    size -= 4;
    ctx.font = font();
  }
  ctx.fillStyle = ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 14, 134);
  return toTexture(canvas);
}

/**
 * Two octaves. White keys are what the code is written in, black keys are the tools around it.
 * Scrolling walks along the keyboard; every key can also be played directly.
 */
export default class Piano implements StageScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.5, 1400);
  bloom = 0.26;
  progress = 0;
  hovered = -1;

  private readonly keys: Key[] = [];
  private readonly columns: Column[] = [];
  private readonly labels: MeshBasicMaterial[] = [];
  private readonly sky = createSky();
  private readonly cat = new Cat();
  private readonly look = new Vector2();
  private readonly spot = new SpotLight('#cfe9ee', 74, 90, 0.5, 1, 1.4);
  private readonly keyLight = new PointLight('#ffffff', 0, 18, 1.5);
  private readonly lanterns = [createLantern(16), createLantern(16)];
  private readonly sparks: { points: Points<BufferGeometry, ShaderMaterial>; next: number };
  private readonly raycaster = new Raycaster();
  private readonly hits: Mesh[] = [];
  private readonly colours = { front: new Color('#62c9d8'), server: new Color('#ffa726'), tool: new Color(palette.moon) };
  private time = 0;
  private portrait = false;
  private aspect = 1;
  private roll = 0;
  private cameraX = keyX(0);
  private readonly labelSpot = new Vector3();
  private readonly cheeks: Mesh[] = [];
  private prepared = false;

  constructor(_quality: 'high' | 'low') {
    this.buildKeyboard();
    this.buildRoom();
    this.sparks = this.buildSparks();
  }

  prepare(renderer: WebGLRenderer): void {
    if (this.prepared) return;
    this.prepared = true;
    this.scene.environment = studioReflections(renderer);
    this.scene.environmentIntensity = 0.34;
  }

  private buildKeyboard(): void {
    const white = new RoundedBoxGeometry(KEY.width, KEY.height, KEY.length, 4, 0.12);
    white.translate(0, -KEY.height / 2, KEY.length / 2);
    const black = new RoundedBoxGeometry(1.26, 1.5, 8.6, 4, 0.16);
    black.translate(0, 0.28, 4.3);

    const addKey = (geometry: BufferGeometry, x: number, midi: number, skill: number, material: MeshStandardMaterial) => {
      const pivot = new Group();
      pivot.position.set(x, 0, -KEY.length);
      const mesh = new Mesh(geometry, material);
      mesh.userData.key = this.keys.length;
      pivot.add(mesh);
      this.scene.add(pivot);
      this.hits.push(mesh);
      this.keys.push({ midi, skill, pivot, material, depth: 0, releaseAt: 0, glow: 0 });
      return pivot;
    };

    WHITE_MIDI.forEach((midi, index) => {
      const material = new MeshStandardMaterial({ color: '#dfe6e2', roughness: 0.3, emissive: this.colourOf(index), emissiveIntensity: 0 });
      const pivot = addKey(white, keyX(index), midi, index, material);
      const label = new MeshBasicMaterial({ map: labelTexture(skillName(code[index]), '#0a2422'), transparent: true, depthWrite: false });
      const plate = new Mesh(new PlaneGeometry(5.2, 1.3), label);
      plate.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      plate.position.set(0.08, 0.012, KEY.length - 2.95);
      pivot.add(plate);
      this.labels.push(label);
      this.addColumn(index);
    });
    const ivory = '#dfeef0';
    BLACK_AFTER.forEach((after, index) => {
      const material = new MeshStandardMaterial({ color: '#070b0b', roughness: 0.18, emissive: this.colours.tool, emissiveIntensity: 0 });
      const pivot = addKey(black, keyX(after + 0.5), WHITE_MIDI[after] + 1, code.length + index, material);
      const label = new MeshBasicMaterial({ map: labelTexture(tools[index].name, ivory), transparent: true, opacity: 0.86, depthWrite: false });
      const plate = new Mesh(new PlaneGeometry(4.2, 1.05), label);
      plate.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      plate.position.set(0.05, 1.045, 6.1);
      pivot.add(plate);
    });

    const span = KEY.pitch * code.length;
    const lacquer = new MeshStandardMaterial({ color: '#040808', roughness: 0.12, metalness: 0.1 });
    const board = (w: number, h: number, d: number, x: number, y: number, z: number, material = lacquer) => {
      const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.18), material);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      return mesh;
    };
    board(span + 9, 6.4, 1.6, 0, 1.4, -KEY.length - 1.3);
    board(span + 9, 1.6, 2.2, 0, -1.7, 1.5);
    board(span + 60, 40, 1, 0, -22.4, 0.9);
    for (const side of [-1, 1]) this.cheeks.push(board(4.3, 3.6, KEY.length + 3.4, side * (span / 2 + 2.25), -0.4, -KEY.length / 2 + 0.6));
    board(span + 0.2, 0.3, 0.7, 0, 0.02, -KEY.length + 0.02, new MeshStandardMaterial({ color: '#a8412c', roughness: 1 }));
    board(span + 9, 0.12, 0.3, 0, 4.66, -KEY.length - 0.85, new MeshStandardMaterial({ color: '#d9a04a', roughness: 0.3, metalness: 0.9 }));
  }

  private colourOf(skill: number): Color {
    if (skill >= code.length) return this.colours.tool;
    return skill < FRONT ? this.colours.front : this.colours.server;
  }

  /** A column of light behind the key. Its height is how much work stands behind the skill. */
  private addColumn(index: number): void {
    const uniforms = { uColour: { value: this.colourOf(index) }, uLight: { value: 0 }, uHeight: { value: 1 }, uTime: { value: 0 }, uSeed: { value: index * 1.7 } };
    const box = new BoxGeometry(KEY.width * 0.84, 1, 0.9);
    box.translate(0, 0.5, 0);
    const mesh = new Mesh(
      box,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms,
        vertexShader: /* glsl */ `
          varying vec3 vLocal;
          void main() {
            vLocal = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColour;
          uniform float uLight, uHeight, uTime, uSeed;
          varying vec3 vLocal;
          void main() {
            // Antialiased edges can land slightly outside the mesh, and pow() of a negative number is undefined.
            float y = clamp(vLocal.y, 0.0, 1.0);
            float x = abs(vLocal.x) / ${((KEY.width * 0.84) / 2).toFixed(3)};
            float body = mix(0.46, 0.09, pow(y, 0.7));
            float cap = smoothstep(0.24 / uHeight, 0.0, 1.0 - y);
            float rim = smoothstep(0.88, 1.0, x) * 0.30;
            float drift = 0.88 + 0.12 * sin(y * uHeight * 1.8 - uTime * 2.4 + uSeed);
            vec3 colour = uColour * (body * drift + rim * (1.0 - y * 0.6)) + mix(uColour, vec3(1.0), 0.5) * cap * 1.1;
            gl_FragColor = vec4(colour * uLight, 1.0);
          }
        `,
      }),
    );
    mesh.position.set(keyX(index), 0.18, -KEY.length + 0.9);
    mesh.frustumCulled = false;

    // The same light, spilled over the key and the lacquer.
    const wash = new Mesh(
      new PlaneGeometry(KEY.pitch * 2.6, 10),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColour;
          uniform float uLight;
          varying vec2 vUv;
          void main() {
            float side = (vUv.x - 0.5) * 4.6;
            float across = exp(-side * side);
            float along = pow(clamp(vUv.y, 0.0, 1.0), 2.2);
            gl_FragColor = vec4(uColour * across * along * uLight * 0.30, 1.0);
          }
        `,
      }),
    );
    wash.rotation.x = -Math.PI / 2;
    wash.position.set(keyX(index), 0.03, -KEY.length + 5);
    this.scene.add(mesh, wash);
    this.columns.push({ mesh, wash, height: 0.02, light: 0 });
  }

  private buildRoom(): void {
    const wall = new Shape();
    wall.moveTo(-90, -30);
    wall.lineTo(-90, 46);
    wall.lineTo(90, 46);
    wall.lineTo(90, -30);
    wall.closePath();
    for (let i = -3; i <= 3; i++) wall.holes.push(archHole({ width: 9.4, jamb: 9.5, bulge: 0.14, point: 0.1 }, i * 17, -6));
    const plaster = plasterTexture('#2c5450', 9);
    plaster.repeat.set(0.06, 0.06);
    const mesh = new Mesh(new ExtrudeGeometry(wall, { depth: 3, bevelEnabled: false, curveSegments: 32 }), new MeshStandardMaterial({ map: plaster, roughness: 1 }));
    mesh.position.z = -34;
    this.scene.add(mesh, this.sky.mesh);
    this.sky.uniforms.uDiscPosition.value.set(-6, -78, -510);
    this.sky.uniforms.uDiscSize.value = 0.088;
    this.sky.uniforms.uHorizon.value = -0.33;
    this.sky.uniforms.uReveal.value = 0.72;

    this.cat.group.position.set(keyX(code.length - 1) + 2.2, 4.62, -KEY.length - 1.2);
    this.cat.group.rotation.y = -0.2;
    this.cat.group.scale.setScalar(1.25);
    this.scene.add(this.cat.group);

    const moon = new DirectionalLight('#bfe6ec', 0.95);
    moon.position.set(-14, 22, -18);
    const fill = new DirectionalLight('#9fd3d6', 0.16);
    fill.position.set(6, 12, 20);
    this.scene.add(moon, fill, new HemisphereLight('#2f7672', '#0b1413', 0.32), this.spot, this.spot.target, this.keyLight);

    this.lanterns.forEach((lantern, i) => {
      const side = i ? 1 : -1;
      lantern.group.position.set(side * 21.5, 10.5, -11);
      lantern.group.scale.setScalar(2);
      const light = new PointLight('#ff9d45', 34, 42, 1.6);
      light.position.set(side * 20.5, 8, -8);
      lantern.setPower(1);
      this.scene.add(lantern.group, light);
    });
  }

  private buildSparks() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setAttribute('aVelocity', new BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setAttribute('aColour', new BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setAttribute('aBorn', new BufferAttribute(new Float32Array(SPARKS).fill(-100), 1));
    const points = new Points(
      geometry,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute vec3 aVelocity, aColour;
          attribute float aBorn;
          uniform float uTime, uScale;
          varying vec3 vColour;
          varying float vLife;
          void main() {
            float age = uTime - aBorn;
            vLife = 1.0 - clamp(age / 1.9, 0.0, 1.0);
            vColour = aColour;
            vec3 p = position + aVelocity * age + vec3(sin(age * 3.0 + aVelocity.x * 9.0) * 0.25, -0.55 * age * age, 0.0);
            vec4 view = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * view;
            gl_PointSize = vLife <= 0.0 ? 0.0 : uScale * (0.10 + 0.16 * vLife) / -view.z;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColour;
          varying float vLife;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(vColour * smoothstep(0.5, 0.0, d) * vLife * 2.2, 1.0);
          }
        `,
      }),
    );
    points.frustumCulled = false;
    this.scene.add(points);
    return { points, next: 0 };
  }

  private burst(x: number, z: number, colour: Color): void {
    const { attributes } = this.sparks.points.geometry;
    for (let i = 0; i < 16; i++) {
      const n = this.sparks.next;
      this.sparks.next = (n + 1) % SPARKS;
      attributes.position.setXYZ(n, x + (Math.random() - 0.5) * 1.6, 0.4, z + (Math.random() - 0.5));
      attributes.aVelocity.setXYZ(n, (Math.random() - 0.5) * 1.7, 2.6 + Math.random() * 4.2, (Math.random() - 0.5) * 1.3);
      attributes.aColour.setXYZ(n, colour.r, colour.g, colour.b);
      attributes.aBorn.setX(n, this.time);
    }
    for (const name of ['position', 'aVelocity', 'aColour', 'aBorn']) attributes[name].needsUpdate = true;
  }

  /** Presses the key for a note. Notes outside the two octaves are ignored. */
  press(midi: number, seconds = 0.28): void {
    const key = this.keys.find((k) => k.midi === midi);
    if (!key) return;
    key.releaseAt = this.time + seconds;
    key.glow = 1;
    const colour = this.colourOf(key.skill);
    this.burst(key.pivot.position.x, -KEY.length + 0.4, colour);
  }

  touchesCat(pointer: Vector2): boolean {
    this.raycaster.setFromCamera(pointer, this.camera);
    return this.cat.isHitBy(this.raycaster);
  }

  petCat(): void {
    this.cat.purr();
  }

  /** The note and skill under a pointer, if any. */
  pick(pointer: Vector2): { midi: number; skill: number } | null {
    this.raycaster.setFromCamera(pointer, this.camera);
    const [hit] = this.raycaster.intersectObjects(this.hits, false);
    if (!hit) return null;
    const { midi, skill } = this.keys[hit.object.userData.key as number];
    return { midi, skill };
  }

  /** Screen position (-1 to 1) where the page puts the label of a skill. */
  anchor(skill: number): { x: number; y: number } {
    if (skill >= code.length) this.labelSpot.set(keyX(BLACK_AFTER[skill - code.length] + 0.5), 1.1, -KEY.length + 6);
    else if (this.portrait) this.labelSpot.set(keyX(skill), 0, -0.25);
    else this.labelSpot.set(keyX(skill), this.columns[skill].height + 0.35, -KEY.length + 0.15);
    const { x, y } = this.labelSpot.project(this.camera);
    return { x, y };
  }

  /** 0 while walking the keys, 1 when the whole keyboard is in view. */
  get overview(): number {
    return pianoOverview(this.progress);
  }

  resize(width: number, height: number): void {
    this.aspect = width / height;
    this.portrait = this.aspect < 0.85;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.portrait ? 40 : 30;
    this.camera.updateProjectionMatrix();
    this.sparks.points.material.uniforms.uScale.value = height * 1.6;
  }

  update({ time, delta, pointer }: Frame): void {
    this.time = time;
    const current = keyAt(this.progress, code.length);
    const overview = this.overview;
    const settle = 1 - Math.exp(-delta * 5);

    this.columns.forEach((column, i) => {
      const reached = i <= current;
      const goal = reached ? Math.max(0.06, proof(code[i])) * COLUMN_HEIGHT : 0.02;
      column.height += (goal - column.height) * settle;
      const focus = i === current ? 1 : 0.42;
      const light = reached ? lerp(focus, i === this.hovered ? 1.25 : 0.78, overview) : 0;
      column.light += (light - column.light) * settle;
      column.mesh.scale.y = Math.max(0.02, column.height);
      const { uniforms } = column.mesh.material;
      uniforms.uHeight.value = Math.max(0.5, column.height);
      uniforms.uLight.value = column.light;
      uniforms.uTime.value = time;
    });

    for (const key of this.keys) {
      const held = time < key.releaseAt || (key.skill === current && overview < 0.3);
      key.depth += ((held ? 1 : 0) - key.depth) * (1 - Math.exp(-delta * (held ? 26 : 11)));
      key.glow *= Math.exp(-delta * 2.6);
      key.pivot.rotation.x = key.depth * 0.042;
      const hover = key.skill === this.hovered ? 0.06 : 0;
      key.material.emissiveIntensity = key.glow * (key.skill < code.length ? 0.32 : 0.55) + hover + (held ? 0.05 : 0);
    }
    this.labels.forEach((label) => (label.opacity = 0.92 * (1 - overview)));

    this.sparks.points.material.uniforms.uTime.value = time;
    this.sky.uniforms.uTime.value = time;
    this.lanterns.forEach(({ group }, i) => (group.rotation.z = Math.sin(time * 0.6 + i * 2) * 0.02));
    this.look.lerp(pointer.active ? new Vector2(pointer.x, pointer.y) : new Vector2(Math.sin(time * 0.5) * 0.7, 0), settle);
    this.cat.group.visible = this.roll < 0.2;
    this.cat.eyes.uPupil.value = 0.35;
    this.cat.update(time, this.look, 1);
    Cat.rim.value.setRGB(0.09, 0.2, 0.21);
    this.moveCamera(settle, overview, pointer);

    const x = this.cameraX;
    this.spot.position.set(x - 6, 26, 10);
    this.spot.target.position.set(x, 0, -5);
    this.spot.angle = lerp(0.42, 0.78, overview);
    this.keyLight.position.set(keyX(Math.max(0, current)), 2.6, -KEY.length + 2.4);
    this.keyLight.color.copy(this.colourOf(Math.max(0, current)));
    this.keyLight.intensity = (current < 0 ? 0 : 5) * (1 - overview);
  }

  private moveCamera(settle: number, overview: number, pointer: Frame['pointer']): void {
    const { camera, portrait, aspect, progress } = this;
    const last = code.length - 1;
    const step = clamp((progress - pianoWalk.from) / (pianoWalk.to - pianoWalk.from), 0, 1) * code.length - 0.5;
    const offset = portrait ? 0.4 : 1.7 * Math.min(1, aspect / 1.6);
    const goal = keyX(clamp(step, 0, last)) + offset;
    this.cameraX += (goal - this.cameraX) * settle;

    const enter = 1 - smooth(progress, 0, pianoWalk.from);
    const walkY = portrait ? 18 : 10.8;
    const walkZ = portrait ? 23 : 17;
    const position = new Vector3(this.cameraX + pointer.x * 0.9, walkY + enter * 7 + pointer.y * 0.5, walkZ + enter * 9);
    const target = new Vector3(this.cameraX, portrait ? -2.2 : 1.7, -8.2);

    if (overview > 0) {
      const span = KEY.pitch * code.length + (portrait ? 3 : 5);
      const tall = Math.tan(degToRad(camera.fov / 2)) * 2;
      const distance = portrait ? span / (tall * 0.645) : Math.max(span / (tall * aspect * 0.94), 41);
      const wide = portrait
        ? new Vector3(0, distance * 0.6, -KEY.length + distance * 0.8)
        : new Vector3(pointer.x * 1.6, distance * 0.42, -KEY.length + distance * 1.02 + pointer.y);
      const wideTarget = portrait ? new Vector3(0, 4.2, -KEY.length + 6.4) : new Vector3(0, aspect > 1.9 ? 7.6 : 6, -KEY.length + 3);
      position.lerp(wide, overview);
      target.lerp(wideTarget, overview);
    }
    camera.position.copy(position);
    // On phones the picture rolls a quarter turn, so the columns become a readable bar chart.
    this.roll = portrait ? overview * (Math.PI / 2) : 0;
    // They sink, so they do not cover the names of the first and last key.
    for (const cheek of this.cheeks) cheek.position.y = -0.4 - this.roll * 1.1;
    camera.up.set(Math.sin(this.roll) * -1, Math.cos(this.roll), 0);
    camera.lookAt(target);
  }

  dispose(): void {
    this.scene.environment?.dispose();
  }
}
