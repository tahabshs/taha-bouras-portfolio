import { AdditiveBlending, Color, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Sprite, SpriteMaterial, Vector2, type Texture } from 'three';
import { starCorners } from '../lib/arch';
import { makeCanvas, toTexture } from './textures';

let glass: Texture | undefined;
let halo: Texture | undefined;

/** Pierced metal: light only escapes through the stars. */
function glassTexture(): Texture {
  if (glass) return glass;
  const [canvas, ctx] = makeCanvas(1024, 256);
  const fill = ctx.createLinearGradient(0, 0, 0, 256);
  fill.addColorStop(0, '#7a2f0a');
  fill.addColorStop(0.5, '#ffb347');
  fill.addColorStop(1, '#a4480f');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 8; i++) {
    for (const [y, r] of [[128, 52], [36, 22], [220, 22]]) {
      ctx.beginPath();
      starCorners(i * 128 + 64, y, r).forEach(([px, py], n) => (n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.fillStyle = '#fff1c4';
      ctx.fill();
    }
    ctx.fillStyle = '#2a0f05';
    ctx.fillRect(i * 128 - 5, 0, 10, 256);
  }
  glass = toTexture(canvas, { repeat: true });
  return glass;
}

export function haloTexture(): Texture {
  if (halo) return halo;
  const [canvas, ctx] = makeCanvas(256, 256);
  const fill = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  fill.addColorStop(0, 'rgba(255,255,255,1)');
  fill.addColorStop(0.25, 'rgba(255,255,255,.42)');
  fill.addColorStop(0.55, 'rgba(255,255,255,.12)');
  fill.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 256, 256);
  halo = toTexture(canvas);
  return halo;
}

export function createHalo(color: string, size: number, opacity: number): Sprite {
  const sprite = new Sprite(
    new SpriteMaterial({ map: haloTexture(), color, opacity, blending: AdditiveBlending, depthWrite: false, transparent: true }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

export interface Lantern {
  group: Group;
  setPower(value: number): void;
}

/** An eight-sided Moroccan lantern, about 1.5 units tall, hung from its ring at y = 0. */
export function createLantern(chain = 1.2): Lantern {
  const group = new Group();
  const metal = new MeshStandardMaterial({ color: '#3b2415', roughness: 0.45, metalness: 0.7 });
  const lit = new MeshBasicMaterial({ map: glassTexture() });
  const bright = new Color(2.1, 1.35, 0.72);

  const body = new Mesh(new LatheGeometry([[0.24, -1.3], [0.42, -0.95], [0.44, -0.6], [0.3, -0.32]].map(([x, y]) => new Vector2(x, y)), 8), lit);
  const lid = new Mesh(new ConeGeometry(0.42, 0.42, 8), metal);
  lid.position.y = -0.12;
  const foot = new Mesh(new CylinderGeometry(0.25, 0.1, 0.2, 8), metal);
  foot.position.y = -1.4;
  const link = new Mesh(new CylinderGeometry(0.025, 0.025, chain, 5), metal);
  link.position.y = chain / 2;
  const glow = createHalo('#ff9a3d', 4.6, 0.55);
  glow.position.y = -0.8;
  group.add(body, lid, foot, link, glow);

  return {
    group,
    setPower(value) {
      lit.color.copy(bright).multiplyScalar(Math.max(0.05, value));
      glow.material.opacity = 0.55 * value;
    },
  };
}
