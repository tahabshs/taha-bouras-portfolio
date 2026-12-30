/**
 * Beethoven, Piano Sonata No. 14 ("Moonlight"), first movement, opening bars.
 * Public domain. Times are in beats, four to a bar.
 */
export interface Note {
  at: number;
  midi: number;
  velocity: number;
}

export const beatsPerMinute = 56;

// Right hand: three notes per beat. MIDI 56 is G sharp, 61 is C sharp, 64 is E.
const triplets: number[][] = [
  [56, 61, 64], [56, 61, 64], [56, 61, 64], [56, 61, 64],
  [56, 61, 64], [56, 61, 64], [56, 61, 64], [56, 61, 64],
  [57, 61, 64], [57, 61, 64], [57, 62, 66], [57, 62, 66],
  [56, 60, 66], [56, 61, 64], [56, 61, 63], [54, 60, 63],
  [52, 56, 61],
];

// Left hand: slow octaves.
const bass: Array<[beat: number, midi: number]> = [
  [0, 37], [0, 49], [4, 35], [4, 47], [8, 33], [8, 45], [10, 30], [10, 42], [12, 32], [12, 44], [14, 32], [14, 44], [16, 37], [16, 49],
];

export const moonlight: Note[] = [
  ...bass.map(([at, midi]) => ({ at, midi, velocity: 0.5 })),
  ...triplets.flatMap((chord, beat) => chord.map((midi, i) => ({ at: beat + i / 3, midi, velocity: i === 0 ? 0.42 : 0.34 }))),
  { at: 17, midi: 64, velocity: 0.34 },
].sort((a, b) => a.at - b.at);
