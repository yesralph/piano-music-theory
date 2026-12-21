/**
 * audio.js — WebAudio synthesis for piano, drums and count-in clicks.
 *
 * No audio files: piano tones are harmonic oscillators with a decaying
 * envelope, drums are filtered noise + sine drops, and the count-in is a
 * monotone woodblock click (same pitch every beat — karaoke style).
 *
 * iOS notes: the AudioContext is created/resumed inside a user tap and we
 * await `state === 'running'` before scheduling anything. A silent looping
 * media element switches iOS to the playback audio session so the silent
 * switch does not mute WebAudio.
 */
import { midiOf } from './theory.js';

let ctx = null;
let master = null;
let silentElement = null;
let volume = 0.9;

export const audioState = () => ctx?.state ?? 'not started';
export const sampleRate = () => ctx?.sampleRate ?? 0;
export function setVolume(v) {
  volume = Math.min(1, Math.max(0, v));
  if (master) master.gain.value = volume;
}
export const getVolume = () => volume;

/** A tiny silent WAV as a Blob, used for the iOS playback-session trick. */
function silentWavUrl() {
  const sampleRateHz = 8000;
  const samples = sampleRateHz; // 1 second of silence
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const writeStr = (off, s) => [...s].forEach((c, i) => view.setUint8(off + i, c.charCodeAt(0)));
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true);
  writeStr(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRateHz, true); view.setUint32(28, sampleRateHz * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, samples * 2, true);
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

/**
 * Create/resume the context. MUST be called from a user-gesture handler.
 * Resolves true once audio is actually running.
 */
export async function unlockAudio() {
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = volume;
    const compressor = ctx.createDynamicsCompressor();
    master.connect(compressor).connect(ctx.destination);
  }
  if (!silentElement) {
    silentElement = new Audio(silentWavUrl());
    silentElement.loop = true;
    silentElement.setAttribute('playsinline', '');
  }
  // Start the silent loop in the same gesture (iOS playback session).
  silentElement.play().catch(() => {});
  if (ctx.state !== 'running') {
    try { await ctx.resume(); } catch { /* surfaced via audioState() */ }
  }
  // Classic iOS unlock: play a silent buffer.
  const src = ctx.createBufferSource();
  src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  src.connect(master);
  src.start();
  return ctx.state === 'running';
}

// Re-unlock when returning to the app.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  });
}

const freqOf = (name) => 440 * 2 ** ((midiOf(name) - 69) / 12);
export const now = () => (ctx ? ctx.currentTime : 0);

/**
 * One piano-like tone. `when` is an AudioContext time; `dur` in seconds.
 * Returns the scheduled end time.
 */
export function playPianoNote(name, { when = now(), dur = 1.1, velocity = 0.8 } = {}) {
  if (!ctx) return when;
  const freq = freqOf(name);
  const gain = ctx.createGain();
  const peak = 0.32 * velocity;
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(peak, when + 0.008);
  gain.gain.exponentialRampToValueAtTime(peak * 0.35, when + Math.min(0.35, dur * 0.5));
  gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);
  gain.connect(master);
  // Fundamental + decaying harmonics ≈ a small upright piano.
  [[1, 1], [2, 0.45], [3, 0.18], [4, 0.07]].forEach(([mult, amp]) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    const g = ctx.createGain();
    g.gain.value = amp;
    osc.connect(g).connect(gain);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  });
  return when + dur;
}

export function playChord(names, opts = {}) {
  names.forEach((n) => playPianoNote(n, opts));
}

/** Monotone count-in click — identical pitch every beat, by design. */
export function playClick({ when = now(), accent = false } = {}) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 1800; // fixed: karaoke countdown, no pitch change
  gain.gain.setValueAtTime(accent ? 0.5 : 0.38, when);
  gain.gain.exponentialRampToValueAtTime(0.0008, when + 0.07);
  osc.connect(gain).connect(master);
  osc.start(when);
  osc.stop(when + 0.09);
}

/** Karaoke count-in: exactly 3-2-1, one click per beat. */
export function countIn({ startAt = now() + 0.05, beatDur = 0.7, onCount = () => {} } = {}) {
  [3, 2, 1].forEach((n, i) => {
    const when = startAt + i * beatDur;
    playClick({ when, accent: n === 3 });
    const delayMs = Math.max(0, (when - now()) * 1000);
    setTimeout(() => onCount(n), delayMs);
  });
  return startAt + 3 * beatDur; // time the pattern should start
}

// ------------------------------------------------------------------- drums

function noiseBuffer() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
let sharedNoise = null;

export function playDrum(kind, { when = now(), velocity = 0.9 } = {}) {
  if (!ctx) return;
  sharedNoise ??= noiseBuffer();
  if (kind === 'kick') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(48, when + 0.12);
    gain.gain.setValueAtTime(0.9 * velocity, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.24);
    osc.connect(gain).connect(master);
    osc.start(when); osc.stop(when + 0.26);
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = sharedNoise;
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  if (kind === 'snare') { filter.type = 'bandpass'; filter.frequency.value = 1800; }
  if (kind === 'hat') { filter.type = 'highpass'; filter.frequency.value = 7000; }
  if (kind === 'clap') { filter.type = 'bandpass'; filter.frequency.value = 1200; }
  if (kind === 'crash') { filter.type = 'highpass'; filter.frequency.value = 5000; }
  const dur = kind === 'hat' ? 0.05 : kind === 'crash' ? 0.8 : 0.16;
  gain.gain.setValueAtTime((kind === 'hat' ? 0.22 : 0.5) * velocity, when);
  gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(when); src.stop(when + dur + 0.02);
}

/** Loud, clear sound check: piano arpeggio + kick/snare/clap. */
export async function soundCheck() {
  const ok = await unlockAudio();
  if (!ok) return false;
  const t = now() + 0.05;
  ['C4', 'E4', 'G4', 'C5'].forEach((n, i) =>
    playPianoNote(n, { when: t + i * 0.22, dur: 1.2, velocity: 1 }));
  playDrum('kick', { when: t });
  playDrum('snare', { when: t + 0.44 });
  playDrum('clap', { when: t + 0.88 });
  return true;
}

/**
 * Backup tone: a generated WAV through a media element — a completely
 * different playback path, for diagnosing silent-switch/Bluetooth issues.
 */
export function backupTone() {
  const sampleRateHz = 22050;
  const seconds = 1.2;
  const samples = Math.floor(sampleRateHz * seconds);
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const writeStr = (off, s) => [...s].forEach((c, i) => view.setUint8(off + i, c.charCodeAt(0)));
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + samples * 2, true);
  writeStr(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRateHz, true); view.setUint32(28, sampleRateHz * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRateHz;
    const env = Math.exp(-t * 2.2);
    const sample = Math.sin(2 * Math.PI * 523.25 * t) * env * 0.7;
    view.setInt16(44 + i * 2, sample * 32767, true);
  }
  const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  const el = new Audio(url);
  el.setAttribute('playsinline', '');
  return el.play().then(() => true).catch(() => false);
}
