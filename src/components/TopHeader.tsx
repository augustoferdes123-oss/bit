import React, { useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Square,
  Circle,
  Volume2,
  Sliders,
  Grid,
  Music,
  FolderOpen,
  Download,
  Layers,
  Save,
  Keyboard,
  RotateCcw,
} from 'lucide-react';
import { ActiveTab, ProjectState } from '../types';
import { audioEngine } from '../audio/audioEngine';

interface TopHeaderProps {
  state: ProjectState;
  isPlaying: boolean;
  activeTab: ActiveTab;
  currentStep: number;
  currentSongBar: number;
  metronome: boolean;
  showKeyboard: boolean;
  onTogglePlay: () => void;
  onStop: () => void;
  onUpdateState: (fn: (prev: ProjectState) => ProjectState) => void;
  onSetActiveTab: (tab: ActiveTab) => void;
  onToggleMetronome: () => void;
  onToggleKeyboard: () => void;
  onOpenExportModal: () => void;
  onOpenProjectModal: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  state,
  isPlaying,
  activeTab,
  currentStep,
  currentSongBar,
  metronome,
  showKeyboard,
  onTogglePlay,
  onStop,
  onUpdateState,
  onSetActiveTab,
  onToggleMetronome,
  onToggleKeyboard,
  onOpenExportModal,
  onOpenProjectModal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  // Tap tempo handler
  const handleTapTempo = () => {
    const now = performance.now();
    const times = tapTimesRef.current;
    times.push(now);

    // Keep only last 4 taps within 2.5 seconds
    const recent = times.filter((t) => now - t < 2500);
    tapTimesRef.current = recent;

    if (recent.length >= 2) {
      let totalDiff = 0;
      for (let i = 1; i < recent.length; i++) {
        totalDiff += recent[i] - recent[i - 1];
      }
      const avgDiff = totalDiff / (recent.length - 1);
      const calculatedBpm = Math.round(60000 / avgDiff);
      if (calculatedBpm >= 40 && calculatedBpm <= 240) {
        onUpdateState((prev) => ({ ...prev, bpm: calculatedBpm }));
      }
    }
  };

