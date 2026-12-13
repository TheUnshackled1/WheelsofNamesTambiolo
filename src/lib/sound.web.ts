// Web Audio API tambiolo sound synthesizer (zero external audio files needed).

let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted = false;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  return ctx;
}

function getNoiseBuffer(ac: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    const len = Math.floor(ac.sampleRate * 0.08);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.015));
    }
    noiseBuf = buf;
  }
  return noiseBuf;
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
}

export function unlockAudio(): void {
  const ac = getContext();
  if (ac && ac.state === 'suspended') {
    ac.resume().catch(() => {});
  }
}

/** Crisp ball-clatter + light metallic cage rattle scaled by spin intensity (0..1). */
export function playBallClack(intensity = 0.7): void {
  if (muted) return;
  const ac = getContext();
  if (!ac || ac.state !== 'running') return;

  const now = ac.currentTime;
  const vol = Math.max(0.05, Math.min(0.28, 0.08 + intensity * 0.18));

  // Short woody/acrylic ball knock
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  const pitch = 360 + Math.random() * 440;
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, now + 0.032);

  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.04);

  // Subtle metallic cage click
  const noise = ac.createBufferSource();
  noise.buffer = getNoiseBuffer(ac);
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800 + Math.random() * 1200;
  filter.Q.value = 2.5;

  const nGain = ac.createGain();
  nGain.gain.setValueAtTime(vol * 0.45, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ac.destination);
  noise.start(now);
  noise.stop(now + 0.035);
}

/** Soft metallic latch sound when the tambiolo door opens. */
export function playDoorLatch(): void {
  if (muted) return;
  const ac = getContext();
  if (!ac || ac.state !== 'running') return;

  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.08);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.095);
}

/** Warm celebratory arpeggio when a winner is revealed. */
export function playWinnerFanfare(): void {
  if (muted) return;
  const ac = getContext();
  if (!ac || ac.state !== 'running') return;

  const now = ac.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.085;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + 0.58);
  });
}
