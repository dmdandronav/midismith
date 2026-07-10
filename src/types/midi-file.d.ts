declare module 'midi-file' {
  export interface ParsedEvent {
    deltaTime: number;
    type: string;
    noteNumber?: number;
    velocity?: number;
    channel?: number;
    microsecondsPerBeat?: number;
  }
  export interface ParsedMidi {
    header: { format: number; numTracks: number; ticksPerBeat?: number };
    tracks: ParsedEvent[][];
  }
  export function parseMidi(data: Uint8Array): ParsedMidi;
}
