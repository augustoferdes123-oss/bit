import { Channel, MixerChannel, Pattern, PlaylistClip, PlaylistTrack, ProjectState } from '../types';

export const DEFAULT_MIXER_CHANNELS: MixerChannel[] = [
  {
    id: 0,
    name: 'Master',
    volume: 1.0,
    pan: 0,
    muted: false,
    solo: false,
    eqLow: 0,
    eqMid: 0,
    eqHigh: 0,
    reverbSend: 0,
    delaySend: 0,
    delayTime: 0.375,
    delayFeedback: 0.3,
    distortion: 0,
    filterCutoff: 20000,
    bitcrush: 0,
  },
  {
    id: 1,
    name: 'Kick & 808',
    volume: 1.0,
    pan: 0,
    muted: false,
    solo: false,
    eqLow: 2.0,
    eqMid: -1.0,
    eqHigh: 1.0,
    reverbSend: 0.05,
    delaySend: 0,
    delayTime: 0.25,
    delayFeedback: 0.2,
    distortion: 0.05,
    filterCutoff: 18000,
    bitcrush: 0,
  },
  {
    id: 2,
    name: 'Snare / Clap',
    volume: 0.95,
    pan: 0,
    muted: false,
    solo: false,
    eqLow: -2.0,
    eqMid: 1.5,
    eqHigh: 3.0,
    reverbSend: 0.25,
    delaySend: 0.1,
    delayTime: 0.375,
    delayFeedback: 0.25,
    distortion: 0.02,
    filterCutoff: 20000,
    bitcrush: 0,
  },
  {
    id: 3,
    name: 'Hi-Hats',
    volume: 0.85,
    pan: 0.15,
    muted: false,
    solo: false,
    eqLow: -6.0,
    eqMid: 0,
    eqHigh: 4.0,
    reverbSend: 0.1,
    delaySend: 0.15,
    delayTime: 0.25,
    delayFeedback: 0.3,
    distortion: 0,
    filterCutoff: 20000,
    bitcrush: 0,
  },
  {
    id: 4,
    name: 'Percs / FX',
    volume: 0.85,
    pan: -0.2,
    muted: false,
    solo: false,
    eqLow: -2.0,
    eqMid: 1.0,
    eqHigh: 2.0,
    reverbSend: 0.3,
    delaySend: 0.2,
    delayTime: 0.375,
    delayFeedback: 0.4,
    distortion: 0,
    filterCutoff: 20000,
    bitcrush: 0,
  },
  {
    id: 5,
    name: '808 Sub',
    volume: 1.1,
    pan: 0,
    muted: false,
    solo: false,
    eqLow: 3.5,
    eqMid: -2.0,
    eqHigh: -4.0,
    reverbSend: 0,
    delaySend: 0,
    delayTime: 0.25,
    delayFeedback: 0.1,
    distortion: 0.08,
    filterCutoff: 4000,
    bitcrush: 0,
  },
  {
    id: 6,
    name: 'Lead Synth',
    volume: 0.9,
    pan: 0.1,
    muted: false,
    solo: false,
    eqLow: -3.0,
    eqMid: 1.5,
    eqHigh: 2.0,
    reverbSend: 0.35,
    delaySend: 0.35,
    delayTime: 0.375,
    delayFeedback: 0.45,
    distortion: 0.05,
    filterCutoff: 12000,
    bitcrush: 0,
  },
  {
    id: 7,
    name: 'Keys / Pad',
    volume: 0.85,
    pan: -0.15,
    muted: false,
    solo: false,
    eqLow: -1.0,
    eqMid: 0.5,
    eqHigh: 1.5,
    reverbSend: 0.45,
    delaySend: 0.3,
    delayTime: 0.5,
    delayFeedback: 0.4,
    distortion: 0,
    filterCutoff: 8000,
    bitcrush: 0,
  },
  {
    id: 8,
    name: 'Aux / FX',
    volume: 0.9,
    pan: 0,
    muted: false,
    solo: false,
    eqLow: 0,
    eqMid: 0,
    eqHigh: 0,
    reverbSend: 0.2,
    delaySend: 0.2,
    delayTime: 0.25,
    delayFeedback: 0.2,
    distortion: 0,
    filterCutoff: 20000,
    bitcrush: 0,
  },
];

