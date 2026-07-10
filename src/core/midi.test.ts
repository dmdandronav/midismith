import { parseMidi } from 'midi-file';
import { describe, expect, test } from 'vitest';
import { PPQ, TICKS_PER_STEP, VELOCITY, buildEvents, defaultGrid, emptyGrid, patternTicks, rowNote } from './events';
import { encodeMidi } from './midi';

describe('encodeMidi header bytes', () => {
  const bytes = encodeMidi(emptyGrid());

  test('MThd chunk declares format 0, one track, 480 PPQ', () => {
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('MThd');
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(4, false)).toBe(6);
    expect(view.getUint16(8, false)).toBe(0);
    expect(view.getUint16(10, false)).toBe(1);
    expect(view.getUint16(12, false)).toBe(PPQ);
  });

  test('MTrk length matches the remaining bytes exactly', () => {
    expect(String.fromCharCode(...bytes.subarray(14, 18))).toBe('MTrk');
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(18, false)).toBe(bytes.length - 22);
  });

  test('file ends with the end-of-track meta event', () => {
    expect(Array.from(bytes.subarray(bytes.length - 3))).toEqual([0xff, 0x2f, 0x00]);
  });
});

describe('keystone: midi-file reference parser round-trip', () => {
  test('tempo, notes, ticks, and pairing all survive', () => {
    const grid = defaultGrid();
    grid.tempo = 120;
    const parsed = parseMidi(encodeMidi(grid));

    expect(parsed.header.format).toBe(0);
    expect(parsed.header.numTracks).toBe(1);
    expect(parsed.header.ticksPerBeat).toBe(PPQ);

    const track = parsed.tracks[0];
    const tempo = track.find((e) => e.type === 'setTempo');
    expect(tempo?.microsecondsPerBeat).toBe(500_000);

    // rebuild absolute ticks and compare against our own event list
    let tick = 0;
    const decoded: Array<{ tick: number; type: string; note: number }> = [];
    for (const event of track) {
      tick += event.deltaTime;
      if (event.type === 'noteOn' || event.type === 'noteOff') {
        decoded.push({ tick, type: event.type, note: event.noteNumber! });
      }
    }
    expect(decoded).toEqual(buildEvents(grid).map((e) => ({ tick: e.tick, type: e.type, note: e.note })));
    expect(tick).toBe(patternTicks()); // EOT lands exactly on the loop boundary
  });

  test('velocities: ons carry VELOCITY, offs carry 0', () => {
    const grid = emptyGrid();
    grid.cells[0][0] = true;
    const track = parseMidi(encodeMidi(grid)).tracks[0];
    const on = track.find((e) => e.type === 'noteOn');
    const off = track.find((e) => e.type === 'noteOff');
    expect(on?.velocity).toBe(VELOCITY);
    expect(on?.noteNumber).toBe(rowNote(0));
    expect(off?.velocity).toBe(0);
  });

  test('chords: simultaneous notes share a tick', () => {
    const grid = emptyGrid();
    grid.cells[0][2] = true;
    grid.cells[4][2] = true;
    grid.cells[7][2] = true;
    const track = parseMidi(encodeMidi(grid)).tracks[0];
    let tick = 0;
    const onTicks: number[] = [];
    for (const event of track) {
      tick += event.deltaTime;
      if (event.type === 'noteOn') onTicks.push(tick);
    }
    expect(onTicks).toEqual([2 * TICKS_PER_STEP, 2 * TICKS_PER_STEP, 2 * TICKS_PER_STEP]);
  });

  test('encoding is deterministic', () => {
    expect(encodeMidi(defaultGrid())).toEqual(encodeMidi(defaultGrid()));
  });

  test('rejects tempos the 3-byte meta field cannot represent', () => {
    const grid = emptyGrid();
    for (const tempo of [0, 3, -10, Infinity, NaN]) {
      expect(() => encodeMidi({ ...grid, tempo })).toThrow(/tempo out of range/);
    }
  });
});
