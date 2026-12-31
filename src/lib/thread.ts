export interface Point {
  x: number;
  y: number;
}

/** Where the thread is when it passes a point: `length` along the line, `y` down the section. */
interface Stop {
  y: number;
  length: number;
}

const svg = 'http://www.w3.org/2000/svg';
const round = (value: number) => value.toFixed(1);

/** From one point to the next, leaving and arriving straight down. */
const fall = (from: Point, to: Point) => {
  const pull = (to.y - from.y) * 0.55;
  return `C${round(from.x)} ${round(from.y + pull)} ${round(to.x)} ${round(to.y - pull)} ${round(to.x)} ${round(to.y)}`;
};

/** A full loop that starts and ends going down, on the outer side of the page. */
const loop = (radius: number, side: 1 | -1) => {
  const half = (way: number) => `a${radius} ${radius} 0 1 ${side < 0 ? 1 : 0} ${way * side * 2 * radius} 0`;
  return half(1) + half(-1);
};

const measure = (d: string): number => {
  const path = document.createElementNS(svg, 'path');
  path.setAttribute('d', d);
  return path.getTotalLength();
};

/** Something the thread runs beside: it arrives at `top`, stays in the margin and leaves at `bottom`. */
export interface Knot {
  top: Point;
  bottom: Point;
}

/**
 * A thread that falls from `start` past the introduction, makes a loop at every knot and
 * lies down on the ground until `end`. It only crosses the page between two knots, where there is no text.
 */
export function layThread(start: Point, intro: Knot, knots: Knot[], end: Point, radius: number, early: number) {
  const middle = (Math.min(...knots.map(({ top }) => top.x)) + Math.max(...knots.map(({ top }) => top.x))) / 2;
  let d = `M${round(start.x)} ${round(start.y)}${fall(start, intro.top)}V${round(intro.bottom.y)}`;
  let from = intro.bottom;
  const stops: Stop[] = [{ y: start.y, length: 0 }, { y: intro.bottom.y, length: measure(d) }];
  const reached: number[] = [];
  for (const { top, bottom } of knots) {
    d += fall(from, top);
    reached.push(measure(d));
    stops.push({ y: top.y, length: reached[reached.length - 1] });
    d += `${loop(radius, top.x < middle ? -1 : 1)}V${round(bottom.y)}`;
    stops.push({ y: bottom.y, length: measure(d) });
    from = { x: top.x, y: bottom.y };
  }
  const bend = Math.min(end.y - from.y, Math.abs(end.x - from.x)) * 0.6;
  d += `V${round(end.y - bend)}Q${round(from.x)} ${round(end.y)} ${round(from.x + Math.sign(end.x - from.x) * bend)} ${round(end.y)}H${round(end.x)}`;
  const total = measure(d);
  stops.push({ y: Math.max(from.y + 40, end.y - early), length: total });
  return { d, stops, reached, total };
}

/** How much thread has come off the ball when its tip should be at height `y`. */
export function lengthAt(stops: Stop[], y: number): number {
  if (y <= stops[0].y) return 0;
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1], stops[i]];
    if (y < b.y) return a.length + ((y - a.y) / (b.y - a.y)) * (b.length - a.length);
  }
  return stops[stops.length - 1].length;
}
