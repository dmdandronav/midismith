import { PPQ, VELOCITY, buildEvents, patternTicks, type Grid } from './events';
import { vlq } from './vlq';

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const u32be = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const u16be = (n: number) => [(n >>> 8) & 0xff, n & 0xff];

/**
 * The from-scratch encoder: grid → format-0 Standard MIDI File. MThd/MTrk
 * framing, VLQ delta times, tempo meta, channel-0 note events, end-of-track.
 */
export function encodeMidi(grid: Grid): Uint8Array {
  // tempo meta is a 3-byte field; below 4 BPM it overflows, and 0 is invalid
  if (!Number.isFinite(grid.tempo) || grid.tempo < 4 || grid.tempo > 1000) {
    throw new Error(`tempo out of range: ${grid.tempo}`);
  }
  const track: number[] = [];

  const usPerQuarter = Math.round(60_000_000 / grid.tempo);
  track.push(0x00, 0xff, 0x51, 0x03, (usPerQuarter >>> 16) & 0xff, (usPerQuarter >>> 8) & 0xff, usPerQuarter & 0xff);

  let lastTick = 0;
  for (const event of buildEvents(grid)) {
    track.push(...vlq(event.tick - lastTick));
    lastTick = event.tick;
    if (event.type === 'noteOn') track.push(0x90, event.note, VELOCITY);
    else track.push(0x80, event.note, 0);
  }

  track.push(...vlq(patternTicks() - lastTick), 0xff, 0x2f, 0x00); // end of track

  return Uint8Array.from([
    ...ascii('MThd'),
    ...u32be(6),
    ...u16be(0), // format 0
    ...u16be(1), // one track
    ...u16be(PPQ),
    ...ascii('MTrk'),
    ...u32be(track.length),
    ...track,
  ]);
}
