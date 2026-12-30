import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, HemisphereLight,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Points,
  PointsMaterial, Raycaster, Scene, SpotLight, Vector2, Vector3,
} from 'three';
import { Cat } from './cat';
import { createCity } from './city';
import { createHalo, createLantern, haloTexture, type Lantern } from './lantern';
import { createWord, ledgeY, letterX, wordWidth } from './letters';
import { palette } from './palette';
import { seeded } from './random';
import { createSky } from './sky';
import type { Frame, StageScene } from './stage';
import { letterSize, pavingTexture } from './textures';
import { createWater } from './water';

const { lerp, clamp, smoothstep, degToRad } = MathUtils;
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const between = (value: number, from: number, to: number) => clamp((value - from) / (to - from), 0, 1);

const gateX = letterX[3];
const catHome = new Vector3(letterX[2] - 0.2, ledgeY, -0.95);

/**
 * The opening and closing shot: the name built as four gates beside still water.
 * `hero` plays at midnight and ends inside the last gate, `finale` plays at sunrise.
 */
export class Medina implements StageScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 1400);
  readonly flat = { color: new Color(palette.powder), amount: 0 };
  bloom = 0.5;

  view: 'hero' | 'finale' = 'hero';
  progress = 0;
  /** 0: two eyes in the dark. 1: the whole scene. */
  intro = 1;

  private readonly sky = createSky();
  private readonly water;
  private readonly city = createCity();
  private readonly cat = new Cat();
  private readonly lanterns: Array<{ lantern: Lantern; light: PointLight; order: number }> = [];
  private readonly uplights: Array<{ light: SpotLight; lens: MeshBasicMaterial; order: number }> = [];
  private readonly moonlight = new DirectionalLight('#bfe6ec', 0);
  private readonly ambient = new HemisphereLight('#2f7672', '#2a1a14', 0);
  private readonly front = new DirectionalLight('#ffb48a', 0);
  private readonly portalLight = new PointLight(palette.powder, 0, 26, 1.7);
  private readonly portalGlow = createHalo(palette.powder, 13, 0.4);
  private readonly motes: Points;

  private readonly start = new Vector3();
  private readonly aim = new Vector3();
  private readonly discRay = new Vector3();
  private path = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0, 1)]);
  private portrait = false;
  private readonly look = new Vector2();
  private readonly target = new Vector3();
  private readonly edge = new Vector3();
  private readonly raycaster = new Raycaster();
  private readonly surface = new Plane(new Vector3(0, 1, 0), 0.55);
  private readonly hit = new Vector3();
  private readonly lastTouch = new Vector3(1e3, 0, 0);

  constructor(quality: 'high' | 'low') {
    const high = quality === 'high';
    this.scene.add(this.sky.mesh, this.city.group, createWord(high ? 128 : 84));

    this.water = createWater(520, 260, high ? 1024 : 512);
    this.water.mesh.rotation.x = -Math.PI / 2;
    this.water.mesh.position.set(0, -0.55, 134);
    this.scene.add(this.water.mesh);

    this.buildQuay();
    this.buildLights();

    this.cat.group.position.copy(catHome);
    this.cat.group.scale.setScalar(1.08);
    this.scene.add(this.cat.group);

    const portal = new Mesh(new PlaneGeometry(6, 8), new MeshBasicMaterial({ color: new Color(palette.powder).multiplyScalar(0.94) }));
    portal.position.set(gateX, 4, -letterSize.depth - 0.35);
    this.portalLight.position.set(gateX, 3.4, -2.4);
    this.portalGlow.position.set(gateX, 3.6, 0.4);
    this.scene.add(portal, this.portalLight, this.portalGlow);

    this.motes = this.buildMotes(high ? 150 : 70);
    this.scene.add(this.motes);
  }

  private buildQuay(): void {
    const paving = pavingTexture();
    paving.repeat.set(26, 3);
    const stone = new MeshStandardMaterial({ map: paving, roughness: 0.78 });
    const edge = new MeshStandardMaterial({ color: '#59605a', roughness: 0.9 });
    const slab = new Mesh(new BoxGeometry(520, 1.6, 26), [edge, edge, stone, edge, edge, edge]);
    slab.position.set(0, -0.8, -8.6);
    const step = new Mesh(new BoxGeometry(520, 0.6, 1.3), edge);
    step.position.set(0, -0.58, 4.9);
    this.scene.add(slab, step);
  }

  private buildLights(): void {
    this.scene.add(this.moonlight, this.moonlight.target, this.ambient, this.front);
    this.front.position.set(-20, 16, 60);

    letterX.forEach((x, i) => {
      const light = new SpotLight('#ff9d5c', 0, 34, 1.12, 1, 1.35);
      light.position.set(x, 0.3, 4.4);
      light.target.position.set(x, 5.2, -0.4);
      const lens = new MeshBasicMaterial({ color: palette.ember });
      const lamp = new Mesh(new BoxGeometry(1.1, 0.16, 0.3), lens);
      lamp.position.set(x, 0.08, 4.0);
      this.scene.add(light, light.target, lamp);
      this.uplights.push({ light, lens, order: i });
    });

    [letterX[1], letterX[2]].forEach((x, i) => {
      const lantern = createLantern(1.4);
      lantern.group.position.set(x, 5.2, -2.2);
      const light = new PointLight('#ff9d45', 0, 16, 1.6);
      light.position.set(x, 4, -1.6);
      this.scene.add(lantern.group, light);
      this.lanterns.push({ lantern, light, order: i + 1 });
    });
  }

  private buildMotes(count: number): Points {
    const random = seeded(42);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions.set([lerp(-34, 34, random()), lerp(0.4, 17, random() ** 1.6), lerp(3, 34, random())], i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    return new Points(
      geometry,
      new PointsMaterial({ map: haloTexture(), color: '#ffc98a', size: 0.32, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }),
    );
  }

  resize(width: number, height: number): void {
    const aspect = width / height;
    this.portrait = aspect < 0.85;
    this.camera.aspect = aspect;
    this.camera.fov = this.portrait ? 46 : 34;

    const tall = Math.tan(degToRad(this.camera.fov / 2));
    const fill = this.portrait ? 0.93 : aspect < 1.35 ? 0.9 : 0.8;
    const distance = Math.max(wordWidth / 2 / (tall * aspect * fill), letterSize.height / (2 * tall * 0.56));
    this.start.set(0, this.portrait ? 5 : 2.9, distance);
    this.aim.set(0, this.portrait ? distance * 0.035 + 4 : 6.3, 0);

    this.path = new CatmullRomCurve3([
      this.start.clone(),
      new Vector3(gateX * 0.34, 2.5, distance * 0.62),
      new Vector3(gateX * 0.86, 2.0, distance * 0.27),
      new Vector3(gateX, 2.7, 4.5),
      new Vector3(gateX, 3.2, -3.7),
    ]);

    // The disc hangs exactly behind the cat, seen from the first camera position.
    this.discRay.copy(catHome).add(new Vector3(0, this.portrait ? 8 : 3.6, 0)).sub(this.start).normalize();
    this.sky.uniforms.uDiscPosition.value.copy(this.start).addScaledVector(this.discRay, 560);
    this.sky.uniforms.uDiscSize.value = Math.atan(tall * (this.portrait ? aspect * 0.8 : Math.min(0.56, aspect * 0.42)));

    this.camera.updateProjectionMatrix();
  }

  /** Pointer in screen space, -1 to 1. Leaves a ring where it touches the water. */
  stir(pointer: Vector2): void {
    this.raycaster.setFromCamera(pointer, this.camera);
    if (!this.raycaster.ray.intersectPlane(this.surface, this.hit)) return;
    if (this.hit.z < 5 || this.hit.z > this.start.z) return;
    const travelled = this.hit.distanceTo(this.lastTouch);
    if (travelled < 2.2) return;
    this.lastTouch.copy(this.hit);
    this.water.touch(this.hit.x, this.hit.z, Math.min(1, 0.35 + travelled * 0.05));
  }

  touchesCat(pointer: Vector2): boolean {
    this.raycaster.setFromCamera(pointer, this.camera);
    return this.cat.isHitBy(this.raycaster);
  }

  petCat(): void {
    this.cat.purr();
  }

  /** Screen position (-1 to 1) and width of the bright doorway in the last letter. */
  doorway(): { x: number; y: number; width: number } {
    const left = this.edge.set(gateX - 1.9, 3, 0).project(this.camera).x;
    // Seen from the middle of the square, the far edge of the right jamb closes the view.
    const right = this.edge.set(gateX + 1.9, 3, -letterSize.depth).project(this.camera).x;
    const { y } = this.edge.set(gateX, 3, 0).project(this.camera);
    return { x: (left + right) / 2, y, width: right - left };
  }

  update({ time, delta, pointer }: Frame): void {
    const hero = this.view === 'hero';
    const p = clamp(this.progress, 0, 1);
    const pull = ease(clamp(this.intro, 0, 1));
    const reveal = hero ? smoothstep(this.intro, 0.12, 0.95) : 1;
    const day = hero ? 0 : lerp(0.34, 1, ease(between(p, 0, 0.8)));

    this.light(time, reveal, day, hero ? p : 0);

    if (hero) this.flyHero(p, pull, pointer);
    else this.flyFinale(p, pointer);

    // The cat looks at the pointer; without one, it looks around.
    const idle = pointer.active ? 0 : 1;
    const lookX = lerp(clamp(pointer.x * 1.2 - (hero ? 0.1 : 0), -1, 1), Math.sin(time * 0.5) * 0.7, idle);
    const lookY = lerp(clamp(pointer.y * 1.1, -1, 1), Math.sin(time * 0.33) * 0.25, idle);
    const follow = 1 - Math.exp(-delta * 7);
    this.look.x += (lookX - this.look.x) * follow;
    this.look.y += (lookY - this.look.y) * follow;
    this.cat.eyes.uPupil.value = lerp(0.92, day > 0.5 ? 0.02 : 0.2, smoothstep(this.intro, 0.25, 0.8));
    this.cat.eyes.uGlow.value = lerp(1.05, 1.7, reveal) * lerp(1, 0.75, day);
    this.cat.update(time, this.look, hero ? smoothstep(this.intro, 0, 0.04) : 1);

    this.water.uniforms.uTime.value = time;
    this.city.update(time);
    this.motes.position.y = Math.sin(time * 0.24) * 0.6;
    this.motes.position.x = Math.sin(time * 0.11) * 1.2;

    this.flat.amount = hero ? smoothstep(p, 0.86, 0.96) : 0;
    this.bloom = lerp(lerp(0.3, 0.34, reveal), 0.13, day) * (hero ? 1 - 0.8 * smoothstep(p, 0.3, 0.7) : 1);
  }

  private light(time: number, reveal: number, day: number, p: number): void {
    const { sky, city, water } = this;
    sky.uniforms.uTime.value = time;
    sky.uniforms.uReveal.value = city.uniforms.uReveal.value = reveal;
    sky.uniforms.uDay.value = city.uniforms.uDay.value = day;

    const disc = sky.uniforms.uDiscPosition.value;
    if (this.view === 'finale') {
      // The sun climbs from behind the medina to the ledge where the cat sits.
      disc.copy(this.start).addScaledVector(this.discRay, 560);
      disc.y = lerp(-14, disc.y * (this.portrait ? 0.92 : 0.94), day);
    }
    this.moonlight.position.copy(disc).multiplyScalar(0.2);
    this.moonlight.position.y = Math.max(this.moonlight.position.y, 26);
    this.moonlight.color.set('#bfe6ec').lerp(new Color('#ffc58a'), day);
    this.moonlight.intensity = lerp(2.9, 3.2, day) * reveal;
    this.ambient.color.set('#2f7672').lerp(new Color('#ffd0b0'), day);
    this.ambient.groundColor.set('#2a1a14').lerp(new Color('#a8583f'), day);
    this.ambient.intensity = lerp(0.95, 1.9, day) * reveal;
    this.front.intensity = lerp(0.12, 1.15, day) * reveal;

    const lamps = 1 - smoothstep(day, 0.35, 0.95);
    for (const { light, lens, order } of this.uplights) {
      // Lamps come on one after another, T to A.
      const on = smoothstep(reveal, 0.35 + order * 0.13, 0.55 + order * 0.13) * lamps;
      light.intensity = 46 * on * (order === 3 ? 0.7 : 1);
      lens.color.set(palette.ember).multiplyScalar(0.05 + 2.4 * on);
    }
    for (const { lantern, light, order } of this.lanterns) {
      const on = smoothstep(reveal, 0.45 + order * 0.13, 0.65 + order * 0.13) * lerp(lamps, 1, 0.25);
      const flicker = 0.92 + 0.08 * Math.sin(time * 5.1 + order * 9) * Math.sin(time * 3.3 + order);
      lantern.setPower(on * flicker);
      lantern.group.rotation.z = Math.sin(time * 0.8 + order) * 0.03;
      light.intensity = 34 * on * flicker;
    }
    const portal = smoothstep(reveal, 0.72, 1) * (1 - day * 0.8);
    this.portalLight.intensity = 15 * portal;
    this.portalGlow.material.opacity = lerp(0.2, 0.05, smoothstep(p, 0.2, 0.6)) * portal;
    (this.motes.material as PointsMaterial).opacity = 0.5 * reveal * (1 - day);

    water.uniforms.uDeep.value.set('#04191a').lerp(new Color('#b8654a'), day * 0.75).multiplyScalar(reveal);
    water.uniforms.uTint.value.set('#b9e4e2').lerp(new Color('#ffe6d2'), day);
    city.silhouette.color.set('#031110').lerp(new Color('#3a120d'), day);
    Cat.rim.value.setRGB(0.09, 0.2, 0.21).lerp(new Color(0.42, 0.2, 0.09), day).multiplyScalar(reveal);
  }

  private flyHero(p: number, pull: number, pointer: Frame['pointer']): void {
    const { camera } = this;
    const travel = ease(between(p, 0.02, 0.9)) * 0.55 + between(p, 0.02, 0.9) * 0.45;
    camera.position.copy(this.path.getPoint(travel));
    this.target.copy(this.aim).lerp(this.hit.set(gateX, 3.5, -12), smoothstep(travel, 0.05, 0.62));

    if (pull < 1) {
      // Begin nose to nose with the cat, then back away until the name is readable.
      const face = this.hit.copy(catHome).add(new Vector3(0, 2.6, 0.3));
      const near = this.portrait ? 3.6 : 2.5;
      camera.position.set(
        lerp(face.x, camera.position.x, pull),
        lerp(face.y, camera.position.y, pull) + Math.sin(pull * Math.PI) * 2.4,
        lerp(face.z + near, camera.position.z, pull ** 1.35),
      );
      this.target.lerpVectors(face, this.target, pull ** 0.8);
    }
    const sway = (1 - smoothstep(p, 0.55, 0.85)) * pull;
    camera.position.x += pointer.x * 1.5 * sway;
    camera.position.y += pointer.y * 0.55 * sway;
    camera.lookAt(this.target);
  }

  private flyFinale(p: number, pointer: Frame['pointer']): void {
    const { camera } = this;
    const t = ease(between(p, 0, 0.85));
    const distance = this.start.z;
    camera.position.set(lerp(-30, -1, t) + pointer.x * 1.4, lerp(20, 3.4, t) + pointer.y * 0.5, lerp(distance * 1.2, distance * 1.02, t));
    camera.lookAt(this.target.set(lerp(-6, 0, t), lerp(9, this.aim.y, t), 0));
  }

  dispose(): void {
    this.water.mesh.dispose();
  }
}
