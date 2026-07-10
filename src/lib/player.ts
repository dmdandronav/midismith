import { GATE_TICKS, PPQ, STEPS, buildEvents, patternTicks, type Grid } from '../core/events';

interface LoopWindow {
  start: number;
  duration: number;
}

const LOOKAHEAD_S = 0.3;
const VOICE_GAIN = 0.16;

/**
 * WebAudio preview of the event list — browsers can't play .mid natively, so
 * we synthesize the exact events the encoder serializes. Reads the grid
 * through a callback at each loop boundary, so edits land on the next pass
 * without interrupting playback.
 */
export class Player {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private loops: LoopWindow[] = [];
  private nextLoopStart = 0;

  start(getGrid: () => Grid): void {
    this.stop();
    const ctx = new AudioContext();
    this.ctx = ctx;
    if (ctx.state !== 'running') void ctx.resume();
    this.nextLoopStart = ctx.currentTime + 0.08;

    const scheduleLoop = () => {
      const grid = getGrid();
      const secPerTick = 60 / (grid.tempo * PPQ);
      const duration = patternTicks() * secPerTick;
      // skip stale windows (throttled background timers) instead of replaying them
      const start = Math.max(this.nextLoopStart, ctx.currentTime + 0.05);
      this.nextLoopStart = start;
      for (const event of buildEvents(grid)) {
        if (event.type !== 'noteOn') continue;
        this.scheduleVoice(ctx, event.note, start + event.tick * secPerTick, GATE_TICKS * secPerTick);
      }
      this.loops.push({ start, duration });
      if (this.loops.length > 4) this.loops.shift();
      this.nextLoopStart = start + duration;
    };

    scheduleLoop();
    this.timer = setInterval(() => {
      if (this.nextLoopStart - ctx.currentTime < LOOKAHEAD_S) scheduleLoop();
    }, 100);
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    void this.ctx?.close();
    this.ctx = null;
    this.loops = [];
  }

  /** Current step index for the playhead, or null when idle. */
  position(): number | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    const now = ctx.currentTime;
    const active = this.loops.find((l) => now >= l.start && now < l.start + l.duration);
    if (!active) return null;
    return Math.floor(((now - active.start) / active.duration) * STEPS) % STEPS;
  }

  private scheduleVoice(ctx: AudioContext, note: number, at: number, gateS: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(VOICE_GAIN, at + 0.008);
    gain.gain.setValueAtTime(VOICE_GAIN, at + gateS);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + gateS + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + gateS + 0.1);
  }
}
