/**
 * Quixam Audio Engine
 * - Synthesized SFX ('correct', 'wrong', 'hint', 'click', 'complete')
 * - Multi-track BGM selector:
 *   1. 'lofi'  -> Bundled Lo-Fi Chill track (/audio/lofi-chill.mp3)
 *   2. 'xmas'  -> Synthesized 8-bit Christmas Medley (Jingle Bells + We Wish You a Merry Christmas)
 *   3. 'custom'-> Any local audio file chosen by the user
 *   4. 'off'   -> Silent
 * - Automatic BGM ducking whenever SFX plays so feedback stays crystal clear.
 */
let audioCtx = null;
let bgmMasterGain = null;
let htmlAudio = null;
let htmlAudioBaseVolume = 0.4;
let duckTimeout = null;
let currentTrack = 'off';

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
    bgmMasterGain = audioCtx.createGain();
    bgmMasterGain.gain.setValueAtTime(1.0, audioCtx.currentTime);
    bgmMasterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function duckBgm(durationSec = 0.85) {
  const ctx = getContext();
  if (ctx && bgmMasterGain) {
    const now = ctx.currentTime;
    bgmMasterGain.gain.cancelScheduledValues(now);
    bgmMasterGain.gain.setTargetAtTime(0.22, now, 0.02);
    bgmMasterGain.gain.setTargetAtTime(1.0, now + durationSec, 0.12);
  }
  if (htmlAudio && !htmlAudio.paused) {
    htmlAudio.volume = Math.max(0.08, htmlAudioBaseVolume * 0.3);
    if (duckTimeout) window.clearTimeout(duckTimeout);
    duckTimeout = window.setTimeout(() => {
      if (htmlAudio) {
        htmlAudio.volume = htmlAudioBaseVolume;
      }
    }, Math.round(durationSec * 1000));
  }
}

function playTone(
  freq,
  startOffset,
  duration,
  type = 'square',
  volume = 0.08,
  slideToFreq = null,
  destination = null
) {
  const ctx = getContext();
  if (!ctx || !freq) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.linearRampToValueAtTime(slideToFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(destination || ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(kind, enabled = true) {
  if (!enabled) return;
  try {
    switch (kind) {
      case 'correct':
        duckBgm(0.55);
        playTone(523.25, 0.0, 0.08, 'triangle', 0.11);
        playTone(659.25, 0.07, 0.08, 'triangle', 0.11);
        playTone(783.99, 0.14, 0.09, 'triangle', 0.11);
        playTone(1046.5, 0.22, 0.24, 'triangle', 0.12);
        break;
      case 'wrong':
        duckBgm(0.95);
        playTone(311.13, 0.0, 0.15, 'sawtooth', 0.075);
        playTone(293.66, 0.16, 0.15, 'sawtooth', 0.075);
        playTone(277.18, 0.32, 0.15, 'sawtooth', 0.075);
        playTone(261.63, 0.48, 0.42, 'sawtooth', 0.085, 208.0);
        break;
      case 'hint':
        playTone(659.25, 0.0, 0.07, 'triangle', 0.09);
        playTone(987.77, 0.07, 0.13, 'triangle', 0.09);
        break;
      case 'click':
        playTone(540, 0.0, 0.032, 'triangle', 0.045);
        break;
      case 'complete':
        duckBgm(0.8);
        playTone(523.25, 0.0, 0.09, 'triangle', 0.11);
        playTone(659.25, 0.09, 0.09, 'triangle', 0.11);
        playTone(783.99, 0.18, 0.09, 'triangle', 0.11);
        playTone(1046.5, 0.27, 0.32, 'triangle', 0.12);
        break;
      default:
        break;
    }
  } catch {
    // Ignore audio errors
  }
}

// --- 8-Bit Christmas Chiptune Medley ---

const NOTE = {
  REST: 0,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

const XMAS_MEDLEY_SEQ = [
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.E5, NOTE.REST, 1],
  [NOTE.E5, NOTE.G3, 2],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.E5, NOTE.REST, 1],
  [NOTE.E5, NOTE.G3, 2],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.G5, NOTE.G3, 1],
  [NOTE.C5, NOTE.C3, 1.5],
  [NOTE.D5, NOTE.G3, 0.5],
  [NOTE.E5, NOTE.C3, 3],
  [NOTE.REST, NOTE.G3, 1],
  [NOTE.F5, NOTE.F3, 1],
  [NOTE.F5, NOTE.C3, 1],
  [NOTE.F5, NOTE.F3, 1.5],
  [NOTE.F5, NOTE.C3, 0.5],
  [NOTE.F5, NOTE.C3, 1],
  [NOTE.E5, NOTE.G3, 1],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.E5, NOTE.G3, 0.5],
  [NOTE.E5, NOTE.G3, 0.5],
  [NOTE.E5, NOTE.G3, 1],
  [NOTE.D5, NOTE.D3, 1],
  [NOTE.D5, NOTE.G3, 1],
  [NOTE.E5, NOTE.D3, 1],
  [NOTE.D5, NOTE.G3, 2],
  [NOTE.G5, NOTE.G3, 2],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.E5, NOTE.REST, 1],
  [NOTE.E5, NOTE.G3, 2],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.E5, NOTE.REST, 1],
  [NOTE.E5, NOTE.G3, 2],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.G5, NOTE.G3, 1],
  [NOTE.C5, NOTE.C3, 1.5],
  [NOTE.D5, NOTE.G3, 0.5],
  [NOTE.E5, NOTE.C3, 3],
  [NOTE.REST, NOTE.G3, 1],
  [NOTE.F5, NOTE.F3, 1],
  [NOTE.F5, NOTE.C3, 1],
  [NOTE.F5, NOTE.F3, 1.5],
  [NOTE.F5, NOTE.C3, 0.5],
  [NOTE.F5, NOTE.C3, 1],
  [NOTE.E5, NOTE.G3, 1],
  [NOTE.E5, NOTE.C3, 1],
  [NOTE.E5, NOTE.G3, 0.5],
  [NOTE.E5, NOTE.G3, 0.5],
  [NOTE.G5, NOTE.G3, 1],
  [NOTE.G5, NOTE.G3, 1],
  [NOTE.F5, NOTE.G3, 1],
  [NOTE.D5, NOTE.G3, 1],
  [NOTE.C5, NOTE.C3, 3],
  [NOTE.REST, NOTE.REST, 1],
  [NOTE.G4, NOTE.G2, 1],
  [NOTE.C5, NOTE.C3, 1],
  [NOTE.C5, NOTE.C3, 0.5],
  [NOTE.D5, NOTE.C3, 0.5],
  [NOTE.C5, NOTE.C3, 0.5],
  [NOTE.B4, NOTE.C3, 0.5],
  [NOTE.A4, NOTE.F3, 1],
  [NOTE.A4, NOTE.F3, 1],
  [NOTE.A4, NOTE.F3, 1],
  [NOTE.D5, NOTE.D3, 1],
  [NOTE.D5, NOTE.D3, 0.5],
  [NOTE.E5, NOTE.D3, 0.5],
  [NOTE.D5, NOTE.D3, 0.5],
  [NOTE.C5, NOTE.D3, 0.5],
  [NOTE.B4, NOTE.G3, 1],
  [NOTE.G4, NOTE.G3, 1],
  [NOTE.G4, NOTE.G3, 1],
  [NOTE.E5, NOTE.E3, 1],
  [NOTE.E5, NOTE.E3, 0.5],
  [NOTE.F5, NOTE.E3, 0.5],
  [NOTE.E5, NOTE.E3, 0.5],
  [NOTE.D5, NOTE.E3, 0.5],
  [NOTE.C5, NOTE.A3, 1],
  [NOTE.A4, NOTE.A3, 1],
  [NOTE.G4, NOTE.G3, 0.5],
  [NOTE.G4, NOTE.G3, 0.5],
  [NOTE.A4, NOTE.F3, 1],
  [NOTE.D5, NOTE.G3, 1],
  [NOTE.B4, NOTE.G3, 1],
  [NOTE.C5, NOTE.C3, 3],
  [NOTE.REST, NOTE.REST, 1],
];

