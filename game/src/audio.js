// Every sound the game makes, synthesised live with the Web Audio API: no audio
// files, no network, nothing but oscillators and filtered noise. Sound starts
// only after the player's first gesture, as browsers require.

let audioContext = null;
let muted = false;
let masterGain = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  audioContext = new AudioContextClass();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.32;
  masterGain.connect(audioContext.destination);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(frequency, duration, type, volume, slideTo) {
  if (!audioContext || muted) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

function noiseBurst(duration, volume, lowFrequency) {
  if (!audioContext || muted) return;
  const now = audioContext.currentTime;
  const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFrequency;
  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  source.start(now);
}

export const sounds = {
  chop() {
    noiseBurst(0.09, 0.5, 900);
    tone(140, 0.08, 'triangle', 0.25, 70);
  },
  treeFall() {
    noiseBurst(0.35, 0.5, 500);
    tone(90, 0.3, 'sine', 0.3, 45);
  },
  pickup() {
    tone(660, 0.09, 'sine', 0.28, 880);
    tone(990, 0.12, 'sine', 0.2, 1180);
  },
  eat() {
    tone(420, 0.1, 'sine', 0.25, 300);
    tone(520, 0.12, 'sine', 0.2, 640);
  },
  craft() {
    tone(392, 0.12, 'triangle', 0.28);
    tone(523, 0.12, 'triangle', 0.28);
    tone(659, 0.2, 'triangle', 0.28);
  },
  denied() {
    tone(180, 0.16, 'square', 0.16, 120);
  },
  hit() {
    noiseBurst(0.12, 0.5, 1400);
    tone(220, 0.12, 'sawtooth', 0.2, 110);
  },
  hurt() {
    tone(160, 0.25, 'sawtooth', 0.3, 70);
    noiseBurst(0.15, 0.3, 700);
  },
  wolfDie() {
    tone(320, 0.3, 'sawtooth', 0.22, 60);
  },
  wolfHowl() {
    tone(420, 0.9, 'sine', 0.14, 640);
    tone(640, 0.7, 'sine', 0.1, 520);
  },
  fireIgnite() {
    noiseBurst(0.5, 0.4, 2400);
    tone(220, 0.4, 'triangle', 0.2, 440);
  },
  beacon() {
    tone(262, 0.3, 'triangle', 0.25);
    tone(330, 0.3, 'triangle', 0.25);
    tone(392, 0.5, 'triangle', 0.3);
  },
  win() {
    [523, 659, 784, 1047].forEach((frequency, i) => {
      setTimeout(() => tone(frequency, 0.35, 'triangle', 0.28), i * 160);
    });
  },
  lose() {
    [392, 330, 262, 196].forEach((frequency, i) => {
      setTimeout(() => tone(frequency, 0.4, 'triangle', 0.25), i * 200);
    });
  },
};
