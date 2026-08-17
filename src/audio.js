export class CasinoAudio {
  constructor() {
    this.enabled = true;
    this.context = null;
  }

  ensureContext() {
    if (!this.enabled) return null;
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') this.context.resume();
    return this.context;
  }

  tone(frequency, duration = 0.08, { type = 'sine', volume = 0.04, delay = 0 } = {}) {
    const context = this.ensureContext();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  click() { this.tone(190, 0.045, { type: 'triangle', volume: 0.025 }); }
  deal() { this.tone(120, 0.07, { type: 'triangle', volume: 0.018 }); }
  flip() { this.tone(260, 0.065, { type: 'sine', volume: 0.02 }); }
  win() {
    [523, 659, 784, 1047].forEach((note, index) => this.tone(note, 0.42, { volume: 0.035, delay: index * 0.075 }));
  }
  loss() {
    this.tone(196, 0.35, { type: 'triangle', volume: 0.028 });
    this.tone(147, 0.38, { type: 'triangle', volume: 0.026, delay: 0.12 });
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.click();
    return this.enabled;
  }
}

