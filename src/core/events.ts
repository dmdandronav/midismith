export const STEPS = 16;
export const NOTE_ROWS = 13;
export const PPQ = 480;
export const TICKS_PER_STEP = PPQ / 4; // 16th notes
export const GATE_TICKS = 110; // slightly shorter than a step so repeats re-articulate
export const TOP_NOTE = 72; // C5; rows descend chromatically to C4 = 60
export const VELOCITY = 96;

export interface Grid {
  tempo: number;
  /** [NOTE_ROWS][STEPS], row 0 is the highest note */
  cells: boolean[][];
}

export interface NoteEvent {
  tick: number;
  type: 'noteOn' | 'noteOff';
  note: number;
}

export const rowNote = (row: number) => TOP_NOTE - row;

export const isBlackKey = (note: number) => [1, 3, 6, 8, 10].includes(note % 12);

export const patternTicks = () => STEPS * TICKS_PER_STEP;

export function emptyGrid(): Grid {
  return {
    tempo: 96,
    cells: Array.from({ length: NOTE_ROWS }, () => Array<boolean>(STEPS).fill(false)),
  };
}

/** Pre-seeded C-major phrase so the demo plays music before a single click. */
export function defaultGrid(): Grid {
  const grid = emptyGrid();
  // rows: 0=C5 2=Bb4... note = 72 - row. C4=row12, E4=row8, G4=row5, C5=row0
  const phrase: Array<[row: number, step: number]> = [
    [12, 0], [8, 1], [5, 2], [0, 3], [5, 4], [8, 5], [12, 6], [8, 7],
    [10, 8], [7, 9], [3, 10], [0, 11], [3, 12], [7, 13], [10, 14], [5, 15],
  ];
  const cells = grid.cells.map((row) => [...row]);
  for (const [row, step] of phrase) cells[row][step] = true;
  return { ...grid, cells };
}

/**
 * Grid → flat event list sorted by tick, with note-offs before note-ons at
 * the same tick so retriggered notes re-articulate instead of cancelling.
 */
export function buildEvents(grid: Grid): NoteEvent[] {
  const events: NoteEvent[] = [];
  for (let row = 0; row < NOTE_ROWS; row++) {
    for (let step = 0; step < STEPS; step++) {
      if (!grid.cells[row][step]) continue;
      const tick = step * TICKS_PER_STEP;
      events.push({ tick, type: 'noteOn', note: rowNote(row) });
      events.push({ tick: tick + GATE_TICKS, type: 'noteOff', note: rowNote(row) });
    }
  }
  return events.sort((a, b) => a.tick - b.tick || (a.type === 'noteOff' ? -1 : 0) - (b.type === 'noteOff' ? -1 : 0));
}
