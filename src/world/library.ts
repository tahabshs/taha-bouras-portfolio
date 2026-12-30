import {
  BoxGeometry, Color, ExtrudeGeometry, Group, HemisphereLight, InstancedMesh, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene, Shape, ShapeGeometry, SpotLight, Vector2, Vector3, type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { books, READ } from '../content/books';
import { measureArch, type ArchSpec } from '../lib/arch';
import { t } from '../lib/i18n';
import { archHole, archShape } from './arches';
import { Cat } from './cat';
import { coverTexture, plainSpineTexture, spineTexture } from './covers';
import { createLantern } from './lantern';
import { palette } from './palette';
import { seeded } from './random';
import { breathe, type Frame, type StageScene } from './stage';
import { makeCanvas, pavingTexture, plasterTexture, sebka, colourInks, toTexture, weather, zellige } from './textures';
import { bookAt, libraryOverview, libraryWalk } from './walks';

const { clamp, lerp } = MathUtils;
const smooth = (value: number, from: number, to: number) => {
  const k = clamp((value - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
};

/** The bookcase stands in a niche. Shelf number 0 is at eye level, 1 is below it. */
const WIDTH = 15;
const DEPTH = 4.4;
const STEP = 6.2;
const BOARD = 0.36;
const FLOOR = -2 * STEP - 1;
const NICHE: ArchSpec = { width: WIDTH, jamb: 2.05 * STEP - FLOOR, bulge: 0.05, point: 0.1 };
const shelfY = (shelf: number) => -shelf * STEP;
/** Spines stand this far behind the edge of the shelf. */
const SPINE_Z = -0.32;
const LAMP = 1750;
/** Seconds a book needs to leave the shelf. */
const TRAVEL = 1.15;

/** A place on the screen, from -1 to 1. */
interface Point {
  x: number;
  y: number;
}

interface Volume {
  group: Group;
  cover: Group;
  hit: Mesh;
  slot: Vector3;
  width: number;
  /** 0 on the shelf, 1 in front of the visitor. */
  out: number;
  peek: number;
}

function cedarTexture(tint: string, seed: number) {
  const [canvas, ctx] = makeCanvas(1024, 256);
  const random = seeded(seed);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = random() > 0.5 ? `rgba(255,196,130,${random() * 0.12})` : `rgba(40,10,2,${random() * 0.24})`;
    ctx.fillRect(random() * 1024 - 120, random() * 256, 120 + random() * 420, 1 + random() * 2.6);
  }
  weather(ctx, 1024, 256, 0.16, seed);
  return toTexture(canvas, { repeat: true });
}

/** Everything around the niche: blue plaster, a band of zellige, a carved panel on each side. */
function wallTexture(width: number, height: number, spec: ArchSpec) {
  const scale = 36;
  const [canvas, ctx] = makeCanvas(width * scale, height * scale);
  ctx.fillStyle = '#2f7597';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  weather(ctx, canvas.width, canvas.height, 0.34, 12);
  // Lime wash gets darker towards the floor.
  const wash = ctx.createLinearGradient(0, 0, 0, canvas.height);
  wash.addColorStop(0, 'rgba(6,32,60,.34)');
  wash.addColorStop(0.45, 'rgba(6,32,60,0)');
  wash.addColorStop(0.82, 'rgba(6,32,60,.16)');
  wash.addColorStop(1, 'rgba(4,20,40,.6)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.setTransform(scale, 0, 0, -scale, (width / 2) * scale, height * scale);
  const { half, offset, radius, centerY } = measureArch(spec);
  const outline = (grow: number) => {
    const path = new Path2D();
    const reach = radius + grow;
    path.moveTo(-half - grow, 0);
    path.lineTo(-half - grow, spec.jamb);
    path.arc(offset, centerY, reach, Math.PI + Math.asin((centerY - spec.jamb) / reach), Math.acos(-offset / reach), true);
    path.arc(-offset, centerY, reach, Math.acos(offset / reach), -Math.asin((centerY - spec.jamb) / reach), true);
    path.lineTo(half + grow, 0);
    return path;
  };
  ctx.save();
  ctx.clip(outline(2.1));
  zellige(ctx, -half - 3, 0, WIDTH + 6, height, 0.7, colourInks);
  ctx.restore();
  ctx.lineWidth = 0.16;
  ctx.strokeStyle = '#e8d3a4';
  ctx.stroke(outline(2.1));
  ctx.lineWidth = 0.4;
  ctx.strokeStyle = '#6d3417';
  ctx.stroke(outline(0.3));

  // Carved plaster, whitewashed with the same blue.
  const carved = { ...colourInks, groove: '#184a66', ridge: '#79b2cc' };
  for (const side of [-1, 1]) {
    const x = side * (half + 7.6) - 2.4;
    sebka(ctx, x, 6, 4.8, 15, 1.6, carved);
    ctx.lineWidth = 0.18;
    ctx.strokeStyle = '#8fc0d6';
    ctx.strokeRect(x, 6, 4.8, 15);
  }
  return toTexture(canvas);
}

function rugTexture() {
  const [canvas, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#8e2f22';
  ctx.fillRect(0, 0, 1024, 512);
  for (const [inset, colour] of [[22, '#f0dcb4'], [34, '#8e2f22'], [58, '#ffbe3d'], [66, '#5b1a12']] as const) {
    ctx.fillStyle = colour;
    ctx.fillRect(inset, inset, 1024 - inset * 2, 512 - inset * 2);
  }
  const diamond = (x: number, y: number, r: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.fill();
  };
  for (let i = 0; i < 5; i++) {
    const x = 160 + i * 176;
    [[150, '#8e2f22'], [116, '#f0dcb4'], [92, '#0e6b57'], [56, '#ffbe3d'], [26, '#5b1a12']].forEach(([r, colour]) => diamond(x, 256, Number(r), String(colour)));
  }
  weather(ctx, 1024, 512, 0.4, 8);
  return toTexture(canvas);
}

/** 3 am: a lantern, a bookcase, and a cat that works as the librarian. */
export default class Library implements StageScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.5, 200);
  bloom = 0.26;
  progress = 0;
  hovered = -1;
  /** The book the visitor took off the shelf, or -1. */
  chosen = -1;

  private readonly volumes: Volume[] = [];
  private readonly paintings: Array<() => void> = [];
  private readonly cat = new Cat();
  private readonly lantern = createLantern(3.4);
  private readonly lamp = new SpotLight('#ffcf9a', LAMP, 110, 0.7, 0.85, 1.7);
  private readonly reading = new SpotLight('#fff0d8', 0, 40, 0.42, 0.9, 1.4);
  private readonly raycaster = new Raycaster();
  private readonly pointerSpot = new Vector2();
  private readonly look = new Vector2();
  private readonly held = new Vector3();
  private readonly position = new Vector3();
  private readonly target = new Vector3();
  private readonly wide = new Vector3();
  private heldScale = 1;
  private aisle = 0;
  private portrait = false;
  private aspect = 1;

  constructor(quality: 'high' | 'low') {
    this.buildNiche();
    this.buildVolumes();
    this.buildPlainBooks();
    this.buildThings();
    this.buildLight(quality === 'high' ? 2048 : 1024);
  }

  /** Paints the covers and spines, one per frame. Has to finish before the scene is shown. */
  async paint(): Promise<void> {
    for (const painting of this.paintings.splice(0)) {
      painting();
      await breathe();
    }
  }

  private add(geometry: BufferGeometry, material: Material | Material[], x = 0, y = 0, z = 0, casts = false): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = casts;
    this.scene.add(mesh);
    return mesh;
  }

  private buildNiche(): void {
    const [width, height] = [104, 46];
    const wall = new Shape();
    wall.moveTo(-width / 2, 0);
    wall.lineTo(width / 2, 0);
    wall.lineTo(width / 2, height);
    wall.lineTo(-width / 2, height);
    wall.closePath();
    wall.holes.push(archHole(NICHE));
    const front = wallTexture(width, height, NICHE);
    front.repeat.set(1 / width, 1 / height);
    front.offset.set(0.5, 0);
    const reveal = new MeshStandardMaterial({ map: plasterTexture('#24617f', 4), roughness: 1 });
    reveal.map!.repeat.set(0.12, 0.12);
    this.add(new ExtrudeGeometry(wall, { depth: DEPTH, bevelEnabled: false, curveSegments: 40 }), [new MeshStandardMaterial({ map: front, roughness: 0.92 }), reveal], 0, FLOOR, -DEPTH);

    const dark = cedarTexture('#4a2412', 6);
    dark.repeat.set(0.09, 0.16);
    this.add(new ShapeGeometry(archShape({ ...NICHE, width: WIDTH + 2, jamb: NICHE.jamb + 1 }), 32), new MeshStandardMaterial({ map: dark, roughness: 0.9 }), 0, FLOOR, -DEPTH + 0.02);

    const cedar = cedarTexture('#9a5a2c', 2);
    const wood = new MeshStandardMaterial({ map: cedar, roughness: 0.62 });
    const board = new BoxGeometry(WIDTH + 0.02, BOARD, DEPTH - 0.1);
    for (let shelf = -2; shelf <= 2; shelf++) this.add(board, wood, 0, shelfY(shelf) - BOARD / 2, -DEPTH / 2, true);
    const post = new BoxGeometry(0.34, NICHE.jamb, DEPTH - 0.1);
    for (const side of [-1, 1]) this.add(post, wood, side * (WIDTH / 2 - 0.17), FLOOR + NICHE.jamb / 2, -DEPTH / 2, true);

    // Small brass plates say which shelf is which.
    [t({ en: 'Read', fr: 'Lus' }), t({ en: 'Next', fr: 'À lire' })].forEach((text, shelf) => {
      const [canvas, ctx] = makeCanvas(384, 96);
      ctx.fillStyle = '#d9b06a';
      ctx.fillRect(0, 0, 384, 96);
      weather(ctx, 384, 96, 0.3, 5);
      ctx.fillStyle = '#2a1206';
      ctx.font = '56px "Dela Gothic One", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 192, 50);
      this.add(new BoxGeometry(1.9, 0.48, 0.06), new MeshStandardMaterial({ map: toTexture(canvas), roughness: 0.4, metalness: 0.35 }), 0, shelfY(shelf) - 0.2, 0.02);
    });

    const paving = pavingTexture();
    paving.repeat.set(5, 3);
    const floor = this.add(new PlaneGeometry(104, 40), new MeshStandardMaterial({ map: paving, color: '#8fb7c4', roughness: 0.7 }), 0, FLOOR, 18);
    floor.rotation.x = -Math.PI / 2;
    const rug = this.add(new PlaneGeometry(19, 9.5), new MeshStandardMaterial({ map: rugTexture(), roughness: 1 }), 0.5, FLOOR + 0.04, 7);
    rug.rotation.x = -Math.PI / 2;
    rug.rotation.z = 0.05;
  }

  private buildVolumes(): void {
    const random = seeded(23);
    const paper = new MeshStandardMaterial({ color: '#f0e2c4', roughness: 1 });
    const unseen = new MeshBasicMaterial({ visible: false });
    const next = [-WIDTH / 2 + 0.75, -WIDTH / 2 + 0.75];
    books.forEach((book, i) => {
      const shelf = book.shelf === 'read' ? 0 : 1;
      const width = 3.35 + random() * 0.3;
      const height = 4.6 + random() * 0.65;
      const thick = 1.02 + random() * 0.32;
      const cloth = new MeshStandardMaterial({ color: book.cloth, roughness: 0.8 });
      const group = new Group();
      const part = (parent: Group, geometry: BufferGeometry, material: Material, x: number, y: number, z: number) => {
        const mesh = new Mesh(geometry, material);
        mesh.position.set(x, y, z);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };

      // The spine is at x = 0 and the front cover looks along +z.
      const back = new BoxGeometry(width, height, 0.09).translate(width / 2, 0, -thick / 2 + 0.045);
      const spine = new BoxGeometry(0.09, height, thick).translate(0.045, 0, 0);
      part(group, mergeGeometries([back, spine]), cloth, 0, 0, 0);
      part(group, new BoxGeometry(width - 0.2, height - 0.24, thick - 0.18), paper, width / 2 - 0.02, 0, 0);
      const spineArt = new MeshStandardMaterial({ roughness: 0.74 });
      const coverArt = new MeshStandardMaterial({ roughness: 0.66 });
      this.paintings.push(
        () => (spineArt.map = spineTexture(book, thick / height, i + 1)),
        () => (coverArt.map = coverTexture(book, i + 40)),
      );
      const label = part(group, new PlaneGeometry(thick, height), spineArt, -0.004, 0, 0);
      label.rotation.y = -Math.PI / 2;
      const cover = new Group();
      cover.position.z = thick / 2 - 0.09;
      part(cover, new BoxGeometry(width, height, 0.09), cloth, width / 2, 0, 0.045);
      part(cover, new PlaneGeometry(width, height), coverArt, width / 2, 0, 0.094);
      group.add(cover);

      const slot = new Vector3(next[shelf] + thick / 2, shelfY(shelf) + height / 2, SPINE_Z - random() * 0.2);
      next[shelf] += thick + 0.03;
      const hit = new Mesh(new PlaneGeometry(thick + 0.04, height), unseen);
      hit.position.set(slot.x, slot.y, 0.05);
      hit.userData.book = i;
      this.scene.add(group, hit);
      this.volumes.push({ group, cover, hit, slot, width, out: 0, peek: 0 });
    });
  }

  /** The rest of the shelves: cloth books without a name. */
  private buildPlainBooks(): void {
    const random = seeded(71);
    const cloths = ['#1d4b57', '#7a2f22', '#b98236', '#2b5b45', '#d8c49c', '#3b2a4a', '#8a4a2c', '#17323a', '#a3563a', '#5f7f6d'].map((c) => new Color(c));
    const places: Array<{ x: number; y: number; z: number; w: number; h: number; d: number; lean: number; flat: boolean }> = [];
    const row = (shelf: number, from: number, to: number) => {
      let x = from;
      while (x < to - 0.5) {
        const w = 0.5 + random() * 0.72;
        const h = 3.5 + random() * 1.75;
        const d = 2.9 + random() * 0.6;
        places.push({ x: x + w / 2, y: shelfY(shelf) + h / 2, z: SPINE_Z - d / 2 - random() * 0.35, w, h, d, lean: 0, flat: false });
        x += w + 0.02;
        if (random() > 0.93) x += 0.5;
      }
    };
    const pile = (shelf: number, x: number, count: number, z = SPINE_Z) => {
      let y = shelfY(shelf);
      for (let i = 0; i < count; i++) {
        const w = 0.55 + random() * 0.4;
        const h = 3.6 + random() * 0.8;
        places.push({ x: x + (random() - 0.5) * 0.3, y: y + w / 2, z: z - 1.5 + (random() - 0.5) * 0.3, w, h, d: 2.9, lean: (random() - 0.5) * 0.16, flat: true });
        y += w;
      }
      return y;
    };
    row(-2, -6.7, 3.4);
    row(-1, -7.1, -0.6);
    pile(-1, 1.7, 3);
    row(-1, 4.2, 7);
    row(2, -7.1, 1.2);
    pile(2, 5, 4);

    const plain = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ map: plainSpineTexture(), roughness: 0.82 }), places.length);
    plain.castShadow = plain.receiveShadow = true;
    const dummy = new Object3D();
    places.forEach(({ x, y, z, w, h, d, lean, flat }, i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, flat ? lean : 0, flat ? Math.PI / 2 : lean);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      plain.setMatrixAt(i, dummy.matrix);
      plain.setColorAt(i, cloths[Math.floor(random() * cloths.length)]);
    });
    this.scene.add(plain);
  }

  private buildThings(): void {
    const { cat, lantern } = this;
    cat.group.scale.setScalar(1.36);
    cat.group.position.set(4.6, shelfY(0), -1.5);
    cat.group.rotation.y = -0.2;
    this.scene.add(cat.group);

    lantern.group.scale.setScalar(2.1);
    lantern.group.position.set(5.2, 19.4, -1.9);
    lantern.setPower(1);
    this.scene.add(lantern.group);

    // A knight from the chess set and a vase, because no shelf holds only books.
    const glaze = new MeshStandardMaterial({ color: palette.zellige, roughness: 0.28 });
    const vase = new LatheGeometry([[0, 0], [0.7, 0], [1.05, 0.7], [1.12, 1.4], [0.8, 2.2], [0.42, 2.7], [0.4, 3.1], [0.6, 3.4], [0.5, 3.4], [0.3, 3.1]].map(([x, y]) => new Vector2(x, y)), 40);
    this.add(vase, glaze, 5.6, shelfY(-2), -2, true);

    const ebony = new MeshStandardMaterial({ color: '#10201f', roughness: 0.32 });
    const head = new Shape();
    head.moveTo(-0.62, 0);
    head.bezierCurveTo(-0.7, 0.7, -0.1, 0.9, -0.12, 1.32);
    head.bezierCurveTo(-0.4, 1.2, -0.7, 0.96, -0.94, 1);
    head.bezierCurveTo(-1.2, 1.12, -1.12, 1.42, -0.9, 1.6);
    head.bezierCurveTo(-0.6, 2, -0.5, 2.3, -0.06, 2.42);
    head.lineTo(0.04, 2.72);
    head.lineTo(0.24, 2.4);
    head.bezierCurveTo(0.86, 2.1, 0.92, 1, 0.66, 0);
    head.closePath();
    const knight = this.add(new ExtrudeGeometry(head, { depth: 0.42, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 4, curveSegments: 14 }), ebony, 1.6, shelfY(-1) + 2.55, -1.5, true);
    knight.rotation.y = 0.35;
    this.add(new LatheGeometry([[0, 0], [0.95, 0], [0.95, 0.2], [0.72, 0.36], [0.76, 0.5], [0, 0.5]].map(([x, y]) => new Vector2(x, y)), 36), ebony, 1.65, shelfY(-1) + 2.1, -1.35, true);

    // The green reading lamp on the lower shelf is off. Somebody already went to bed.
    const brass = new MeshStandardMaterial({ color: '#c99a4c', roughness: 0.4, metalness: 0.7 });
    this.add(new LatheGeometry([[0, 0], [0.8, 0], [0.7, 0.18], [0.12, 0.3], [0.1, 2.9], [0, 2.9]].map(([x, y]) => new Vector2(x, y)), 28), brass, 5.4, shelfY(1), -1.9, true);
    this.add(new LatheGeometry([[0.5, 3.6], [0.72, 3.56], [1.5, 2.5], [1.42, 2.5], [0.5, 3.5]].map(([x, y]) => new Vector2(x, y)), 36), new MeshStandardMaterial({ color: '#0e6b57', roughness: 0.3 }), 5.4, shelfY(1), -1.9, true);
  }

  private buildLight(shadowSize: number): void {
    const { lamp, reading } = this;
    lamp.position.set(-13, 15, 27);
    lamp.target.position.set(0.5, -0.5, 0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(shadowSize, shadowSize);
    lamp.shadow.radius = 3;
    lamp.shadow.bias = -0.0008;
    lamp.shadow.normalBias = 0.04;
    lamp.shadow.camera.near = 12;
    lamp.shadow.camera.far = 60;
    const glow = new PointLight('#ff9d45', 150, 24, 1.5);
    glow.position.set(4.6, 17, 2.6);
    this.scene.add(lamp, lamp.target, reading, reading.target, glow, new HemisphereLight('#6fb2cc', '#3a2010', 1.15));
  }

  /** The book under a pointer, or -1. */
  pick({ x, y }: Point): number {
    this.raycaster.setFromCamera(this.pointerSpot.set(x, y), this.camera);
    const [found] = this.raycaster.intersectObjects(this.volumes.map(({ hit }) => hit), false);
    return found ? Number(found.object.userData.book) : -1;
  }

  /** Whether a pointer is on the book that is off the shelf. */
  isHolding({ x, y }: Point): boolean {
    const volume = this.volumes[this.chosen];
    if (!volume) return false;
    this.raycaster.setFromCamera(this.pointerSpot.set(x, y), this.camera);
    return this.raycaster.intersectObject(volume.group, true).length > 0;
  }

  touchesCat(pointer: Point): boolean {
    this.raycaster.setFromCamera(this.pointerSpot.set(pointer.x, pointer.y), this.camera);
    return this.cat.isHitBy(this.raycaster);
  }

  petCat(): void {
    this.cat.purr();
  }

  /** 0 while going from book to book, 1 when the visitor may take any of them. */
  get overview(): number {
    return libraryOverview(this.progress);
  }

  resize(width: number, height: number): void {
    this.aspect = width / height;
    this.portrait = this.aspect < 0.85;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.portrait ? 38 : 30;
    this.camera.updateProjectionMatrix();
  }

  update({ time, delta, pointer }: Frame): void {
    const { overview, volumes, cat } = this;
    const settle = 1 - Math.exp(-delta * 3.4);
    const current = overview > 0.5 ? this.chosen : bookAt(this.progress, READ);
    const walked = clamp((this.progress - libraryWalk.from) / (libraryWalk.to - libraryWalk.from), 0, 1);
    this.aisle += (lerp(-3.4, 1.2, walked) - this.aisle) * settle;

    this.moveCamera(pointer);
    this.placeHeld();

    let light = 0;
    volumes.forEach((volume, i) => {
      volume.out = clamp(volume.out + (i === current ? delta : -delta) / TRAVEL, 0, 1);
      const peek = i === this.hovered && i !== current && overview > 0.5 ? 1 : 0;
      volume.peek += (peek - volume.peek) * (1 - Math.exp(-delta * 9));
      light = Math.max(light, volume.out);
      this.pose(volume, time, pointer);
    });
    this.reading.position.copy(this.camera.position).add(this.position.set(-3.5, 4, 0));
    this.reading.target.position.copy(this.held);
    this.reading.intensity = 46 * smooth(light, 0.4, 1);
    this.lamp.intensity = lerp(LAMP, LAMP * 0.6, smooth(light, 0.2, 0.9) * (1 - overview * 0.55));

    this.look.lerp(pointer.active ? new Vector2(pointer.x - 0.2, pointer.y) : new Vector2(-0.7 + Math.sin(time * 0.4) * 0.4, 0.1), settle);
    cat.eyes.uPupil.value = 0.42;
    cat.eyes.uGlow.value = 1.35;
    cat.update(time, this.look, 1);
    Cat.rim.value.setRGB(0.1, 0.2, 0.26);
    this.lantern.group.rotation.z = Math.sin(time * 0.8) * 0.025;
  }

  /** Where a book floats while somebody reads its cover. */
  private placeHeld(): void {
    const { camera, portrait, overview, held } = this;
    const far = portrait ? 16.5 : lerp(12.4, 13.4, overview);
    const tall = Math.tan(MathUtils.degToRad(camera.fov / 2)) * far;
    const wide = tall * this.aspect;
    // In front of the camera, right of the words. On phones, above them.
    held.set(portrait ? 0 : wide * lerp(0.4, 0.46, overview), portrait ? tall * 0.3 : tall * -0.04, -far).applyQuaternion(camera.quaternion).add(camera.position);
    this.heldScale = Math.min(1, (wide * (portrait ? 1.25 : 0.62)) / 3.5);
  }

  private pose({ group, cover, slot, width, out, peek }: Volume, time: number, pointer: Frame['pointer']): void {
    const slide = smooth(out, 0, 0.44);
    const swing = smooth(out, 0.32, 1);
    // On the shelf the spine looks at the visitor. In the hand it is the cover.
    const turned = 0.4 - pointer.x * 0.2 + Math.sin(time * 0.7) * 0.05;
    const angle = lerp(Math.PI / 2, turned, swing);
    const { held, heldScale, position } = this;
    const scale = lerp(1, heldScale, swing);
    position.set(slot.x, slot.y, slot.z + slide * (width + 0.9) + peek * 1.1);
    const reach = (width / 2) * heldScale;
    group.position.set(
      lerp(position.x, held.x - reach * Math.cos(turned), swing),
      lerp(position.y, held.y + Math.sin(time * 1.1) * 0.06, swing),
      lerp(position.z, held.z + reach * Math.sin(turned), swing),
    );
    group.rotation.set(swing * (-0.04 - pointer.y * 0.1), angle, peek * 0.05 - swing * 0.05, 'YXZ');
    group.scale.setScalar(scale);
    cover.rotation.y = -smooth(out, 0.72, 1) * (0.2 + Math.sin(time * 0.9) * 0.035);
  }

  private moveCamera(pointer: Frame['pointer']): void {
    const { camera, portrait, aspect, progress, overview, aisle, position, target, wide } = this;
    const enter = 1 - smooth(progress, 0, libraryWalk.from);
    const tangent = Math.tan(MathUtils.degToRad(camera.fov / 2)) * 2;
    if (portrait) {
      position.set(aisle * 0.6 * (1 - enter), 3 + enter * 2, 21 + enter * 40);
      target.set(aisle * 0.6 * (1 - enter), 1.2 + enter * 1.4, 0);
      const back = (WIDTH + 2.6) / (tangent * aspect);
      position.lerp(wide.set(0, 0.5, back), overview);
      target.lerp(wide.set(0, -back * tangent * 0.13 + 0.4, 0), overview);
    } else {
      position.set(aisle - enter * 6 + pointer.x * 0.7, 3.2 + enter * 1 + pointer.y * 0.4, 19 + enter * 40);
      target.set(aisle - enter * 9, 2.7 + enter * 4.6, 0);
      // Both shelves with names, on the right half of the screen.
      const back = Math.max(16 / tangent, 30 / (tangent * aspect));
      position.lerp(wide.set(-6.4 + pointer.x * 0.8, 0.4 + pointer.y * 0.5, back), overview);
      target.lerp(wide.set(-6.4, -0.5, 0), overview);
    }
    camera.position.copy(position);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  dispose(): void {
    this.lamp.shadow.map?.dispose();
  }
}
