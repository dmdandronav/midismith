import { useEffect, useMemo, useRef, useState } from 'react';
import PianoRoll from './components/PianoRoll';
import { defaultGrid, emptyGrid, type Grid } from './core/events';
import { encodeMidi } from './core/midi';
import { Player } from './lib/player';

export default function App() {
  const [grid, setGrid] = useState<Grid>(defaultGrid);
  const [playing, setPlaying] = useState(false);
  const [playheadStep, setPlayheadStep] = useState<number | null>(null);
  const playerRef = useRef<Player | null>(null);
  const gridRef = useRef(grid);
  gridRef.current = grid;

  const midiBytes = useMemo(() => encodeMidi(grid), [grid]);

  useEffect(() => {
    if (!playing) return;
    const player = playerRef.current ?? new Player();
    playerRef.current = player;
    player.start(() => gridRef.current);
    let raf = 0;
    const tick = () => {
      setPlayheadStep(player.position());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      player.stop();
      setPlayheadStep(null);
    };
  }, [playing]);

  const toggle = (row: number, step: number) => {
    setGrid((g) => ({
      ...g,
      cells: g.cells.map((r, i) => (i === row ? r.map((c, j) => (j === step ? !c : c)) : r)),
    }));
  };

  const exportMidi = () => {
    const url = URL.createObjectURL(new Blob([midiBytes], { type: 'audio/midi' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'midismith-phrase.mid';
    anchor.click();
    // revoke async: Safari resolves the download's blob fetch after this task
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const headerHex = useMemo(
    () =>
      Array.from(midiBytes.subarray(0, 14))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' '),
    [midiBytes],
  );

  return (
    <main className="shell">
      <header className="masthead">
        <h1 className="wordmark">midismith</h1>
        <p className="tagline">MIDI files forged from scratch — no MIDI library</p>
      </header>

      <section className="transport panel" aria-label="Transport">
        <button type="button" className="play" aria-pressed={playing} onClick={() => setPlaying((v) => !v)}>
          {playing ? '■ stop' : '▶ play'}
        </button>
        <label className="tempo">
          <span className="control-label">tempo</span>
          <input
            type="range"
            min={60}
            max={200}
            value={grid.tempo}
            onChange={(e) => setGrid((g) => ({ ...g, tempo: Number(e.target.value) }))}
          />
          <span className="readout">{grid.tempo} bpm</span>
        </label>
        <div className="transport-actions">
          <button type="button" className="ghost" onClick={() => setGrid((g) => ({ ...emptyGrid(), tempo: g.tempo }))}>
            clear
          </button>
          <button type="button" className="ghost" onClick={() => setGrid((g) => ({ ...defaultGrid(), tempo: g.tempo }))}>
            phrase
          </button>
          <button type="button" className="export" onClick={exportMidi}>
            ⭳ export .mid
          </button>
        </div>
        <p className="byte-readout">
          {midiBytes.length.toLocaleString()} bytes — MThd: <code>{headerHex}</code>
        </p>
      </section>

      <PianoRoll grid={grid} playheadStep={playheadStep} onToggle={toggle} />

      <footer className="colophon">
        <p>
          The .mid file is assembled byte by byte — MThd and MTrk chunks, variable-length delta
          times, a tempo meta event, channel-0 note events. The preview synthesizes the identical
          event list with WebAudio, and CI parses every export with a reference MIDI parser.
        </p>
      </footer>
    </main>
  );
}
