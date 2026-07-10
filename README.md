# midismith ♩

**Piano-roll patterns forged into real `.mid` files — no MIDI library.**

midismith is a browser piano roll whose export path is built entirely from
scratch: MThd/MTrk chunk framing, **variable-length-quantity** delta times,
channel note events, a tempo meta event, and end-of-track — every byte
hand-assembled into a format-0 Standard MIDI File.

Browsers can't play `.mid` natively, so the preview does the honest thing:
it synthesizes **the exact event list the encoder serializes** with WebAudio.
What you hear is the event stream that lands in the file.

## 30-second demo

1. `npm install && npm run dev`
2. Hit **play** — a pre-seeded C-major phrase loops instantly
3. Punch notes on the roll; edits land on the next loop pass without stopping
4. Drag the tempo — the file's tempo meta event follows the slider
5. **⭳ export .mid**, then drop the file into GarageBand, Logic, or Ableton —
   the notes land exactly where the preview played them

## What's forged from scratch

| Layer | Implementation |
|-------|----------------|
| **VLQ** | 7-bits-per-byte delta times, continuation-bit encoding, spec vectors tested |
| **Events** | grid → sorted tick list, note-offs before note-ons at equal ticks |
| **SMF** | MThd (format 0, 480 PPQ), MTrk with byte-exact length, tempo meta `FF 51 03`, EOT `FF 2F 00` |
| **Preview** | WebAudio lookahead scheduler over the same event list |

The only MIDI dependency is `midi-file` — a **dev-dependency** used in tests
to parse our output and prove tempo, note numbers, tick positions, and
pairing all round-trip exactly.

## Develop

```bash
npm install
npm run dev     # vite dev server
npm test        # 25 vitest specs
npm run lint    # eslint
npm run build   # tsc --noEmit && vite build
```

## Architecture

```
grid (16 steps × 13 chromatic rows, tempo)
  → core/events.ts   sorted tick events
  → core/midi.ts     VLQ deltas + chunk framing   → Uint8Array (.mid)
  → lib/player.ts    the same events → WebAudio   (preview)
```

Core is pure TypeScript with zero browser APIs — it runs headless in CI. The
player reads the grid through a callback at each loop boundary, so edits and
tempo changes apply seamlessly on the next pass.

MIT © dmdandronav
