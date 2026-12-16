/**
 * Synthesized 8-bit chiptune SFX & Christmas BGM Medley
 * ("Jingle Bells" + "We Wish You a Merry Christmas") using Web Audio API.
 * Includes automatic BGM volume ducking so victory/loser SFX stay crystal clear.
 */
let audioCtx = null;
let bgmMasterGain = null;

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
  if (!ctx || !bgmMasterGain) return;
  const now = ctx.currentTime;
  bgmMasterGain.gain.cancelScheduledValues(now);
  bgmMasterGain.gain.setTargetAtTime(0.22, now, 0.02);
  bgmMasterGain.gain.setTargetAtTime(1.0, now + durationSec, 0.12);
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

/**
 * Sound effects:
 * - 'correct': cheerful 8-bit coin/victory arpeggio
 * - 'wrong': classic 8-bit "loser" sad trombone (wah-wah-wah-waaaah!)
 * - 'hint': magical sleigh-bell twinkle
 * - 'click': crisp retro blip
 * - 'complete': holiday stage clear fanfare
 */
export function playSfx(kind, enabled = true) {
  if (!enabled) return;
  try {
    switch (kind) {
      case 'correct':
        duckBgm(0.55);
        playTone(523.25, 0.0, 0.08, 'square', 0.09); // C5
        playTone(659.25, 0.07, 0.08, 'square', 0.09); // E5
        playTone(783.99, 0.14, 0.09, 'square', 0.09); // G5
        playTone(1046.5, 0.22, 0.24, 'square', 0.1); // C6
        break;
      case 'wrong':
        // Classic 8-bit "loser" wah-wah-wah-waaaaah descending fail
        duckBgm(1.05);
        playTone(311.13, 0.0, 0.17, 'sawtooth', 0.1); // Eb4
        playTone(293.66, 0.18, 0.17, 'sawtooth', 0.1); // D4
        playTone(277.18, 0.36, 0.17, 'sawtooth', 0.1); // C#4
        playTone(261.63, 0.54, 0.48, 'sawtooth', 0.11, 208.0); // C4 -> bend down
        break;
      case 'hint':
        playTone(659.25, 0.0, 0.07, 'triangle', 0.09);
        playTone(987.77, 0.07, 0.13, 'triangle', 0.09);
        break;
      case 'click':
        playTone(500, 0.0, 0.038, 'square', 0.04);
        break;
      case 'complete':
        duckBgm(0.8);
        playTone(523.25, 0.0, 0.09, 'square', 0.09);
        playTone(659.25, 0.09, 0.09, 'square', 0.09);
        playTone(783.99, 0.18, 0.09, 'square', 0.09);
        playTone(1046.5, 0.27, 0.32, 'square', 0.1);
        break;
      default:
        break;
    }
  } catch {
    // Ignore audio errors
  }
}

// --- 8-Bit Christmas Chiptune Medley (Jingle Bells + We Wish You a Merry Christmas) ---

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

// [melodyFreq, bassFreq, beats]
const XMAS_MEDLEY_SEQ = [
  // === Part 1: Jingle Bells ===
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
  // Second half of Jingle Bells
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

  // === Part 2: We Wish You a Merry Christmas ===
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
      playTone(melody, 0, durSec * 0.82, 'square', 0.03, null, bgmMasterGain);
    }
    if (bass) {
      playTone(bass, 0, durSec * 0.75, 'triangle', 0.042, null, bgmMasterGain);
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

export function isXmasBgmPlaying() {
  return bgmRunning;
}
