import type { Book, CoverArt } from '../content/books';
import { t } from '../lib/i18n';
import { makeCanvas, toTexture, weather, type Ctx } from './textures';

const W = 512;
const H = 740;
const TITLE = '"Dela Gothic One", sans-serif';
const TEXT = '700 25px "Zen Kaku Gothic New", sans-serif';

type Draw = (ctx: Ctx, ink: string, cloth: string) => void;

const circle = (ctx: Ctx, x: number, y: number, radius: number) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
};
const shape = (ctx: Ctx, path: string) => ctx.fill(new Path2D(path));

/** One picture per book. The space below y = 250 is theirs, the title stands above it. */
const pictures: Record<CoverArt, Draw> = {
  sun(ctx, ink) {
    ctx.fillStyle = '#fff8e4';
    circle(ctx, 300, 440, 150);
    ctx.fillStyle = '#d9724e';
    ctx.fillRect(0, 610, W, 130);
    ctx.fillStyle = '#0e6b57';
    ctx.fillRect(0, 590, W, 34);
    // One man, one long shadow.
    ctx.fillStyle = ink;
    circle(ctx, 118, 610, 11);
    shape(ctx, 'M104 624H132L128 690H108Z');
    ctx.globalAlpha = 0.45;
    shape(ctx, 'M108 688H128L20 740H-60Z');
    ctx.globalAlpha = 1;
  },
  boulder(ctx, ink) {
    ctx.fillStyle = ink;
    shape(ctx, 'M0 740V700L512 380V740Z');
    ctx.fillStyle = '#d9724e';
    circle(ctx, 338, 372, 104);
    ctx.fillStyle = ink;
    circle(ctx, 176, 512, 17);
    shape(ctx, 'M168 530 204 522 246 446 258 456 224 540 214 586 190 602 176 592 194 576 192 556Z');
  },
  beetle(ctx, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 11;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      for (const [y, bend, foot] of [[410, -44, -8], [492, 0, 46], [570, 40, 96]]) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 70, y);
        ctx.lineTo(256 + side * 158, y + bend);
        ctx.lineTo(256 + side * 206, y + foot);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(256 + side * 20, 322);
      ctx.quadraticCurveTo(256 + side * 40, 268, 256 + side * 92, 262);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(256, 500, 104, 158, 0, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, 256, 344, 56);
    // Dressed for the office.
    ctx.fillStyle = '#ffbe3d';
    shape(ctx, 'M236 392H276L266 420 288 560 256 604 224 560 246 420Z');
  },
  moustache(ctx, ink) {
    ctx.fillStyle = ink;
    shape(ctx, 'M256 452C216 412 130 414 84 474 60 506 58 566 78 612 118 580 168 594 206 610 232 620 248 606 256 584 264 606 280 620 306 610 344 594 394 580 434 612 454 566 452 506 428 474 382 414 296 412 256 452Z');
    shape(ctx, 'M96 372C120 318 186 312 232 348L226 378C184 352 138 354 108 392ZM416 372C392 318 326 312 280 348L286 378C328 352 374 354 404 392Z');
  },
  column(ctx, ink) {
    ctx.fillStyle = ink;
    ctx.fillRect(140, 300, 232, 26);
    shape(ctx, 'M156 332H356L334 368H178Z');
    for (let i = 0; i < 5; i++) ctx.fillRect(180 + i * 32, 376, 24, 278);
    ctx.fillRect(160, 662, 192, 22);
    ctx.fillRect(134, 692, 244, 26);
    ctx.fillStyle = '#ffbe3d';
    circle(ctx, 414, 404, 38);
  },
  barbell(ctx, ink) {
    ctx.save();
    ctx.translate(256, 510);
    ctx.rotate(-0.42);
    ctx.fillStyle = ink;
    ctx.fillRect(-280, -9, 560, 18);
    for (const side of [-1, 1]) {
      for (const [x, tall] of [[108, 150], [146, 118], [180, 82]]) {
        ctx.beginPath();
        ctx.roundRect(side * x - 15, -tall, 30, tall * 2, 9);
        ctx.fill();
      }
    }
    ctx.restore();
  },
  atoms(ctx, ink) {
    ctx.fillStyle = ink;
    // Small dots, then slightly bigger dots, then a curve.
    for (let i = 0; i < 9; i++) {
      const rows = Math.round(1.12 ** (i * 2.2) * 1.05);
      for (let j = 0; j < rows; j++) circle(ctx, 62 + i * 48.5, 690 - j * 47, 8 + i * 1.5);
    }
  },
  dunes(ctx, ink, cloth) {
    ctx.fillStyle = ink;
    circle(ctx, 372, 356, 62);
    ctx.fillStyle = cloth;
    circle(ctx, 346, 342, 56);
    ['#c07a3e', '#8f4a26', ink].forEach((colour, i) => {
      ctx.fillStyle = colour;
      const y = 500 + i * 74;
      shape(ctx, `M0 ${y + 40}C120 ${y - 60} 210 ${y - 40} 300 ${y + 20}S450 ${y + 50} 512 ${y - 20}V740H0Z`);
    });
  },
  road(ctx, ink) {
    ctx.fillStyle = ink;
    circle(ctx, 256, 330, 46);
    shape(ctx, 'M236 400H276C290 446 420 452 400 516 382 572 130 560 150 640 160 690 300 700 420 740H70C10 700 0 640 60 590 130 534 300 556 306 506 310 470 240 450 236 400Z');
  },
  towers(ctx, ink) {
    ctx.fillStyle = ink;
    const tower = (x: number, y: number, wide: number) => {
      ctx.fillRect(x, y + 26, wide, 740 - y);
      const tooth = wide / 5;
      for (let i = 0; i < 5; i += 2) ctx.fillRect(x + i * tooth, y, tooth, 28);
    };
    tower(40, 440, 120);
    tower(196, 340, 120);
    tower(352, 470, 120);
    ctx.fillRect(0, 600, W, 140);
    ctx.fillStyle = '#0c2f2b';
    for (const [x, y] of [[100, 530], [256, 440], [412, 560]]) shape(ctx, `M${x - 14} ${y + 54}V${y}A14 14 0 0 1 ${x + 14} ${y}V${y + 54}Z`);
  },
  letter(ctx, ink, cloth) {
    ctx.fillStyle = ink;
    ctx.fillRect(76, 380, 360, 250);
    ctx.strokeStyle = cloth;
    ctx.lineWidth = 8;
    ctx.stroke(new Path2D('M76 380 256 530 436 380'));
    ctx.fillStyle = '#d9724e';
    circle(ctx, 256, 528, 40);
  },
  window(ctx, ink, cloth) {
    ctx.fillStyle = ink;
    shape(ctx, 'M156 700V450A100 100 0 0 1 356 450V700Z');
    ctx.fillStyle = cloth;
    for (const x of [198, 248, 298]) ctx.fillRect(x, 340, 16, 370);
    ctx.fillStyle = '#ffbe3d';
    circle(ctx, 256, 474, 34);
  },
  rat(ctx, ink) {
    ctx.fillStyle = ink;
    shape(ctx, 'M84 640C84 560 150 516 230 520 300 522 350 560 382 584L436 622C444 632 436 642 424 642H84Z');
    circle(ctx, 334, 552, 27);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke(new Path2D('M92 634C20 620 30 520 90 470S180 390 120 340'));
    ctx.fillStyle = '#d9724e';
    circle(ctx, 384, 604, 7);
  },
  summit(ctx, ink, cloth) {
    ctx.fillStyle = '#ffbe3d';
    circle(ctx, 352, 400, 78);
    ctx.fillStyle = ink;
    shape(ctx, 'M0 740 206 372 290 520 350 440 512 740Z');
    ctx.fillStyle = cloth;
    shape(ctx, 'M206 372 160 454 192 440 214 470 238 446 252 454Z');
  },
  lamp(ctx, ink) {
    ctx.fillStyle = '#f3e9b8';
    shape(ctx, 'M196 424 330 372 500 700H150Z');
    ctx.strokeStyle = ink;
    ctx.lineWidth = 14;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(new Path2D('M92 700V520L176 330 252 372'));
    ctx.fillStyle = ink;
    shape(ctx, 'M182 430 226 330 296 318 344 366Z');
    ctx.fillRect(34, 692, 130, 24);
  },
};

