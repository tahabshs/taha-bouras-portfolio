/** The two octaves on the page, C3 to C5. White keys carry code, black keys carry tools. */
export const WHITE_MIDI = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
/** Black keys sit after these white keys: C, D, F, G, A in both octaves. */
export const BLACK_AFTER = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];

/** The note of a skill, in the order of `skills`: all white keys first, then the black ones. */
export const midiOf = (skill: number): number =>
  skill < WHITE_MIDI.length ? WHITE_MIDI[skill] : WHITE_MIDI[BLACK_AFTER[skill - WHITE_MIDI.length]] + 1;

/** White and black keys on the middle rows of a computer keyboard, from C upwards. */
const typed = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon'];
export const midiOfCode = (code: string): number | undefined => {
  const step = typed.indexOf(code);
  return step < 0 ? undefined : WHITE_MIDI[0] + step;
};
