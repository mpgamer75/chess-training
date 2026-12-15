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

function knock(c: AudioContext, t: number, freq: number, gain: number, len: number) {
  // Bruit filtré très court : un « toc » de bois plutôt qu'un bip.
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 2.2;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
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
      knock(c, t, 1700, 0.55, 0.06);
      break;
    case 'premove':
      knock(c, t, 2400, 0.25, 0.04);
      break;
    case 'capture':
      knock(c, t, 1100, 0.8, 0.09);
      knock(c, t + 0.035, 1900, 0.35, 0.05);
      break;
    case 'castle':
      knock(c, t, 1700, 0.5, 0.05);
      knock(c, t + 0.09, 1500, 0.45, 0.05);
      break;
    case 'check':
      knock(c, t, 1600, 0.55, 0.06);
      tone(c, t + 0.02, 880, 0.18, 0.05);
      break;
    case 'promote':
      knock(c, t, 1700, 0.5, 0.06);
      tone(c, t + 0.03, 1046, 0.2, 0.04);
      break;
    case 'end':
      tone(c, t, 523, 0.25);
      tone(c, t + 0.16, 659, 0.35);
      break;
    case 'success':
      tone(c, t, 659, 0.14, 0.05);
      tone(c, t + 0.1, 988, 0.22, 0.05);
      break;
    case 'error':
      tone(c, t, 220, 0.18, 0.05);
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
