'use client';

export class SoundSystem {
  private static context: AudioContext | null = null;

  private static init() {
    if (!this.context) {
      this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private static playTone(freq: number, type: OscillatorType, duration: number, volume: number) {
    this.init();
    if (!this.context) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.context.currentTime);

    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.context.destination);

    osc.start();
    osc.stop(this.context.currentTime + duration);
  }

  static move() {
    this.playTone(440, 'sine', 0.1, 0.1);
  }

  static capture() {
    this.playTone(880, 'triangle', 0.15, 0.15);
  }

  static check() {
    this.playTone(220, 'square', 0.2, 0.1);
    setTimeout(() => this.playTone(330, 'square', 0.2, 0.1), 100);
  }

  static gameEnd() {
    this.playTone(440, 'sine', 0.5, 0.2);
    setTimeout(() => this.playTone(330, 'sine', 0.5, 0.2), 200);
    setTimeout(() => this.playTone(220, 'sine', 0.8, 0.2), 400);
  }
}