export const DEFAULT_PLAYLIST_TRACKS: PlaylistTrack[] = [
  { id: 't1', name: 'Track 1 - Drums', muted: false, solo: false, volume: 1.0 },
  { id: 't2', name: 'Track 2 - Bass / 808', muted: false, solo: false, volume: 1.0 },
  { id: 't3', name: 'Track 3 - Melody / Lead', muted: false, solo: false, volume: 1.0 },
  { id: 't4', name: 'Track 4 - Chords / Pad', muted: false, solo: false, volume: 1.0 },
  { id: 't5', name: 'Track 5 - Percussion / FX', muted: false, solo: false, volume: 1.0 },
  { id: 't6', name: 'Track 6 - Extra FX', muted: false, solo: false, volume: 1.0 },
];

// Helper to make empty steps array
export function makeSteps(length: number, activeIndices: number[] = [], velocity: number = 0.85) {
  return Array.from({ length }, (_, i) => ({
    active: activeIndices.includes(i),
    velocity: activeIndices.includes(i) ? velocity : 0.8,
  }));
}

/**
 * 1. Trap Banger Preset (FL Studio Classic 808 Beat)
 */
export function getTrapBangerProject(): ProjectState {
  const kickId = 'ch_kick';
  const snareId = 'ch_snare';
  const clapId = 'ch_clap';
  const hatId = 'ch_hat';
  const openHatId = 'ch_openhat';
  const bass808Id = 'ch_808';
  const melodyId = 'ch_lead';
  const padId = 'ch_pad';

  const channels: Channel[] = [
    {
      id: kickId,
      name: '808 Kick',
      type: 'kick',
      color: '#f97316', // FL Orange
      volume: 1.05,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 1,
    },
    {
      id: clapId,
      name: 'Trap Clap',
      type: 'clap',
      color: '#e11d48',
      volume: 0.95,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 2,
    },
    {
      id: snareId,
      name: 'Snare Hard',
      type: 'snare',
      color: '#ef4444',
      volume: 0.9,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 2,
    },
    {
      id: hatId,
      name: 'Hi-Hat 16th Rolls',
      type: 'hihat_closed',
      color: '#eab308',
      volume: 0.8,
      pan: 0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 3,
    },
    {
      id: openHatId,
      name: 'Open Hat',
      type: 'hihat_open',
      color: '#84cc16',
      volume: 0.75,
      pan: -0.15,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 3,
    },
    {
      id: bass808Id,
      name: 'Spinz 808 Bass',
      type: '808_bass',
      color: '#06b6d4',
      volume: 1.15,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 5,
      synthParams: {
        wave: 'sine',
        attack: 0.005,
        decay: 0.4,
        sustain: 0.7,
        release: 0.25,
        cutoff: 2800,
        resonance: 2.5,
        detune: 0,
        subLevel: 0.8,
        glide: 0.05,
      },
    },
    {
      id: melodyId,
      name: 'Dark Bell Flute',
      type: 'lead_synth',
      color: '#8b5cf6',
      volume: 0.85,
      pan: 0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 6,
      synthParams: {
        wave: 'sawtooth',
        attack: 0.02,
        decay: 0.25,
        sustain: 0.4,
        release: 0.35,
        cutoff: 4500,
        resonance: 3,
        detune: 8,
        subLevel: 0.1,
        glide: 0.02,
      },
    },
    {
      id: padId,
      name: 'Ambient Trap Pad',
      type: 'pad',
      color: '#ec4899',
      volume: 0.8,
      pan: -0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 7,
      synthParams: {
        wave: 'triangle',
        attack: 0.25,
        decay: 0.4,
        sustain: 0.8,
        release: 0.6,
        cutoff: 2200,
        resonance: 1.2,
        detune: 12,
        subLevel: 0.3,
        glide: 0,
      },
    },
  ];

  // Pattern 1: Main Trap Beat (16 steps)
  const p1: Pattern = {
    id: 'pat_1',
    name: 'Beat Main',
    color: '#f97316',
    length: 16,
    steps: {
      [kickId]: makeSteps(16, [0, 6, 8, 10, 14]),
      [clapId]: makeSteps(16, [4, 12]),
      [snareId]: makeSteps(16, [12, 15]),
      [hatId]: makeSteps(16, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      [openHatId]: makeSteps(16, [2, 10]),
      [bass808Id]: makeSteps(16, []),
      [melodyId]: makeSteps(16, []),
      [padId]: makeSteps(16, []),
    },
    pianoNotes: {
      [kickId]: [],
      [clapId]: [],
      [snareId]: [],
      [hatId]: [],
      [openHatId]: [],
      [bass808Id]: [
        { id: 'n1', channelId: bass808Id, note: 36, startStep: 0, durationSteps: 4, velocity: 0.95 }, // C2
        { id: 'n2', channelId: bass808Id, note: 36, startStep: 6, durationSteps: 2, velocity: 0.9 },
        { id: 'n3', channelId: bass808Id, note: 39, startStep: 8, durationSteps: 2, velocity: 0.95 }, // D#2
        { id: 'n4', channelId: bass808Id, note: 41, startStep: 10, durationSteps: 4, velocity: 0.9 }, // F2
        { id: 'n5', channelId: bass808Id, note: 38, startStep: 14, durationSteps: 2, velocity: 0.9 }, // D2
      ],
      [melodyId]: [
        { id: 'm1', channelId: melodyId, note: 60, startStep: 0, durationSteps: 2, velocity: 0.85 }, // C4
        { id: 'm2', channelId: melodyId, note: 63, startStep: 2, durationSteps: 2, velocity: 0.85 }, // D#4
        { id: 'm3', channelId: melodyId, note: 67, startStep: 4, durationSteps: 3, velocity: 0.9 },  // G4
        { id: 'm4', channelId: melodyId, note: 65, startStep: 7, durationSteps: 1, velocity: 0.8 },  // F4
        { id: 'm5', channelId: melodyId, note: 63, startStep: 8, durationSteps: 2, velocity: 0.85 }, // D#4
        { id: 'm6', channelId: melodyId, note: 62, startStep: 10, durationSteps: 2, velocity: 0.85 },// D4
        { id: 'm7', channelId: melodyId, note: 58, startStep: 12, durationSteps: 2, velocity: 0.8 }, // A#3
        { id: 'm8', channelId: melodyId, note: 60, startStep: 14, durationSteps: 2, velocity: 0.85 }, // C4
      ],
      [padId]: [
        { id: 'p1', channelId: padId, note: 48, startStep: 0, durationSteps: 16, velocity: 0.75 }, // C3
        { id: 'p2', channelId: padId, note: 55, startStep: 0, durationSteps: 16, velocity: 0.7 },  // G3
        { id: 'p3', channelId: padId, note: 60, startStep: 0, durationSteps: 16, velocity: 0.7 },  // C4
      ],
    },
  };

  // Pattern 2: Intro / Verse Melody & Soft Hats
  const p2: Pattern = {
    id: 'pat_2',
    name: 'Intro / Melody',
    color: '#8b5cf6',
    length: 16,
    steps: {
      [kickId]: makeSteps(16, []),
      [clapId]: makeSteps(16, []),
      [snareId]: makeSteps(16, []),
      [hatId]: makeSteps(16, [0, 4, 8, 12]),
      [openHatId]: makeSteps(16, [10]),
      [bass808Id]: makeSteps(16, []),
      [melodyId]: makeSteps(16, []),
      [padId]: makeSteps(16, []),
    },
    pianoNotes: {
      [kickId]: [],
      [clapId]: [],
      [snareId]: [],
      [hatId]: [],
      [openHatId]: [],
      [bass808Id]: [],
      [melodyId]: [
        { id: 'im1', channelId: melodyId, note: 60, startStep: 0, durationSteps: 4, velocity: 0.8 },
        { id: 'im2', channelId: melodyId, note: 67, startStep: 4, durationSteps: 4, velocity: 0.85 },
        { id: 'im3', channelId: melodyId, note: 70, startStep: 8, durationSteps: 4, velocity: 0.85 },
        { id: 'im4', channelId: melodyId, note: 68, startStep: 12, durationSteps: 4, velocity: 0.8 },
      ],
      [padId]: [
        { id: 'ip1', channelId: padId, note: 48, startStep: 0, durationSteps: 16, velocity: 0.65 },
        { id: 'ip2', channelId: padId, note: 55, startStep: 0, durationSteps: 16, velocity: 0.65 },
      ],
    },
  };

  // Pattern 3: Drop & Fast Drum Roll
  const p3: Pattern = {
    id: 'pat_3',
    name: 'Drop Variation',
    color: '#ec4899',
    length: 16,
    steps: {
      [kickId]: makeSteps(16, [0, 3, 6, 8, 11, 14]),
      [clapId]: makeSteps(16, [4, 12]),
      [snareId]: makeSteps(16, [12, 13, 14, 15]),
      [hatId]: makeSteps(16, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      [openHatId]: makeSteps(16, [2, 6, 10, 14]),
      [bass808Id]: makeSteps(16, []),
      [melodyId]: makeSteps(16, []),
      [padId]: makeSteps(16, []),
    },
    pianoNotes: {
      [kickId]: [],
      [clapId]: [],
      [snareId]: [],
      [hatId]: [],
      [openHatId]: [],
      [bass808Id]: [
        { id: 'dn1', channelId: bass808Id, note: 36, startStep: 0, durationSteps: 3, velocity: 1.0 },
        { id: 'dn2', channelId: bass808Id, note: 43, startStep: 3, durationSteps: 3, velocity: 0.95 },
        { id: 'dn3', channelId: bass808Id, note: 41, startStep: 6, durationSteps: 2, velocity: 0.95 },
        { id: 'dn4', channelId: bass808Id, note: 39, startStep: 8, durationSteps: 3, velocity: 1.0 },
        { id: 'dn5', channelId: bass808Id, note: 46, startStep: 11, durationSteps: 3, velocity: 0.95 },
        { id: 'dn6', channelId: bass808Id, note: 36, startStep: 14, durationSteps: 2, velocity: 1.0 },
      ],
      [melodyId]: [
        { id: 'dm1', channelId: melodyId, note: 72, startStep: 0, durationSteps: 2, velocity: 0.9 },
        { id: 'dm2', channelId: melodyId, note: 75, startStep: 2, durationSteps: 2, velocity: 0.9 },
        { id: 'dm3', channelId: melodyId, note: 79, startStep: 4, durationSteps: 2, velocity: 0.9 },
        { id: 'dm4', channelId: melodyId, note: 77, startStep: 6, durationSteps: 2, velocity: 0.9 },
        { id: 'dm5', channelId: melodyId, note: 75, startStep: 8, durationSteps: 2, velocity: 0.9 },
        { id: 'dm6', channelId: melodyId, note: 74, startStep: 10, durationSteps: 2, velocity: 0.9 },
        { id: 'dm7', channelId: melodyId, note: 70, startStep: 12, durationSteps: 2, velocity: 0.9 },
        { id: 'dm8', channelId: melodyId, note: 72, startStep: 14, durationSteps: 2, velocity: 0.9 },
      ],
      [padId]: [],
    },
  };

  const playlist: PlaylistClip[] = [
    // Intro
    { id: 'c1', patternId: 'pat_2', trackIndex: 2, startBar: 0, durationBars: 2 },
    { id: 'c2', patternId: 'pat_2', trackIndex: 2, startBar: 2, durationBars: 2 },
    // Main Beat
    { id: 'c3', patternId: 'pat_1', trackIndex: 0, startBar: 4, durationBars: 4 },
    { id: 'c4', patternId: 'pat_1', trackIndex: 0, startBar: 8, durationBars: 4 },
    // Drop
    { id: 'c5', patternId: 'pat_3', trackIndex: 1, startBar: 12, durationBars: 4 },
  ];

  return {
    id: 'proj_trap_banger',
    name: 'Metro Trap Banger (FL Studio)',
    bpm: 140,
    swing: 0.12,
    mode: 'PAT',
    currentPatternId: 'pat_1',
    patterns: [p1, p2, p3],
    channels,
    playlist,
    playlistTracks: DEFAULT_PLAYLIST_TRACKS,
    mixer: DEFAULT_MIXER_CHANNELS,
    masterVolume: 0.95,
    masterPitch: 0,
    selectedChannelId: kickId,
  };
}

/**
 * 2. Synthwave Cyberpunk Project Preset
 */
export function getSynthwaveProject(): ProjectState {
  const kickId = 'sw_kick';
  const snareId = 'sw_snare';
  const hatId = 'sw_hat';
  const bassId = 'sw_bass';
  const leadId = 'sw_lead';
  const chordsId = 'sw_chords';

  const channels: Channel[] = [
    {
      id: kickId,
      name: 'Retro 80s Kick',
      type: 'kick',
      color: '#f43f5e',
      volume: 1.0,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 1,
    },
    {
      id: snareId,
      name: 'Gated Synth Snare',
      type: 'snare',
      color: '#06b6d4',
      volume: 0.95,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 2,
    },
    {
      id: hatId,
      name: 'Running 8th Hats',
      type: 'hihat_closed',
      color: '#eab308',
      volume: 0.75,
      pan: 0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 3,
    },
    {
      id: bassId,
      name: 'Rolling Saw Bass',
      type: '808_bass',
      color: '#a855f7',
      volume: 1.0,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 5,
      synthParams: {
        wave: 'sawtooth',
        attack: 0.005,
        decay: 0.2,
        sustain: 0.3,
        release: 0.15,
        cutoff: 1800,
        resonance: 4,
        detune: 6,
        subLevel: 0.5,
        glide: 0,
      },
    },
    {
      id: leadId,
      name: 'Cyberpunk Solo Lead',
      type: 'lead_synth',
      color: '#3b82f6',
      volume: 0.9,
      pan: 0.15,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 6,
      synthParams: {
        wave: 'square',
        attack: 0.03,
        decay: 0.3,
        sustain: 0.6,
        release: 0.4,
        cutoff: 6000,
        resonance: 2.5,
        detune: 10,
        subLevel: 0.15,
        glide: 0.04,
      },
    },
    {
      id: chordsId,
      name: 'Analog Poly Keys',
      type: 'keys',
      color: '#10b981',
      volume: 0.85,
      pan: -0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 7,
      synthParams: {
        wave: 'sawtooth',
        attack: 0.05,
        decay: 0.4,
        sustain: 0.6,
        release: 0.4,
        cutoff: 3200,
        resonance: 1.5,
        detune: 14,
        subLevel: 0.2,
        glide: 0,
      },
    },
  ];

  const p1: Pattern = {
    id: 'sw_pat1',
    name: 'Synthwave Night Drive',
    color: '#06b6d4',
    length: 16,
    steps: {
      [kickId]: makeSteps(16, [0, 4, 8, 12]), // 4-on-the-floor
      [snareId]: makeSteps(16, [4, 12]),
      [hatId]: makeSteps(16, [2, 6, 10, 14]), // offbeat
      [bassId]: makeSteps(16, []),
      [leadId]: makeSteps(16, []),
      [chordsId]: makeSteps(16, []),
    },
    pianoNotes: {
      [kickId]: [],
      [snareId]: [],
      [hatId]: [],
      [bassId]: [
        { id: 'b1', channelId: bassId, note: 33, startStep: 0, durationSteps: 1, velocity: 0.9 }, // A1
        { id: 'b2', channelId: bassId, note: 33, startStep: 1, durationSteps: 1, velocity: 0.85 },
        { id: 'b3', channelId: bassId, note: 33, startStep: 2, durationSteps: 1, velocity: 0.9 },
        { id: 'b4', channelId: bassId, note: 33, startStep: 3, durationSteps: 1, velocity: 0.85 },
        { id: 'b5', channelId: bassId, note: 33, startStep: 4, durationSteps: 1, velocity: 0.9 },
        { id: 'b6', channelId: bassId, note: 33, startStep: 5, durationSteps: 1, velocity: 0.85 },
        { id: 'b7', channelId: bassId, note: 33, startStep: 6, durationSteps: 1, velocity: 0.9 },
        { id: 'b8', channelId: bassId, note: 33, startStep: 7, durationSteps: 1, velocity: 0.85 },
        { id: 'b9', channelId: bassId, note: 29, startStep: 8, durationSteps: 1, velocity: 0.9 }, // F1
        { id: 'b10', channelId: bassId, note: 29, startStep: 9, durationSteps: 1, velocity: 0.85 },
        { id: 'b11', channelId: bassId, note: 31, startStep: 12, durationSteps: 1, velocity: 0.9 }, // G1
        { id: 'b12', channelId: bassId, note: 31, startStep: 13, durationSteps: 1, velocity: 0.85 },
        { id: 'b13', channelId: bassId, note: 33, startStep: 14, durationSteps: 2, velocity: 0.9 }, // A1
      ],
      [leadId]: [
        { id: 'l1', channelId: leadId, note: 69, startStep: 0, durationSteps: 3, velocity: 0.9 }, // A4
        { id: 'l2', channelId: leadId, note: 72, startStep: 3, durationSteps: 3, velocity: 0.9 }, // C5
        { id: 'l3', channelId: leadId, note: 76, startStep: 6, durationSteps: 4, velocity: 0.95 },// E5
        { id: 'l4', channelId: leadId, note: 74, startStep: 10, durationSteps: 2, velocity: 0.85 },// D5
        { id: 'l5', channelId: leadId, note: 72, startStep: 12, durationSteps: 4, velocity: 0.9 }, // C5
      ],
      [chordsId]: [
        { id: 'c1', channelId: chordsId, note: 57, startStep: 0, durationSteps: 8, velocity: 0.75 }, // A3
        { id: 'c2', channelId: chordsId, note: 60, startStep: 0, durationSteps: 8, velocity: 0.75 }, // C4
        { id: 'c3', channelId: chordsId, note: 64, startStep: 0, durationSteps: 8, velocity: 0.75 }, // E4
        { id: 'c4', channelId: chordsId, note: 53, startStep: 8, durationSteps: 8, velocity: 0.75 }, // F3
        { id: 'c5', channelId: chordsId, note: 57, startStep: 8, durationSteps: 8, velocity: 0.75 }, // A3
        { id: 'c6', channelId: chordsId, note: 60, startStep: 8, durationSteps: 8, velocity: 0.75 }, // C4
      ],
    },
  };

  return {
    id: 'proj_synthwave',
    name: 'Synthwave 80s Cyberpunk',
    bpm: 120,
    swing: 0,
    mode: 'PAT',
    currentPatternId: 'sw_pat1',
    patterns: [p1],
    channels,
    playlist: [{ id: 'sw_c1', patternId: 'sw_pat1', trackIndex: 0, startBar: 0, durationBars: 4 }],
    playlistTracks: DEFAULT_PLAYLIST_TRACKS,
    mixer: DEFAULT_MIXER_CHANNELS,
    masterVolume: 0.95,
    masterPitch: 0,
    selectedChannelId: kickId,
  };
}

/**
 * 3. Brazilian Baile Funk / Afrobeat Groove
 */
export function getBrazilianFunkProject(): ProjectState {
  const kickId = 'fk_kick';
  const snareId = 'fk_snare';
  const percId = 'fk_perc';
  const tomId = 'fk_tom';
  const bassId = 'fk_bass';
  const pluckId = 'fk_pluck';

  const channels: Channel[] = [
    {
      id: kickId,
      name: 'Funk Beatbox Kick',
      type: 'kick',
      color: '#f97316',
      volume: 1.1,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 1,
    },
    {
      id: snareId,
      name: 'Tamborzão Snare',
      type: 'snare',
      color: '#ec4899',
      volume: 1.0,
      pan: 0,
      pitch: 3,
      muted: false,
      solo: false,
      mixerTrack: 2,
    },
    {
      id: percId,
      name: 'Clap / Woodblock',
      type: 'perc',
      color: '#eab308',
      volume: 0.85,
      pan: -0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 4,
    },
    {
      id: tomId,
      name: 'Low Tom Afro',
      type: 'tom',
      color: '#84cc16',
      volume: 0.9,
      pan: 0.15,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 4,
    },
    {
      id: bassId,
      name: 'Sub 808 Baile',
      type: '808_bass',
      color: '#06b6d4',
      volume: 1.1,
      pan: 0,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 5,
    },
    {
      id: pluckId,
      name: 'Marimba / Pluck',
      type: 'pluck',
      color: '#8b5cf6',
      volume: 0.85,
      pan: 0.1,
      pitch: 0,
      muted: false,
      solo: false,
      mixerTrack: 6,
      synthParams: {
        wave: 'sine',
        attack: 0.005,
        decay: 0.18,
        sustain: 0.1,
        release: 0.1,
        cutoff: 5000,
        resonance: 2,
        detune: 0,
        subLevel: 0,
        glide: 0,
      },
    },
  ];

  // Iconic Brazilian Tamborzão Funk rhythm (Tchá Tchá Tum)
  const p1: Pattern = {
    id: 'fk_pat1',
    name: 'Tamborzão Beat',
    color: '#f97316',
    length: 16,
    steps: {
      [kickId]: makeSteps(16, [0, 6, 8, 14]), // Tum ... Tum Tum
      [snareId]: makeSteps(16, [3, 7, 11, 15]), // Tchá Tchá
      [percId]: makeSteps(16, [2, 10]),
      [tomId]: makeSteps(16, [4, 12]),
      [bassId]: makeSteps(16, []),
      [pluckId]: makeSteps(16, []),
    },
    pianoNotes: {
      [kickId]: [],
      [snareId]: [],
      [percId]: [],
      [tomId]: [],
      [bassId]: [
        { id: 'fb1', channelId: bassId, note: 36, startStep: 0, durationSteps: 6, velocity: 1.0 },
        { id: 'fb2', channelId: bassId, note: 36, startStep: 8, durationSteps: 6, velocity: 1.0 },
      ],
      [pluckId]: [
        { id: 'fp1', channelId: pluckId, note: 60, startStep: 0, durationSteps: 2, velocity: 0.85 },
        { id: 'fp2', channelId: pluckId, note: 63, startStep: 3, durationSteps: 2, velocity: 0.9 },
        { id: 'fp3', channelId: pluckId, note: 65, startStep: 6, durationSteps: 2, velocity: 0.85 },
        { id: 'fp4', channelId: pluckId, note: 67, startStep: 8, durationSteps: 3, velocity: 0.9 },
        { id: 'fp5', channelId: pluckId, note: 70, startStep: 11, durationSteps: 2, velocity: 0.85 },
        { id: 'fp6', channelId: pluckId, note: 67, startStep: 14, durationSteps: 2, velocity: 0.85 },
      ],
    },
  };

  return {
    id: 'proj_funk',
    name: 'Brazilian Funk 130 BPM',
    bpm: 130,
    swing: 0.05,
    mode: 'PAT',
    currentPatternId: 'fk_pat1',
    patterns: [p1],
    channels,
    playlist: [{ id: 'fk_c1', patternId: 'fk_pat1', trackIndex: 0, startBar: 0, durationBars: 4 }],
    playlistTracks: DEFAULT_PLAYLIST_TRACKS,
    mixer: DEFAULT_MIXER_CHANNELS,
    masterVolume: 0.95,
    masterPitch: 0,
    selectedChannelId: kickId,
  };
}
