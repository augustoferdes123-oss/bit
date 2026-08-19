import React, { useState, useEffect } from 'react';
import {
  X,
  FolderOpen,
  Save,
  Plus,
  Trash2,
  Download,
  Upload,
  Sparkles,
  Layers,
} from 'lucide-react';
import { ProjectState } from '../types';
import { getBrazilianFunkProject, getSynthwaveProject, getTrapBangerProject, DEFAULT_MIXER_CHANNELS, DEFAULT_PLAYLIST_TRACKS } from '../audio/presets';

interface ProjectManagerModalProps {
  currentState: ProjectState;
  onClose: () => void;
  onLoadProject: (project: ProjectState) => void;
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  currentState,
  onClose,
  onLoadProject,
}) => {
  const [savedProjects, setSavedProjects] = useState<{ id: string; name: string; date: string; state: ProjectState }[]>([]);
  const [projectNameInput, setProjectNameInput] = useState(currentState.name);

  // Load saved projects from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem('fl_studio_saved_projects');
      if (raw) {
        setSavedProjects(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSaveCurrent = () => {
    const updatedState: ProjectState = {
      ...currentState,
      name: projectNameInput.trim() || 'Meu Beat',
    };

    const newSaved = [
      {
        id: `save_${Date.now()}`,
        name: updatedState.name,
        date: new Date().toLocaleDateString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        state: updatedState,
      },
      ...savedProjects.filter((p) => p.name !== updatedState.name),
    ];

    setSavedProjects(newSaved);
    localStorage.setItem('fl_studio_saved_projects', JSON.stringify(newSaved));
    onLoadProject(updatedState);
    alert('Projeto salvo com sucesso no navegador!');
  };

  const handleDeleteSaved = (id: string) => {
    const newSaved = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(newSaved);
    localStorage.setItem('fl_studio_saved_projects', JSON.stringify(newSaved));
  };

  // Create clean empty project
  const handleCreateNew = () => {
    const freshProject: ProjectState = {
      id: `proj_${Date.now()}`,
      name: 'Novo Beat Vazio',
      bpm: 130,
      swing: 0,
      mode: 'PAT',
      currentPatternId: 'pat_1',
      patterns: [
        {
          id: 'pat_1',
          name: 'Pattern 1',
          color: '#f97316',
          length: 16,
          steps: {},
          pianoNotes: {},
        },
      ],
      channels: [
        { id: 'ch_k', name: 'Kick Drum', type: 'kick', color: '#f97316', volume: 1.0, pan: 0, pitch: 0, muted: false, solo: false, mixerTrack: 1 },
        { id: 'ch_s', name: 'Snare Hard', type: 'snare', color: '#ef4444', volume: 0.95, pan: 0, pitch: 0, muted: false, solo: false, mixerTrack: 2 },
        { id: 'ch_h', name: 'Hi-Hat Closed', type: 'hihat_closed', color: '#eab308', volume: 0.8, pan: 0, pitch: 0, muted: false, solo: false, mixerTrack: 3 },
        { id: 'ch_8', name: '808 Bass', type: '808_bass', color: '#06b6d4', volume: 1.1, pan: 0, pitch: 0, muted: false, solo: false, mixerTrack: 5 },
      ],
      playlist: [],
      playlistTracks: DEFAULT_PLAYLIST_TRACKS,
      mixer: DEFAULT_MIXER_CHANNELS,
      masterVolume: 0.95,
      masterPitch: 0,
      selectedChannelId: 'ch_k',
    };

    onLoadProject(freshProject);
    onClose();
  };

  // Import JSON project file
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.patterns && parsed.channels) {
          onLoadProject(parsed);
          onClose();
        } else {
          alert('Arquivo de projeto inválido.');
        }
      } catch {
        alert('Erro ao ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#181a22] border border-slate-700 rounded-2xl max-w-lg w-full p-6 text-slate-200 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/40">
              <FolderOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Gerenciador de Projetos</h3>
              <p className="text-[11px] text-slate-400">Salvar, carregar ou alternar entre seus beats</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#242934] hover:bg-[#2e3442] text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Save Current Project Form */}
        <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800 space-y-2">
          <label className="text-xs font-bold text-slate-300 block">Salvar Projeto Atual:</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={projectNameInput}
              onChange={(e) => setProjectNameInput(e.target.value)}
              placeholder="Nome do seu Beat..."
              className="flex-1 bg-[#1e222e] border border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
            <button
              onClick={handleSaveCurrent}
              className="flex items-center gap-1 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shadow-md transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Salvar</span>
            </button>
          </div>
        </div>

        {/* Saved Projects in Browser Storage */}
        {savedProjects.length > 0 && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 block uppercase tracking-wider text-[10px]">
              Seus Beats Salvos no Navegador:
            </label>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {savedProjects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-[#1e222e] border border-slate-800 hover:border-slate-700"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{p.name}</div>
                    <div className="text-[10px] text-slate-400">{p.date}</div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        onLoadProject(p.state);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded bg-orange-500/20 hover:bg-orange-500 hover:text-slate-950 text-orange-400 font-bold text-xs transition"
                    >
                      Abrir
                    </button>
                    <button
                      onClick={() => handleDeleteSaved(p.id)}
                      className="p-1 rounded bg-[#2a2f3d] hover:bg-red-600 text-slate-400 hover:text-white transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Demo Templates */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-400 block uppercase tracking-wider text-[10px]">
            Modelos & Beats Prontos (Presets):
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => {
                onLoadProject(getTrapBangerProject());
                onClose();
              }}
              className="p-2.5 rounded-lg bg-[#1e222e] border border-orange-500/30 hover:border-orange-500 text-center transition"
            >
              <div className="text-xs font-black text-orange-400">🔥 Trap 808</div>
              <div className="text-[10px] text-slate-400 mt-0.5">140 BPM</div>
            </button>

            <button
              onClick={() => {
                onLoadProject(getSynthwaveProject());
                onClose();
              }}
              className="p-2.5 rounded-lg bg-[#1e222e] border border-cyan-500/30 hover:border-cyan-500 text-center transition"
            >
              <div className="text-xs font-black text-cyan-400">🌆 Synthwave</div>
              <div className="text-[10px] text-slate-400 mt-0.5">120 BPM</div>
            </button>

            <button
              onClick={() => {
                onLoadProject(getBrazilianFunkProject());
                onClose();
              }}
              className="p-2.5 rounded-lg bg-[#1e222e] border border-rose-500/30 hover:border-rose-500 text-center transition"
            >
              <div className="text-xs font-black text-rose-400">⚡ Funk Baile</div>
              <div className="text-[10px] text-slate-400 mt-0.5">130 BPM</div>
            </button>
          </div>
        </div>

        {/* Bottom Actions: New Blank Project & Import JSON */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={handleCreateNew}
            className="py-2 px-3 rounded-lg bg-[#222734] hover:bg-[#2c3242] text-slate-200 font-bold text-xs border border-slate-700 transition flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-orange-400" />
            <span>Criar Beat em Branco</span>
          </button>

          <label className="py-2 px-3 rounded-lg bg-[#222734] hover:bg-[#2c3242] text-slate-200 font-bold text-xs border border-slate-700 transition flex items-center justify-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            <span>Importar Arquivo (.flweb)</span>
            <input type="file" accept=".json,.flweb" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>
    </div>
  );
};
