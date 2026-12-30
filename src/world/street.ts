import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, InstancedMesh,
  LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PointLight, Raycaster, Scene, Shape, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Texture, type WebGLRenderer,
} from 'three';
import { projects } from '../content/projects';
import type { ArchSpec } from '../lib/arch';
import { doorColour } from '../lib/door-colours';
import { t } from '../lib/i18n';
import { projectImage } from '../lib/images';
import { archHole, archLeaf, traceArchReversed } from './arches';
import { Cat } from './cat';
import { palmFrond } from './city';
import { createLantern } from './lantern';
import { merlonGeometry } from './letters';
import { palette } from './palette';
import { createSky } from './sky';
import type { Frame, StageScene } from './stage';
import { colourInks, frame, heightInks, makeCanvas, pavingTexture, plasterTexture, sebka, star, toTexture, voussoirs, weather, zellige, type Inks } from './textures';
import { stopAt } from './walks';

const { clamp } = MathUtils;
const smooth = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

const DOOR: ArchSpec = { width: 6.4, jamb: 5.4, bulge: 0.1, point: 0.08 };
const SURROUND = { width: 10.4, height: 13.2 };
const SPACING = 19;
const WALL_TOP = 18;

const doorX = (index: number) => (index + 1) * SPACING;

interface Door {
  left: Group;
  right: Group;
  hit: Mesh;
  open: number;
  /** Work in progress: the door stays ajar and a cat looks out. */
  ajar: boolean;
  eyes?: Cat;
}

function paintSurround(inks: Inks, colour: boolean): Texture {
  const scale = 96;
  const [canvas, ctx] = makeCanvas(SURROUND.width * scale, SURROUND.height * scale);
  ctx.setTransform(scale, 0, 0, -scale, (SURROUND.width / 2) * scale, SURROUND.height * scale);
  ctx.fillStyle = colour ? '#e08e66' : inks.base;
  ctx.fillRect(-6, 0, 12, 14);
  sebka(ctx, -3.95, 6.6, 7.9, 4.5, 1.13, inks);
  frame(ctx, -3.95, 6.6, 7.9, 4.5, inks);
  zellige(ctx, -4.95, 11.55, 9.9, 1.24, 0.62, inks);
  frame(ctx, -4.95, 11.55, 9.9, 1.24, inks);
  for (const x of [-4.95, 4.2]) {
    zellige(ctx, x, 2.3, 0.75, 9, 0.75, inks);
    frame(ctx, x, 2.3, 0.75, 9, inks);
  }
  voussoirs(ctx, DOOR, 0, 0, 0.78, inks);
  weather(ctx, canvas.width, canvas.height, colour ? 0.24 : 0.16, 21);
  return toTexture(canvas, { color: colour });
}

/** Cedar planks, brass studs and an inlaid star, drawn across both leaves. */
function paintLeaves(colour: string, height: boolean): Texture {
  const scale = 100;
  const [canvas, ctx] = makeCanvas(7.4 * scale, 11.4 * scale);
  ctx.setTransform(scale, 0, 0, -scale, 3.7 * scale, 11.4 * scale);
  const base = new Color(colour);
  const tone = (k: number) => `#${base.clone().multiplyScalar(k).getHexString()}`;
  ctx.fillStyle = height ? '#777' : colour;
  ctx.fillRect(-3.7, 0, 7.4, 11.4);
  for (let i = -6; i <= 6; i++) {
    ctx.fillStyle = height ? '#222' : tone(0.42);
    ctx.fillRect(i * 0.62 - 0.025, 0, 0.05, 11.4);
    ctx.fillStyle = height ? '#8a8a8a' : tone(i % 2 ? 1.12 : 0.88);
    ctx.fillRect(i * 0.62 + 0.03, 0, 0.55, 11.4);
  }
  for (const y of [0.35, 3.3, 6.35]) {
    ctx.fillStyle = height ? '#b5b5b5' : tone(0.62);
    ctx.fillRect(-3.7, y, 7.4, 0.62);
  }
  for (const y of [1.92, 4.9]) {
    for (const x of [-1.62, 1.62]) {
      star(ctx, x, y, 1.02);
      ctx.fillStyle = height ? '#c4c4c4' : tone(0.52);
      ctx.fill();
      star(ctx, x, y, 0.84);
      ctx.fillStyle = height ? '#909090' : '#e9c27a';
      ctx.fill();
      star(ctx, x, y, 0.56);
      ctx.fillStyle = height ? '#b9b9b9' : tone(0.7);
      ctx.fill();
    }
  }
  for (const y of [0.66, 3.61, 6.66]) {
    for (let x = -3.3; x <= 3.31; x += 0.44) {
      ctx.beginPath();
      ctx.arc(x, y, 0.105, 0, Math.PI * 2);
      ctx.fillStyle = height ? '#fff' : '#f0bf62';
      ctx.fill();
    }
  }
  weather(ctx, canvas.width, canvas.height, 0.26, 31);
  return toTexture(canvas, { color: !height });
}

