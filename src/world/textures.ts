import { CanvasTexture, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace } from 'three';
import { measureArch, starCorners, type ArchSpec } from '../lib/arch';
import { palette } from './palette';
import { seeded } from './random';

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return [canvas, canvas.getContext('2d')!];
}

export function toTexture(canvas: HTMLCanvasElement, options: { color?: boolean; repeat?: boolean } = {}) {
  const texture = new CanvasTexture(canvas);
  if (options.color !== false) texture.colorSpace = SRGBColorSpace;
  if (options.repeat) texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Layered noise painted over whatever is already there: makes flat colour feel like plaster. */
export function weather(ctx: Ctx, width: number, height: number, strength: number, seed = 1): void {
  const random = seeded(seed);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'overlay';
  for (const [cell, weight] of [[210, 1], [70, 0.8], [18, 0.55], [3, 0.5]] as const) {
    const [grain, g] = makeCanvas(Math.max(2, width / cell), Math.max(2, height / cell));
    const image = g.createImageData(grain.width, grain.height);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = random() * 255;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
    g.putImageData(image, 0, 0);
    ctx.globalAlpha = strength * weight;
    ctx.drawImage(grain, 0, 0, width, height);
  }
  ctx.restore();
}

/** The same drawing code runs twice: once in colour, once as a height map. */
export interface Inks {
  base: string;
  groove: string;
  ridge: string;
  stoneA: string;
  stoneB: string;
  tile: string;
  tileDark: string;
  tileLight: string;
  tileAccent: string;
}

export const colourInks: Inks = {
  base: palette.clay,
  groove: palette.clayDark,
  ridge: palette.clayLight,
  stoneA: '#f0b995',
  stoneB: palette.zellige,
  tile: palette.zellige,
  tileDark: palette.zelligeDark,
  tileLight: '#e2ede8',
  tileAccent: '#f2b13c',
};

export const heightInks: Inks = {
  base: '#808080',
  groove: '#3c3c3c',
  ridge: '#c4c4c4',
  stoneA: '#b4b4b4',
  stoneB: '#969696',
  tile: '#8c8c8c',
  tileDark: '#5a5a5a',
  tileLight: '#a8a8a8',
  tileAccent: '#b4b4b4',
};

export function star(ctx: Ctx, x: number, y: number, radius: number): void {
  ctx.beginPath();
  starCorners(x, y, radius).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
}

/** Star-and-cross zellige. The crosses are simply the space the stars leave over. */
export function zellige(ctx: Ctx, x: number, y: number, w: number, h: number, cell: number, inks: Pick<Inks, 'tile' | 'tileDark' | 'tileLight' | 'tileAccent'> = colourInks): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = inks.tile;
  ctx.fillRect(x, y, w, h);
  const columns = Math.max(1, Math.round(w / cell));
  const step = w / columns;
  const rows = Math.max(1, Math.round(h / step));
  const rise = h / rows;
  ctx.lineWidth = step * 0.05;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cx = x + (column + 0.5) * step;
      const cy = y + (row + 0.5) * rise;
      star(ctx, cx, cy, step * 0.5);
      ctx.fillStyle = inks.tileLight;
      ctx.fill();
      ctx.strokeStyle = inks.tileDark;
      ctx.stroke();
      star(ctx, cx, cy, step * 0.27);
      ctx.fillStyle = (row + column) % 2 ? inks.tileAccent : inks.tileDark;
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Sebka: the net of interlaced curves carved into Moroccan minarets and gates. */
export function sebka(ctx: Ctx, x: number, y: number, w: number, h: number, cell: number, inks: Inks): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = inks.groove;
  ctx.globalAlpha = 0.42;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  const columns = Math.round(w / cell);
  const cw = w / columns;
  const ch = cw * 1.5;
  for (const [style, width] of [[inks.groove, 0.2], [inks.ridge, 0.1]] as const) {
    ctx.strokeStyle = style;
    ctx.lineWidth = cw * width;
    for (let row = -1; row <= Math.ceil((h / ch) * 2) + 1; row++) {
      for (let column = -1; column <= columns; column++) {
        const cx = x + (column + (row % 2 ? 1 : 0.5)) * cw;
        const cy = y + (row * ch) / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - ch / 2);
        ctx.bezierCurveTo(cx + cw * 0.04, cy - ch * 0.24, cx + cw * 0.5, cy - ch * 0.3, cx + cw / 2, cy);
        ctx.bezierCurveTo(cx + cw * 0.5, cy + ch * 0.3, cx + cw * 0.04, cy + ch * 0.24, cx, cy + ch / 2);
        ctx.bezierCurveTo(cx - cw * 0.04, cy + ch * 0.24, cx - cw * 0.5, cy + ch * 0.3, cx - cw / 2, cy);
        ctx.bezierCurveTo(cx - cw * 0.5, cy - ch * 0.3, cx - cw * 0.04, cy - ch * 0.24, cx, cy - ch / 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** The ring of alternating wedge stones around an opening. */
export function voussoirs(ctx: Ctx, spec: ArchSpec, x: number, y: number, thickness: number, inks: Inks): void {
  const { offset, radius, centerY, apex } = measureArch(spec);
  const drop = Math.asin((centerY - spec.jamb) / radius);
  const crown = Math.atan2(apex - centerY, offset);
  const stones = 9;
  const inner = radius + 0.1;
  for (const side of [1, -1]) {
    for (let i = 0; i < stones; i++) {
      const from = -drop + ((crown + drop) * i) / stones;
      const to = -drop + ((crown + drop) * (i + 1)) / stones;
      const cx = x - offset * side;
      const angle = (a: number) => (side === 1 ? a : Math.PI - a);
      ctx.beginPath();
      ctx.arc(cx, y + centerY, inner, angle(from), angle(to), side === -1);
      ctx.arc(cx, y + centerY, inner + thickness, angle(to), angle(from), side === 1);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? inks.stoneB : inks.stoneA;
      ctx.fill();
      ctx.strokeStyle = inks.groove;
      ctx.lineWidth = 0.05;
      ctx.stroke();
    }
  }
}

export function frame(ctx: Ctx, x: number, y: number, w: number, h: number, inks: Inks): void {
  ctx.strokeStyle = inks.groove;
  ctx.lineWidth = 0.22;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = inks.ridge;
  ctx.lineWidth = 0.09;
  ctx.strokeRect(x, y, w, h);
}

export type Letter = 'T' | 'A' | 'H';

export const letterSize = { width: 10, height: 14, depth: 4.6 } as const;
export const doorway: ArchSpec = { width: 4.4, jamb: 2.9, bulge: 0.1, point: 0.08 };
export const lightwell: ArchSpec = { width: 1.7, jamb: 1, bulge: 0.15, point: 0.08 };
export const lightwellY = 8.35;

function paintFacade(ctx: Ctx, letter: Letter, inks: Inks): void {
  const { width: W, height: H } = letterSize;
  ctx.fillStyle = inks.base;
  ctx.fillRect(-W / 2, 0, W, H);

  if (letter === 'T') {
    sebka(ctx, -4.4, 11.45, 8.8, 1.9, 1.1, inks);
    frame(ctx, -4.4, 11.45, 8.8, 1.9, inks);
    zellige(ctx, -1.5, 5.6, 3, 1.5, 0.75, inks);
    frame(ctx, -1.5, 5.6, 3, 1.5, inks);
    sebka(ctx, -1.15, 1.7, 2.3, 3.2, 1.15, inks);
    frame(ctx, -1.15, 1.7, 2.3, 3.2, inks);
    return;
  }

  if (letter === 'H') {
    for (const x of [-4.55, 2.6]) {
      sebka(ctx, x, 9.3, 1.95, 3.9, 0.975, inks);
      frame(ctx, x, 9.3, 1.95, 3.9, inks);
    }
    zellige(ctx, -4.55, 7.15, 9.1, 1.05, 0.525, inks);
    frame(ctx, -4.55, 7.15, 9.1, 1.05, inks);
  } else {
    zellige(ctx, -3.9, 7.1, 7.8, 0.98, 0.49, inks);
    frame(ctx, -3.9, 7.1, 7.8, 0.98, inks);
    voussoirs(ctx, lightwell, 0, lightwellY, 0.42, inks);
  }
  for (const x of [-4.6, 3.35]) {
    sebka(ctx, x, 1.5, 1.25, 4.2, 0.625, inks);
    frame(ctx, x, 1.5, 1.25, 4.2, inks);
  }
  voussoirs(ctx, doorway, 0, 0, 0.72, inks);
}

export function facadeTextures(letter: Letter, scale: number) {
  const { width: W, height: H } = letterSize;
  const paint = (inks: Inks, colour: boolean) => {
    const [canvas, ctx] = makeCanvas(W * scale, H * scale);
    ctx.setTransform(scale, 0, 0, -scale, (W / 2) * scale, H * scale);
    paintFacade(ctx, letter, inks);
    if (colour) {
      const dust = ctx.createLinearGradient(0, 0, 0, 2.4);
      dust.addColorStop(0, 'rgba(48,20,16,.32)');
      dust.addColorStop(1, 'rgba(48,20,16,0)');
      ctx.fillStyle = dust;
      ctx.fillRect(-W / 2, 0, W, 2.4);
    }
    weather(ctx, canvas.width, canvas.height, colour ? 0.3 : 0.22, letter.charCodeAt(0));
    return toTexture(canvas, { color: colour });
  };
  return { map: paint(colourInks, true), bumpMap: paint(heightInks, false) };
}

/** Repeating plaster for walls and the sides of things. */
export function plasterTexture(colour: string, seed = 5, strength = 0.34) {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 512, 512);
  weather(ctx, 512, 512, strength, seed);
  const texture = toTexture(canvas);
  // Mirroring hides the edge where one tile meets the next.
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
  return texture;
}

/** Large worn paving stones. */
export function pavingTexture() {
  const [canvas, ctx] = makeCanvas(1024, 512);
  const random = seeded(11);
  ctx.fillStyle = '#1b2f2d';
  ctx.fillRect(0, 0, 1024, 512);
  for (let row = 0; row < 4; row++) {
    let x = -random() * 120;
    while (x < 1024) {
      const w = 130 + random() * 130;
      const shade = 88 + random() * 46;
      ctx.fillStyle = `rgb(${shade * 0.92} ${shade} ${shade * 0.97})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, row * 128 + 3, w - 6, 122, 7);
      ctx.fill();
      x += w;
    }
  }
  weather(ctx, 1024, 512, 0.4, 3);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
  return texture;
}
