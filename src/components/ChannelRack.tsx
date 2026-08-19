import React, { useState } from 'react';
import {
  Plus,
  Volume2,
  Trash2,
  Copy,
  Wand2,
  Music,
  Sliders,
  ChevronDown,
  ChevronRight,
  Play,
  RotateCcw,
  Sparkles,
  Settings2,
} from 'lucide-react';
import { Channel, InstrumentType, Pattern, ProjectState, Step } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface ChannelRackProps {
  state: ProjectState;
  currentStep: number;
  isPlaying: boolean;
  onUpdateState: (fn: (prev: ProjectState) => ProjectState) => void;
  onOpenPianoRoll: (channelId: string) => void;
  onOpenChannelSettings: (channel: Channel) => void;
}

export const ChannelRack: React.FC<ChannelRackProps> = ({
  state,
  currentStep,
  isPlaying,
  onUpdateState,
  onOpenPianoRoll,
  onOpenChannelSettings,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [velocityChannelId, setVelocityChannelId] = useState<string | null>(null);
  const [quickMenuChannelId, setQuickMenuChannelId] = useState<string | null>(null);

  const activePattern =
    state.patterns.find((p) => p.id === state.currentPatternId) || state.patterns[0];
  const stepCount = activePattern ? activePattern.length : 16;

  // Toggle individual step
  const handleToggleStep = (channelId: string, stepIndex: number) => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const currentSteps = pat.steps[channelId] || Array.from({ length: pat.length }, () => ({ active: false, velocity: 0.85 }));
        const newSteps = [...currentSteps];
        const existing = newSteps[stepIndex] || { active: false, velocity: 0.85 };
        
        newSteps[stepIndex] = {
          ...existing,
          active: !existing.active,
          velocity: existing.velocity || 0.85,
        };

        return {
          ...pat,
          steps: {
            ...pat.steps,
            [channelId]: newSteps,
          },
        };
      });
      return { ...prev, patterns };
    });

    // Preview sound if turned ON
    const channel = state.channels.find((c) => c.id === channelId);
    if (channel) {
      audioEngine.previewSound(channel);
    }
  };

  // Change step velocity
  const handleStepVelocityChange = (channelId: string, stepIndex: number, vel: number) => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const currentSteps = pat.steps[channelId] || Array.from({ length: pat.length }, () => ({ active: false, velocity: 0.85 }));
        const newSteps = [...currentSteps];
        newSteps[stepIndex] = {
          ...(newSteps[stepIndex] || { active: true }),
          velocity: vel,
          active: true, // auto activate when velocity is touched
        };
        return {
          ...pat,
          steps: { ...pat.steps, [channelId]: newSteps },
        };
      });
      return { ...prev, patterns };
    });
  };

  // Fill steps pattern (e.g. every 2 steps, 4 steps)
  const handleFillPattern = (channelId: string, interval: number) => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const newSteps = Array.from({ length: pat.length }, (_, i) => ({
          active: i % interval === 0,
          velocity: 0.85,
        }));
        return {
          ...pat,
          steps: { ...pat.steps, [channelId]: newSteps },
        };
      });
      return { ...prev, patterns };
    });
    setQuickMenuChannelId(null);
  };

  // Clear channel steps
  const handleClearChannel = (channelId: string) => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const newSteps = Array.from({ length: pat.length }, () => ({
          active: false,
          velocity: 0.85,
        }));
        return {
          ...pat,
          steps: { ...pat.steps, [channelId]: newSteps },
        };
      });
      return { ...prev, patterns };
    });
    setQuickMenuChannelId(null);
  };

  // Randomize channel rhythm
  const handleRandomizeChannel = (channelId: string) => {
    onUpdateState((prev) => {
      const patterns = prev.patterns.map((pat) => {
        if (pat.id !== prev.currentPatternId) return pat;
        const newSteps = Array.from({ length: pat.length }, () => ({
          active: Math.random() > 0.65,
          velocity: 0.6 + Math.random() * 0.4,
        }));
        return {
          ...pat,
          steps: { ...pat.steps, [channelId]: newSteps },
        };
      });
      return { ...prev, patterns };
    });
    setQuickMenuChannelId(null);
  };

  // Delete channel
  const handleDeleteChannel = (channelId: string) => {
    if (state.channels.length <= 1) return;
    onUpdateState((prev) => ({
      ...prev,
      channels: prev.channels.filter((c) => c.id !== channelId),
    }));
  };

  // Add new channel
  const handleAddChannel = (type: InstrumentType, name: string, color: string) => {
    const id = `ch_${Date.now()}`;
    const newChannel: Channel = {
      id,
      name,
      type,
      color,
      volume: 0.9,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: Math.min(8, state.channels.length + 1),
      synthParams: {
        wave: type === '808_bass' ? 'sine' : 'sawtooth',
        attack: 0.01,
        decay: 0.3,
        sustain: 0.5,
        release: 0.3,
        cutoff: 4000,
        resonance: 2,
        detune: 5,
        subLevel: 0.2,
        glide: 0.02,
      },
    };

    onUpdateState((prev) => ({
      ...prev,
      channels: [...prev.channels, newChannel],
      selectedChannelId: id,
    }));
    setShowAddMenu(false);
  };

  // Add new Pattern
  const handleAddPattern = () => {
    const nextNum = state.patterns.length + 1;
    const colors = ['#f97316', '#8b5cf6', '#06b6d4', '#ec4899', '#10b981', '#eab308'];
    const newPat: Pattern = {
      id: `pat_${Date.now()}`,
      name: `Pattern ${nextNum}`,
      color: colors[nextNum % colors.length],
      length: 16,
      steps: {},
      pianoNotes: {},
    };

    onUpdateState((prev) => ({
      ...prev,
      patterns: [...prev.patterns, newPat],
      currentPatternId: newPat.id,
    }));
  };

  return (
    <div className="flex-1 flex flex-col bg-[#1a1d24] text-slate-200 overflow-hidden select-none">
      {/* Pattern Bar Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#14161c] border-b border-[#2d3139]">
        <div className="flex items-center gap-3">
          <span className="text-xs uppercase tracking-wider font-extrabold text-orange-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-500 shadow-sm shadow-orange-500/50"></span>
            Padrão Atual:
          </span>

          {/* Pattern Selector Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-[50vw] pb-0.5">
            {state.patterns.map((pat) => {
              const isCurrent = pat.id === state.currentPatternId;
              return (
                <button
                  key={pat.id}
                  onClick={() => onUpdateState((prev) => ({ ...prev, currentPatternId: pat.id }))}
                  style={{ borderColor: isCurrent ? pat.color : '#2d3340' }}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 border ${
                    isCurrent
                      ? 'bg-[#252a36] text-white shadow-sm'
                      : 'bg-[#181a20] text-slate-400 hover:text-slate-200 hover:bg-[#20242e]'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pat.color }} />
                  <span>{pat.name}</span>
                </button>
              );
            })}

            <button
              onClick={handleAddPattern}
              title="Criar Novo Padrão (Pattern)"
              className="p-1 rounded-md bg-[#252a36] hover:bg-orange-500 text-slate-300 hover:text-white border border-slate-700 transition"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Pattern Step Length Selector */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400 font-semibold hidden sm:inline">Passos:</span>
          <select
            value={stepCount}
            onChange={(e) => {
              const len = parseInt(e.target.value, 10);
              onUpdateState((prev) => ({
                ...prev,
                patterns: prev.patterns.map((p) =>
                  p.id === prev.currentPatternId ? { ...p, length: len } : p
                ),
              }));
            }}
            className="bg-[#20242e] border border-slate-700 text-xs font-bold text-slate-200 rounded px-2 py-1 focus:outline-none"
          >
            <option value={16}>16 Passos (1 Compasso)</option>
            <option value={32}>32 Passos (2 Compassos)</option>
            <option value={64}>64 Passos (4 Compassos)</option>
          </select>
        </div>
      </div>

      {/* Main Channel Rack List Area */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
        {state.channels.map((channel) => {
          const steps = activePattern?.steps[channel.id] || [];
          const hasPianoNotes = (activePattern?.pianoNotes[channel.id]?.length || 0) > 0;
          const isSelected = state.selectedChannelId === channel.id;
          const isVelOpen = velocityChannelId === channel.id;

          return (
            <div
              key={channel.id}
              className={`rounded-lg bg-[#20242e] border transition ${
                isSelected ? 'border-orange-500/60 shadow-md shadow-orange-500/10' : 'border-[#2c313c]'
              }`}
            >
              {/* Channel Header Row */}
              <div className="flex items-center justify-between p-2 gap-2 flex-wrap sm:flex-nowrap">
                {/* Left Controls: Mute/Solo, Vol/Pan Knobs, Channel Label */}
                <div className="flex items-center gap-2 min-w-[240px] sm:min-w-[280px]">
                  {/* Mute Green LED button */}
                  <button
                    onClick={() => {
                      onUpdateState((prev) => ({
                        ...prev,
                        channels: prev.channels.map((c) =>
                          c.id === channel.id ? { ...c, muted: !c.muted } : c
                        ),
                      }));
                    }}
                    title={channel.muted ? 'Desmutar Canal' : 'Mutar Canal'}
                    className={`w-3.5 h-3.5 rounded-full transition border ${
                      !channel.muted
                        ? 'bg-emerald-400 border-emerald-300 shadow-sm shadow-emerald-400/50'
                        : 'bg-slate-700 border-slate-600'
                    }`}
                  />

                  {/* Volume Slider mini */}
                  <div className="flex items-center gap-1 text-[10px]" title={`Volume: ${Math.round(channel.volume * 100)}%`}>
                    <span className="text-slate-500 font-bold">VOL</span>
                    <input
                      type="range"
                      min="0"
                      max="1.3"
                      step="0.05"
                      value={channel.volume}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        onUpdateState((prev) => ({
                          ...prev,
                          channels: prev.channels.map((c) =>
                            c.id === channel.id ? { ...c, volume: val } : c
                          ),
                        }));
                      }}
                      className="w-12 accent-orange-500 cursor-pointer h-1.5"
                    />
                  </div>

                  {/* Pan Slider mini */}
                  <div className="flex items-center gap-1 text-[10px]" title={`Pan: ${channel.pan}`}>
                    <span className="text-slate-500 font-bold">PAN</span>
                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step="0.1"
                      value={channel.pan}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        onUpdateState((prev) => ({
                          ...prev,
                          channels: prev.channels.map((c) =>
                            c.id === channel.id ? { ...c, pan: val } : c
                          ),
                        }));
                      }}
                      className="w-10 accent-cyan-400 cursor-pointer h-1.5"
                    />
                  </div>

                  {/* Mixer Track Assigner */}
                  <div
                    className="flex items-center bg-[#14161d] px-1.5 py-0.5 rounded border border-slate-800 text-[10px] font-mono text-cyan-400 font-bold"
                    title="Canal no Mixer de Efeitos (1 a 8)"
                  >
                    <span className="text-slate-500 mr-1">TR</span>
                    <select
                      value={channel.mixerTrack}
                      onChange={(e) => {
                        const tr = parseInt(e.target.value, 10);
                        onUpdateState((prev) => ({
                          ...prev,
                          channels: prev.channels.map((c) =>
                            c.id === channel.id ? { ...c, mixerTrack: tr } : c
                          ),
                        }));
                      }}
                      className="bg-transparent font-black cursor-pointer focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                        <option key={num} value={num} className="bg-[#181a20] text-slate-200">
                          {num}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Channel Name Button (Click to Audition / Open Settings) */}
                  <button
                    onClick={() => {
                      onUpdateState((prev) => ({ ...prev, selectedChannelId: channel.id }));
                      audioEngine.previewSound(channel);
                    }}
                    onDoubleClick={() => onOpenChannelSettings(channel)}
                    style={{ borderLeftColor: channel.color }}
                    className="flex-1 text-left px-2.5 py-1 rounded bg-[#171922] hover:bg-[#232733] border-l-4 border border-slate-800 text-xs font-bold text-slate-100 flex items-center justify-between gap-1 transition"
                  >
                    <span className="truncate max-w-[110px]">{channel.name}</span>
                    <Settings2
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenChannelSettings(channel);
                      }}
                      className="w-3 h-3 text-slate-400 hover:text-orange-400"
                      title="Configurações do Instrumento / Sintetizador"
                    />
                  </button>
                </div>

                {/* Right: Step Sequencer Pads Grid */}
                <div className="flex-1 flex items-center gap-1 overflow-x-auto py-1 pl-2">
                  {Array.from({ length: stepCount }).map((_, stepIdx) => {
                    const stepData = steps[stepIdx];
                    const isActive = stepData?.active;
                    const isBeatStart = stepIdx % 4 === 0;
                    const isSubBeatBlock = Math.floor(stepIdx / 4) % 2 === 1;
                    const isPlayheadHere = isPlaying && currentStep % stepCount === stepIdx;

                    return (
                      <button
                        key={stepIdx}
                        onClick={() => handleToggleStep(channel.id, stepIdx)}
                        style={{
                          backgroundColor: isActive ? channel.color : undefined,
                        }}
                        className={`w-6 sm:w-7 h-8 rounded-sm transition-all relative flex flex-col items-center justify-end p-0.5 border ${
                          isActive
                            ? 'text-slate-950 font-black shadow-md'
                            : isSubBeatBlock
                            ? 'bg-[#15171e] hover:bg-[#232630] border-slate-800'
                            : 'bg-[#292e3a] hover:bg-[#343a49] border-[#383f4f]'
                        } ${isPlayheadHere ? 'ring-2 ring-white scale-105 z-10' : ''}`}
                        title={`Passo ${stepIdx + 1} (Clique para ativar/desativar)`}
                      >
                        {/* 4-beat marker dot */}
                        {isBeatStart && !isActive && (
                          <div className="w-1 h-1 rounded-full bg-slate-500 mb-auto mt-0.5" />
                        )}

                        {/* Velocity Bar indicator inside pad */}
                        {isActive && (
                          <div
                            className="w-full bg-black/40 rounded-xs"
                            style={{ height: `${(stepData?.velocity || 0.8) * 100}%` }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right Actions: Piano Roll, Quick Menu */}
                <div className="flex items-center gap-1 pl-1">
                  <button
                    onClick={() => onOpenPianoRoll(channel.id)}
                    title={
                      hasPianoNotes
                        ? 'Contém notas melódicas (Clique para abrir Piano Roll)'
                        : 'Abrir Piano Roll deste canal'
                    }
                    className={`p-1.5 rounded transition border ${
                      hasPianoNotes
                        ? 'bg-orange-500/20 text-orange-400 border-orange-500/40 font-bold'
                        : 'bg-[#171922] text-slate-400 hover:text-slate-200 border-slate-800'
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setVelocityChannelId(isVelOpen ? null : channel.id)}
                    title="Editar Velocidades de cada Passo"
                    className={`p-1.5 rounded transition border ${
                      isVelOpen
                        ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40'
                        : 'bg-[#171922] text-slate-400 hover:text-slate-200 border-slate-800'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() =>
                      setQuickMenuChannelId(quickMenuChannelId === channel.id ? null : channel.id)
                    }
                    className="p-1.5 rounded bg-[#171922] hover:bg-[#252a36] text-slate-400 hover:text-slate-200 border border-slate-800 transition"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Actions Dropdown Menu */}
              {quickMenuChannelId === channel.id && (
                <div className="bg-[#14161c] border-t border-slate-800 p-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Preencher:</span>
                  <button
                    onClick={() => handleFillPattern(channel.id, 2)}
                    className="px-2 py-0.5 rounded bg-[#20242e] hover:bg-[#2b313e] text-slate-300 border border-slate-700"
                  >
                    A cada 2 passos
                  </button>
                  <button
                    onClick={() => handleFillPattern(channel.id, 4)}
                    className="px-2 py-0.5 rounded bg-[#20242e] hover:bg-[#2b313e] text-slate-300 border border-slate-700"
                  >
                    A cada 4 passos
                  </button>
                  <button
                    onClick={() => handleFillPattern(channel.id, 8)}
                    className="px-2 py-0.5 rounded bg-[#20242e] hover:bg-[#2b313e] text-slate-300 border border-slate-700"
                  >
                    A cada 8 passos
                  </button>
                  <button
                    onClick={() => handleRandomizeChannel(channel.id)}
                    className="px-2 py-0.5 rounded bg-[#20242e] hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Rítmo Aleatório
                  </button>
                  <button
                    onClick={() => handleClearChannel(channel.id)}
                    className="px-2 py-0.5 rounded bg-[#20242e] hover:bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Limpar
                  </button>
                  <button
                    onClick={() => handleDeleteChannel(channel.id)}
                    className="px-2 py-0.5 rounded bg-[#20242e] hover:bg-red-600 text-red-200 border border-red-700 flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3 h-3" />
                    Excluir Canal
                  </button>
                </div>
              )}

              {/* Step Velocity Editor Drawer */}
              {isVelOpen && (
                <div className="bg-[#12141a] border-t border-slate-800 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold mb-1.5">
                    <span>Editor de Dinâmica / Velocidade do Passo</span>
                    <span>0% (Suave) a 100% (Forte)</span>
                  </div>
                  <div className="flex items-end gap-1 h-14 pl-2">
                    {Array.from({ length: stepCount }).map((_, stepIdx) => {
                      const stepData = steps[stepIdx];
                      const vel = stepData?.velocity ?? 0.8;
                      const isActive = stepData?.active;

                      return (
                        <div
                          key={stepIdx}
                          className="w-6 sm:w-7 h-full flex flex-col items-center justify-end group relative"
                        >
                          <input
                            type="range"
                            min="0.1"
                            max="1.2"
                            step="0.05"
                            value={vel}
                            onChange={(e) =>
                              handleStepVelocityChange(channel.id, stepIdx, parseFloat(e.target.value))
                            }
                            className="w-full h-full opacity-0 absolute cursor-pointer z-20"
                          />
                          {/* Visual vertical velocity bar */}
                          <div
                            style={{
                              height: `${(vel / 1.2) * 100}%`,
                              backgroundColor: isActive ? channel.color : '#334155',
                            }}
                            className="w-2.5 rounded-t transition-all group-hover:brightness-125"
                          />
                          <span className="text-[8px] text-slate-500 font-mono mt-0.5">{stepIdx + 1}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Add Channel Button & Popup */}
        <div className="relative pt-2">
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#20242e] hover:bg-[#2b313e] border border-dashed border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition w-full justify-center shadow-inner"
          >
            <Plus className="w-4 h-4 text-orange-400" />
            <span>Adicionar Novo Canal / Instrumento (+)</span>
          </button>

          {showAddMenu && (
            <div className="absolute bottom-12 left-0 right-0 max-w-xl mx-auto bg-[#14161c] border border-slate-700 rounded-xl p-3 shadow-2xl z-30 grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                onClick={() => handleAddChannel('808_bass', 'Spinz 808 Sub', '#06b6d4')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-cyan-400 hover:border-cyan-500 transition"
              >
                🔊 808 Sub Bass
              </button>
              <button
                onClick={() => handleAddChannel('kick', 'Hard Punch Kick', '#f97316')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-orange-400 hover:border-orange-500 transition"
              >
                🥁 Bumbo (Kick)
              </button>
              <button
                onClick={() => handleAddChannel('snare', 'Trap Snare Body', '#ef4444')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-red-400 hover:border-red-500 transition"
              >
                💥 Caixa (Snare)
              </button>
              <button
                onClick={() => handleAddChannel('clap', 'Layered Clap', '#e11d48')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-rose-400 hover:border-rose-500 transition"
              >
                👏 Palmas (Clap)
              </button>
              <button
                onClick={() => handleAddChannel('hihat_closed', 'Hi-Hat Closed', '#eab308')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-yellow-400 hover:border-yellow-500 transition"
              >
                ⚡ Chimbal (Hi-Hat)
              </button>
              <button
                onClick={() => handleAddChannel('hihat_open', 'Hi-Hat Open', '#84cc16')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-lime-400 hover:border-lime-500 transition"
              >
                ✨ Chimbal Aberto
              </button>
              <button
                onClick={() => handleAddChannel('lead_synth', 'Solo Saw Lead', '#8b5cf6')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-purple-400 hover:border-purple-500 transition"
              >
                🎹 Synth Lead
              </button>
              <button
                onClick={() => handleAddChannel('pluck', 'Bell Pluck', '#3b82f6')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-blue-400 hover:border-blue-500 transition"
              >
                🔔 Bell / Pluck
              </button>
              <button
                onClick={() => handleAddChannel('pad', 'Ambient Lush Pad', '#ec4899')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-pink-400 hover:border-pink-500 transition"
              >
                🌊 Synth Pad
              </button>
              <button
                onClick={() => handleAddChannel('keys', 'Electric Piano Keys', '#10b981')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-emerald-400 hover:border-emerald-500 transition"
              >
                🎹 Teclado Rhodes
              </button>
              <button
                onClick={() => handleAddChannel('tom', 'Low Tom Perc', '#a855f7')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-violet-400 hover:border-violet-500 transition"
              >
                🥁 Tom / Percussão
              </button>
              <button
                onClick={() => handleAddChannel('perc', 'Rimshot / Woodblock', '#f59e0b')}
                className="p-2 rounded-lg bg-[#1c202a] hover:bg-[#282e3c] border border-slate-800 text-left text-xs font-bold text-amber-400 hover:border-amber-500 transition"
              >
                🥢 Rimshot / Perc
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
