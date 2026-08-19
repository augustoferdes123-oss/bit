import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Volume2,
  Copy,
  Layers,
  Sparkles,
  Scissors,
  Check,
} from 'lucide-react';
import { Pattern, PlaylistClip, PlaylistTrack, ProjectState } from '../types';

interface PlaylistArrangerProps {
  state: ProjectState;
  currentSongBar: number;
  currentStep: number;
  isPlaying: boolean;
  onUpdateState: (fn: (prev: ProjectState) => ProjectState) => void;
}

export const PlaylistArranger: React.FC<PlaylistArrangerProps> = ({
  state,
  currentSongBar,
  currentStep,
  isPlaying,
  onUpdateState,
}) => {
  const [selectedPatternId, setSelectedPatternId] = useState<string>(
    state.currentPatternId || state.patterns[0]?.id
  );
  const [clipDurationBars, setClipDurationBars] = useState<number>(2);
  const [totalBars, setTotalBars] = useState<number>(24);

  const barWidth = 60; // pixel width per musical bar (16 steps)

  // Toggle or place pattern clip on track at clicked bar
  const handleTimelineCellClick = (trackIndex: number, startBar: number) => {
    onUpdateState((prev) => {
      // Check if there is an existing clip overlapping this bar on this track
      const existingIndex = prev.playlist.findIndex(
        (c) =>
          c.trackIndex === trackIndex &&
          startBar >= c.startBar &&
          startBar < c.startBar + c.durationBars
      );

      if (existingIndex !== -1) {
        // Remove existing clip
        const newPlaylist = prev.playlist.filter((_, i) => i !== existingIndex);
        return { ...prev, playlist: newPlaylist };
      }

      // Add new pattern clip
      const pat = prev.patterns.find((p) => p.id === selectedPatternId);
      const newClip: PlaylistClip = {
        id: `clip_${Date.now()}_${Math.random()}`,
        patternId: selectedPatternId,
        trackIndex,
        startBar,
        durationBars: clipDurationBars,
        color: pat?.color || '#f97316',
      };

      return { ...prev, playlist: [...prev.playlist, newClip] };
    });
  };

  // Add more bars to timeline
  const handleAddBars = () => {
    setTotalBars((prev) => prev + 8);
  };

  // Quick structure template generator (Intro -> Verse -> Drop -> Outro)
  const handleGenerateArrangement = () => {
    if (state.patterns.length === 0) return;
    const p1 = state.patterns[0]?.id;
    const p2 = state.patterns[1]?.id || p1;
    const p3 = state.patterns[2]?.id || p1;

    const newPlaylist: PlaylistClip[] = [
      // Intro (Bars 0-4)
      { id: 'arr_1', patternId: p2, trackIndex: 2, startBar: 0, durationBars: 4, color: '#8b5cf6' },
      // Verse (Bars 4-12)
      { id: 'arr_2', patternId: p1, trackIndex: 0, startBar: 4, durationBars: 4, color: '#f97316' },
      { id: 'arr_3', patternId: p1, trackIndex: 0, startBar: 8, durationBars: 4, color: '#f97316' },
      { id: 'arr_4', patternId: p2, trackIndex: 2, startBar: 4, durationBars: 8, color: '#8b5cf6' },
      // Drop / Chorus (Bars 12-20)
      { id: 'arr_5', patternId: p3, trackIndex: 0, startBar: 12, durationBars: 4, color: '#ec4899' },
      { id: 'arr_6', patternId: p3, trackIndex: 0, startBar: 16, durationBars: 4, color: '#ec4899' },
      { id: 'arr_7', patternId: p1, trackIndex: 1, startBar: 12, durationBars: 8, color: '#06b6d4' },
      { id: 'arr_8', patternId: p2, trackIndex: 2, startBar: 12, durationBars: 8, color: '#8b5cf6' },
    ];

    onUpdateState((prev) => ({
      ...prev,
      playlist: newPlaylist,
      mode: 'SONG',
    }));
  };

  return (
    <div className="flex-1 flex flex-col bg-[#181a21] text-slate-200 overflow-hidden select-none">
      {/* Arranger Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-3 py-2 bg-[#13151b] border-b border-[#2d3139] gap-2">
        {/* Left: Pattern Painter Selection */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] text-slate-400 font-bold uppercase">Padrão para Pintar:</span>
          <div className="flex items-center gap-1">
            {state.patterns.map((pat) => (
              <button
                key={pat.id}
                onClick={() => setSelectedPatternId(pat.id)}
                style={{
                  borderColor: selectedPatternId === pat.id ? pat.color : '#2d3340',
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 border ${
                  selectedPatternId === pat.id
                    ? 'bg-[#252a36] text-white shadow-sm'
                    : 'bg-[#181a20] text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pat.color }} />
                <span>{pat.name}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#1e222a] px-2 py-1 rounded-lg border border-slate-800 text-[11px]">
            <span className="text-slate-400 font-bold">Duração do Bloco:</span>
            <select
              value={clipDurationBars}
              onChange={(e) => setClipDurationBars(parseInt(e.target.value, 10))}
              className="bg-transparent font-black text-cyan-400 focus:outline-none cursor-pointer"
            >
              <option value={1} className="bg-[#181a20]">1 Compasso</option>
              <option value={2} className="bg-[#181a20]">2 Compassos</option>
              <option value={4} className="bg-[#181a20]">4 Compassos</option>
              <option value={8} className="bg-[#181a20]">8 Compassos</option>
            </select>
          </div>
        </div>

        {/* Right Tools */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleGenerateArrangement}
            title="Montar automaticamente estrutura de música (Intro, Verso, Drop)"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold shadow-sm transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gerar Arranjo da Música</span>
          </button>

          <button
            onClick={() => onUpdateState((prev) => ({ ...prev, playlist: [] }))}
            title="Limpar Arranjo"
            className="p-1.5 rounded-lg bg-[#242934] hover:bg-red-600/30 text-slate-400 hover:text-red-400 border border-slate-700 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Playlist Grid Container */}
      <div className="flex-1 overflow-auto flex bg-[#12141a] relative select-none">
        {/* Left Track Headers Column */}
        <div className="sticky left-0 z-20 w-44 sm:w-52 bg-[#161821] border-r border-[#2d3139] flex flex-col shadow-xl">
          {/* Top-left corner box (Timeline Header) */}
          <div className="h-8 bg-[#13151b] border-b border-slate-800 flex items-center px-3 text-[10px] font-black uppercase text-slate-400">
            FAIXAS DA MÚSICA
          </div>

          {/* Track rows */}
          {state.playlistTracks.map((track, trackIdx) => (
            <div
              key={track.id}
              className="h-16 border-b border-[#242835] bg-[#1a1d27] px-2.5 flex flex-col justify-center gap-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200 truncate">{track.name}</span>
                {/* Mute Button */}
                <button
                  onClick={() => {
                    onUpdateState((prev) => ({
                      ...prev,
                      playlistTracks: prev.playlistTracks.map((t, i) =>
                        i === trackIdx ? { ...t, muted: !t.muted } : t
                      ),
                    }));
                  }}
                  className={`w-3 h-3 rounded-full transition border ${
                    !track.muted
                      ? 'bg-emerald-400 border-emerald-300 shadow-sm shadow-emerald-400/50'
                      : 'bg-slate-700 border-slate-600'
                  }`}
                  title={track.muted ? 'Desmutar Faixa' : 'Mutar Faixa'}
                />
              </div>

              {/* Volume Slider */}
              <div className="flex items-center gap-1.5 text-[9px] text-slate-500 font-bold">
                <span>VOL</span>
                <input
                  type="range"
                  min="0"
                  max="1.2"
                  step="0.05"
                  value={track.volume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    onUpdateState((prev) => ({
                      ...prev,
                      playlistTracks: prev.playlistTracks.map((t, i) =>
                        i === trackIdx ? { ...t, volume: v } : t
                      ),
                    }));
                  }}
                  className="w-20 accent-orange-500 cursor-pointer h-1"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Right Timeline Grid with Bars and Clips */}
        <div
          className="flex-1 relative flex flex-col"
          style={{ width: `${totalBars * barWidth}px`, minWidth: '100%' }}
        >
          {/* Top Timeline Bar Ruler */}
          <div className="h-8 bg-[#13151b] border-b border-[#2d3139] flex sticky top-0 z-10">
            {Array.from({ length: totalBars }).map((_, barIdx) => (
              <div
                key={barIdx}
                style={{ width: `${barWidth}px` }}
                className="h-full border-r border-[#262b38] flex items-center justify-between px-1 text-[10px] font-mono font-bold text-slate-400"
              >
                <span>{barIdx + 1}</span>
                {barIdx % 4 === 0 && <span className="text-[8px] text-orange-400">●</span>}
              </div>
            ))}
          </div>

          {/* Song Playhead Marker */}
          {isPlaying && state.mode === 'SONG' && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-orange-400 shadow-lg shadow-orange-500/90 z-30 pointer-events-none transition-all duration-75"
              style={{
                left: `${(currentSongBar + (currentStep % 16) / 16) * barWidth}px`,
              }}
            />
          )}

          {/* Timeline Tracks Grid Rows */}
          {state.playlistTracks.map((_, trackIdx) => (
            <div
              key={trackIdx}
              className="h-16 flex border-b border-[#242835] bg-[#14161f] hover:bg-[#181b24] transition-colors relative"
            >
              {Array.from({ length: totalBars }).map((_, barIdx) => (
                <div
                  key={barIdx}
                  onClick={() => handleTimelineCellClick(trackIdx, barIdx)}
                  style={{ width: `${barWidth}px` }}
                  className={`h-full border-r border-[#202430] hover:bg-orange-500/10 cursor-pointer ${
                    barIdx % 4 === 0 ? 'border-r-[#333a4d]' : ''
                  }`}
                />
              ))}
            </div>
          ))}

          {/* Pattern Clips rendered on top */}
          {state.playlist.map((clip) => {
            const pat = state.patterns.find((p) => p.id === clip.patternId);
            const clipX = clip.startBar * barWidth;
            const clipW = clip.durationBars * barWidth;
            const clipY = 32 + clip.trackIndex * 64; // 32px ruler + track height 64px

            return (
              <div
                key={clip.id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTimelineCellClick(clip.trackIndex, clip.startBar);
                }}
                style={{
                  top: `${clipY + 4}px`,
                  left: `${clipX + 1}px`,
                  width: `${clipW - 2}px`,
                  height: '56px',
                  backgroundColor: clip.color || pat?.color || '#f97316',
                }}
                className="absolute rounded-md shadow-lg flex flex-col justify-between p-1.5 text-slate-950 hover:brightness-110 transition-all cursor-pointer ring-1 ring-white/30 z-10"
                title={`Padrão: ${pat?.name || 'Pattern'} | Compasso ${clip.startBar + 1} a ${
                  clip.startBar + clip.durationBars
                } (Clique para remover)`}
              >
                <div className="flex items-center justify-between font-black text-xs">
                  <span className="truncate">{pat?.name || 'Pattern'}</span>
                  <span className="text-[9px] bg-black/30 px-1 rounded text-white font-mono">
                    {clip.durationBars} comp
                  </span>
                </div>

                {/* Mini waveform / step visual preview inside clip */}
                <div className="flex items-center gap-0.5 opacity-60">
                  {Array.from({ length: Math.min(24, clip.durationBars * 6) }).map((_, i) => (
                    <div
                      key={i}
                      style={{ height: `${8 + ((i * 7) % 18)}px` }}
                      className="w-1 bg-black/40 rounded-xs"
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