  // Realtime Visualizer
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = audioEngine.getMasterAnalyser();
    const bufferLength = analyser ? analyser.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);

        // Draw FL Studio style neon spectrum bars
        const barWidth = (w / bufferLength) * 2.2;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * h;

          // Gradient: Orange to Yellow to Cyan
          const grad = ctx.createLinearGradient(0, h, 0, 0);
          grad.addColorStop(0, '#f97316');
          grad.addColorStop(0.6, '#eab308');
          grad.addColorStop(1, '#06b6d4');

          ctx.fillStyle = grad;
          ctx.fillRect(x, h - barHeight, Math.max(1, barWidth - 1), barHeight);
          x += barWidth;
        }
      } else {
        // Idle ambient line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  return (
    <header className="bg-[#181a20] border-b border-[#2d3139] px-3 py-2 text-slate-200 select-none flex flex-wrap items-center justify-between gap-2 shadow-md">
      {/* Brand & Project Info */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 via-amber-500 to-rose-600 flex items-center justify-center shadow-lg shadow-orange-500/20 ring-1 ring-orange-400/30">
            <Layers className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black tracking-wider text-sm text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-200">
                FL STUDIO WEB
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 font-mono font-bold uppercase tracking-wider border border-orange-500/30">
                DAW v2.5
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium truncate max-w-[140px] sm:max-w-[220px]">
              {state.name}
            </p>
          </div>
        </div>

        {/* Project Buttons */}
        <div className="flex items-center gap-1 border-l border-slate-700/60 pl-2">
          <button
            onClick={onOpenProjectModal}
            title="Abrir / Salvar Projetos e Presets"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#232730] hover:bg-[#2e3340] text-slate-300 text-xs font-semibold border border-slate-700 transition"
          >
            <FolderOpen className="w-3.5 h-3.5 text-orange-400" />
            <span className="hidden md:inline">Projetos</span>
          </button>
          <button
            onClick={onOpenExportModal}
            title="Exportar Beat em WAV de Alta Qualidade"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold shadow-sm shadow-orange-600/30 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar WAV</span>
          </button>
        </div>
      </div>

      {/* Main Transport & Tempo */}
      <div className="flex items-center gap-2 sm:gap-3 bg-[#1e222a] p-1.5 rounded-xl border border-[#2e3340] shadow-inner">
        {/* PAT vs SONG Mode */}
        <div className="flex items-center bg-[#13151b] rounded-lg p-0.5 border border-slate-800 text-[11px] font-bold">
          <button
            onClick={() => onUpdateState((prev) => ({ ...prev, mode: 'PAT' }))}
            className={`px-2.5 py-1 rounded transition ${
              state.mode === 'PAT'
                ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Tocar Padrão Atual (Pattern)"
          >
            PAT
          </button>
          <button
            onClick={() => onUpdateState((prev) => ({ ...prev, mode: 'SONG' }))}
            className={`px-2.5 py-1 rounded transition ${
              state.mode === 'SONG'
                ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Tocar Arranjo Completo da Música (Playlist)"
          >
            SONG
          </button>
        </div>

        {/* Play, Stop, Record */}
        <div className="flex items-center gap-1">
          <button
            onClick={onTogglePlay}
            title={isPlaying ? 'Pausar (Barra de Espaço)' : 'Tocar (Barra de Espaço)'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition shadow-md ${
              isPlaying
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold animate-pulse'
                : 'bg-gradient-to-b from-[#2d3342] to-[#20242f] hover:from-[#373e50] hover:to-[#282d3b] text-emerald-400 border border-slate-700'
            }`}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>

          <button
            onClick={onStop}
            title="Parar e Voltar ao Início"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#232730] hover:bg-[#2d3240] text-slate-300 border border-slate-700 transition"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        </div>

        {/* Tempo BPM & Tap */}
        <div className="flex items-center gap-1.5 bg-[#13151b] px-2.5 py-1 rounded-lg border border-slate-800">
          <div className="text-right">
            <div className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">TEMPO</div>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="40"
                max="240"
                value={state.bpm}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) onUpdateState((prev) => ({ ...prev, bpm: Math.max(40, Math.min(240, val)) }));
                }}
                className="w-12 bg-transparent text-amber-400 font-mono font-black text-sm text-center focus:outline-none focus:ring-1 focus:ring-orange-500 rounded"
              />
              <span className="text-[10px] text-slate-400 font-bold">BPM</span>
            </div>
          </div>
          <button
            onClick={handleTapTempo}
            title="Clique repetidamente no ritmo para calcular o BPM"
            className="px-2 py-1 text-[10px] font-black uppercase rounded bg-[#252a36] hover:bg-orange-500/30 text-orange-400 border border-slate-700 transition"
          >
            TAP
          </button>
        </div>

        {/* Step / Time Counter */}
        <div className="hidden lg:flex flex-col items-center justify-center bg-[#13151b] px-3 py-1 rounded-lg border border-slate-800 min-w-[70px]">
          <span className="text-[9px] uppercase text-slate-500 font-bold">
            {state.mode === 'PAT' ? 'PASSO' : 'COMPASSO'}
          </span>
          <span className="text-sm font-mono font-black text-cyan-400">
            {state.mode === 'PAT'
              ? `${(currentStep % 16) + 1} / 16`
              : `${currentSongBar + 1} : ${(currentStep % 16) + 1}`}
          </span>
        </div>

        {/* Metronome */}
        <button
          onClick={onToggleMetronome}
          title="Metrônomo (Click)"
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-1 ${
            metronome
              ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-sm'
              : 'bg-[#232730] text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
        >
          <Circle className={`w-2.5 h-2.5 ${metronome ? 'fill-amber-400' : ''}`} />
          <span className="hidden xl:inline">Metrônomo</span>
        </button>

        {/* Swing Slider */}
        <div className="hidden xl:flex items-center gap-1.5 px-2 py-1 bg-[#13151b] rounded-lg border border-slate-800 text-[10px]">
          <span className="text-slate-400 font-bold uppercase">Swing:</span>
          <input
            type="range"
            min="0"
            max="0.45"
            step="0.01"
            value={state.swing}
            onChange={(e) => onUpdateState((prev) => ({ ...prev, swing: parseFloat(e.target.value) }))}
            className="w-14 accent-orange-500 cursor-pointer"
            title={`Swing Groove: ${Math.round(state.swing * 100)}%`}
          />
          <span className="font-mono text-orange-400 w-6">{Math.round(state.swing * 100)}%</span>
        </div>

        {/* Mini Spectrum Canvas */}
        <div className="hidden md:block w-24 h-7 bg-[#101217] rounded border border-slate-800/80 overflow-hidden">
          <canvas ref={canvasRef} width={96} height={28} className="w-full h-full" />
        </div>
      </div>

      {/* Main View Tabs Navigation */}
      <div className="flex items-center gap-1 bg-[#1e222a] p-1 rounded-xl border border-[#2e3340]">
        <button
          onClick={() => onSetActiveTab('rack')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'rack'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#282d38]'
          }`}
          title="Sequenciador de Bateria e Instrumentos (Channel Rack)"
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Channel Rack</span>
        </button>

        <button
          onClick={() => onSetActiveTab('piano')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'piano'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#282d38]'
          }`}
          title="Editor Melódico (Piano Roll)"
        >
          <Music className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Piano Roll</span>
        </button>

        <button
          onClick={() => onSetActiveTab('playlist')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'playlist'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#282d38]'
          }`}
          title="Arranjo da Música Completa (Playlist)"
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Playlist</span>
        </button>

        <button
          onClick={() => onSetActiveTab('mixer')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'mixer'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#282d38]'
          }`}
          title="Mesa de Mixagem com Equalizador e Efeitos"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Mixer FX</span>
        </button>

        <button
          onClick={() => onSetActiveTab('browser')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'browser'
              ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#282d38]'
          }`}
          title="Navegador de Samples e Sons"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sons</span>
        </button>

        <button
          onClick={onToggleKeyboard}
          className={`p-1.5 rounded-lg transition border ${
            showKeyboard
              ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50'
              : 'bg-[#232730] text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
          title="Abrir Teclado Virtual Musical"
        >
          <Keyboard className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
