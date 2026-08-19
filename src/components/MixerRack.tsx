import React, { useState, useEffect } from 'react';
import {
  Volume2,
  Sliders,
  Sparkles,
  Zap,
  Activity,
  RotateCcw,
} from 'lucide-react';
import { MixerChannel, ProjectState } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface MixerRackProps {
  state: ProjectState;
  isPlaying: boolean;
  onUpdateState: (fn: (prev: ProjectState) => ProjectState) => void;
}

export const MixerRack: React.FC<MixerRackProps> = ({
  state,
  isPlaying,
  onUpdateState,
}) => {
  const [selectedTrackId, setSelectedTrackId] = useState<number>(1);
  const [meterLevels, setMeterLevels] = useState<Record<number, number>>({});

  // Real-time VU Meters monitoring
  useEffect(() => {
    let animId: number;
    const dataArray = new Uint8Array(32);

    const updateMeters = () => {
      const newLevels: Record<number, number> = {};

      // Master meter
      const masterAnalyser = audioEngine.getMasterAnalyser();
      if (masterAnalyser && isPlaying) {
        masterAnalyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += dataArray[i];
        newLevels[0] = Math.min(100, Math.round((sum / (16 * 255)) * 130));
      } else {
        newLevels[0] = 0;
      }

      // Track meters 1-8
      for (let i = 1; i <= 8; i++) {
        const trAnalyser = audioEngine.getChannelAnalyser(i);
        if (trAnalyser && isPlaying) {
          trAnalyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let j = 0; j < 8; j++) sum += dataArray[j];
          newLevels[i] = Math.min(100, Math.round((sum / (8 * 255)) * 140));
        } else {
          newLevels[i] = 0;
        }
      }

      setMeterLevels(newLevels);
      animId = requestAnimationFrame(updateMeters);
    };

    updateMeters();
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  // Sync mixer changes to Web Audio engine
  const updateMixerChannel = (trackId: number, changes: Partial<MixerChannel>) => {
    onUpdateState((prev) => {
      const newMixer = prev.mixer.map((m) => (m.id === trackId ? { ...m, ...changes } : m));
      audioEngine.updateMixerSettings(newMixer, prev.masterVolume);
      return { ...prev, mixer: newMixer };
    });
  };

  const selectedMixerTrack =
    state.mixer.find((m) => m.id === selectedTrackId) || state.mixer[0];

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-[#181a21] text-slate-200 overflow-hidden select-none">
      {/* Left: 9 Mixer Strips Rack (Master + Tracks 1-8) */}
      <div className="flex-1 overflow-x-auto p-3 sm:p-4 flex items-stretch gap-2 bg-[#12141a]">
        {state.mixer.map((track) => {
          const isMaster = track.id === 0;
          const isSelected = selectedTrackId === track.id;
          const level = meterLevels[track.id] || 0;

          return (
            <div
              key={track.id}
              onClick={() => setSelectedTrackId(track.id)}
              className={`flex-shrink-0 w-20 sm:w-24 rounded-xl flex flex-col justify-between p-2.5 transition border cursor-pointer ${
                isSelected
                  ? 'bg-[#222733] border-orange-500 shadow-lg shadow-orange-500/20'
                  : isMaster
                  ? 'bg-[#1e222c] border-amber-500/40'
                  : 'bg-[#1a1d26] border-[#292e3b] hover:bg-[#20242f]'
              }`}
            >
              {/* Channel Label & Track Number */}
              <div className="text-center pb-1 border-b border-slate-800">
                <div
                  className={`text-[9px] font-black uppercase tracking-wider ${
                    isMaster ? 'text-amber-400' : 'text-slate-400'
                  }`}
                >
                  {isMaster ? 'MASTER' : `INSERIR ${track.id}`}
                </div>
                <div className="text-[11px] font-extrabold text-slate-100 truncate mt-0.5">
                  {track.name}
                </div>
              </div>

              {/* Pan Knob mini */}
              <div className="flex flex-col items-center my-1.5" title={`Pan: ${track.pan}`}>
                <span className="text-[8px] text-slate-500 font-bold uppercase">PAN</span>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.1"
                  value={track.pan}
                  onChange={(e) => updateMixerChannel(track.id, { pan: parseFloat(e.target.value) })}
                  className="w-14 accent-cyan-400 cursor-pointer h-1"
                />
              </div>

              {/* Main Fader & Peak Meter Level visual */}
              <div className="flex-1 flex items-center justify-center gap-2 py-2 min-h-[140px]">
                {/* Vertical Volume Fader */}
                <div className="relative h-full flex items-center justify-center">
                  <input
                    type="range"
                    min="0"
                    max="1.3"
                    step="0.05"
                    value={track.volume}
                    onChange={(e) =>
                      updateMixerChannel(track.id, { volume: parseFloat(e.target.value) })
                    }
                    className="h-32 accent-orange-500 cursor-pointer -rotate-90 origin-center"
                  />
                </div>

                {/* Vertical LED Peak Meter */}
                <div className="w-3.5 h-32 bg-[#0c0d12] rounded-full p-0.5 flex flex-col-reverse overflow-hidden border border-slate-800">
                  <div
                    style={{ height: `${level}%` }}
                    className={`w-full rounded-full transition-all duration-75 ${
                      level > 85
                        ? 'bg-gradient-to-t from-emerald-500 via-yellow-400 to-red-500'
                        : level > 60
                        ? 'bg-gradient-to-t from-emerald-500 to-yellow-400'
                        : 'bg-emerald-500'
                    }`}
                  />
                </div>
              </div>

              {/* Volume Value in dB / % */}
              <div className="text-center font-mono text-[10px] text-slate-400 font-bold my-1">
                {Math.round(track.volume * 100)}%
              </div>

              {/* Mute Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateMixerChannel(track.id, { muted: !track.muted });
                }}
                className={`py-1 rounded text-[10px] font-black transition border ${
                  !track.muted
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-red-500/20 text-red-400 border-red-500/40'
                }`}
              >
                {track.muted ? 'MUTE' : 'ON'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Right: Selected Track FX Slot Rack & Parametric Equalizer */}
      <div className="w-full md:w-80 bg-[#161821] border-t md:border-t-0 md:border-l border-[#2d3139] p-4 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-4">
          {/* Header of selected track */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500">Efeitos do Canal</span>
              <h3 className="text-sm font-black text-orange-400">
                {selectedMixerTrack.id === 0
                  ? 'Master Bus (Geral)'
                  : `Canal ${selectedMixerTrack.id} - ${selectedMixerTrack.name}`}
              </h3>
            </div>
            <Sliders className="w-4 h-4 text-slate-400" />
          </div>

          {/* 3-Band Parametric Equalizer */}
          <div className="bg-[#1c202a] p-3 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                Equalizador Paramétrico (EQ)
              </span>
              <button
                onClick={() =>
                  updateMixerChannel(selectedMixerTrack.id, {
                    eqLow: 0,
                    eqMid: 0,
                    eqHigh: 0,
                  })
                }
                title="Resetar EQ"
                className="text-[10px] text-slate-400 hover:text-white"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            {/* Low Freq (Grave / Bass) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                <span>GRAVES (Low Shelf 200Hz)</span>
                <span className="text-cyan-400">{selectedMixerTrack.eqLow.toFixed(1)} dB</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={selectedMixerTrack.eqLow}
                onChange={(e) =>
                  updateMixerChannel(selectedMixerTrack.id, { eqLow: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400 cursor-pointer h-1.5"
              />
            </div>

            {/* Mid Freq (Médios / Body) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                <span>MÉDIOS (Peak 1.2kHz)</span>
                <span className="text-amber-400">{selectedMixerTrack.eqMid.toFixed(1)} dB</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={selectedMixerTrack.eqMid}
                onChange={(e) =>
                  updateMixerChannel(selectedMixerTrack.id, { eqMid: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-400 cursor-pointer h-1.5"
              />
            </div>

            {/* High Freq (Agudos / Air) */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                <span>AGUDOS (High Shelf 6kHz)</span>
                <span className="text-rose-400">{selectedMixerTrack.eqHigh.toFixed(1)} dB</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={selectedMixerTrack.eqHigh}
                onChange={(e) =>
                  updateMixerChannel(selectedMixerTrack.id, { eqHigh: parseFloat(e.target.value) })
                }
                className="w-full accent-rose-400 cursor-pointer h-1.5"
              />
            </div>
          </div>

          {/* Reverb Send FX */}
          <div className="bg-[#1c202a] p-3 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span>🌊 Reverb Espacial (Sala & Hall)</span>
              <span className="text-purple-400 font-mono text-[11px]">
                {Math.round(selectedMixerTrack.reverbSend * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selectedMixerTrack.reverbSend}
              onChange={(e) =>
                updateMixerChannel(selectedMixerTrack.id, { reverbSend: parseFloat(e.target.value) })
              }
              className="w-full accent-purple-400 cursor-pointer h-1.5"
            />
          </div>

          {/* Delay Send FX */}
          <div className="bg-[#1c202a] p-3 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span>🔁 Delay com Sincronia de Tempo</span>
              <span className="text-blue-400 font-mono text-[11px]">
                {Math.round(selectedMixerTrack.delaySend * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selectedMixerTrack.delaySend}
              onChange={(e) =>
                updateMixerChannel(selectedMixerTrack.id, { delaySend: parseFloat(e.target.value) })
              }
              className="w-full accent-blue-400 cursor-pointer h-1.5"
            />
          </div>

          {/* Distortion / Soft Overdrive */}
          <div className="bg-[#1c202a] p-3 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span>🔥 Saturação / Distorção Analógica</span>
              <span className="text-orange-400 font-mono text-[11px]">
                {Math.round((selectedMixerTrack.distortion || 0) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={selectedMixerTrack.distortion || 0}
              onChange={(e) =>
                updateMixerChannel(selectedMixerTrack.id, { distortion: parseFloat(e.target.value) })
              }
              className="w-full accent-orange-500 cursor-pointer h-1.5"
            />
          </div>
        </div>

        {/* Master Limiter Protection indicator */}
        <div className="bg-[#111319] p-2.5 rounded-lg border border-slate-800 mt-4 text-[10px] text-slate-400 flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>Limitador Dinâmico anti-distorção ativo no Master Bus.</span>
        </div>
      </div>
    </div>
  );
};
