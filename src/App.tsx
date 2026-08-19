import React, { useState, useEffect, useCallback } from 'react';
import { ActiveTab, Channel, ProjectState } from './types';
import { audioEngine } from './audio/audioEngine';
import { getTrapBangerProject } from './audio/presets';
import { TopHeader } from './components/TopHeader';
import { ChannelRack } from './components/ChannelRack';
import { PianoRoll } from './components/PianoRoll';
import { PlaylistArranger } from './components/PlaylistArranger';
import { MixerRack } from './components/MixerRack';
import { BrowserSidebar } from './components/BrowserSidebar';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { ExportModal } from './components/ExportModal';
import { ChannelSettingsModal } from './components/ChannelSettingsModal';
import { ProjectManagerModal } from './components/ProjectManagerModal';

export default function App() {
  // Initialize with the rich Trap Banger demo project
  const [projectState, setProjectState] = useState<ProjectState>(() => getTrapBangerProject());
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [currentSongBar, setCurrentSongBar] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<ActiveTab>('rack');
  const [metronome, setMetronome] = useState<boolean>(false);
  const [showKeyboard, setShowKeyboard] = useState<boolean>(false);

  // Modals state
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showProjectModal, setShowProjectModal] = useState<boolean>(false);
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);

  // Keep AudioEngine state reference up to date
  useEffect(() => {
    audioEngine.updateStateRef(projectState);
  }, [projectState]);

  // Audio Playback Playhead Step listener
  const handleStepTick = useCallback((step: number, songBar: number) => {
    setCurrentStep(step);
    setCurrentSongBar(songBar);
  }, []);

  // Play / Pause toggle
  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      audioEngine.pausePlayback();
      setIsPlaying(false);
    } else {
      audioEngine.startPlayback(projectState, handleStepTick);
      setIsPlaying(true);
    }
  }, [isPlaying, projectState, handleStepTick]);

  // Stop & Reset Playhead
  const handleStop = useCallback(() => {
    audioEngine.stopPlayback();
    setIsPlaying(false);
    setCurrentStep(0);
    setCurrentSongBar(0);
  }, []);

  // Metronome toggle
  const handleToggleMetronome = useCallback(() => {
    setMetronome((prev) => {
      const next = !prev;
      audioEngine.setMetronome(next);
      return next;
    });
  }, []);

  // Spacebar global listener for Play/Pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        handleTogglePlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTogglePlay]);

  // Open Piano roll for a specific channel
  const handleOpenPianoRoll = (channelId: string) => {
    setProjectState((prev) => ({ ...prev, selectedChannelId: channelId }));
    setActiveTab('piano');
  };

  // Open Channel settings
  const handleOpenChannelSettings = (channel: Channel) => {
    setEditingChannel(channel);
  };

  const handleUpdateChannel = (updated: Channel) => {
    setProjectState((prev) => ({
      ...prev,
      channels: prev.channels.map((c) => (c.id === updated.id ? updated : c)),
    }));
    setEditingChannel(updated);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#14161c] text-slate-100 overflow-hidden font-sans select-none antialiased">
      {/* Signature FL Studio Top Transport & Navigation Bar */}
      <TopHeader
        state={projectState}
        isPlaying={isPlaying}
        activeTab={activeTab}
        currentStep={currentStep}
        currentSongBar={currentSongBar}
        metronome={metronome}
        showKeyboard={showKeyboard}
        onTogglePlay={handleTogglePlay}
        onStop={handleStop}
        onUpdateState={setProjectState}
        onSetActiveTab={setActiveTab}
        onToggleMetronome={handleToggleMetronome}
        onToggleKeyboard={() => setShowKeyboard((prev) => !prev)}
        onOpenExportModal={() => setShowExportModal(true)}
        onOpenProjectModal={() => setShowProjectModal(true)}
      />

      {/* Main Workspace Area (Active Tab) */}
      <main className="flex-1 flex overflow-hidden relative">
        {activeTab === 'rack' && (
          <ChannelRack
            state={projectState}
            currentStep={currentStep}
            isPlaying={isPlaying}
            onUpdateState={setProjectState}
            onOpenPianoRoll={handleOpenPianoRoll}
            onOpenChannelSettings={handleOpenChannelSettings}
          />
        )}

        {activeTab === 'piano' && (
          <PianoRoll
            state={projectState}
            currentStep={currentStep}
            isPlaying={isPlaying}
            selectedChannelId={projectState.selectedChannelId || projectState.channels[0]?.id}
            onUpdateState={setProjectState}
            onSelectChannel={(chId) =>
              setProjectState((prev) => ({ ...prev, selectedChannelId: chId }))
            }
          />
        )}

        {activeTab === 'playlist' && (
          <PlaylistArranger
            state={projectState}
            currentSongBar={currentSongBar}
            currentStep={currentStep}
            isPlaying={isPlaying}
            onUpdateState={setProjectState}
          />
        )}

        {activeTab === 'mixer' && (
          <MixerRack
            state={projectState}
            isPlaying={isPlaying}
            onUpdateState={setProjectState}
          />
        )}

        {activeTab === 'browser' && (
          <BrowserSidebar
            state={projectState}
            onUpdateState={setProjectState}
            onLoadProjectPreset={(preset) => {
              setProjectState(preset);
              handleStop();
            }}
          />
        )}
      </main>

      {/* Virtual Musical Keyboard / Drum Pads bottom drawer */}
      {showKeyboard && (
        <VirtualKeyboard
          state={projectState}
          onClose={() => setShowKeyboard(false)}
          selectedChannelId={projectState.selectedChannelId || projectState.channels[0]?.id}
          onSelectChannel={(chId) =>
            setProjectState((prev) => ({ ...prev, selectedChannelId: chId }))
          }
        />
      )}

      {/* Modals */}
      {showExportModal && (
        <ExportModal state={projectState} onClose={() => setShowExportModal(false)} />
      )}

      {showProjectModal && (
        <ProjectManagerModal
          currentState={projectState}
          onClose={() => setShowProjectModal(false)}
          onLoadProject={(proj) => {
            setProjectState(proj);
            handleStop();
          }}
        />
      )}

      {editingChannel && (
        <ChannelSettingsModal
          channel={editingChannel}
          onClose={() => setEditingChannel(null)}
          onUpdateChannel={handleUpdateChannel}
        />
      )}
    </div>
  );
}