/**
 * The largest size at which a title fits its space, and the lines it breaks into.
 * Measuring text is slow, so every word is measured once and scaled from there.
 */
function fitTitle(ctx: Ctx, text: string, from: number, width: number, height: number): { size: number; lines: string[] } {
  ctx.font = `100px ${TITLE}`;
  const words = text.split(' ').map((word) => ({ word, wide: ctx.measureText(word).width / 100 }));
  const space = ctx.measureText(' ').width / 100;
  for (let size = from; ; size -= 2) {
    const lines: Array<{ text: string; wide: number }> = [];
    for (const { word, wide } of words) {
      const last = lines.at(-1);
      if (last && (last.wide + space + wide) * size <= width) {
        last.text += ` ${word}`;
        last.wide += space + wide;
      } else lines.push({ text: word, wide });
    }
    const fits = lines.length * size <= height && lines.every((line) => line.wide * size <= width);
    if (fits || size <= 12) return { size, lines: lines.map((line) => line.text) };
  }
}

export function coverTexture({ title, author, cloth, ink, art }: Book, seed: number) {
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  pictures[art](ctx, ink, cloth);
  ctx.restore();

  const { size, lines } = fitTitle(ctx, t(title), 62, 440, 168);
  ctx.font = `${size}px ${TITLE}`;
  ctx.fillStyle = ink;
  ctx.textBaseline = 'top';
  ctx.letterSpacing = '-1.5px';
  lines.forEach((line, i) => ctx.fillText(line, 34, 74 + i * size * 1.02));
  ctx.letterSpacing = '0px';
  ctx.font = TEXT;
  ctx.fillText(author, 36, 34);

  // The groove where the cover bends.
  const groove = ctx.createLinearGradient(0, 0, 30, 0);
  groove.addColorStop(0, 'rgba(0,0,0,.3)');
  groove.addColorStop(0.5, 'rgba(0,0,0,.02)');
  groove.addColorStop(0.72, 'rgba(0,0,0,.26)');
  groove.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = groove;
  ctx.fillRect(0, 0, 30, H);
  weather(ctx, W, H, 0.13, seed);
  return toTexture(canvas);
}