function setFlatUVs(geometry: BufferGeometry, width: number, height: number, shift = 0): void {
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) + shift) / width + 0.5, position.getY(i) / height);
}

/** Letters painted straight onto the plaster. */
function muralTexture(text: string): Texture {
  const [canvas, ctx] = makeCanvas(1400, 400);
  ctx.font = '250px "Dela Gothic One", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5b2015';
  ctx.fillText(text, 700, 210, 1360);
  // Flaked paint: scratch some of it away again.
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    const n = Math.sin(i * 127.1) * 43758.5453;
    const f = n - Math.floor(n);
    const m = Math.sin(i * 311.7) * 24634.6345;
    const g = m - Math.floor(m);
    ctx.globalAlpha = 0.25 + f * 0.5;
    ctx.beginPath();
    ctx.ellipse(f * 1400, g * 400, 1 + g * 7, 0.6 + f * 2, f * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas);
}

/** Early morning in the medina: one wall, one door per project. */
export default class Street implements StageScene {
  readonly scene = new Scene();
  private readonly mural = new Mesh(
    new PlaneGeometry(16.5, 4.7),
    new MeshStandardMaterial({ map: muralTexture(t({ en: 'Projects', fr: 'Projets' })), transparent: true, roughness: 1, opacity: 0.9 }),
  );
  readonly camera = new PerspectiveCamera(34, 1, 0.5, 1400);
  bloom = 0.12;
  progress = 0;
  hovered = -1;
  /** 0 in the street, 1 on the doorstep of door `entering`. */
  inside = 0;
  entering = 0;

  private readonly doors: Door[] = [];
  private readonly pictures: Array<Promise<void>> = [];
  /** Two lamps for all rooms: the visitor never sees more than two open doors at once. */
  private readonly lamps = [new PointLight('#ffd9a0', 0, 16, 1.4), new PointLight('#ffd9a0', 0, 16, 1.4)];
  private readonly sun = new DirectionalLight('#ffe0b0', 3.5);
  private readonly shade = new Group();
  private readonly sky = createSky();
  private readonly cat = new Cat();
  private readonly raycaster = new Raycaster();
  private readonly look = new Vector2();
  private readonly aim = new Vector3();
  private readonly step = new Vector3();
  private portrait = false;
  private aspect = 1;

  constructor(quality: 'high' | 'low') {
    this.buildWall();
    this.buildDoors();
    this.buildLight(quality === 'high' ? 2048 : 1024);
    this.cat.group.position.set(doorX(0) - 8.6, 0.02, 4.4);
    this.cat.group.rotation.y = 0.35;
    this.cat.group.scale.setScalar(0.92);
    this.scene.add(this.cat.group);
    this.castShadows(this.cat.group);
  }

  /** Resolves when every door has its picture. Pictures that come later would make the walk stutter. */
  async hung(): Promise<void> {
    await Promise.all(this.pictures);
  }

  prepare(renderer: WebGLRenderer): void {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
  }

  private castShadows(root: Object3D): void {
    root.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
  }

