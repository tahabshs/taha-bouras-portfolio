import {
  AdditiveBlending, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Raycaster, RingGeometry,
  Scene, ShaderMaterial, Shape, ShapeGeometry, SpotLight, TubeGeometry, Vector2, Vector3, type WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { strings } from '../content/strings';
import { archPath } from '../lib/arch';
import { Cat } from './cat';
import { palette } from './palette';
import { seeded } from './random';
import type { Frame, StageScene } from './stage';
import { studioReflections } from './studio';
import { makeCanvas, plasterTexture, star, toTexture, weather } from './textures';
import { guitarOverview, guitarWalk, stringAt } from './walks';

const { clamp, lerp } = MathUtils;
const smooth = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** The guitar lies along x, seen from +z. The middle of the sound hole is the origin. */
const BRIDGE = 13;
const SCALE = 62;
const NUT = BRIDGE - SCALE;
const GAP = 1.25;
const STRING_Z = 1.15;
const HOLE = 5;
const TOP_Z = 0.35;
const stringY = (index: number) => ((strings.length - 1) / 2 - index) * GAP;
const fretX = (fret: number) => BRIDGE - SCALE / 2 ** (fret / 12);
/** From warm low notes to cool high ones. */
const COLOURS = [palette.clay, palette.ember, palette.saffron, '#8fd0a8', '#62c9d8', palette.moonBright];

/** A place on the screen, from -1 to 1. */
interface Point {
  x: number;
  y: number;
}

interface StringLine {
  colour: Color;
  amount: number;
  uniforms: { uAmount: { value: number }; uTime: { value: number }; uSpeed: { value: number } };
  metal: MeshStandardMaterial;
  blur: ShaderMaterial;
}

/** Half of the body's outline, from the neck to the tail. */
const HALF = [[-12.4, 0], [-12.6, 4], [-11.6, 8.6], [-7.4, 12.4], [-1.6, 12.9], [3.6, 11.2], [7.4, 11], [11.6, 13.4], [17.4, 16.4], [23.6, 14.8], [27.4, 8.6], [28.4, 0]];

function bodyOutline(): Vector2[] {
  const lower = HALF.slice(1, -1).reverse().map(([x, y]) => [x, -y]);
  const curve = new CatmullRomCurve3([...HALF, ...lower].map(([x, y]) => new Vector3(x, y, 0)), true);
  return curve.getSpacedPoints(180).slice(0, -1).map(({ x, y }) => new Vector2(x, y));
}

/** Long, slightly wandering grain with a sunburst towards the edge. */
function spruceTexture() {
  const [canvas, ctx] = makeCanvas(1600, 1300);
  const random = seeded(17);
  ctx.fillStyle = '#c77b3c';
  ctx.fillRect(0, 0, 1600, 1300);
  for (let y = 0; y < 1300; y += 3 + random() * 7) {
    ctx.strokeStyle = random() > 0.5 ? `rgba(92,38,12,${0.1 + random() * 0.24})` : `rgba(255,214,150,${0.05 + random() * 0.14})`;
    ctx.lineWidth = 0.8 + random() * 2.2;
    const wander = random() * 7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(500, y + wander, 1000, y - wander, 1600, y + wander * 0.4);
    ctx.stroke();
  }
  const burst = ctx.createRadialGradient(760, 650, 240, 760, 650, 860);
  burst.addColorStop(0, 'rgba(60,16,6,0)');
  burst.addColorStop(0.55, 'rgba(86,24,10,.3)');
  burst.addColorStop(1, 'rgba(26,6,4,.94)');
  ctx.fillStyle = burst;
  ctx.fillRect(0, 0, 1600, 1300);
  weather(ctx, 1600, 1300, 0.12, 9);
  const texture = toTexture(canvas);
  // The body is 42 units long; its own coordinates are used as texture coordinates.
  texture.repeat.set(1 / 42, 1 / 34);
  texture.offset.set(13 / 42, 0.5);
  return texture;
}

function rosewoodTexture() {
  const [canvas, ctx] = makeCanvas(1024, 256);
  const random = seeded(4);
  ctx.fillStyle = '#2a1310';
  ctx.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = random() > 0.6 ? `rgba(120,62,40,${random() * 0.22})` : `rgba(6,2,2,${random() * 0.4})`;
    ctx.fillRect(random() * 1024, random() * 256, 60 + random() * 320, 1 + random() * 2.4);
  }
  const texture = toTexture(canvas, { repeat: true });
  texture.repeat.set(0.05, 0.12);
  return texture;
}

