import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  ChevronLeft,
  ChevronRight,
  Music,
  Grid,
} from 'lucide-react';
import { Channel, ProjectState } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface VirtualKeyboardProps {
  state: ProjectState;
  onClose: () => void;
  selectedChannelId: string;
  onSelectChannel: (channelId: string) => void;
}

const KEYBOARD_MAP: Record<string, number> = {
  // Octave 1
  a: 0,  // C
  w: 1,  // C#
  s: 2,  // D
  e: 3,  // D#
  d: 4,  // E
  f: 5,  // F
  t: 6,  // F#
  g: 7,  // G
  y: 8,  // G#
  h: 9,  // A
  u: 10, // A#
  j: 11, // B
  k: 12, // C+1
  o: 13, // C#+1
  l: 14, // D+1
  p: 15, // D#+1
  ç: 16, // E+1
  ';': 16,
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  state,
  onClose,
  selectedChannelId,
  onSelectChannel,
}) => {
  const [octaveOffset, setOctaveOffset] = useState<number>(4); // Base C4 = 60
  const [activeNotes, setActiveNotes] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'keys' | 'pads'>('keys');

  const selectedChannel =
    state.channels.find((c) => c.id === selectedChannelId) || state.channels[0];

  const baseNote = octaveOffset * 12; // e.g. 4 * 12 = 48 (C3) or 60 (C4)

  // Listen to computer keyboard keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      if (key in KEYBOARD_MAP) {
        const offset = KEYBOARD_MAP[key];
        const note = baseNote + offset;
        audioEngine.previewSound(selectedChannel, note);
        setActiveNotes((prev) => [...prev, note]);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key in KEYBOARD_MAP) {
        const offset = KEYBOARD_MAP[key];
        const note = baseNote + offset;
        setActiveNotes((prev) => prev.filter((n) => n !== note));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedChannel, baseNote]);

  const handleTriggerNote = (noteNumber: number) => {
    audioEngine.previewSound(selectedChannel, noteNumber);
    setActiveNotes((prev) => [...prev, noteNumber]);
    setTimeout(() => {
      setActiveNotes((prev) => prev.filter((n) => n !== noteNumber));
    }, 180);
  };

  const handleTriggerChannel = (channel: Channel) => {
    audioEngine.previewSound(channel);
  };

  return (
    <div className="bg-[#14161d] border-t border-[#2d3139] p-3 text-slate-200 select-none shadow-2xl flex flex-col gap-2">
      {/* Header controls */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <span className="text-xs font-black uppercase tracking-wider text-orange-400 flex items-center gap-1">
            <Music className="w-3.5 h-3.5" />
            Teclado Musical Virtual & Finger Drumming
          </span>

          {/* Mode Switch (Keys vs Pads) */}
          <div className="flex items-center bg-[#1e222a] p-0.5 rounded-lg border border-slate-800 text-[11px] font-bold">
            <button
              onClick={() => setViewMode('keys')}
              className={`px-2.5 py-1 rounded transition ${
                viewMode === 'keys' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Piano / Teclas
            </button>
            <button
              onClick={() => setViewMode('pads')}
              className={`px-2.5 py-1 rounded transition ${
                viewMode === 'pads' ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pads de Bateria
            </button>
          </div>

          {/* Channel Picker */}
          <div className="flex items-center gap-1 bg-[#1e222a] px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-500 font-bold">Instrumento:</span>
            <select
              value={selectedChannel.id}
              onChange={(e) => onSelectChannel(e.target.value)}
              className="bg-transparent font-black text-cyan-400 focus:outline-none cursor-pointer"
            >
              {state.channels.map((ch) => (
                <option key={ch.id} value={ch.id} className="bg-[#181a20]">
                  {ch.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Octave Shift & Close Button */}
        <div className="flex items-center gap-2">
          {viewMode === 'keys' && (
            <div className="flex items-center gap-1 bg-[#1e222a] px-2 py-0.5 rounded-lg border border-slate-800 text-xs">
              <span className="text-slate-500 font-bold text-[10px]">OITAVA:</span>
              <button
                onClick={() => setOctaveOffset((o) => Math.max(1, o - 1))}
                className="p-1 hover:text-white"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono font-black text-amber-400 px-1">C{octaveOffset}</span>
              <button
                onClick={() => setOctaveOffset((o) => Math.min(6, o + 1))}
                className="p-1 hover:text-white"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#232730] hover:bg-[#2d3240] text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Keyboard View */}
      {viewMode === 'keys' ? (
        <div className="flex justify-center overflow-x-auto py-1">
          <div className="relative flex h-28 max-w-full">
            {/* White Keys */}
            {Array.from({ length: 17 }).map((_, i) => {
              const semitoneMap = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26, 28];
              const noteNum = baseNote + semitoneMap[i];
              const isPressed = activeNotes.includes(noteNum);
              const noteName = NOTE_NAMES[noteNum % 12];
              const isC = noteName === 'C';

              return (
                <button
                  key={i}
                  onMouseDown={() => handleTriggerNote(noteNum)}
                  className={`w-9 sm:w-11 h-28 rounded-b-md border border-slate-400/30 flex flex-col justify-end items-center pb-2 text-[10px] font-bold shadow-md transition-all active:scale-[0.98] ${
                    isPressed
                      ? 'bg-orange-400 text-slate-950 translate-y-0.5'
                      : 'bg-gradient-to-b from-slate-100 to-slate-200 hover:from-white hover:to-slate-100 text-slate-800'
                  } ${isC ? 'border-b-4 border-b-orange-500' : ''}`}
                >
                  <span>{noteName}</span>
                </button>
              );
            })}

            {/* Black Keys overlaid */}
            {[
              { index: 0, offset: 1, pos: 'left-[22px] sm:left-[28px]' },
              { index: 1, offset: 3, pos: 'left-[58px] sm:left-[72px]' },
              { index: 3, offset: 6, pos: 'left-[130px] sm:left-[160px]' },
              { index: 4, offset: 8, pos: 'left-[166px] sm:left-[204px]' },
              { index: 5, offset: 10, pos: 'left-[202px] sm:left-[248px]' },
              { index: 7, offset: 13, pos: 'left-[274px] sm:left-[336px]' },
              { index: 8, offset: 15, pos: 'left-[310px] sm:left-[380px]' },
              { index: 10, offset: 18, pos: 'left-[382px] sm:left-[468px]' },
              { index: 11, offset: 20, pos: 'left-[418px] sm:left-[512px]' },
              { index: 12, offset: 22, pos: 'left-[454px] sm:left-[556px]' },
            ].map((bk, i) => {
              const noteNum = baseNote + bk.offset;
              const isPressed = activeNotes.includes(noteNum);
              const noteName = NOTE_NAMES[noteNum % 12];

              return (
                <button
                  key={i}
                  onMouseDown={() => handleTriggerNote(noteNum)}
                  className={`absolute top-0 w-6 sm:w-7 h-16 rounded-b-md z-10 text-[8px] font-bold shadow-lg transition-all active:scale-[0.98] flex flex-col justify-end items-center pb-1 ${
                    bk.pos
                  } ${
                    isPressed
                      ? 'bg-orange-500 text-white'
                      : 'bg-gradient-to-b from-[#1a1d24] to-[#0d0e12] hover:bg-[#252a36] text-slate-300 border border-slate-700'
                  }`}
                >
                  <span>{noteName}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Drum Pads View */
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 py-1 max-w-4xl mx-auto w-full">
          {state.channels.slice(0, 8).map((ch) => (
            <button
              key={ch.id}
              onClick={() => handleTriggerChannel(ch)}
              style={{ borderColor: ch.color }}
              className="h-20 rounded-xl bg-[#1e222e] hover:bg-[#282d3c] active:scale-95 border-2 flex flex-col items-center justify-center p-2 text-center transition shadow-lg"
            >
              <span className="w-3 h-3 rounded-full mb-1" style={{ backgroundColor: ch.color }} />
              <span className="text-xs font-black text-slate-100 truncate max-w-[80px]">
                {ch.name}
              </span>
              <span className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">PAD</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
