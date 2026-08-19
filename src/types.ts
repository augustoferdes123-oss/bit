export type InstrumentType =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'hihat_closed'
  | 'hihat_open'
  | 'tom'
  | 'perc'
  | '808_bass'
  | 'lead_synth'
  | 'pluck'
  | 'pad'
  | 'keys'
  | 'custom_sample';

export interface SynthParams {
  wave: OscillatorType;
  attack: number;    // seconds (0.001 - 2)
  decay: number;     // seconds (0.01 - 2)
  sustain: number;   // 0 - 1
  release: number;   // seconds (0.01 - 3)
  cutoff: number;    // Hz (50 - 20000)
  resonance: number; // Q (0 - 20)
  detune: number;    // cents (-100 to 100)
  subLevel: number;  // 0 - 1
  glide: number;     // seconds (0 - 0.5)
}

export interface Step {
  active: boolean;
  velocity: number; // 0 - 1
  pitchOffset?: number; // semitones (-24 to +24)
}

export interface PianoNote {
  id: string;
  channelId: string;
  note: number; // MIDI number (e.g. 60 = C4)
  startStep: number; // 16th note step index (e.g. 0 to 63)
  durationSteps: number; // length in 16th steps (e.g. 1 = 16th, 2 = 8th, 4 = 1/4 note)
  velocity: number; // 0 - 1
}

export interface Channel {
  id: string;
  name: string;
  type: InstrumentType;
  color: string;
  volume: number; // 0 - 1.2
  pan: number; // -1 to +1
  pitch: number; // semitone offset (-24 to +24)
  muted: boolean;
  solo: boolean;
  mixerTrack: number; // 1 to 8 (0 is master)
  synthParams?: SynthParams;
  sampleBuffer?: AudioBuffer;
  sampleName?: string;
  sampleBlobUrl?: string;
}

export interface Pattern {
  id: string;
  name: string;
  color: string;
  steps: Record<string, Step[]>; // channelId -> array of 16/32/64 steps
  pianoNotes: Record<string, PianoNote[]>; // channelId -> array of notes
  length: number; // usually 16, 32, or 64 steps
}

export interface PlaylistClip {
  id: string;
  patternId: string;
  trackIndex: number; // 0 to 7
  startBar: number; // 0, 1, 2, ...
  durationBars: number; // e.g. 1, 2, 4
  color?: string;
}

export interface PlaylistTrack {
  id: string;
  name: string;
  muted: boolean;
  solo: boolean;
  volume: number;
}

export interface MixerChannel {
  id: number; // 0 = Master, 1-8 = Inserts
  name: string;
  volume: number; // 0 - 1.5
  pan: number; // -1 to +1
  muted: boolean;
  solo: boolean;
  eqLow: number; // -12dB to +12dB
  eqMid: number; // -12dB to +12dB
  eqHigh: number; // -12dB to +12dB
  reverbSend: number; // 0 - 1
  delaySend: number; // 0 - 1
  delayTime: number; // fractions (0.125, 0.25, 0.375, 0.5 sec or beats)
  delayFeedback: number; // 0 - 0.85
  distortion: number; // 0 - 1
  filterCutoff: number; // 20 - 20000 Hz
  bitcrush: number; // 0 - 1
}

export interface ProjectState {
  id: string;
  name: string;
  bpm: number;
  swing: number; // 0 to 0.75
  mode: 'PAT' | 'SONG';
  currentPatternId: string;
  patterns: Pattern[];
  channels: Channel[];
  playlist: PlaylistClip[];
  playlistTracks: PlaylistTrack[];
  mixer: MixerChannel[];
  masterVolume: number;
  masterPitch: number;
  selectedChannelId: string;
}

export type ActiveTab = 'rack' | 'piano' | 'playlist' | 'mixer' | 'browser';
