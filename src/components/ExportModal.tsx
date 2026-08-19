import React, { useState } from 'react';
import {
  X,
  Download,
  Music,
  CheckCircle,
  FileCode,
  Sparkles,
  Layers,
} from 'lucide-react';
import { ProjectState } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface ExportModalProps {
  state: ProjectState;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ state, onClose }) => {
  const [exportMode, setExportMode] = useState<'song' | 'pattern'>('song');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const handleExportWav = async () => {
    setIsExporting(true);
    setProgress(10);
    setDownloadUrl(null);

    try {
      const wavBlob = await audioEngine.exportToWav(state, exportMode, (pct) => {
        setProgress(pct);
      });

      const url = URL.createObjectURL(wavBlob);
      setDownloadUrl(url);

      // Auto-trigger download
      const a = document.createElement('a');
      a.href = url;
      a.download = `${state.name.replace(/\s+/g, '_')}_${exportMode}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setIsExporting(false);
    } catch (err) {
      console.error('Error exporting WAV', err);
      setIsExporting(false);
      alert('Erro ao exportar o arquivo WAV.');
    }
  };

  const handleExportJSON = () => {
    const jsonStr = JSON.stringify(state, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.name.replace(/\s+/g, '_')}_project.flweb`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#181a22] border border-slate-700 rounded-2xl max-w-md w-full p-6 text-slate-200 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/40">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Exportar Beat / Áudio</h3>
              <p className="text-[11px] text-slate-400">Gere áudio WAV de alta fidelidade para suas músicas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#242934] hover:bg-[#2e3442] text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Options */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-slate-300 block">O que você deseja exportar:</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setExportMode('song')}
              className={`p-3 rounded-xl border text-left transition ${
                exportMode === 'song'
                  ? 'bg-orange-500/20 border-orange-500 text-white'
                  : 'bg-[#1e222e] border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Layers className="w-4 h-4 text-orange-400 mb-1" />
              <div className="text-xs font-black">Música Completa (SONG)</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Arranjo de todas as faixas na playlist</div>
            </button>

            <button
              onClick={() => setExportMode('pattern')}
              className={`p-3 rounded-xl border text-left transition ${
                exportMode === 'pattern'
                  ? 'bg-orange-500/20 border-orange-500 text-white'
                  : 'bg-[#1e222e] border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Music className="w-4 h-4 text-cyan-400 mb-1" />
              <div className="text-xs font-black">Padrão Atual (PAT)</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Loop do padrão selecionado</div>
            </button>
          </div>

          {/* Audio Specs */}
          <div className="bg-[#12141a] p-3 rounded-xl border border-slate-800/80 text-[11px] space-y-1 text-slate-400">
            <div className="flex justify-between">
              <span>Formato de Áudio:</span>
              <span className="text-slate-200 font-bold">WAV Estéreo (16-bit PCM)</span>
            </div>
            <div className="flex justify-between">
              <span>Taxa de Amostragem:</span>
              <span className="text-slate-200 font-bold">44.1 kHz Studio Quality</span>
            </div>
            <div className="flex justify-between">
              <span>BPM / Tempo:</span>
              <span className="text-orange-400 font-bold">{state.bpm} BPM</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        {isExporting && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-orange-400">
              <span>Renderizando áudio com efeitos...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-2 bg-[#12141a] rounded-full overflow-hidden border border-slate-800">
              <div
                style={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-150"
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleExportWav}
            disabled={isExporting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-sm shadow-lg shadow-orange-600/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Processando...' : 'Baixar Arquivo WAV'}</span>
          </button>

          <button
            onClick={handleExportJSON}
            className="w-full py-2.5 rounded-xl bg-[#222734] hover:bg-[#2b3242] text-slate-300 font-bold text-xs border border-slate-700 transition flex items-center justify-center gap-2"
          >
            <FileCode className="w-4 h-4 text-cyan-400" />
            <span>Salvar Backup do Projeto (.flweb)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