/** The ring around the sound hole, laid like zellige. */
function rosetteTexture() {
  const size = 2048;
  const [canvas, ctx] = makeCanvas(size, size);
  const unit = size / 16.4;
  ctx.translate(size / 2, size / 2);
  const ring = (inner: number, outer: number, colour: string) => {
    ctx.beginPath();
    ctx.arc(0, 0, outer * unit, 0, Math.PI * 2);
    ctx.arc(0, 0, inner * unit, 0, Math.PI * 2, true);
    ctx.fillStyle = colour;
    ctx.fill();
  };
  ring(5.05, 8.1, '#1b0d0a');
  ring(5.2, 5.34, '#f0dcb4');
  ring(5.42, 7.62, palette.zellige);
  ring(7.7, 7.84, '#f0dcb4');
  ring(7.9, 7.98, palette.clay);
  const count = 28;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate((i / count) * Math.PI * 2);
    ctx.translate(6.52 * unit, 0);
    ctx.rotate(Math.PI / 8);
    star(ctx, 0, 0, 0.8 * unit);
    ctx.fillStyle = '#f3ead4';
    ctx.fill();
    ctx.lineWidth = 0.05 * unit;
    ctx.strokeStyle = palette.zelligeDark;
    ctx.stroke();
    star(ctx, 0, 0, 0.46 * unit);
    ctx.fillStyle = i % 2 ? palette.saffron : palette.clayDark;
    ctx.fill();
    star(ctx, 0, 0, 0.18 * unit);
    ctx.fillStyle = '#f3ead4';
    ctx.fill();
    ctx.restore();
    for (const [radius, shift] of [[5.74, 0.5], [7.3, 0.5]]) {
      const angle = ((i + shift) / count) * Math.PI * 2;
      star(ctx, Math.cos(angle) * radius * unit, Math.sin(angle) * radius * unit, 0.21 * unit);
      ctx.fillStyle = palette.saffron;
      ctx.fill();
    }
  }
  return toTexture(canvas);
}

/** Moonlight that fell through three arched windows onto the wall. */
function windowLightTexture() {
  const [canvas, ctx] = makeCanvas(1024, 512);
  ctx.filter = 'blur(9px)';
  ctx.fillStyle = '#fff';
  for (const x of [190, 512, 834]) ctx.fill(new Path2D(archPath({ width: 190, jamb: 210, bulge: 0.12 }, x, 470)));
  return toTexture(canvas);
}

