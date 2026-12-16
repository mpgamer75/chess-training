'use client';
// Sons synthétisés (Web Audio) : pas de fichier à charger. Joués sur l'événement qui les cause, même image que l'animation.
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function ac(): AudioContext | null {
  if (typeof window === 'undefined' || !enabled) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

let noise: AudioBuffer | null = null;
function noiseBuffer(c: AudioContext) {
  if (noise && noise.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, Math.ceil(c.sampleRate * 0.2), c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

/** Bruit filtré bref (le claquement du bois). */
function burst(c: AudioContext, t: number, freq: number, q: number, gain: number, len: number, type: BiquadFilterType = 'bandpass') {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + len + 0.02);
}

/** Corps du choc : une note grave dont la hauteur tombe très vite. */
function body(c: AudioContext, t: number, from: number, to: number, gain: number, len: number) {
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len * 0.7);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}

/** Une pièce en bois posée sur l'échiquier : choc grave, résonance du bois, petit clic de contact. */
function woodTap(c: AudioContext, t: number, strength = 1, pitch = 1) {
  body(c, t, 260 * pitch, 120 * pitch, 0.55 * strength, 0.09);
  burst(c, t, 950 * pitch, 3.5, 0.32 * strength, 0.045);
  burst(c, t, 3200 * pitch, 1.2, 0.12 * strength, 0.014, 'highpass');
}

function knock(c: AudioContext, t: number, freq: number, gain: number, len: number) {
  burst(c, t, freq, 2.2, gain, len);
}

function tone(c: AudioContext, t: number, freq: number, len: number, gain = 0.06) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}

export type SoundKind = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'end' | 'error' | 'success' | 'premove';

export function playSound(kind: SoundKind) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + 0.001;
  switch (kind) {
    case 'move':
      woodTap(c, t);
      break;
    case 'premove':
      woodTap(c, t, 0.45, 1.25);
      break;
    case 'capture':
      // Deux pièces qui se heurtent : un claquement plus sec et plus aigu, doublé.
      woodTap(c, t, 1.15, 1.35);
      burst(c, t + 0.004, 2400, 2.5, 0.28, 0.03);
      woodTap(c, t + 0.028, 0.55, 1.1);
      break;
    case 'castle':
      woodTap(c, t, 0.9);
      woodTap(c, t + 0.11, 0.8, 0.92);
      break;
    case 'check':
      woodTap(c, t, 1.1, 1.15);
      tone(c, t + 0.02, 880, 0.16, 0.035);
      break;
    case 'promote':
      woodTap(c, t);
      tone(c, t + 0.03, 1046, 0.2, 0.035);
      break;
    case 'end':
      woodTap(c, t, 0.8);
      tone(c, t + 0.05, 523, 0.25);
      tone(c, t + 0.21, 659, 0.35);
      break;
    case 'success':
      tone(c, t, 659, 0.14, 0.05);
      tone(c, t + 0.1, 988, 0.22, 0.05);
      break;
    case 'error':
      knock(c, t, 300, 0.25, 0.06);
      tone(c, t, 220, 0.18, 0.04);
      break;
  }
}

/** Son adapté à un coup (drapeaux et SAN de chess.js). */
export function soundForMove(m: { san: string; captured?: string; flags?: string }) {
  if (m.san.includes('#')) return playSound('end');
  if (m.san.includes('+')) return playSound('check');
  if (m.san.includes('=')) return playSound('promote');
  if (m.san.startsWith('O-O')) return playSound('castle');
  if (m.captured) return playSound('capture');
  playSound('move');
}
