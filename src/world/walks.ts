/**
 * How far along each scene a scroll position is. No three.js in here, so the page
 * can use the same numbers without loading the 3D code.
 */
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smooth = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Scroll positions between which the camera walks the keyboard. */
export const pianoWalk = { from: 0.1, to: 0.82 };

interface Walk {
  from: number;
  to: number;
}

/** Which of `count` things the camera is at, or -1 before the walk starts. */
function nthAt({ from, to }: Walk, progress: number, count: number): number {
  if (progress < from) return -1;
  return Math.min(count - 1, Math.floor(((progress - from) / (to - from)) * count));
}

/** The key under the camera for a scroll position. */
export const keyAt = (progress: number, keys: number): number => nthAt(pianoWalk, progress, keys);

/** 0 while walking along the keys, 1 once the whole piano is in view. */
export const pianoOverview = (progress: number) => smooth(progress, 0.84, 0.95);

/** The same for the guitar: a wide shot, six strings, then the view you can play. */
export const guitarWalk: Walk = { from: 0.14, to: 0.8 };
export const stringAt = (progress: number, count: number): number => nthAt(guitarWalk, progress, count);
export const guitarOverview = (progress: number) => smooth(progress, 0.82, 0.94);

/** And for the library: the whole bookcase, one book after the other, then any book you like. */
export const libraryWalk: Walk = { from: 0.13, to: 0.82 };
export const bookAt = (progress: number, count: number): number => nthAt(libraryWalk, progress, count);
export const libraryOverview = (progress: number) => smooth(progress, 0.84, 0.94);

/**
 * Where the visitor stands in the street. Position 0 is the painted title,
 * position 1 is the first door. The walk slows down at every stop.
 */
export function stopAt(progress: number, doors: number): { position: number; nearest: number } {
  const u = clamp(progress, 0, 1) * doors;
  const k = Math.min(doors - 1, Math.floor(u));
  const position = k + smooth(u - k, 0.22, 0.86);
  return { position, nearest: Math.round(position) };
}