/** Title and author, written down the spine. `ratio` is thickness divided by height. */
export function spineTexture({ title, author, cloth, ink }: Book, ratio: number, seed: number) {
  const long = 1024;
  const wide = Math.round(long * ratio);
  const [canvas, ctx] = makeCanvas(wide, long);
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, wide, long);
  ctx.fillStyle = ink;
  for (const y of [46, 60, long - 66, long - 52]) ctx.fillRect(0, y, wide, 6);
  ctx.translate(wide / 2, 0);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = 'middle';
  // Long titles take two lines.
  const { size, lines } = fitTitle(ctx, t(title), Math.round(wide * 0.46), 620, wide * 0.62);
  ctx.font = `${size}px ${TITLE}`;
  lines.forEach((line, i) => ctx.fillText(line, 92, (i - (lines.length - 1) / 2) * size * 1.02));
  ctx.font = `700 ${Math.min(30, wide * 0.18)}px "Zen Kaku Gothic New", sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText(author.split(' ').at(-1)!, long - 88, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  weather(ctx, wide, long, 0.16, seed);
  // Round the edges with a little shade.
  const round = ctx.createLinearGradient(0, 0, wide, 0);
  round.addColorStop(0, 'rgba(0,0,0,.42)');
  round.addColorStop(0.22, 'rgba(0,0,0,0)');
  round.addColorStop(0.5, 'rgba(255,255,255,.1)');
  round.addColorStop(0.8, 'rgba(0,0,0,0)');
  round.addColorStop(1, 'rgba(0,0,0,.46)');
  ctx.fillStyle = round;
  ctx.fillRect(0, 0, wide, long);
  return toTexture(canvas);
}

/** White cloth with two gilt bands. Tinted per book, for the books without a name. */
export function plainSpineTexture() {
  const [canvas, ctx] = makeCanvas(128, 512);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 128, 512);
  ctx.fillStyle = '#d9b56c';
  for (const [y, tall] of [[52, 7], [70, 3], [180, 3], [400, 3], [440, 7], [456, 3]]) ctx.fillRect(0, y, 128, tall);
  const round = ctx.createLinearGradient(0, 0, 128, 0);
  round.addColorStop(0, 'rgba(0,0,0,.5)');
  round.addColorStop(0.25, 'rgba(0,0,0,0)');
  round.addColorStop(0.78, 'rgba(0,0,0,0)');
  round.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = round;
  ctx.fillRect(0, 0, 128, 512);
  weather(ctx, 128, 512, 0.2, 3);
  return toTexture(canvas);
}