/** After hours: one guitar, six strings, and a cat that moved into the sound hole. */
export default class Guitar implements StageScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.5, 400);
  bloom = 0.24;
  progress = 0;
  hovered = -1;

  private readonly lines: StringLine[] = [];
  private readonly cat = new Cat();
  private readonly catSeat = new Group();
  private readonly look = new Vector2();
  private readonly glow = new PointLight('#ffffff', 0, 16, 1.5);
  private readonly insideGlow = new PointLight('#ff9d45', 60, 22, 1.4);
  private readonly raycaster = new Raycaster();
  private readonly spotOnScreen = new Vector2();
  private readonly stringPlane = new Plane(new Vector3(0, 0, 1), -STRING_Z);
  private readonly spot = new Vector3();
  private readonly aim = new Vector3();
  private portrait = false;
  private aspect = 1;
  private focusY = stringY(0);
  private current = -1;
  private prepared = false;

  constructor(_quality: 'high' | 'low') {
    this.buildBody();
    this.buildNeck();
    this.buildStrings();
    this.buildRoom();
  }

  prepare(renderer: WebGLRenderer): void {
    if (this.prepared) return;
    this.prepared = true;
    this.scene.environment = studioReflections(renderer);
    this.scene.environmentIntensity = 0.5;
  }

  private add(geometry: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial, x = 0, y = 0, z = 0): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    return mesh;
  }

  private buildBody(): void {
    const outline = bodyOutline();
    const top = new Shape(outline);
    const hole = new Path();
    hole.absarc(0, 0, HOLE, 0, Math.PI * 2, true);
    top.holes.push(hole);
    const spruce = new MeshStandardMaterial({ map: spruceTexture(), roughness: 0.34 });
    const edge = new MeshStandardMaterial({ color: '#4a1f12', roughness: 0.5 });
    const plate = new Mesh(new ExtrudeGeometry(top, { depth: TOP_Z, bevelEnabled: false, curveSegments: 64 }), [spruce, edge]);
    this.scene.add(plate);

    const unseen = new MeshBasicMaterial({ visible: false });
    const sides = new Mesh(new ExtrudeGeometry(new Shape(outline), { depth: 8, bevelEnabled: false }), [unseen, edge]);
    sides.position.z = -8;
    this.scene.add(sides);
    this.add(new ShapeGeometry(new Shape(outline)), new MeshStandardMaterial({ color: '#5a2c16', roughness: 0.9 }), 0, 0, -7.9);

    const rim = new CatmullRomCurve3(outline.map(({ x, y }) => new Vector3(x, y, TOP_Z)), true);
    const ivory = new MeshStandardMaterial({ color: '#f0dcb4', roughness: 0.4 });
    this.add(new TubeGeometry(rim, 260, 0.17, 6, true), ivory);

    const rosette = this.add(new RingGeometry(HOLE + 0.02, 8.1, 96), new MeshStandardMaterial({ map: rosetteTexture(), roughness: 0.42 }), 0, 0, TOP_Z + 0.02);
    const { position, uv } = rosette.geometry.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 16.4 + 0.5, position.getY(i) / 16.4 + 0.5);

    const rosewood = new MeshStandardMaterial({ map: rosewoodTexture(), roughness: 0.45 });
    this.add(new RoundedBoxGeometry(3, 15, 0.8, 3, 0.3), rosewood, BRIDGE + 0.6, 0, TOP_Z + 0.36);
    this.add(new RoundedBoxGeometry(0.36, 8.6, 0.6, 2, 0.12), ivory, BRIDGE, 0, TOP_Z + 0.72);
    const pin = new CylinderGeometry(0.24, 0.24, 0.5, 16);
    pin.rotateX(Math.PI / 2);
    strings.forEach((_, i) => this.add(pin, ivory, BRIDGE + 1.3, stringY(i), TOP_Z + 0.85));
  }

  private buildNeck(): void {
    const rosewood = new MeshStandardMaterial({ map: rosewoodTexture(), roughness: 0.5 });
    const length = -7 - NUT;
    this.add(new RoundedBoxGeometry(length, 9, 0.9, 2, 0.16), rosewood, NUT + length / 2, 0, TOP_Z + 0.2);
    this.add(new RoundedBoxGeometry(length - 8, 7.6, 3, 3, 1.2), new MeshStandardMaterial({ color: '#6b3219', roughness: 0.5 }), NUT + length / 2 - 4, 0, -1.4);
    const brass = new MeshStandardMaterial({ color: '#c99a4c', roughness: 0.42, metalness: 0.8 });
    const fret = new CylinderGeometry(0.11, 0.11, 8.9, 8);
    for (let n = 1; n <= 18; n++) this.add(fret, brass, fretX(n), 0, TOP_Z + 0.66);

    // Mother-of-pearl stars mark the frets, as dots do on other guitars.
    const pearl = new MeshStandardMaterial({ color: '#9db1b2', roughness: 0.35, metalness: 0.1 });
    const point = new Shape();
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const radius = i % 2 ? 0.54 : 0.72;
      point[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    const inlay = new ExtrudeGeometry(point, { depth: 0.02, bevelEnabled: false });
    for (const n of [3, 5, 7, 9, 12, 15]) {
      for (const y of n === 12 ? [-2.5, 2.5] : [0]) this.add(inlay, pearl, (fretX(n) + fretX(n - 1)) / 2, y, TOP_Z + 0.645);
    }

    this.add(new RoundedBoxGeometry(0.5, 9, 1.1, 2, 0.14), new MeshStandardMaterial({ color: '#f0dcb4', roughness: 0.4 }), NUT, 0, TOP_Z + 0.4);
    this.add(new RoundedBoxGeometry(15, 11, 1, 3, 0.4), rosewood, NUT - 7.6, 0, -0.1);
    const peg = new CylinderGeometry(0.42, 0.42, 3, 14);
    const post = new CylinderGeometry(0.32, 0.32, 1.5, 14);
    post.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? 1 : -1;
      const x = NUT - 3.4 - (i % 3) * 4;
      this.add(peg, brass, x, side * 6.6, 0);
      this.add(post, brass, x, side * 3.6, 0.7);
    }
  }

  private buildStrings(): void {
    const length = SCALE;
    const middle = BRIDGE - length / 2;
    const shade = new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.34, depthWrite: false });
    strings.forEach((_, i) => {
      const radius = lerp(0.105, 0.045, i / 5);
      const colour = new Color(COLOURS[i]);
      const uniforms = { uAmount: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: 74 + i * 9 } };
      const metal = new MeshStandardMaterial({ color: i < 3 ? '#e2ab6a' : '#eef3f4', roughness: 0.26, metalness: 0.85, emissive: colour, emissiveIntensity: 0 });
      metal.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uAmount, uTime, uSpeed;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float along = position.y / ${SCALE.toFixed(1)} + 0.5;
             float wave = sin(along * 3.14159) * sin(uTime * uSpeed) + 0.28 * sin(along * 6.28318) * sin(uTime * uSpeed * 1.93);
             transformed.x += wave * uAmount;`,
          );
      };
      const tube = new CylinderGeometry(radius, radius, length, 8, 96, true);
      const mesh = this.add(tube, metal, middle, stringY(i), STRING_Z);
      // A cylinder stands along y. Lying down, its own x becomes the way the string swings.
      mesh.rotation.z = Math.PI / 2;
      mesh.frustumCulled = false;

      const blur = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { ...uniforms, uColour: { value: colour } },
        vertexShader: /* glsl */ `
          varying vec2 vPlace;
          void main() {
            vPlace = vec2(uv.x, position.y);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColour;
          uniform float uAmount;
          varying vec2 vPlace;
          void main() {
            float reach = uAmount * (sin(clamp(vPlace.x, 0.0, 1.0) * 3.14159) + 0.08) + 0.02;
            float d = abs(vPlace.y) / reach;
            float body = (1.0 - smoothstep(0.86, 1.0, d)) * (0.22 + 0.78 * smoothstep(0.35, 0.95, d));
            float haze = exp(-abs(vPlace.y) * 3.2) * 0.34;
            float power = clamp(uAmount * 4.0, 0.0, 1.0);
            gl_FragColor = vec4(uColour * (body * 0.75 + haze) * power, 1.0);
          }
        `,
      });
      const sheet = new Mesh(new PlaneGeometry(length, 2.6), blur);
      sheet.position.set(middle, stringY(i), STRING_Z + 0.02);
      sheet.frustumCulled = false;
      this.scene.add(sheet);
      this.add(new PlaneGeometry(BRIDGE - HOLE, radius * 2.4), shade, (BRIDGE + HOLE) / 2, stringY(i) - 0.34, TOP_Z + 0.03);
      this.lines.push({ colour, amount: 0, uniforms, metal, blur });
    });
  }

  private buildRoom(): void {
    const plaster = plasterTexture('#1c4a45', 12);
    plaster.repeat.set(6, 4);
    this.add(new PlaneGeometry(260, 170), new MeshStandardMaterial({ map: plaster, roughness: 1 }), 0, 0, -15);
    const light = this.add(
      new PlaneGeometry(92, 46),
      new MeshBasicMaterial({ map: windowLightTexture(), color: '#9fd3da', transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false }),
      -4, 12, -14.9,
    );
    light.rotation.z = -0.2;

    this.cat.group.scale.setScalar(3.3);
    this.cat.group.position.set(0, -7.95, -4.4);
    // Its tail would hang out through the wood.
    this.cat.tail.visible = false;
    this.catSeat.add(this.cat.group);
    this.scene.add(this.catSeat);

    const lamp = new SpotLight('#ffc48a', 2600, 120, 0.72, 0.9, 1.75);
    lamp.position.set(-22, 26, 34);
    lamp.target.position.set(2, 0, 0);
    const moon = new DirectionalLight('#bfe6ec', 1.1);
    moon.position.set(26, 10, 14);
    this.insideGlow.position.set(3.4, 3.4, -4.6);
    this.scene.add(lamp, lamp.target, moon, new HemisphereLight('#2f7672', '#1a0d08', 0.6), this.glow, this.insideGlow);
  }

  /** Sets a string moving. `power` goes from 0 to 1. */
  pluck(index: number, power = 1): void {
    const line = this.lines[index];
    if (line) line.amount = Math.max(line.amount, 0.16 + 0.3 * clamp(power, 0, 1));
  }

  private heightAt({ x, y }: Point): number {
    this.raycaster.setFromCamera(this.spotOnScreen.set(x, y), this.camera);
    return this.raycaster.ray.intersectPlane(this.stringPlane, this.spot)?.y ?? Infinity;
  }

  /** The strings a pointer crossed on its way between two points, in the order it met them. */
  crossed(from: Point, to: Point): number[] {
    const [start, end] = [this.heightAt(from), this.heightAt(to)];
    if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
    const met = strings.map((_, i) => i).filter((i) => (stringY(i) - start) * (stringY(i) - end) < 0);
    return end > start ? met.reverse() : met;
  }

  /** The string under a pointer, or -1. */
  pick(pointer: Point): number {
    const y = this.heightAt(pointer);
    const index = Math.round((strings.length - 1) / 2 - y / GAP);
    return index >= 0 && index < strings.length && Math.abs(stringY(index) - y) < GAP * 0.42 ? index : -1;
  }

  touchesCat(pointer: Point): boolean {
    this.raycaster.setFromCamera(this.spotOnScreen.set(pointer.x, pointer.y), this.camera);
    // The cat only counts where the hole shows it, and never in the way of a string.
    const { x, y } = this.raycaster.ray.intersectPlane(this.stringPlane, this.spot) ?? this.spot.setScalar(99);
    return Math.hypot(x, y) < HOLE && this.pick(pointer) < 0 && this.cat.isHitBy(this.raycaster);
  }

  petCat(): void {
    this.cat.purr();
  }

  /** Screen position (-1 to 1) for the name of a string. */
  anchor(index: number): { x: number; y: number } {
    const { x, y } = this.spot.set(this.portrait ? 0 : -15.5, stringY(index), STRING_Z).project(this.camera);
    // Upright on a phone, the names take turns on three rows below the title, so they do not touch.
    return { x, y: this.portrait ? 0.6 - (index % 3) * 0.1 : y };
  }

  /** 0 while going from string to string, 1 when all six can be played. */
  get overview(): number {
    return guitarOverview(this.progress);
  }

  resize(width: number, height: number): void {
    this.aspect = width / height;
    this.portrait = this.aspect < 0.85;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.portrait ? 40 : 30;
    this.camera.updateProjectionMatrix();
    // On phones the guitar stands upright, so the cat has to turn with the picture.
    this.catSeat.rotation.z = this.portrait ? Math.PI / 2 : 0;
  }

  update({ time, delta, pointer }: Frame): void {
    const settle = 1 - Math.exp(-delta * 4.5);
    const current = stringAt(this.progress, strings.length);
    if (current !== this.current) {
      if (current >= 0 && this.overview < 0.5) this.pluck(current, 0.8);
      this.current = current;
    }

    this.lines.forEach((line, i) => {
      line.amount *= Math.exp(-delta * 1.5);
      const focus = i === current ? 1 - this.overview : 0;
      // The string you are reading about keeps humming.
      const amount = Math.max(line.amount, focus * (0.07 + 0.025 * Math.sin(time * 2.3)));
      line.uniforms.uAmount.value = amount;
      line.uniforms.uTime.value = time;
      line.metal.emissiveIntensity = clamp(amount * 5, 0, 1.3) + (this.hovered === i ? 0.4 : 0);
    });

    this.look.lerp(pointer.active ? new Vector2(pointer.x, pointer.y) : new Vector2(Math.sin(time * 0.5) * 0.7, 0.1), settle);
    this.cat.eyes.uPupil.value = 0.6;
    this.cat.eyes.uGlow.value = 1.5;
    this.cat.update(time, this.look, 1);
    Cat.rim.value.setRGB(0.3, 0.15, 0.05);

    const focused = clamp(current, 0, strings.length - 1);
    this.focusY += (stringY(focused) - this.focusY) * settle;
    this.glow.position.set(-4, this.focusY, 3.4);
    this.glow.color.lerp(this.lines[focused].colour, settle);
    this.glow.intensity = current < 0 ? 0 : 5 * (1 - this.overview);
    this.moveCamera(pointer);
  }

  private moveCamera(pointer: Frame['pointer']): void {
    const { camera, portrait, aspect, progress, focusY, overview } = this;
    const enter = 1 - smooth(progress, 0, guitarWalk.from);
    const along = clamp((progress - guitarWalk.from) / (guitarWalk.to - guitarWalk.from), 0, 1);

    const position = this.spot;
    const target = this.aim;
    if (portrait) {
      position.set(9 - enter * 6, focusY * 0.7 - 5 - enter * 6, 27 + enter * 62);
      target.set(4.4 - enter * 16, focusY * 0.62, 0);
      const wide = (strings.length * GAP + 1.6) / (Math.tan(MathUtils.degToRad(camera.fov / 2)) * 2 * aspect);
      position.lerp(this.wideShot.set(0.6, 0, wide), overview);
      target.lerp(this.wideAim.set(0.6, 0, 0), overview);
      camera.up.set(-1, 0, 0);
    } else {
      position.set(lerp(-13, -4, along) - enter * 6 + pointer.x * 0.9, focusY * 0.75 - 9.5 - enter * 16 + pointer.y * 0.5, 15.5 + enter * 52);
      target.set(lerp(-7.2, -5.2, along) - enter * 7, focusY * 0.6 - 0.9 + enter * 1.6, 0);
      position.lerp(this.wideShot.set(-4.4 + pointer.x * 0.8, pointer.y * 0.5, 33), overview);
      target.lerp(this.wideAim.set(-4.4, -0.5, 0), overview);
      camera.up.set(0, 1, 0);
    }
    camera.position.copy(position);
    camera.lookAt(target);
  }

  private readonly wideShot = new Vector3();
  private readonly wideAim = new Vector3();

  dispose(): void {
    this.scene.environment?.dispose();
  }
}
