import { Channel, SynthParams } from '../types';

/**
 * High-quality Web Audio Synthesizer & Drum Sound Engine
 */

// Helper to convert MIDI note number to frequency in Hz (69 = A4 = 440Hz)
export function midiToFreq(midiNote: number): number {
  return 440 * Math.pow(2, (midiNote - 69) / 12);
}

// Convert semitone offset to playback rate multiplier
export function semitonesToRate(semitones: number): number {
  return Math.pow(2, semitones / 12);
}

/**
 * Plays a synthesized drum or acoustic/electronic percussion sound
 */
export function playDrumSound(
  ctx: AudioContext,
  destination: AudioNode,
  type: string,
  time: number,
  velocity: number = 0.8,
  pitchOffset: number = 0
) {
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(Math.max(0.01, Math.min(1.5, velocity)), time);
  masterGain.connect(destination);

  const freqMult = Math.pow(2, pitchOffset / 12);

  switch (type) {
    case 'kick': {
      // Punchy 808 / EDM Kick with pitch envelope and sub sweep
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      
      osc.type = 'sine';
      // Pitch envelope: drops fast from 160Hz to 48Hz
      const startFreq = 160 * freqMult;
      const endFreq = 48 * freqMult;
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.08);

      // Volume envelope: initial punch then fast decay
      oscGain.gain.setValueAtTime(1.0, time);
      oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

      // Click transient
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(300 * freqMult, time);
      clickOsc.frequency.exponentialRampToValueAtTime(20, time + 0.02);
      clickGain.gain.setValueAtTime(0.7, time);
      clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);

      clickOsc.connect(clickGain);
      clickGain.connect(masterGain);
      clickOsc.start(time);
      clickOsc.stop(time + 0.025);

      osc.connect(oscGain);
      oscGain.connect(masterGain);

      osc.start(time);
      osc.stop(time + 0.36);
      break;
    }

    case 'snare': {
      // Snare: Tone Body + White Noise Snap
      // Body oscillator
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(220 * freqMult, time);
      bodyOsc.frequency.exponentialRampToValueAtTime(100 * freqMult, time + 0.08);
      bodyGain.gain.setValueAtTime(0.7, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(masterGain);
      bodyOsc.start(time);
      bodyOsc.stop(time + 0.13);

      // White noise buffer
      const noiseBufferSize = ctx.sampleRate * 0.2;
      const noiseBuffer = ctx.createBuffer(1, noiseBufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseBufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      // Bandpass filter for snare crack
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.setValueAtTime(800 * freqMult, time);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.9, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);

      noiseSource.start(time);
      noiseSource.stop(time + 0.21);
      break;
    }

    case 'clap': {
      // Clap: 3 micro-transient noise bursts + tail
      const noiseLen = ctx.sampleRate * 0.3;
      const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const out = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        out[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200 * freqMult, time);
      filter.Q.setValueAtTime(1.5, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, time);
      // 1st burst
      gain.gain.setValueAtTime(0.8, time);
      gain.gain.exponentialRampToValueAtTime(0.05, time + 0.012);
      // 2nd burst
      gain.gain.setValueAtTime(0.9, time + 0.013);
      gain.gain.exponentialRampToValueAtTime(0.05, time + 0.025);
      // 3rd burst & decay tail
      gain.gain.setValueAtTime(1.0, time + 0.026);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      noise.start(time);
      noise.stop(time + 0.26);
      break;
    }

    case 'hihat_closed': {
      // Metallic Hi-Hat: 6 harmonic square waves with highpass filter
      const fundamental = 40;
      const ratios = [2, 3, 4.16, 5.43, 6.79, 8.21];
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(9000 * freqMult, time);
      bandpass.Q.setValueAtTime(2.0, time);

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(7000 * freqMult, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.7, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

      ratios.forEach((ratio) => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(fundamental * ratio * freqMult, time);
        osc.connect(bandpass);
        osc.start(time);
        osc.stop(time + 0.07);
      });

      bandpass.connect(highpass);
      highpass.connect(gain);
      gain.connect(masterGain);
      break;
    }

    case 'hihat_open': {
      // Open metallic Hi-Hat with longer release
      const fundamental = 40;
      const ratios = [2, 3, 4.16, 5.43, 6.79, 8.21];
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(8000 * freqMult, time);
      bandpass.Q.setValueAtTime(1.5, time);

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(6000 * freqMult, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.8, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

      ratios.forEach((ratio) => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(fundamental * ratio * freqMult, time);
        osc.connect(bandpass);
        osc.start(time);
        osc.stop(time + 0.5);
      });

      bandpass.connect(highpass);
      highpass.connect(gain);
      gain.connect(masterGain);
      break;
    }

    case 'tom': {
      // Resonant Low/Mid Tom
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(130 * freqMult, time);
      osc.frequency.exponentialRampToValueAtTime(55 * freqMult, time + 0.15);

      gain.gain.setValueAtTime(0.9, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(time);
      osc.stop(time + 0.36);
      break;
    }

    case 'perc': {
      // Woodblock / Rimshot
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680 * freqMult, time);
      osc.frequency.exponentialRampToValueAtTime(320 * freqMult, time + 0.05);

      gain.gain.setValueAtTime(0.8, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(time);
      osc.stop(time + 0.09);
      break;
    }

    default:
      break;
  }
}

