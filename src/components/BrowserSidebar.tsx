import React, { useState } from 'react';
import {
  FolderOpen,
  Volume2,
  Plus,
  Mic,
  Square,
  Upload,
  Sparkles,
  Music,
  Disc,
  Play,
  Layers,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { Channel, InstrumentType, ProjectState } from '../types';
import { audioEngine } from '../audio/audioEngine';
import { getBrazilianFunkProject, getSynthwaveProject, getTrapBangerProject } from '../audio/presets';

interface BrowserSidebarProps {
  state: ProjectState;
  onUpdateState: (fn: (prev: ProjectState) => ProjectState) => void;
  onLoadProjectPreset: (preset: ProjectState) => void;
}

interface SampleItem {
  id: string;
  name: string;
  type: InstrumentType;
  category: 'drums' | 'synths' | 'fx';
  color: string;
  pitch?: number;
  note?: number;
}

const BUILTIN_SAMPLES: SampleItem[] = [
  // Drums
  { id: 's_kick_808', name: 'Kick 808 Spinz', type: 'kick', category: 'drums', color: '#f97316' },
  { id: 's_kick_punch', name: 'Kick Punch EDM', type: 'kick', category: 'drums', color: '#ea580c', pitch: 2 },
  { id: 's_snare_trap', name: 'Snare Trap Hard', type: 'snare', category: 'drums', color: '#ef4444' },
  { id: 's_snare_tight', name: 'Snare Tight Pop', type: 'snare', category: 'drums', color: '#dc2626', pitch: 3 },
  { id: 's_clap_layered', name: 'Clap Layered Studio', type: 'clap', category: 'drums', color: '#e11d48' },
  { id: 's_hat_closed', name: 'Hi-Hat Closed 808', type: 'hihat_closed', category: 'drums', color: '#eab308' },
  { id: 's_hat_open', name: 'Hi-Hat Open Sizzle', type: 'hihat_open', category: 'drums', color: '#84cc16' },
  { id: 's_tom_low', name: 'Tom Low Resonant', type: 'tom', category: 'drums', color: '#a855f7' },
  { id: 's_perc_rim', name: 'Perc Rimshot Wood', type: 'perc', category: 'drums', color: '#f59e0b' },

  // Synths
  { id: 's_808_sub', name: '808 Sub Glider Bass', type: '808_bass', category: 'synths', color: '#06b6d4', note: 36 },
  { id: 's_lead_saw', name: 'Lead Saw Cyberpunk', type: 'lead_synth', category: 'synths', color: '#8b5cf6', note: 60 },
  { id: 's_pluck_bell', name: 'Pluck Bell Dreamy', type: 'pluck', category: 'synths', color: '#3b82f6', note: 67 },
  { id: 's_pad_lush', name: 'Pad Ambient Lush', type: 'pad', category: 'synths', color: '#ec4899', note: 60 },
  { id: 's_keys_rhodes', name: 'Keys Vintage Rhodes', type: 'keys', category: 'synths', color: '#10b981', note: 64 },
];

export const BrowserSidebar: React.FC<BrowserSidebarProps> = ({
  state,
  onUpdateState,
  onLoadProjectPreset,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'samples' | 'projects' | 'record'>('samples');
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedBuffer, setRecordedBuffer] = useState<AudioBuffer | null>(null);

  // Play preview sound
  const handlePreviewSample = (sample: SampleItem) => {
    const dummyChannel: Channel = {
      id: 'preview',
      name: sample.name,
      type: sample.type,
      color: sample.color,
      volume: 1.0,
      pan: 0,
      pitch: sample.pitch || 0,
      muted: false,
      solo: false,
      mixerTrack: 1,
      synthParams: {
        wave: sample.type === '808_bass' ? 'sine' : 'sawtooth',
        attack: 0.01,
        decay: 0.3,
        sustain: 0.5,
        release: 0.3,
        cutoff: 4000,
        resonance: 2,
        detune: 6,
        subLevel: 0.2,
        glide: 0.02,
      },
    };
    audioEngine.previewSound(dummyChannel, sample.note || 60);
  };

  // Add sample to project Channel Rack
  const handleAddSampleToRack = (sample: SampleItem) => {
    const id = `ch_${Date.now()}`;
    const newChannel: Channel = {
      id,
      name: sample.name,
      type: sample.type,
      color: sample.color,
      volume: 0.95,
      pan: 0,
      pitch: sample.pitch || 0,
      muted: false,
      solo: false,
      mixerTrack: Math.min(8, state.channels.length + 1),
    };

    onUpdateState((prev) => ({
      ...prev,
      channels: [...prev.channels, newChannel],
      selectedChannelId: id,
    }));
  };

  // Load custom sample from local file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await audioEngine.loadSampleFromFile(file);
      const id = `ch_custom_${Date.now()}`;
      const newChannel: Channel = {
        id,
        name: file.name.replace(/\.[^/.]+$/, '').slice(0, 16),
        type: 'custom_sample',
        color: '#06b6d4',
        volume: 1.0,
        pan: 0,
        pitch: 0,
        muted: false,
        solo: false,
        mixerTrack: Math.min(8, state.channels.length + 1),
        sampleBuffer: buffer,
        sampleName: file.name,
      };

      onUpdateState((prev) => ({
        ...prev,
        channels: [...prev.channels, newChannel],
        selectedChannelId: id,
      }));

      // preview it
      audioEngine.previewSound(newChannel);
    } catch (err) {
      alert('Não foi possível ler este arquivo de áudio. Use formato WAV, MP3 ou OGG.');
    }
  };

  // Microphone recording
  const handleToggleMicRecord = async () => {
    if (!isRecordingMic) {
      const ok = await audioEngine.startMicRecording();
      if (ok) setIsRecordingMic(true);
    } else {
      const res = await audioEngine.stopMicRecording();
      setIsRecordingMic(false);
      if (res) {
        setRecordedBuffer(res.buffer);
        setRecordedAudioUrl(URL.createObjectURL(res.blob));
      }
    }
  };

  const handleAddRecordedToRack = () => {
    if (!recordedBuffer) return;
    const id = `ch_rec_${Date.now()}`;
    const newChannel: Channel = {
      id,
      name: 'Vocal Sample Mic',
      type: 'custom_sample',
      color: '#ec4899',
      volume: 1.0,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 6,
      sampleBuffer: recordedBuffer,
      sampleName: 'Gravacao_Microfone.wav',
    };

    onUpdateState((prev) => ({
      ...prev,
      channels: [...prev.channels, newChannel],
      selectedChannelId: id,
    }));
  };

  return (
    <div className="flex-1 flex flex-col bg-[#161821] text-slate-200 overflow-hidden select-none p-3 sm:p-4">
      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[#111319] rounded-xl border border-slate-800 mb-4 max-w-lg">
        <button
          onClick={() => setSelectedCategory('samples')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            selectedCategory === 'samples'
              ? 'bg-orange-500 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Disc className="w-3.5 h-3.5" />
          <span>Samples & Sons</span>
        </button>

        <button
          onClick={() => setSelectedCategory('projects')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            selectedCategory === 'projects'
              ? 'bg-orange-500 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Beats Prontos</span>
        </button>

        <button
          onClick={() => setSelectedCategory('record')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            selectedCategory === 'record'
              ? 'bg-orange-500 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Mic className="w-3.5 h-3.5" />
          <span>Gravar Mic</span>
        </button>
      </div>

      {/* Content based on category */}
      <div className="flex-1 overflow-y-auto">
        {selectedCategory === 'samples' && (
          <div className="space-y-4">
            {/* Custom file drop / import banner */}
            <div className="bg-[#1e222d] border border-dashed border-slate-700 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
              <div>
                <h4 className="text-xs font-black text-slate-100 flex items-center gap-1.5 justify-center sm:justify-start">
                  <Upload className="w-4 h-4 text-orange-400" />
                  Importar Sample Próprio (WAV / MP3)
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Carregue seus próprios samples de bateria, voz ou instrumentos.
                </p>
              </div>
              <label className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold cursor-pointer transition shadow-md">
                Escolher Arquivo
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Drum Samples Section */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-orange-400 mb-2 flex items-center gap-1">
                <span>🥁 Baterias & Percussões (Drums)</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {BUILTIN_SAMPLES.filter((s) => s.category === 'drums').map((sample) => (
                  <div
                    key={sample.id}
                    className="p-2.5 rounded-lg bg-[#1c202a] border border-slate-800 hover:border-slate-700 flex items-center justify-between gap-2 transition"
                  >
                    <div
                      onClick={() => handlePreviewSample(sample)}
                      className="flex items-center gap-2 cursor-pointer flex-1"
                    >
                      <button
                        className="w-7 h-7 rounded-full flex items-center justify-center text-slate-950 font-bold transition shadow-sm"
                        style={{ backgroundColor: sample.color }}
                        title="Ouvir Preview"
                      >
                        <Volume2 className="w-3.5 h-3.5 fill-current" />
                      </button>
                      <span className="text-xs font-bold text-slate-200">{sample.name}</span>
                    </div>

                    <button
                      onClick={() => handleAddSampleToRack(sample)}
                      title="Adicionar ao Channel Rack"
                      className="p-1 rounded bg-[#252a36] hover:bg-orange-500 text-slate-400 hover:text-white border border-slate-700 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Synth & Bass Samples */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-cyan-400 mb-2 flex items-center gap-1">
                <span>🎹 Sintetizadores & 808 Sub (Synths)</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {BUILTIN_SAMPLES.filter((s) => s.category === 'synths').map((sample) => (
                  <div
                    key={sample.id}
                    className="p-2.5 rounded-lg bg-[#1c202a] border border-slate-800 hover:border-slate-700 flex items-center justify-between gap-2 transition"
                  >
                    <div
                      onClick={() => handlePreviewSample(sample)}
                      className="flex items-center gap-2 cursor-pointer flex-1"
                    >
                      <button
                        className="w-7 h-7 rounded-full flex items-center justify-center text-slate-950 font-bold transition shadow-sm"
                        style={{ backgroundColor: sample.color }}
                        title="Ouvir Preview"
                      >
                        <Volume2 className="w-3.5 h-3.5 fill-current" />
                      </button>
                      <span className="text-xs font-bold text-slate-200">{sample.name}</span>
                    </div>

                    <button
                      onClick={() => handleAddSampleToRack(sample)}
                      title="Adicionar ao Channel Rack"
                      className="p-1 rounded bg-[#252a36] hover:bg-cyan-500 text-slate-400 hover:text-white border border-slate-700 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedCategory === 'projects' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Trap Preset */}
            <div className="p-4 rounded-xl bg-[#1c202a] border border-orange-500/40 hover:border-orange-500 transition flex flex-col justify-between">
              <div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-orange-500/20 text-orange-400 font-bold uppercase">
                  140 BPM • Trap / Hip-Hop
                </span>
                <h3 className="text-base font-black text-white mt-2">Metro Trap 808 Banger</h3>
                <p className="text-xs text-slate-400 mt-1">
                  808 pesado, chimbal em 16ths, snare seco e flauta dark. Estilo Travis Scott e Metro Boomin.
                </p>
              </div>
              <button
                onClick={() => onLoadProjectPreset(getTrapBangerProject())}
                className="mt-4 w-full py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shadow-md transition"
              >
                Carregar este Beat
              </button>
            </div>

            {/* Synthwave Preset */}
            <div className="p-4 rounded-xl bg-[#1c202a] border border-cyan-500/40 hover:border-cyan-500 transition flex flex-col justify-between">
              <div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 font-bold uppercase">
                  120 BPM • Synthwave 80s
                </span>
                <h3 className="text-base font-black text-white mt-2">Synthwave Cyberpunk Night</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Bassline rolante em dente de serra, kick 4x4, caixa com gate reverb e sintetizador solo analógico.
                </p>
              </div>
              <button
                onClick={() => onLoadProjectPreset(getSynthwaveProject())}
                className="mt-4 w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md transition"
              >
                Carregar este Beat
              </button>
            </div>

            {/* Funk Preset */}
            <div className="p-4 rounded-xl bg-[#1c202a] border border-rose-500/40 hover:border-rose-500 transition flex flex-col justify-between">
              <div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold uppercase">
                  130 BPM • Funk Baile / Afro
                </span>
                <h3 className="text-base font-black text-white mt-2">Brazilian Funk Baile Beat</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Batida icônica de Tamborzão (Tchá Tchá Tum), graves profundos de 808 e percussões sincopadas.
                </p>
              </div>
              <button
                onClick={() => onLoadProjectPreset(getBrazilianFunkProject())}
                className="mt-4 w-full py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition"
              >
                Carregar este Beat
              </button>
            </div>
          </div>
        )}

        {selectedCategory === 'record' && (
          <div className="max-w-md mx-auto bg-[#1c202a] border border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-xl">
            <div className="w-14 h-14 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto border border-rose-500/40">
              <Mic className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-base font-black text-white">Gravador de Microfone</h3>
              <p className="text-xs text-slate-400 mt-1">
                Grave sua voz, rima, beatbox ou estalos e transforme em um instrumento no seu beat.
              </p>
            </div>

            <button
              onClick={handleToggleMicRecord}
              className={`px-6 py-3 rounded-xl font-bold text-sm transition shadow-lg flex items-center justify-center gap-2 mx-auto ${
                isRecordingMic
                  ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isRecordingMic ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>Gravando... Clique para Parar</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Iniciar Gravação de Áudio</span>
                </>
              )}
            </button>

            {recordedAudioUrl && (
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <p className="text-xs text-emerald-400 font-bold">Gravação Concluída!</p>
                <audio controls src={recordedAudioUrl} className="w-full h-8 mx-auto" />
                <button
                  onClick={handleAddRecordedToRack}
                  className="w-full py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-black text-xs transition shadow-md"
                >
                  Adicionar ao Channel Rack (+)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
