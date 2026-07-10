# midismith — design spec

Piano-roll patterns forged into real `.mid` files. No MIDI library.

## Core trick

A from-scratch Standard MIDI File writer: MThd/MTrk chunk framing,
**variable-length-quantity** delta times, note-on/note-off channel events, a
tempo meta event, and end-of-track — every byte hand-assembled. One event
list drives both the WebAudio preview (browsers can't play `.mid` natively,
so the preview synthesizes *the same events* the file serializes) and the
downloadable file.

## Scope (v1)

- Piano roll: 16 steps × 13 chromatic rows (C4–C5), black/white key styling
- Transport: play/stop loop via WebAudio scheduling, tempo 60–200 BPM
- Export: format-0 SMF, 480 PPQ, tempo meta from the BPM slider
- Byte readout: file size + header hex, the format made visible
- Cut from v1: velocity editing, note lengths > 1 step, multiple tracks,
  program changes, pattern persistence

## Architecture

```
pattern (16×13 grid, tempo)
  → events.ts   sorted tick events (note-offs before note-ons at equal ticks)
  → midi.ts     VLQ deltas + MThd/MTrk framing  → Uint8Array (.mid)
  → player.ts   the same events → WebAudio oscillators (preview)
```

- `src/core/vlq.ts` — variable-length quantity encoder
- `src/core/events.ts` — grid → sorted MIDI event list
- `src/core/midi.ts` — SMF serializer (the from-scratch encoder)
- `src/lib/player.ts` — WebAudio preview of the event list (browser-only)
- Core is pure and browser-free; UI is a thin shell

## Testing

- vitest, node env; VLQ known-answer vectors straight from the SMF spec
  (0x00→00, 0x7F→7F, 0x80→81 00, 0x3FFF→FF 7F, 0x0FFFFFFF→FF FF FF 7F)
- Event ordering: note-off precedes note-on at the same tick; deltas sum to
  pattern length
- Header bytes asserted: MThd, length 6, format 0, one track, division 480
- **Keystone**: encoded file parses with `midi-file` (reference parser,
  dev-dependency only) — tempo, note numbers, pairing, and tick positions
  all round-trip exactly

## Visual direction

Player piano: ivory surface, ebony ink, brass accent, punched-roll motifs;
DM Serif Display + DM Mono, oklch tokens.

## 30-second demo

Click notes on the roll → play (WebAudio renders the event list) → drag
tempo → export → drop the `.mid` into GarageBand/Logic/Ableton — the notes
land exactly where the preview played them.
