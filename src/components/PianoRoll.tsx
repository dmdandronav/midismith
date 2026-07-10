import { NOTE_ROWS, isBlackKey, rowNote, type Grid } from '../core/events';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const noteName = (note: number) => `${NOTE_NAMES[note % 12]}${Math.floor(note / 12) - 1}`;

interface PianoRollProps {
  grid: Grid;
  playheadStep: number | null;
  onToggle: (row: number, step: number) => void;
}

export default function PianoRoll({ grid, playheadStep, onToggle }: PianoRollProps) {
  return (
    <section className="roll panel" aria-label="Piano roll">
      {Array.from({ length: NOTE_ROWS }, (_, row) => {
        const note = rowNote(row);
        const black = isBlackKey(note);
        return (
          <div className={`roll-row ${black ? 'black-row' : ''}`} key={note}>
            <span className={`key ${black ? 'key-black' : 'key-white'}`}>{noteName(note)}</span>
            {grid.cells[row].map((on, step) => (
              <button
                key={step}
                type="button"
                className={[
                  'hole',
                  on ? 'punched' : '',
                  step === playheadStep ? 'lit' : '',
                  step % 4 === 0 ? 'bar' : '',
                ].join(' ')}
                aria-pressed={on}
                aria-label={`${noteName(note)} step ${step + 1}`}
                onClick={() => onToggle(row, step)}
              />
            ))}
          </div>
        );
      })}
    </section>
  );
}
