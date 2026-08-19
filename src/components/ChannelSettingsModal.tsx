import React from 'react';
import {
  X,
  Volume2,
  Sliders,
  Sparkles,
  Zap,
  Activity,
  RotateCcw,
} from 'lucide-react';
import { Channel, SynthParams } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface ChannelSettingsModalProps {
  channel: Channel;
  onClose: () => void;
  onUpdateChannel: (updated: Channel) => void;
}

export const ChannelSettingsModal: React.FC<ChannelSettingsModalProps> = ({
  channel,
  onClose,
  onUpdateChannel,
}) => {
  const synth: SynthParams = channel.synthParams || {
    wave: 'sawtooth',
    attack: 0.01,
    decay: 0.25,
    sustain: 0.5,
    release: 0.3,
    cutoff: 4000,
    resonance: 2.5,
    detune: 5,
    subLevel: 0.2,
    glide: 0.02,
  };

  const updateSynth = (changes: Partial<SynthParams>) => {
    const newSynth = { ...synth, ...changes };
    const updated: Channel = {
      ...channel,
      synthParams: newSynth,
    };
    onUpdateChannel(updated);
  };

  const handleTest = () => {
    audioEngine.previewSound(channel, 60);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#181a22] border border-slate-700 rounded-2xl max-w-lg w-full p-6 text-slate-200 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div
              className="w-5 h-5 rounded-md"
              style={{ backgroundColor: channel.color }}
            />
            <div>
              <h3 className="text-base font-black text-white">{channel.name}</h3>
              <p className="text-[11px] text-slate-400">Configurações do Instrumento & Síntese</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTest}
              className="px-3 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-black text-xs transition"
            >
              Testar Som 🔊
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#242934] hover:bg-[#2e3442] text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Basic Channel Params: Name, Pitch, Color */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#12141a] p-3 rounded-xl border border-slate-800">
          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Nome do Canal</label>
            <input
              type="text"
              value={channel.name}
              onChange={(e) => onUpdateChannel({ ...channel, name: e.target.value })}
              className="w-full bg-[#1e222e] border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white font-bold focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
              Afinação (Semitons: {channel.pitch || 0})
            </label>
            <input
              type="range"
              min="-24"
              max="24"
              step="1"
              value={channel.pitch || 0}
              onChange={(e) => onUpdateChannel({ ...channel, pitch: parseInt(e.target.value, 10) })}
              className="w-full accent-orange-500 cursor-pointer h-2 mt-2"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Cor do Canal</label>
            <div className="flex items-center gap-1.5 mt-1">
              {['#f97316', '#ef4444', '#ec4899', '#8b5cf6', '#06b6d4', '#10b981', '#eab308'].map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdateChannel({ ...channel, color: c })}
                  style={{ backgroundColor: c }}
                  className={`w-5 h-5 rounded-full transition ${
                    channel.color === c ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Synth Engine Controls (for melodic/synth instruments) */}
        {!['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(channel.type) && (
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Sintetizador Subtrativo Polifônico
            </h4>

            {/* Waveform Selector */}
            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-1">
              <label className="text-[10px] uppercase font-bold text-slate-500">Forma de Onda Principal</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { type: 'sawtooth', label: 'Dente de Serra (Saw)' },
                  { type: 'square', label: 'Quadrada (Square)' },
                  { type: 'sine', label: 'Senoidal (Sine)' },
                  { type: 'triangle', label: 'Triangular (Tri)' },
                ].map((w) => (
                  <button
                    key={w.type}
                    onClick={() => updateSynth({ wave: w.type as OscillatorType })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition border ${
                      synth.wave === w.type
                        ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500'
                        : 'bg-[#1c202a] text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ADSR Envelope Sliders */}
            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2">
              <label className="text-[10px] uppercase font-bold text-slate-500">Envelope de Volume (ADSR)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[10px]">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Ataque:</span>
                    <span className="text-orange-400 font-mono">{(synth.attack * 1000).toFixed(0)}ms</span>
                  </div>
                  <input
                    type="range"
                    min="0.005"
                    max="1.5"
                    step="0.01"
                    value={synth.attack}
                    onChange={(e) => updateSynth({ attack: parseFloat(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer h-1.5"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Decaimento:</span>
                    <span className="text-orange-400 font-mono">{(synth.decay * 1000).toFixed(0)}ms</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="2.0"
                    step="0.02"
                    value={synth.decay}
                    onChange={(e) => updateSynth({ decay: parseFloat(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer h-1.5"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Sustentação:</span>
                    <span className="text-orange-400 font-mono">{(synth.sustain * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.01"
                    max="1.0"
                    step="0.05"
                    value={synth.sustain}
                    onChange={(e) => updateSynth({ sustain: parseFloat(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer h-1.5"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Release:</span>
                    <span className="text-orange-400 font-mono">{(synth.release * 1000).toFixed(0)}ms</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="3.0"
                    step="0.05"
                    value={synth.release}
                    onChange={(e) => updateSynth({ release: parseFloat(e.target.value) })}
                    className="w-full accent-orange-500 cursor-pointer h-1.5"
                  />
                </div>
              </div>
            </div>

            {/* Filter Cutoff & Resonance */}
            <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2">
              <label className="text-[10px] uppercase font-bold text-slate-500">Filtro Lowpass & Ressonância</label>
              <div className="grid grid-cols-2 gap-3 text-[10px]">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Frequência de Corte (Cutoff):</span>
                    <span className="text-cyan-400 font-mono">{Math.round(synth.cutoff)} Hz</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="16000"
                    step="50"
                    value={synth.cutoff}
                    onChange={(e) => updateSynth({ cutoff: parseFloat(e.target.value) })}
                    className="w-full accent-cyan-400 cursor-pointer h-1.5"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Ressonância (Q):</span>
                    <span className="text-cyan-400 font-mono">{synth.resonance.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="15"
                    step="0.2"
                    value={synth.resonance}
                    onChange={(e) => updateSynth({ resonance: parseFloat(e.target.value) })}
                    className="w-full accent-cyan-400 cursor-pointer h-1.5"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-xs shadow-md transition"
        >
          Salvar e Fechar
        </button>
      </div>
    </div>
  );
};
