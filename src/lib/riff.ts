import { synth } from './audio';

export interface Note {
  /** Seconds since the recording started. */
  at: number;
  string: number;
  midi: number;
  velocity: number;
}

export const LONGEST_RIFF = 20;

/** Writes down which string was played when. It never listens to the microphone. */
export class RiffRecorder {
  private started = 0;
  private notes: Note[] = [];
  private timers: number[] = [];

  start(): void {
    this.started = performance.now();
    this.notes = [];
  }

  add(string: number, midi: number, velocity: number, delay = 0): void {
    const at = (performance.now() - this.started) / 1000 + delay;
    if (at <= LONGEST_RIFF) this.notes.push({ at, string, midi, velocity });
  }

  /** The riff without the silence before its first note. */
  finish(): Note[] {
    const from = this.notes[0]?.at ?? 0;
    return this.notes.map((note) => ({ ...note, at: note.at - from }));
  }

  play(riff: Note[], onNote: (note: Note) => void, onEnd: () => void): void {
    this.stop();
    const later = (seconds: number, run: () => void) => this.timers.push(window.setTimeout(run, seconds * 1000));
    for (const note of riff) {
      later(note.at, () => {
        synth.guitar(note.midi, note.velocity);
        onNote(note);
      });
    }
    later((riff.at(-1)?.at ?? 0) + 1.2, onEnd);
  }

  stop(): void {
    this.timers.forEach(window.clearTimeout);
    this.timers = [];
  }
}
