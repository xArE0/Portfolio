import type { SoundType } from '../types';

let ctx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx || ctx.state === 'closed') ctx = new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(ac: AudioContext, freq: number, start: number, length: number, peak: number, type: OscillatorType = 'sine', endFreq?: number) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.05, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

export function playSound(type: SoundType) {
  try {
    const ac = getAudioContext();
    if (!ac) return;
    const now = ac.currentTime;
    switch (type) {
      case 'startup':
        [155.56, 233.08, 311.13, 392.0, 466.16].forEach((f, i) =>
          tone(ac, f, now + i * 0.12, 2.5, 0.12, i % 2 ? 'triangle' : 'sine'));
        break;
      case 'shutdown':
        tone(ac, 261.63, now, 1.2, 0.2, 'sine', 130.81);
        break;
      case 'beep':
        tone(ac, 440, now, 0.12, 0.1);
        break;
      case 'unlock':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ac, f, now + i * 0.08, 0.4, 0.08, 'triangle'));
        break;
      case 'error':
        tone(ac, 220, now, 0.18, 0.12, 'square');
        tone(ac, 196, now + 0.2, 0.25, 0.12, 'square');
        break;
      case 'open':
        tone(ac, 587.33, now, 0.09, 0.06, 'triangle');
        tone(ac, 880, now + 0.06, 0.14, 0.06, 'triangle');
        break;
      case 'close':
        tone(ac, 880, now, 0.08, 0.05, 'triangle');
        tone(ac, 523.25, now + 0.05, 0.12, 0.05, 'triangle');
        break;
      case 'minimize':
        tone(ac, 700, now, 0.16, 0.05, 'sine', 280);
        break;
      case 'click':
        tone(ac, 1200, now, 0.035, 0.04, 'triangle');
        break;
      case 'hover':
        tone(ac, 2400, now, 0.025, 0.012, 'sine');
        break;
      case 'notify':
        tone(ac, 1046.5, now, 0.35, 0.05, 'triangle');
        tone(ac, 1318.5, now + 0.09, 0.45, 0.05, 'triangle');
        break;
    }
  } catch {
    /* audio blocked */
  }
}