  private buildWall(): void {
    const left = -60;
    const right = doorX(projects.length) + 60;
    const wall = new Shape();
    wall.moveTo(left, 0);
    wall.lineTo(left, WALL_TOP);
    wall.lineTo(right, WALL_TOP);
    wall.lineTo(right, 0);
    for (let i = projects.length - 1; i >= 0; i--) {
      wall.lineTo(doorX(i) + DOOR.width / 2, 0);
      traceArchReversed(wall, DOOR, doorX(i), 0);
    }
    wall.closePath();
    const windows = [...projects.keys(), projects.length].map((i) => doorX(i) - SPACING / 2);
    windows.slice(1).forEach((x) => wall.holes.push(archHole({ width: 1.7, jamb: 1.5, bulge: 0.12 }, x, 8.6)));

    const plaster = plasterTexture('#df8560', 8, 0.17);
    plaster.repeat.set(0.055, 0.055);
    const clay = new MeshStandardMaterial({ map: plaster, roughness: 0.95 });
    const mesh = new Mesh(new ExtrudeGeometry(wall, { depth: 2.4, bevelEnabled: false, curveSegments: 36 }), clay);
    mesh.position.z = -2.4;
    mesh.castShadow = mesh.receiveShadow = true;
    this.scene.add(mesh);

    const dark = new Mesh(new PlaneGeometry(right - left, WALL_TOP), new MeshBasicMaterial({ color: '#0a1211' }));
    dark.position.set((left + right) / 2, WALL_TOP / 2 - 0.4, -9);
    this.scene.add(dark);

    // A painted band protects the foot of the wall.
    const band = new MeshStandardMaterial({ color: '#a6472f', roughness: 0.95 });
    const edges = [left, ...projects.flatMap((_, i) => [doorX(i) - SURROUND.width / 2, doorX(i) + SURROUND.width / 2]), right];
    for (let i = 0; i < edges.length; i += 2) {
      const strip = new Mesh(new BoxGeometry(edges[i + 1] - edges[i], 2.1, 0.12), band);
      strip.position.set((edges[i] + edges[i + 1]) / 2, 1.05, 0.05);
      strip.receiveShadow = true;
      this.scene.add(strip);
    }

    const grille = new MeshStandardMaterial({ color: '#14302c', roughness: 0.6, metalness: 0.4 });
    const bar = new BoxGeometry(0.07, 3.4, 0.07);
    windows.slice(1).forEach((x) => {
      for (let i = -3; i <= 3; i++) {
        const upright = new Mesh(bar, grille);
        upright.position.set(x + i * 0.27, 10.1, -0.35);
        const rail = new Mesh(bar, grille);
        rail.rotation.z = Math.PI / 2;
        rail.scale.y = 0.6;
        rail.position.set(x, 8.9 + (i + 3) * 0.45, -0.35);
        this.scene.add(upright, rail);
      }
      const sill = new Mesh(new BoxGeometry(2.5, 0.22, 0.6), band);
      sill.position.set(x, 8.5, 0.2);
      sill.castShadow = true;
      this.scene.add(sill);
    });

    const crest = new InstancedMesh(merlonGeometry(), clay, Math.floor((right - left) / 2.3));
    const dummy = new Object3D();
    for (let i = 0; i < crest.count; i++) {
      dummy.position.set(left + i * 2.3, WALL_TOP, -1.2);
      dummy.updateMatrix();
      crest.setMatrixAt(i, dummy.matrix);
    }
    crest.castShadow = true;
    this.scene.add(crest);

    const paving = pavingTexture();
    paving.repeat.set((right - left) / 14, 5);
    const floor = new Mesh(new PlaneGeometry(right - left, 60), new MeshStandardMaterial({ map: paving, color: '#f0cdb2', roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((left + right) / 2, 0, 28);
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.mural.position.set(-1.2, 7.6, 0.03);
    this.mural.receiveShadow = true;
    this.scene.add(this.mural);
  }

  private buildDoors(): void {
    const outline = new Shape();
    outline.moveTo(-SURROUND.width / 2, 0);
    outline.lineTo(-SURROUND.width / 2, SURROUND.height);
    outline.lineTo(SURROUND.width / 2, SURROUND.height);
    outline.lineTo(SURROUND.width / 2, 0);
    outline.lineTo(DOOR.width / 2, 0);
    traceArchReversed(outline, DOOR);
    outline.closePath();
    const surround = new ExtrudeGeometry(outline, { depth: 0.38, bevelEnabled: true, bevelSize: 0.05, bevelOffset: -0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 36 });
    setFlatUVs(surround, SURROUND.width, SURROUND.height);
    const facade = new MeshStandardMaterial({ map: paintSurround(colourInks, true), bumpMap: paintSurround(heightInks, false), bumpScale: 3, roughness: 0.8 });

    const half = DOOR.width / 2;
    const leafShape = (side: 'left' | 'right') => {
      const geometry = new ExtrudeGeometry(archLeaf(DOOR, side), { depth: 0.24, bevelEnabled: false, curveSegments: 24 });
      setFlatUVs(geometry, 7.4, 11.4, side === 'left' ? -half : half);
      return geometry;
    };
    const leaves = { left: leafShape('left'), right: leafShape('right') };
    const brass = new MeshStandardMaterial({ color: '#f0b852', roughness: 0.28, metalness: 0.9 });
    const ring = new TorusGeometry(0.34, 0.07, 10, 26);
    const tile = new MeshStandardMaterial({ color: '#12705a', roughness: 0.28 });
    const tube = new CylinderGeometry(0.36, 0.4, 2.7, 12, 1, false, -Math.PI / 2, Math.PI);
    const pot = new MeshStandardMaterial({ color: '#8d3b26', roughness: 0.9 });
    const potShape = new LatheGeometry([[0, 0], [0.62, 0], [0.86, 1.1], [0.98, 1.2], [0.98, 1.42], [0.8, 1.42], [0.76, 1.2], [0, 1.2]].map(([x, y]) => new Vector2(x, y)), 28);
    const leafy = new MeshStandardMaterial({ color: '#1f6a4c', roughness: 0.7, side: DoubleSide });
    const frond = palmFrond();
    frond.computeVertexNormals();
    const loader = new TextureLoader();
    const woods = new Map<string, MeshStandardMaterial>();
    const woodOf = (colour: string) => {
      const wood =
        woods.get(colour) ??
        new MeshStandardMaterial({ map: paintLeaves(colour, false), bumpMap: paintLeaves(colour, true), bumpScale: 2.4, roughness: 0.62 });
      woods.set(colour, wood);
      return wood;
    };

    projects.forEach((project, i) => {
      const x = doorX(i);
      const group = new Group();
      group.position.x = x;
      group.add(new Mesh(surround, facade));

      const wood = woodOf(doorColour(i));
      const hinge = (side: 'left' | 'right') => {
        const pivot = new Group();
        pivot.position.set(side === 'left' ? -half : half, 0, -0.95);
        pivot.add(new Mesh(leaves[side], wood));
        const knocker = new Mesh(ring, brass);
        knocker.position.set(side === 'left' ? half - 0.62 : -half + 0.62, 4.45, 0.34);
        pivot.add(knocker);
        group.add(pivot);
        return pivot;
      };
      const door = { left: hinge('left'), right: hinge('right') };

      // Glazed roof tiles above the door throw the shadow.
      for (let n = 0; n < 15; n++) {
        const roofTile = new Mesh(tube, tile);
        roofTile.position.set((n - 7) * 0.76, 14.25, 1.0);
        roofTile.rotation.x = Math.PI / 2 - 0.55;
        group.add(roofTile);
      }
      const eave = new Mesh(new BoxGeometry(11.6, 0.34, 0.7), pot);
      eave.position.set(0, 13.6, 0.5);
      const step = new Mesh(new BoxGeometry(8.4, 0.34, 2), new MeshStandardMaterial({ color: '#d8b39a', roughness: 0.9 }));
      step.position.set(0, 0.17, 0.9);
      group.add(eave, step);

      for (const side of [-1, 1]) {
        const lantern = createLantern(0.7);
        lantern.group.scale.setScalar(1.15);
        lantern.group.position.set(side * 6.4, 9.2, 1.1);
        lantern.setPower(0.55);
        const arm = new Mesh(new BoxGeometry(0.1, 0.1, 1.2), brass);
        arm.position.set(side * 6.4, 10.05, 0.6);
        group.add(lantern.group, arm);
      }
      const plant = new Group();
      plant.add(new Mesh(potShape, pot));
      for (let n = 0; n < 13; n++) {
        const leaf = new Mesh(frond, leafy);
        leaf.position.y = 1.3;
        leaf.scale.setScalar(0.42 + (n % 4) * 0.06);
        leaf.rotation.set(0, n * 2.4, 0.5 + (n % 3) * 0.24, 'YXZ');
        plant.add(leaf);
      }
      plant.position.set(i % 2 ? -6.9 : 6.9, 0, 1.9);
      group.add(plant);
      this.castShadows(group);

      const url = projectImage(project.pictures.door);
      let eyes: Cat | undefined;
      if (!url) {
        eyes = new Cat();
        eyes.group.position.set(-0.3, 0.3, -4.2);
        eyes.group.scale.setScalar(1.15);
        group.add(eyes.group);
      } else {
        const material = new MeshBasicMaterial({ color: palette.powder });
        const hang = (texture: Texture) => {
          texture.colorSpace = SRGBColorSpace;
          texture.anisotropy = 8;
          material.color.set('#ffffff');
          material.map = texture;
          material.needsUpdate = true;
        };
        // A picture that does not arrive leaves a plain wall behind its door.
        this.pictures.push(loader.loadAsync(url).then(hang, () => undefined));
        const picture = new Mesh(new PlaneGeometry(9.6, 12), material);
        picture.position.set(0, 5.6, -5.4);
        group.add(picture);
      }

      const hit = new Mesh(new PlaneGeometry(DOOR.width, 10.8), new MeshBasicMaterial({ visible: false }));
      hit.position.set(0, 5.4, 0.4);
      hit.userData.door = i;
      group.add(hit);
      this.scene.add(group);
      this.doors.push({ ...door, hit, open: 0, ajar: !url, eyes });
    });
    this.scene.add(...this.lamps);
  }

  private buildLight(shadowSize: number): void {
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.radius = 2.4;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -16, near: 1, far: 120 });
    this.scene.add(sun, sun.target, new HemisphereLight('#ffd9c4', '#c46a4c', 1.5));

    // Palms we never see, only their moving shadows on the wall.
    const frond = palmFrond();
    const material = new MeshStandardMaterial({ side: DoubleSide });
    for (const [x, y, z, s] of [[-13, 26, 18, 1.9], [15, 29, 21, 2.2]]) {
      const crown = new Group();
      for (let i = 0; i < 14; i++) {
        const leaf = new Mesh(frond, material);
        leaf.rotation.set(0, (i / 14) * Math.PI * 2, (i % 3) * 0.24 - 0.1, 'YXZ');
        leaf.scale.setScalar(s);
        leaf.castShadow = true;
        crown.add(leaf);
      }
      crown.position.set(x, y, z);
      this.shade.add(crown);
    }
    this.scene.add(this.shade, this.sky.mesh);
    this.sky.uniforms.uDay.value = 1;
    this.sky.uniforms.uDiscPosition.value.set(0, -400, 500);
  }

  touchesCat(pointer: Vector2): boolean {
    this.raycaster.setFromCamera(pointer, this.camera);
    return this.cat.isHitBy(this.raycaster);
  }

  petCat(): void {
    this.cat.purr();
  }

  pick(pointer: Vector2): number {
    this.raycaster.setFromCamera(pointer, this.camera);
    const [hit] = this.raycaster.intersectObjects(this.doors.map((d) => d.hit), false);
    return hit ? (hit.object.userData.door as number) : -1;
  }

  resize(width: number, height: number): void {
    this.aspect = width / height;
    this.portrait = this.aspect < 0.85;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.portrait ? 44 : 34;
    // The painted title is smaller on narrow screens, so all of it fits.
    this.mural.scale.setScalar(this.portrait ? Math.min(1, this.aspect * 1.36) : 1);
    this.mural.position.x = this.portrait ? 0 : -1.2;
    this.camera.updateProjectionMatrix();
  }

  update({ time, delta, pointer }: Frame): void {
    const { position, nearest } = stopAt(this.progress, projects.length);
    const { camera, portrait } = this;

    const x = position * SPACING;
    const beside = portrait ? 0 : -4.6 * clamp(this.aspect / 1.78, 0.6, 1.15);
    const depth = portrait ? 30 : 25.5;
    const centre = x + beside * smooth(position, 0, 1);
    const arrive = 1 - Math.abs(position - nearest) * 2;
    camera.position.set(centre + pointer.x * 1.3, (portrait ? 5.6 : 6.1) + pointer.y * 0.6, depth - arrive * 1.6);
    const doorstep = smooth(this.inside, 0, 1);
    this.aim.set(centre + pointer.x * 0.3, portrait ? 4.4 : 6.5, 0);
    if (doorstep > 0) {
      const goal = doorX(this.entering);
      camera.position.lerp(this.step.set(goal, 5.2, 2.6), doorstep);
      this.aim.lerp(this.step.set(goal, 5.2, -5.4), doorstep);
    }
    camera.lookAt(this.aim);

    this.sun.position.set(centre - 17, 27, 25);
    this.sun.target.position.set(centre, 3, 0);
    this.shade.position.x = centre - 4;
    this.shade.children.forEach((crown, i) => {
      crown.rotation.z = Math.sin(time * 0.7 + i * 2) * 0.05;
      crown.rotation.y = Math.sin(time * 0.31 + i) * 0.05;
    });

    const follow = 1 - Math.exp(-delta * 6);
    const wantX = pointer.active ? pointer.x : Math.sin(time * 0.5) * 0.6;
    const wantY = pointer.active ? pointer.y : 0.1;
    this.look.x += (wantX - this.look.x) * follow;
    this.look.y += (wantY - this.look.y) * follow;
    this.cat.eyes.uPupil.value = 0.05;
    this.cat.eyes.uGlow.value = 1;
    this.cat.update(time, this.look, 1);

    this.doors.forEach((door, i) => {
      const closeness = 1 - smooth(Math.abs(position - (i + 1)), 0.12, 0.62);
      const hover = this.hovered === i ? 1 : 0;
      const entered = i === this.entering ? this.inside : 0;
      const goal = door.ajar ? closeness * 0.66 + hover * 0.16 + entered * 0.8 : closeness * 1.62;
      door.open += (goal - door.open) * (1 - Math.exp(-delta * 3.2));
      const creak = door.ajar ? Math.sin(time * 1.3) * 0.012 * closeness : 0;
      door.left.rotation.y = door.open + creak;
      door.right.rotation.y = -door.open * (door.ajar ? 0.35 + entered * 0.65 : 1);
      if (door.eyes) {
        door.eyes.group.visible = door.open > 0.03;
        door.eyes.eyes.uGlow.value = 1.5;
        door.eyes.eyes.uPupil.value = 0.75;
        door.eyes.update(time + i * 1.7, this.look, smooth(door.open, 0.3, 0.55));
      }
    });
    // Neighbouring doors never share a lamp, so no light jumps while it is on.
    const before = Math.floor(position - 1);
    for (const i of [before, before + 1]) {
      const lamp = this.lamps[Math.abs(i % 2)];
      const door = this.doors[i];
      lamp.intensity = !door || door.ajar ? 0 : 60 * Math.min(1, door.open);
      if (door) lamp.position.set(doorX(i), 5, -3.6);
    }
    Cat.rim.value.setRGB(0.12, 0.05, 0.02);
    this.sky.uniforms.uTime.value = time;
  }

  dispose(): void {
    this.sun.shadow.map?.dispose();
  }
}