let bgmTimer = null;
let bgmStep = 0;
let bgmRunning = false;

export function startXmasBgm() {
  if (bgmRunning) return;
  const ctx = getContext();
  if (!ctx) return;

  bgmRunning = true;
  const BEAT_MS = 230;

  const scheduleNext = () => {
    if (!bgmRunning) return;
    const [melody, bass, beats] = XMAS_MEDLEY_SEQ[bgmStep];
    const durSec = (beats * BEAT_MS) / 1000;

    if (melody) {
      playTone(melody, 0, durSec * 0.82, 'square', 0.026, null, bgmMasterGain);
    }
    if (bass) {
      playTone(bass, 0, durSec * 0.75, 'triangle', 0.038, null, bgmMasterGain);
    }

    bgmStep = (bgmStep + 1) % XMAS_MEDLEY_SEQ.length;
    bgmTimer = window.setTimeout(scheduleNext, beats * BEAT_MS);
  };

  scheduleNext();
}

export function stopXmasBgm() {
  bgmRunning = false;
  if (bgmTimer !== null) {
    window.clearTimeout(bgmTimer);
    bgmTimer = null;
  }
}

function stopHtmlAudio() {
  if (htmlAudio) {
    htmlAudio.pause();
    htmlAudio.currentTime = 0;
  }
}

function playHtmlAudio(src) {
  if (typeof window === 'undefined') return;
  if (!htmlAudio) {
    htmlAudio = new Audio();
    htmlAudio.loop = true;
  }
  if (htmlAudio.src !== new URL(src, window.location.href).href) {
    htmlAudio.src = src;
  }
  htmlAudio.volume = htmlAudioBaseVolume;
  htmlAudio.play().catch(() => {
    // Autoplay blocked until next user gesture
  });
}

export function setBgmTrack(trackId, customUrl = '') {
  currentTrack = trackId || 'off';
  stopXmasBgm();
  stopHtmlAudio();

  if (currentTrack === 'xmas') {
    startXmasBgm();
  } else if (currentTrack === 'lofi') {
    const base = import.meta.env.BASE_URL || '/';
    playHtmlAudio(`${base}audio/lofi-chill.mp3`);
  } else if (currentTrack === 'custom' && customUrl) {
    playHtmlAudio(customUrl);
  }
}

export function stopAllBgm() {
  currentTrack = 'off';
  stopXmasBgm();
  stopHtmlAudio();
}

export function getCurrentBgmTrack() {
  return currentTrack;
}
