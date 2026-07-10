import { describe, expect, test } from 'vitest';
import {
  GATE_TICKS,
  NOTE_ROWS,
  STEPS,
  TICKS_PER_STEP,
  buildEvents,
  defaultGrid,
  emptyGrid,
  isBlackKey,
  patternTicks,
  rowNote,
} from './events';

describe('note mapping', () => {
  test('rows descend chromatically from C5 to C4', () => {
    expect(rowNote(0)).toBe(72);
    expect(rowNote(NOTE_ROWS - 1)).toBe(60);
  });

  test('black keys of the C octave', () => {
    expect([61, 63, 66, 68, 70].every(isBlackKey)).toBe(true);
    expect([60, 62, 64, 65, 67, 69, 71, 72].some(isBlackKey)).toBe(false);
  });
});

describe('buildEvents', () => {
  test('empty grid yields no events', () => {
    expect(buildEvents(emptyGrid())).toEqual([]);
  });

  test('each active cell yields a paired on/off with the gate length', () => {
    const grid = emptyGrid();
    grid.cells[4][7] = true;
    const events = buildEvents(grid);
    expect(events).toEqual([
      { tick: 7 * TICKS_PER_STEP, type: 'noteOn', note: rowNote(4) },
      { tick: 7 * TICKS_PER_STEP + GATE_TICKS, type: 'noteOff', note: rowNote(4) },
    ]);
  });

  test('events are sorted by tick with note-offs before note-ons at equal ticks', () => {
    const events = buildEvents(defaultGrid());
    for (let i = 1; i < events.length; i++) {
      expect(events[i].tick).toBeGreaterThanOrEqual(events[i - 1].tick);
      if (events[i].tick === events[i - 1].tick && events[i - 1].type === 'noteOn') {
        expect(events[i].type).toBe('noteOn');
      }
    }
  });

  test('default grid fills all 16 steps', () => {
    const grid = defaultGrid();
    const events = buildEvents(grid);
    expect(events).toHaveLength(2 * STEPS);
    expect(events[events.length - 1].tick).toBeLessThanOrEqual(patternTicks());
  });
});
