import { Channel, MixerChannel, Pattern, PianoNote, PlaylistClip, ProjectState, Step } from '../types';
import { playDrumSound, playSynthNote, playSampleBuffer } from './soundGenerator';

/**
 * Robust Web Audio Engine with FL Studio Lookahead Scheduling,
 * Multichannel Effects Mixer, Offline WAV Exporter & Audio Analysis
 */

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private isRecording: boolean = false;
  
  // Timing & Scheduler
  private bpm: number = 130;
  private swing: number = 0; // 0 to 0.5
  private currentStep: number = 0;
  private currentSongBar: number = 0;
  private nextStepTime: number = 0;
  private timerId: number | null = null;
  private lookaheadMs: number = 25;
  private scheduleAheadSec: number = 0.1;

  // Master Nodes
  private masterGain: GainNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private masterReverb: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private masterDelay: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private delayFeedbackGain: GainNode | null = null;

  // Channel Nodes (index 1 to 8)
  private channelInputs: Map<number, GainNode> = new Map();
  private channelPanners: Map<number, StereoPannerNode> = new Map();
  private channelGains: Map<number, GainNode> = new Map();
  private channelAnalysers: Map<number, AnalyserNode> = new Map();
  private channelEQLow: Map<number, BiquadFilterNode> = new Map();
  private channelEQMid: Map<number, BiquadFilterNode> = new Map();
  private channelEQHigh: Map<number, BiquadFilterNode> = new Map();
  private channelDistortions: Map<number, WaveShaperNode> = new Map();

  // State reference for playback
  private stateRef: ProjectState | null = null;
  private onStepCallback: ((step: number, songBar: number) => void) | null = null;
  private metronomeEnabled: boolean = false;

  // Mic recording
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];

  constructor() {
    // Lazy AudioContext initialization on user gesture
  }

  public getContext(): AudioContext {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.setupMasterGraph();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  private setupMasterGraph() {
    if (!this.ctx) return;
    const ctx = this.ctx;

    // Master Gain & Limiter
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.9, ctx.currentTime);

    this.masterLimiter = ctx.createDynamicsCompressor();
    this.masterLimiter.threshold.setValueAtTime(-0.5, ctx.currentTime);
    this.masterLimiter.knee.setValueAtTime(4, ctx.currentTime);
    this.masterLimiter.ratio.setValueAtTime(16, ctx.currentTime);
    this.masterLimiter.attack.setValueAtTime(0.003, ctx.currentTime);
    this.masterLimiter.release.setValueAtTime(0.1, ctx.currentTime);

    // Spectrum Analyser
    this.masterAnalyser = ctx.createAnalyser();
    this.masterAnalyser.fftSize = 512;
    this.masterAnalyser.smoothingTimeConstant = 0.8;

    // Master Reverb (Algorithmic Impulse Response)
    this.masterReverb = ctx.createConvolver();
    this.masterReverb.buffer = this.createReverbImpulse(2.0, 2.0);
    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.setValueAtTime(0.4, ctx.currentTime);
    this.masterReverb.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);

    // Master Stereo Ping-Pong / Tempo Delay
    this.masterDelay = ctx.createDelay(2.0);
    this.masterDelay.delayTime.setValueAtTime((60 / this.bpm) * 0.75, ctx.currentTime); // Dotted 8th
    this.delayGain = ctx.createGain();
    this.delayGain.gain.setValueAtTime(0.3, ctx.currentTime);
    this.delayFeedbackGain = ctx.createGain();
    this.delayFeedbackGain.gain.setValueAtTime(0.45, ctx.currentTime);

    this.masterDelay.connect(this.delayGain);
    this.delayGain.connect(this.masterGain);
    this.masterDelay.connect(this.delayFeedbackGain);
    this.delayFeedbackGain.connect(this.masterDelay);

    // Master Routing: masterGain -> masterLimiter -> masterAnalyser -> destination
    this.masterGain.connect(this.masterLimiter);
    this.masterLimiter.connect(this.masterAnalyser);
    this.masterAnalyser.connect(ctx.destination);

    // Setup 8 Mixer Tracks
    for (let i = 1; i <= 8; i++) {
      this.setupChannelGraph(i);
    }
  }

  private setupChannelGraph(trackId: number) {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;

    const inputGain = ctx.createGain();
    const eqLow = ctx.createBiquadFilter();
    eqLow.type = 'lowshelf';
    eqLow.frequency.setValueAtTime(200, ctx.currentTime);
    eqLow.gain.setValueAtTime(0, ctx.currentTime);

    const eqMid = ctx.createBiquadFilter();
    eqMid.type = 'peaking';
    eqMid.frequency.setValueAtTime(1200, ctx.currentTime);
    eqMid.Q.setValueAtTime(1.0, ctx.currentTime);
    eqMid.gain.setValueAtTime(0, ctx.currentTime);

    const eqHigh = ctx.createBiquadFilter();
    eqHigh.type = 'highshelf';
    eqHigh.frequency.setValueAtTime(6000, ctx.currentTime);
    eqHigh.gain.setValueAtTime(0, ctx.currentTime);

    const dist = ctx.createWaveShaper();
    dist.curve = this.makeDistortionCurve(0);
    dist.oversample = '2x';

    let panner: StereoPannerNode;
    if (ctx.createStereoPanner) {
      panner = ctx.createStereoPanner();
    } else {
      // Fallback
      panner = ctx.createGain() as unknown as StereoPannerNode;
    }

    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(1.0, ctx.currentTime);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;

    // Connect chain: Input -> EQLow -> EQMid -> EQHigh -> Dist -> Panner -> TrackGain -> Analyser -> MasterGain
    inputGain.connect(eqLow);
    eqLow.connect(eqMid);
    eqMid.connect(eqHigh);
    eqHigh.connect(dist);
    dist.connect(panner);
    panner.connect(trackGain);
    trackGain.connect(analyser);
    analyser.connect(this.masterGain);

    // Reverb / Delay sends
    if (this.masterReverb) {
      const revSend = ctx.createGain();
      revSend.gain.setValueAtTime(0.15, ctx.currentTime);
      trackGain.connect(revSend);
      revSend.connect(this.masterReverb);
    }
    if (this.masterDelay) {
      const delSend = ctx.createGain();
      delSend.gain.setValueAtTime(0.1, ctx.currentTime);
      trackGain.connect(delSend);
      delSend.connect(this.masterDelay);
    }

    this.channelInputs.set(trackId, inputGain);
    this.channelEQLow.set(trackId, eqLow);
    this.channelEQMid.set(trackId, eqMid);
    this.channelEQHigh.set(trackId, eqHigh);
    this.channelDistortions.set(trackId, dist);
    this.channelPanners.set(trackId, panner);
    this.channelGains.set(trackId, trackGain);
    this.channelAnalysers.set(trackId, analyser);
  }

  // Algorithmic Reverb Impulse Response Generator
  private createReverbImpulse(duration: number, decay: number): AudioBuffer {
    if (!this.ctx) throw new Error('AudioContext missing');
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = i / length;
      const dec = Math.exp(-n * decay);
      left[i] = (Math.random() * 2 - 1) * dec;
      right[i] = (Math.random() * 2 - 1) * dec;
    }
    return impulse;
  }

  // Distortion Curve generator
  private makeDistortionCurve(amount: number): Float32Array {
    const k = typeof amount === 'number' ? amount * 50 : 0;
    const nSamples = 44100;
    const curve = new Float32Array(nSamples);
    const deg = Math.PI / 180;
    for (let i = 0; i < nSamples; ++i) {
      const x = (i * 2) / nSamples - 1;
      if (k === 0) {
        curve[i] = x;
      } else {
        curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
      }
    }
    return curve;
  }

  public updateMixerSettings(mixerChannels: MixerChannel[], masterVolume: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Master
    this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1.5, masterVolume)), now, 0.02);

    // Channels
    mixerChannels.forEach((mix) => {
      if (mix.id === 0) return; // Master
      const gainNode = this.channelGains.get(mix.id);
      if (gainNode) {
        const targetVol = mix.muted ? 0 : mix.volume;
        gainNode.gain.setTargetAtTime(targetVol, now, 0.02);
      }
      const panner = this.channelPanners.get(mix.id);
      if (panner && 'pan' in panner) {
        panner.pan.setTargetAtTime(mix.pan || 0, now, 0.02);
      }
      const eqLow = this.channelEQLow.get(mix.id);
      if (eqLow) {
        eqLow.gain.setTargetAtTime(mix.eqLow || 0, now, 0.02);
      }
      const eqMid = this.channelEQMid.get(mix.id);
      if (eqMid) {
        eqMid.gain.setTargetAtTime(mix.eqMid || 0, now, 0.02);
      }
      const eqHigh = this.channelEQHigh.get(mix.id);
      if (eqHigh) {
        eqHigh.gain.setTargetAtTime(mix.eqHigh || 0, now, 0.02);
      }
      const dist = this.channelDistortions.get(mix.id);
      if (dist && mix.distortion !== undefined) {
        dist.curve = this.makeDistortionCurve(mix.distortion);
      }
    });
  }

  public getChannelInputNode(trackId: number): AudioNode {
    const ctx = this.getContext();
    const node = this.channelInputs.get(trackId);
    if (node) return node;
    return this.masterGain || ctx.destination;
  }

  public getMasterAnalyser(): AnalyserNode | null {
    return this.masterAnalyser;
  }

  public getChannelAnalyser(trackId: number): AnalyserNode | undefined {
    return this.channelAnalysers.get(trackId);
  }

  // Play preview note/sample directly for auditioning
  public previewSound(channel: Channel, note: number = 60, velocity: number = 0.8) {
    const ctx = this.getContext();
    const dest = this.getChannelInputNode(channel.mixerTrack || 1);
    const now = ctx.currentTime;

    if (channel.sampleBuffer) {
      playSampleBuffer(ctx, dest, channel.sampleBuffer, now, velocity * channel.volume, channel.pitch || 0);
      return;
    }

    if (
      ['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(channel.type)
    ) {
      playDrumSound(ctx, dest, channel.type, now, velocity * channel.volume, channel.pitch || 0);
    } else {
      playSynthNote(ctx, dest, channel, note, now, 0.35, velocity * channel.volume);
    }
  }

  public playMetronomeTick(time: number, isBarStart: boolean) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBarStart ? 1200 : 800, time);
    gain.gain.setValueAtTime(0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.035);
  }

  public setMetronome(enabled: boolean) {
    this.metronomeEnabled = enabled;
  }

  // Lookahead Scheduler
  public startPlayback(state: ProjectState, onStep: (step: number, songBar: number) => void) {
    const ctx = this.getContext();
    this.stateRef = state;
    this.bpm = state.bpm;
    this.swing = state.swing || 0;
    this.onStepCallback = onStep;

    if (this.isPlaying) return;
    this.isPlaying = true;
    this.currentStep = 0;
    this.currentSongBar = 0;
    this.nextStepTime = ctx.currentTime + 0.05;

    this.schedulerLoop();
  }

  public updateStateRef(state: ProjectState) {
    this.stateRef = state;
    this.bpm = state.bpm;
    this.swing = state.swing || 0;
    if (this.masterDelay && this.ctx) {
      this.masterDelay.delayTime.setTargetAtTime((60 / this.bpm) * 0.75, this.ctx.currentTime, 0.1);
    }
  }

  public stopPlayback() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.currentStep = 0;
    this.currentSongBar = 0;
    if (this.onStepCallback) {
      this.onStepCallback(0, 0);
    }
  }

  public pausePlayback() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public isEnginePlaying(): boolean {
    return this.isPlaying;
  }

  private schedulerLoop = () => {
    if (!this.isPlaying || !this.ctx) return;

    while (this.nextStepTime < this.ctx.currentTime + this.scheduleAheadSec) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.advanceStep();
    }

    this.timerId = window.setTimeout(this.schedulerLoop, this.lookaheadMs);
  };

  private advanceStep() {
    if (!this.stateRef) return;
    const secondsPerBeat = 60.0 / this.bpm;
    const stepDuration = 0.25 * secondsPerBeat; // 16th note

    // Calculate Swing: odd 16th steps are pushed slightly forward
    let swingOffset = 0;
    if (this.currentStep % 2 === 1 && this.swing > 0) {
      swingOffset = this.swing * stepDuration * 0.6;
    }

    this.nextStepTime += stepDuration + swingOffset;

    if (this.stateRef.mode === 'PAT') {
      const activePat = this.stateRef.patterns.find((p) => p.id === this.stateRef?.currentPatternId);
      const patLength = activePat ? activePat.length : 16;
      this.currentStep = (this.currentStep + 1) % patLength;
    } else {
      // SONG mode
      this.currentStep++;
      this.currentSongBar = Math.floor(this.currentStep / 16);
      
      // Check maximum song length
      let maxBar = 16;
      this.stateRef.playlist.forEach((clip) => {
        const end = clip.startBar + clip.durationBars;
        if (end > maxBar) maxBar = end;
      });
      const maxSteps = Math.max(16, maxBar * 16);

      if (this.currentStep >= maxSteps) {
        this.currentStep = 0;
        this.currentSongBar = 0;
      }
    }
  }

  private scheduleStep(stepIndex: number, time: number) {
    if (!this.ctx || !this.stateRef) return;
    const state = this.stateRef;
    const ctx = this.ctx;

    // Metronome
    if (this.metronomeEnabled && stepIndex % 4 === 0) {
      this.playMetronomeTick(time, stepIndex % 16 === 0);
    }

    // Callback to update UI playhead
    if (this.onStepCallback) {
      const songBar = Math.floor(stepIndex / 16);
      const scheduledTime = time;
      const delay = Math.max(0, (scheduledTime - ctx.currentTime) * 1000);
      setTimeout(() => {
        if (this.isPlaying && this.onStepCallback) {
          this.onStepCallback(stepIndex, songBar);
        }
      }, delay);
    }

    if (state.mode === 'PAT') {
      // Play Current Pattern
      const activePattern = state.patterns.find((p) => p.id === state.currentPatternId);
      if (!activePattern) return;

      this.schedulePatternAtStep(activePattern, stepIndex % activePattern.length, time);
    } else {
      // SONG MODE: find all patterns that intersect current bar and step
      const currentBar = Math.floor(stepIndex / 16);
      const stepInBar = stepIndex % 16;

      const activeClips = state.playlist.filter(
        (clip) => currentBar >= clip.startBar && currentBar < clip.startBar + clip.durationBars
      );

      // Check if track is muted/soloed
      const hasSoloTrack = state.playlistTracks.some((t) => t.solo);

      activeClips.forEach((clip) => {
        const trackMeta = state.playlistTracks[clip.trackIndex];
        if (trackMeta) {
          if (trackMeta.muted) return;
          if (hasSoloTrack && !trackMeta.solo) return;
        }

        const pat = state.patterns.find((p) => p.id === clip.patternId);
        if (!pat) return;

        const clipStepIndex = (currentBar - clip.startBar) * 16 + stepInBar;
        const patStepIndex = clipStepIndex % pat.length;

        this.schedulePatternAtStep(pat, patStepIndex, time);
      });
    }
  }

  private schedulePatternAtStep(pattern: Pattern, stepIndex: number, time: number) {
    if (!this.ctx || !this.stateRef) return;
    const state = this.stateRef;
    const ctx = this.ctx;

    const hasSoloChannel = state.channels.some((c) => c.solo);

    state.channels.forEach((channel) => {
      if (channel.muted) return;
      if (hasSoloChannel && !channel.solo) return;

      const dest = this.getChannelInputNode(channel.mixerTrack || 1);

      // 1. Step Sequencer Steps
      const stepArr = pattern.steps[channel.id];
      if (stepArr && stepArr[stepIndex] && stepArr[stepIndex].active) {
        const step = stepArr[stepIndex];
        const vel = (step.velocity ?? 0.8) * channel.volume;
        const pitch = (channel.pitch || 0) + (step.pitchOffset || 0);

        if (channel.sampleBuffer) {
          playSampleBuffer(ctx, dest, channel.sampleBuffer, time, vel, pitch);
        } else if (['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(channel.type)) {
          playDrumSound(ctx, dest, channel.type, time, vel, pitch);
        } else {
          // Default synth note for step
          playSynthNote(ctx, dest, channel, 60, time, (60 / this.bpm) * 0.25, vel);
        }
      }

      // 2. Piano Roll Notes
      const notes = pattern.pianoNotes[channel.id];
      if (notes && notes.length > 0) {
        const notesToTrigger = notes.filter((n) => n.startStep === stepIndex);
        notesToTrigger.forEach((note) => {
          const stepSeconds = (60 / this.bpm) * 0.25;
          const durationSeconds = note.durationSteps * stepSeconds;
          const vel = note.velocity * channel.volume;

          if (channel.sampleBuffer) {
            const pitch = note.note - 60 + (channel.pitch || 0);
            playSampleBuffer(ctx, dest, channel.sampleBuffer, time, vel, pitch);
          } else if (['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(channel.type)) {
            const pitch = note.note - 60 + (channel.pitch || 0);
            playDrumSound(ctx, dest, channel.type, time, vel, pitch);
          } else {
            playSynthNote(ctx, dest, channel, note.note, time, durationSeconds, vel);
          }
        });
      }
    });
  }

  // Load custom sample from File / URL
  public async loadSampleFromFile(file: File): Promise<AudioBuffer> {
    const ctx = this.getContext();
    const arrayBuffer = await file.arrayBuffer();
    return await ctx.decodeAudioData(arrayBuffer);
  }

  // Microphone Audio Recording
  public async startMicRecording(): Promise<boolean> {
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(this.mediaStream);
      this.recordedChunks = [];
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };
      this.mediaRecorder.start();
      this.isRecording = true;
      return true;
    } catch (err) {
      console.error('Error starting mic recording', err);
      return false;
    }
  }

  public async stopMicRecording(): Promise<{ buffer: AudioBuffer; blob: Blob } | null> {
    if (!this.mediaRecorder || !this.isRecording) return null;
    return new Promise((resolve) => {
      this.mediaRecorder!.onstop = async () => {
        const blob = new Blob(this.recordedChunks, { type: 'audio/webm;codecs=opus' });
        const arrayBuf = await blob.arrayBuffer();
        const ctx = this.getContext();
        try {
          const buffer = await ctx.decodeAudioData(arrayBuf);
          if (this.mediaStream) {
            this.mediaStream.getTracks().forEach((t) => t.stop());
          }
          this.isRecording = false;
          resolve({ buffer, blob });
        } catch {
          resolve(null);
        }
      };
      this.mediaRecorder!.stop();
    });
  }

  // WAV Exporter via OfflineAudioContext
  public async exportToWav(
    state: ProjectState,
    exportMode: 'song' | 'pattern' = 'song',
    onProgress?: (percent: number) => void
  ): Promise<Blob> {
    const bpm = state.bpm;
    const stepDuration = (60 / bpm) * 0.25;

    let totalSteps = 64;
    if (exportMode === 'pattern') {
      const pat = state.patterns.find((p) => p.id === state.currentPatternId);
      totalSteps = pat ? pat.length : 16;
    } else {
      let maxBar = 16;
      state.playlist.forEach((c) => {
        if (c.startBar + c.durationBars > maxBar) maxBar = c.startBar + c.durationBars;
      });
      totalSteps = Math.max(16, maxBar * 16);
    }

    const totalSeconds = totalSteps * stepDuration + 2.0; // tail for reverb/delay
    const sampleRate = 44100;
    const OfflineCtxClass = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    const offlineCtx = new OfflineCtxClass(2, Math.ceil(sampleRate * totalSeconds), sampleRate);

    // Master bus in offline context
    const masterGain = offlineCtx.createGain();
    masterGain.gain.setValueAtTime(state.masterVolume || 0.9, 0);

    const limiter = offlineCtx.createDynamicsCompressor();
    masterGain.connect(limiter);
    limiter.connect(offlineCtx.destination);

    // Reverb & Delay
    const reverb = offlineCtx.createConvolver();
    reverb.buffer = this.createReverbImpulse(2.0, 2.0);
    const revGain = offlineCtx.createGain();
    revGain.gain.setValueAtTime(0.3, 0);
    reverb.connect(revGain);
    revGain.connect(masterGain);

    const delay = offlineCtx.createDelay(2.0);
    delay.delayTime.setValueAtTime((60 / bpm) * 0.75, 0);
    const delayGain = offlineCtx.createGain();
    delayGain.gain.setValueAtTime(0.25, 0);
    const delayFeedback = offlineCtx.createGain();
    delayFeedback.gain.setValueAtTime(0.4, 0);
    delay.connect(delayGain);
    delayGain.connect(masterGain);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);

    // Channels map
    const trackGains: Map<number, GainNode> = new Map();
    for (let i = 1; i <= 8; i++) {
      const mix = state.mixer.find((m) => m.id === i);
      const vol = mix ? (mix.muted ? 0 : mix.volume) : 1.0;
      const g = offlineCtx.createGain();
      g.gain.setValueAtTime(vol, 0);

      const eqLow = offlineCtx.createBiquadFilter();
      eqLow.type = 'lowshelf';
      eqLow.frequency.setValueAtTime(200, 0);
      eqLow.gain.setValueAtTime(mix?.eqLow || 0, 0);

      const eqHigh = offlineCtx.createBiquadFilter();
      eqHigh.type = 'highshelf';
      eqHigh.frequency.setValueAtTime(6000, 0);
      eqHigh.gain.setValueAtTime(mix?.eqHigh || 0, 0);

      g.connect(eqLow);
      eqLow.connect(eqHigh);
      eqHigh.connect(masterGain);

      // FX sends
      g.connect(reverb);
      g.connect(delay);

      trackGains.set(i, g);
    }

    const hasSoloChannel = state.channels.some((c) => c.solo);
    const hasSoloTrack = state.playlistTracks.some((t) => t.solo);

    // Schedule all notes
    for (let step = 0; step < totalSteps; step++) {
      let swingOffset = 0;
      if (step % 2 === 1 && state.swing > 0) {
        swingOffset = state.swing * stepDuration * 0.6;
      }
      const time = step * stepDuration + swingOffset;

      if (exportMode === 'pattern') {
        const pat = state.patterns.find((p) => p.id === state.currentPatternId);
        if (!pat) continue;
        const patStep = step % pat.length;

        state.channels.forEach((ch) => {
          if (ch.muted) return;
          if (hasSoloChannel && !ch.solo) return;
          const dest = trackGains.get(ch.mixerTrack || 1) || masterGain;

          const stepData = pat.steps[ch.id]?.[patStep];
          if (stepData && stepData.active) {
            const vel = (stepData.velocity ?? 0.8) * ch.volume;
            const pitch = (ch.pitch || 0) + (stepData.pitchOffset || 0);
            if (ch.sampleBuffer) {
              playSampleBuffer(offlineCtx as unknown as AudioContext, dest, ch.sampleBuffer, time, vel, pitch);
            } else if (['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(ch.type)) {
              playDrumSound(offlineCtx as unknown as AudioContext, dest, ch.type, time, vel, pitch);
            } else {
              playSynthNote(offlineCtx as unknown as AudioContext, dest, ch, 60, time, stepDuration, vel);
            }
          }

          const notes = pat.pianoNotes[ch.id]?.filter((n) => n.startStep === patStep);
          notes?.forEach((n) => {
            const dur = n.durationSteps * stepDuration;
            const vel = n.velocity * ch.volume;
            if (ch.sampleBuffer) {
              playSampleBuffer(offlineCtx as unknown as AudioContext, dest, ch.sampleBuffer, time, vel, n.note - 60 + (ch.pitch || 0));
            } else if (['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(ch.type)) {
              playDrumSound(offlineCtx as unknown as AudioContext, dest, ch.type, time, vel, n.note - 60 + (ch.pitch || 0));
            } else {
              playSynthNote(offlineCtx as unknown as AudioContext, dest, ch, n.note, time, dur, vel);
            }
          });
        });
      } else {
        // Song mode
        const currentBar = Math.floor(step / 16);
        const stepInBar = step % 16;

        const activeClips = state.playlist.filter(
          (clip) => currentBar >= clip.startBar && currentBar < clip.startBar + clip.durationBars
        );

        activeClips.forEach((clip) => {
          const trackMeta = state.playlistTracks[clip.trackIndex];
          if (trackMeta) {
            if (trackMeta.muted) return;
            if (hasSoloTrack && !trackMeta.solo) return;
          }

          const pat = state.patterns.find((p) => p.id === clip.patternId);
          if (!pat) return;

          const clipStepIndex = (currentBar - clip.startBar) * 16 + stepInBar;
          const patStepIndex = clipStepIndex % pat.length;

          state.channels.forEach((ch) => {
            if (ch.muted) return;
            if (hasSoloChannel && !ch.solo) return;
            const dest = trackGains.get(ch.mixerTrack || 1) || masterGain;

            const stepData = pat.steps[ch.id]?.[patStepIndex];
            if (stepData && stepData.active) {
              const vel = (stepData.velocity ?? 0.8) * ch.volume;
              const pitch = (ch.pitch || 0) + (stepData.pitchOffset || 0);
              if (ch.sampleBuffer) {
                playSampleBuffer(offlineCtx as unknown as AudioContext, dest, ch.sampleBuffer, time, vel, pitch);
              } else if (['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(ch.type)) {
                playDrumSound(offlineCtx as unknown as AudioContext, dest, ch.type, time, vel, pitch);
              } else {
                playSynthNote(offlineCtx as unknown as AudioContext, dest, ch, 60, time, stepDuration, vel);
              }
            }

            const notes = pat.pianoNotes[ch.id]?.filter((n) => n.startStep === patStepIndex);
            notes?.forEach((n) => {
              const dur = n.durationSteps * stepDuration;
              const vel = n.velocity * ch.volume;
              if (ch.sampleBuffer) {
                playSampleBuffer(offlineCtx as unknown as AudioContext, dest, ch.sampleBuffer, time, vel, n.note - 60 + (ch.pitch || 0));
              } else if (['kick', 'snare', 'clap', 'hihat_closed', 'hihat_open', 'tom', 'perc'].includes(ch.type)) {
                playDrumSound(offlineCtx as unknown as AudioContext, dest, ch.type, time, vel, n.note - 60 + (ch.pitch || 0));
              } else {
                playSynthNote(offlineCtx as unknown as AudioContext, dest, ch, n.note, time, dur, vel);
              }
            });
          });
        });
      }

      if (onProgress && step % 16 === 0) {
        onProgress(Math.round((step / totalSteps) * 80));
      }
    }

    const renderedBuffer = await offlineCtx.startRendering();
    if (onProgress) onProgress(95);

    const wavBlob = audioBufferToWavBlob(renderedBuffer);
    if (onProgress) onProgress(100);
    return wavBlob;
  }
}

// Convert AudioBuffer to 16-bit PCM Stereo WAV Blob
function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = 2;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const numSamples = buffer.length;
  const dataByteLength = numSamples * blockAlign;
  const headerByteLength = 44;
  const totalLength = headerByteLength + dataByteLength;

  const arrayBuffer = new ArrayBuffer(totalLength);
  const view = new DataView(arrayBuffer);

  function writeString(offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  // RIFF chunk descriptor
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeString(8, 'WAVE');

  // fmt sub-chunk
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // SubChunk1Size
  view.setUint16(20, format, true); // AudioFormat
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);

  // data sub-chunk
  writeString(36, 'data');
  view.setUint32(40, dataByteLength, true);

  // Write 16-bit PCM samples
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    // Left sample
    let sL = Math.max(-1, Math.min(1, left[i]));
    let intSL = sL < 0 ? sL * 0x8000 : sL * 0x7fff;
    view.setInt16(offset, intSL, true);
    offset += 2;

    // Right sample
    let sR = Math.max(-1, Math.min(1, right[i]));
    let intSR = sR < 0 ? sR * 0x8000 : sR * 0x7fff;
    view.setInt16(offset, intSR, true);
    offset += 2;
  }

  return new Blob([view], { type: 'audio/wav' });
}

// Global Singleton
export const audioEngine = new AudioEngine();
