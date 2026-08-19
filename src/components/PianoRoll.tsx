import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Sliders,
  Sparkles,
  ChevronDown,
  Music,
  ArrowUp,
  ArrowDown,
  Wand2,
  ZoomIn,
  ZoomOut,
  Layers,
  Scissors,
  Check,
} from 'lucide-react';
import { Channel, Pattern, PianoNote, ProjectState } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface PianoRollProps {
  state: ProjectState;
  currentStep: number;
  isPlaying: boolean;
  selectedChannelId: string;
  onUpdateState: (fn: (prev: ProjectState) => ProjectState) => void;
  onSelectChannel: (channelId: string) => void;
}

// Scale intervals for scale highlighting
const SCALES: Record<string, number[]> = {
  'Natural Minor (Menor Natural - Trap/Drill)': [0, 2, 3, 5, 7, 8, 10],
  'Harmonic Minor (Menor Harmônica - Dark)': [0, 2, 3, 5, 7, 8, 11],
  'Minor Pentatonic (Pentatônica Menor)': [0, 3, 5, 7, 10],
  'Major (Maior / Pop / EDM)': [0, 2, 4, 5, 7, 9, 11],
  'Dorian (Dórico / Synthwave)': [0, 2, 3, 5, 7, 9, 10],
  'Phrygian (Frígio / Trap Pesado)': [0, 1, 3, 5, 7, 8, 10],
  'Blues Scale (Blues / Lo-Fi)': [0, 3, 5, 6, 7, 10],
  'Chromatic (Todas as Notas)': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const PianoRoll: React.FC<PianoRollProps> = ({
  state,
  currentStep,
  isPlaying,
  selectedChannelId,
  onUpdateState,
  onSelectChannel,
}) => {
  const [activeTool, setActiveTool] = useState<'draw' | 'erase' | 'slice'>('draw');
  const [selectedScale, setSelectedScale] = useState<string>('Natural Minor (Menor Natural - Trap/Drill)');
  const [rootKey, setRootKey] = useState<number>(0); // 0 = C
  const [defaultDuration, setDefaultDuration] = useState<number>(2); // 2 steps = 8th note
  const [zoomX, setZoomX] = useState<number>(28); // pixel width per 16th step
  const [chordStamp, setChordStamp] = useState<string>('none');

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const activePattern =
    state.patterns.find((p) => p.id === state.currentPatternId) || state.patterns[0];
  const selectedChannel =
    state.channels.find((c) => c.id === selectedChannelId) || state.channels[0];

  const totalSteps = activePattern ? activePattern.length : 32;

  // Piano Roll Note Range: C2 (36) to C6 (84) -> 49 notes
  const MIN_NOTE = 28; // E1
  const MAX_NOTE = 84; // C6
  const totalNotes = MAX_NOTE - MIN_NOTE + 1;

  // Auto-scroll to middle notes (C4 = 60) on load
  useEffect(() => {
    if (scrollContainerRef.current) {
      const targetNoteY = (MAX_NOTE - 60) * 22;
      scrollContainerRef.current.scrollTop = Math.max(0, targetNoteY - 120);
    }
  }, []);

  const currentNotes: PianoNote[] =
    (activePattern && activePattern.pianoNotes[selectedChannel.id]) || [];

  // Helper to check if a MIDI note is in the selected scale
  const isNoteInScale = (midiNote: number): boolean => {
    const pitchClass = (midiNote - rootKey + 120) % 12;
    const intervals = SCALES[selectedScale] || SCALES['Chromatic (Todas as Notas)'];
    return intervals.includes(pitchClass);
  };

  // Helper to get chord offsets
  const getChordOffsets = (chordName: string): number[] => {
    switch (chordName) {
      case 'major':
        return [0, 4, 7];
      case 'minor':
        return [0, 3, 7];
      case 'min7':
        return [0, 3, 7, 10];
      case 'maj7':
        return [0, 4, 7, 11];
      case 'sus4':
        return [0, 5, 7];
      case 'power':
        return [0, 7, 12];
      case 'octave':
        return [0, 12];
      default:
        return [0];
    }
  };

  // Add / Delete Note on grid click
  const handleGridCellClick = (noteNumber: number, stepIndex: number) => {
    // Audition sound
    audioEngine.previewSound(selectedChannel, noteNumber);

    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const channelNotes = pat.pianoNotes[selectedChannel.id] || [];

        // Check if there's already a note at this pitch and step
        const existingIndex = channelNotes.findIndex(
          (n) => n.note === noteNumber && stepIndex >= n.startStep && stepIndex < n.startStep + n.durationSteps
        );

        if (activeTool === 'erase' || existingIndex !== -1) {
          // Remove note
          const newNotes = channelNotes.filter((_, idx) => idx !== existingIndex);
          return {
            ...pat,
            pianoNotes: { ...pat.pianoNotes, [selectedChannel.id]: newNotes },
          };
        }

        // Add note or chord
        const offsets = getChordOffsets(chordStamp);
        const addedNotes: PianoNote[] = offsets.map((off, i) => ({
          id: `note_${Date.now()}_${i}`,
          channelId: selectedChannel.id,
          note: noteNumber + off,
          startStep: stepIndex,
          durationSteps: defaultDuration,
          velocity: 0.85,
        }));

        return {
          ...pat,
          pianoNotes: {
            ...pat.pianoNotes,
            [selectedChannel.id]: [...channelNotes, ...addedNotes],
          },
        };
      });

      return { ...prev, patterns };
    });
  };

  // Transpose notes
  const handleTranspose = (semitones: number) => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const notes = (pat.pianoNotes[selectedChannel.id] || []).map((n) => ({
          ...n,
          note: Math.max(MIN_NOTE, Math.min(MAX_NOTE, n.note + semitones)),
        }));
        return {
          ...pat,
          pianoNotes: { ...pat.pianoNotes, [selectedChannel.id]: notes },
        };
      });
      return { ...prev, patterns };
    });
  };

  // Clear all notes in current channel
  const handleClearPianoRoll = () => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        return {
          ...pat,
          pianoNotes: { ...pat.pianoNotes, [selectedChannel.id]: [] },
        };
      });
      return { ...prev, patterns };
    });
  };

  // Generate Melody / Arpeggio AI Assistant
  const handleGenerateMelody = () => {
    const scaleIntervals = SCALES[selectedScale] || [0, 3, 5, 7, 10];
    const baseOctave = selectedChannel.type === '808_bass' ? 36 : 60; // C2 for bass, C4 for synth
    const newNotes: PianoNote[] = [];

    for (let step = 0; step < totalSteps; step += 2) {
      if (Math.random() > 0.3) {
        const interval = scaleIntervals[Math.floor(Math.random() * scaleIntervals.length)];
        const octaveOffset = selectedChannel.type === '808_bass' ? 0 : Math.random() > 0.6 ? 12 : 0;
        const notePitch = baseOctave + rootKey + interval + octaveOffset;
        newNotes.push({
          id: `gen_${Date.now()}_${step}`,
          channelId: selectedChannel.id,
          note: notePitch,
          startStep: step,
          durationSteps: Math.random() > 0.5 ? 2 : 4,
          velocity: 0.75 + Math.random() * 0.25,
        });
      }
    }

    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        return {
          ...pat,
          pianoNotes: { ...pat.pianoNotes, [selectedChannel.id]: newNotes },
        };
      });
      return { ...prev, patterns };
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-[#181a21] text-slate-200 overflow-hidden select-none">
      {/* Piano Roll Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-3 py-2 bg-[#13151b] border-b border-[#2d3139] gap-2">
        {/* Left: Channel Selector & Tool Selection */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Target Channel Picker */}
          <div className="flex items-center gap-1.5 bg-[#1e222a] px-2.5 py-1 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Canal:</span>
            <select
              value={selectedChannel.id}
              onChange={(e) => {
                onSelectChannel(e.target.value);
                const ch = state.channels.find((c) => c.id === e.target.value);
                if (ch) audioEngine.previewSound(ch, 60);
              }}
              className="bg-transparent text-xs font-black text-orange-400 focus:outline-none cursor-pointer max-w-[150px] truncate"
            >
              {state.channels.map((ch) => (
                <option key={ch.id} value={ch.id} className="bg-[#181a20] text-slate-200">
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tools: Draw / Erase */}
          <div className="flex items-center bg-[#1e222a] p-0.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setActiveTool('draw')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition flex items-center gap-1 ${
                activeTool === 'draw'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Desenhar / Inserir Notas"
            >
              <span>✏️ Lápis</span>
            </button>
            <button
              onClick={() => setActiveTool('erase')}
              className={`px-2.5 py-1 rounded text-xs font-bold transition flex items-center gap-1 ${
                activeTool === 'erase'
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Borracha / Excluir Notas"
            >
              <span>🗑️ Apagar</span>
            </button>
          </div>

          {/* Note Duration */}
          <div className="flex items-center gap-1 bg-[#1e222a] px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
            <span className="text-slate-400 font-bold">Duração:</span>
            <select
              value={defaultDuration}
              onChange={(e) => setDefaultDuration(parseInt(e.target.value, 10))}
              className="bg-transparent font-black text-cyan-400 focus:outline-none cursor-pointer"
            >
              <option value={1} className="bg-[#181a20]">1/16 (Curta)</option>
              <option value={2} className="bg-[#181a20]">1/8 (Normal)</option>
              <option value={4} className="bg-[#181a20]">1/4 (Longa)</option>
              <option value={8} className="bg-[#181a20]">1/2 (Sustentada)</option>
              <option value={16} className="bg-[#181a20]">1 Compasso Inteiro</option>
            </select>
          </div>

          {/* Chord Stamp Helper */}
          <div className="flex items-center gap-1 bg-[#1e222a] px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
            <span className="text-slate-400 font-bold">Acorde:</span>
            <select
              value={chordStamp}
              onChange={(e) => setChordStamp(e.target.value)}
              className="bg-transparent font-black text-amber-400 focus:outline-none cursor-pointer"
            >
              <option value="none" className="bg-[#181a20]">Nota Única</option>
              <option value="minor" className="bg-[#181a20]">Tríade Menor (m)</option>
              <option value="major" className="bg-[#181a20]">Tríade Maior (M)</option>
              <option value="min7" className="bg-[#181a20]">Menor com 7ª (m7)</option>
              <option value="maj7" className="bg-[#181a20]">Maior com 7ªM (maj7)</option>
              <option value="sus4" className="bg-[#181a20]">Suspenso (sus4)</option>
              <option value="power" className="bg-[#181a20]">Power Chord (5th)</option>
              <option value="octave" className="bg-[#181a20]">Oitavas Duplas</option>
            </select>
          </div>
        </div>

        {/* Right: Scale Highlighting & Transpose Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Scale Highlighting */}
          <div className="flex items-center gap-1 bg-[#1e222a] px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
            <span className="text-slate-400 font-bold">Escala:</span>
            <select
              value={rootKey}
              onChange={(e) => setRootKey(parseInt(e.target.value, 10))}
              className="bg-transparent font-black text-orange-400 focus:outline-none cursor-pointer"
            >
              {NOTE_NAMES.map((name, idx) => (
                <option key={name} value={idx} className="bg-[#181a20]">
                  {name}
                </option>
              ))}
            </select>
            <select
              value={selectedScale}
              onChange={(e) => setSelectedScale(e.target.value)}
              className="bg-transparent font-bold text-slate-200 focus:outline-none cursor-pointer max-w-[140px] truncate"
            >
              {Object.keys(SCALES).map((sc) => (
                <option key={sc} value={sc} className="bg-[#181a20]">
                  {sc}
                </option>
              ))}
            </select>
          </div>

          {/* Transpose +/- */}
          <div className="flex items-center gap-0.5 bg-[#1e222a] p-0.5 rounded-lg border border-slate-800 text-[10px]">
            <button
              onClick={() => handleTranspose(-1)}
              title="Transpor -1 Semitom"
              className="px-1.5 py-1 rounded hover:bg-slate-700 font-mono font-bold"
            >
              -1
            </button>
            <button
              onClick={() => handleTranspose(1)}
              title="Transpor +1 Semitom"
              className="px-1.5 py-1 rounded hover:bg-slate-700 font-mono font-bold"
            >
              +1
            </button>
            <button
              onClick={() => handleTranspose(12)}
              title="Subir 1 Oitava (+12 Semitons)"
              className="px-1.5 py-1 rounded hover:bg-slate-700 font-mono font-bold text-amber-400"
            >
              +8va
            </button>
            <button
              onClick={() => handleTranspose(-12)}
              title="Descer 1 Oitava (-12 Semitons)"
              className="px-1.5 py-1 rounded hover:bg-slate-700 font-mono font-bold text-amber-400"
            >
              -8va
            </button>
          </div>

          {/* Melody Generator */}
          <button
            onClick={handleGenerateMelody}
            title="Gerador Rápido de Melodia / Arpejo na Escala"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-sm transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gerar Melodia</span>
          </button>

          {/* Clear */}
          <button
            onClick={handleClearPianoRoll}
            title="Limpar todas as notas do Piano Roll deste canal"
            className="p-1.5 rounded-lg bg-[#242934] hover:bg-red-600/30 text-slate-400 hover:text-red-400 border border-slate-700 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Piano Roll Grid View */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-auto flex bg-[#12141a] relative select-none"
      >
        {/* Left Vertical Piano Keys Keyboard Column */}
        <div className="sticky left-0 z-20 w-16 sm:w-20 bg-[#161821] border-r border-[#2d3139] flex flex-col shadow-lg">
          {Array.from({ length: totalNotes }).map((_, idx) => {
            const midiNote = MAX_NOTE - idx;
            const noteName = NOTE_NAMES[midiNote % 12];
            const octave = Math.floor(midiNote / 12) - 1;
            const isBlackKey = noteName.includes('#');
            const inScale = isNoteInScale(midiNote);
            const isC = noteName === 'C';

            return (
              <button
                key={midiNote}
                onClick={() => audioEngine.previewSound(selectedChannel, midiNote)}
                className={`h-[22px] flex items-center justify-between px-2 text-[10px] font-bold border-b border-slate-800 transition ${
                  isBlackKey
                    ? 'bg-[#1b1e28] hover:bg-[#282d3c] text-slate-300'
                    : 'bg-[#2a2f3d] hover:bg-[#383f52] text-slate-100'
                } ${isC ? 'border-l-4 border-l-orange-500 font-black' : ''}`}
                title={`Tocar Nota ${noteName}${octave} (${midiNote})`}
              >
                <span className={inScale ? 'text-amber-300' : 'text-slate-400'}>
                  {noteName}
                  {octave}
                </span>
                {inScale && <span className="w-1 h-1 rounded-full bg-amber-400" />}
              </button>
            );
          })}
        </div>

        {/* Right Horizontal Grid & Notes */}
        <div
          className="flex-1 relative"
          style={{ width: `${totalSteps * zoomX}px`, minWidth: '100%' }}
        >
          {/* Playhead line */}
          {isPlaying && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-orange-400 shadow-md shadow-orange-500/80 z-30 pointer-events-none transition-all duration-75"
              style={{ left: `${(currentStep % totalSteps) * zoomX}px` }}
            />
          )}

          {/* Grid Rows for each note */}
          {Array.from({ length: totalNotes }).map((_, rowIdx) => {
            const midiNote = MAX_NOTE - rowIdx;
            const noteName = NOTE_NAMES[midiNote % 12];
            const isBlack = noteName.includes('#');
            const inScale = isNoteInScale(midiNote);
            const isC = noteName === 'C';

            return (
              <div
                key={midiNote}
                className={`h-[22px] flex border-b border-[#232733] ${
                  isC
                    ? 'bg-[#1d212b]'
                    : inScale
                    ? isBlack
                      ? 'bg-[#161821]'
                      : 'bg-[#1b1e27]'
                    : isBlack
                    ? 'bg-[#111319]'
                    : 'bg-[#14161f]'
                }`}
              >
                {Array.from({ length: totalSteps }).map((_, stepIdx) => {
                  const isBeatStart = stepIdx % 4 === 0;
                  const isBarStart = stepIdx % 16 === 0;

                  return (
                    <div
                      key={stepIdx}
                      onClick={() => handleGridCellClick(midiNote, stepIdx)}
                      style={{ width: `${zoomX}px` }}
                      className={`h-full flex-shrink-0 border-r transition-colors hover:bg-orange-500/20 cursor-pointer ${
                        isBarStart
                          ? 'border-r-[#3e4658]'
                          : isBeatStart
                          ? 'border-r-[#2d3342]'
                          : 'border-r-[#1f232e]'
                      }`}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* Rendered Piano Notes overlay */}
          {currentNotes.map((note) => {
            const rowFromTop = MAX_NOTE - note.note;
            if (rowFromTop < 0 || rowFromTop >= totalNotes) return null;

            const noteY = rowFromTop * 22;
            const noteX = note.startStep * zoomX;
            const noteW = Math.max(zoomX - 2, note.durationSteps * zoomX - 2);

            return (
              <div
                key={note.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeTool === 'erase') {
                    handleGridCellClick(note.note, note.startStep);
                  } else {
                    audioEngine.previewSound(selectedChannel, note.note);
                  }
                }}
                style={{
                  top: `${noteY + 2}px`,
                  left: `${noteX + 1}px`,
                  width: `${noteW}px`,
                  height: '18px',
                  backgroundColor: selectedChannel.color,
                }}
                className="absolute rounded shadow-md flex items-center justify-between px-1 text-[9px] font-black text-slate-950 truncate hover:brightness-125 transition-all z-10 cursor-pointer ring-1 ring-white/30"
                title={`Nota: ${NOTE_NAMES[note.note % 12]}${Math.floor(note.note / 12) - 1} | Início: Passo ${note.startStep + 1} | Duração: ${note.durationSteps} passos`}
              >
                <span>
                  {NOTE_NAMES[note.note % 12]}
                  {Math.floor(note.note / 12) - 1}
                </span>
                {noteW > 40 && <span className="opacity-75 font-mono">{note.durationSteps}p</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