/**
 * Plays a Melodic Synth Note (Lead, 808 Bass, Pluck, Pad, Keys)
 */
export function playSynthNote(
  ctx: AudioContext,
  destination: AudioNode,
  channel: Channel,
  midiNote: number,
  time: number,
  durationSeconds: number = 0.3,
  velocity: number = 0.8
) {
  const params: SynthParams = channel.synthParams || {
    wave: 'sawtooth',
    attack: 0.01,
    decay: 0.2,
    sustain: 0.5,
    release: 0.2,
    cutoff: 3500,
    resonance: 3,
    detune: 5,
    subLevel: 0.2,
    glide: 0.02,
  };

  const baseFreq = midiToFreq(midiNote + (channel.pitch || 0));

  const masterGain = ctx.createGain();
  masterGain.connect(destination);

  // Filter with envelope
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(20000, Math.max(50, params.cutoff)), time);
  filter.Q.setValueAtTime(params.resonance || 1, time);

  // Filter Envelope sweep
  const filterEnvPeak = Math.min(20000, params.cutoff * 2.5);
  filter.frequency.setValueAtTime(params.cutoff * 0.5, time);
  filter.frequency.linearRampToValueAtTime(filterEnvPeak, time + Math.max(0.01, params.attack));
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(50, params.cutoff * (params.sustain || 0.5)),
    time + params.attack + params.decay
  );

  // Amp Gain Envelope (ADSR)
  const ampGain = ctx.createGain();
  const peakVolume = Math.max(0.01, Math.min(1.2, velocity * 0.7));

  ampGain.gain.setValueAtTime(0.0001, time);
  // Attack
  const attackTime = Math.max(0.005, params.attack);
  ampGain.gain.linearRampToValueAtTime(peakVolume, time + attackTime);
  // Decay & Sustain
  const sustainLevel = Math.max(0.001, peakVolume * params.sustain);
  ampGain.gain.exponentialRampToValueAtTime(sustainLevel, time + attackTime + params.decay);

  // Release
  const releaseStart = time + Math.max(attackTime + 0.05, durationSeconds);
  const releaseTime = Math.max(0.01, params.release);
  ampGain.gain.setValueAtTime(sustainLevel, releaseStart);
  ampGain.gain.exponentialRampToValueAtTime(0.0001, releaseStart + releaseTime);

  // Main Oscillator 1
  const osc1 = ctx.createOscillator();
  osc1.type = params.wave;
  osc1.frequency.setValueAtTime(baseFreq, time);
  if (params.detune) {
    osc1.detune.setValueAtTime(params.detune, time);
  }

  // Main Oscillator 2 (Slightly detuned for warmth/richness)
  const osc2 = ctx.createOscillator();
  osc2.type = params.wave;
  osc2.frequency.setValueAtTime(baseFreq, time);
  osc2.detune.setValueAtTime(-(params.detune || 5), time);

  // Sub Oscillator for punchy bass/leads
  let subOsc: OscillatorNode | null = null;
  let subGain: GainNode | null = null;
  if (params.subLevel && params.subLevel > 0) {
    subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(baseFreq * 0.5, time); // 1 octave below
    subGain = ctx.createGain();
    subGain.gain.setValueAtTime(params.subLevel * 0.5, time);
    subOsc.connect(subGain);
    subGain.connect(filter);
    subOsc.start(time);
    subOsc.stop(releaseStart + releaseTime + 0.05);
  }

  // 808 Bass Special Tone Shaping: Saturation/Distortion
  if (channel.type === '808_bass') {
    osc1.type = 'sine';
    osc2.type = 'triangle';
    // Gentle pitch drop on 808
    osc1.frequency.setValueAtTime(baseFreq * 1.5, time);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.04);
  }

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(ampGain);
  ampGain.connect(masterGain);

  const stopTime = releaseStart + releaseTime + 0.05;
  osc1.start(time);
  osc2.start(time);
  osc1.stop(stopTime);
  osc2.stop(stopTime);
}

/**
 * Plays a custom loaded AudioBuffer with pitch-shifting
 */
export function playSampleBuffer(
  ctx: AudioContext,
  destination: AudioNode,
  buffer: AudioBuffer,
  time: number,
  velocity: number = 0.8,
  pitchOffset: number = 0
) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.setValueAtTime(semitonesToRate(pitchOffset), time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.max(0.01, velocity), time);

  source.connect(gain);
  gain.connect(destination);

  source.start(time);
}
