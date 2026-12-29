// Short pitch sweeps, specified as start Hz, end Hz, duration and peak gain.
const cues = {
  count: [470, 440, 0.12, 0.17],
  go: [540, 1150, 0.34, 0.21],
  checkpoint: [780, 1380, 0.16, 0.14],
  finish: [390, 1550, 0.62, 0.2],
  impact: [135, 32, 0.23, 0.36],
};

export class DriveAudio {
  enable() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new Context();
        this.setup();
      }
      clearTimeout(this.suspendTimer);
      this.ctx.resume().catch(() => {});
      this.enabled = true;
      this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.025);
    } catch {
      // Some mobile browsers restrict audio contexts even after a tap.
      this.enabled = false;
      this.ctx?.close().catch(() => {});
      this.ctx = null;
    }
  }

  mute() {
    if (!this.enabled) return;
    this.enabled = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.012);
    this.suspendTimer = setTimeout(() => this.ctx.suspend().catch(() => {}), 90);
  }

  setup() {
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.lastUpdate = -1;
    this.lastImpact = -1;

    // Keep a single looping noise source for both road wash and tire slip.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    noise.start();

    const voice = (type, frequency) => {
      const tone = type === 'bandpass' ? ctx.createBiquadFilter() : ctx.createOscillator();
      tone.type = type;
      tone.frequency.value = frequency;
      const volume = ctx.createGain();
      volume.gain.value = 0;
      tone.connect(volume);
      volume.connect(this.master);
      if (type === 'bandpass') noise.connect(tone);
      else tone.start();
      return (hz, gain, now) => {
        tone.frequency.setTargetAtTime(hz, now, 0.07);
        volume.gain.setTargetAtTime(gain, now, 0.045);
      };
    };
    this.motor = voice('triangle', 58);
    this.turbine = voice('sine', 128);
    this.wind = voice('bandpass', 300);
    this.skid = voice('bandpass', 1200);
  }

  update(speed, boosting, slipping) {
    if (!this.enabled || !Number.isFinite(speed)) return;
    const now = this.ctx.currentTime;
    if (now - this.lastUpdate < 1 / 40) return;
    this.lastUpdate = now;
    const pace = Math.min(Math.abs(speed) / 66, 1);
    const boost = boosting ? 1 : 0;
    const pitch = 58 + pace * 123 + boost * 26;
    this.motor(pitch, 0.05 + pace * 0.085 + boost * 0.04, now);
    this.turbine(pitch * 2.07, pace * 0.035 + boost * 0.025, now);
    this.wind(300 + pace * 600, pace * 0.32 + boost * 0.17, now);
    this.skid(1050 + pace * 650, slipping ? Math.min(0.38, pace * 1.4) : 0, now);
  }

  play(event) {
    if (!this.enabled || !Object.hasOwn(cues, event)) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const [from, to, duration, level] = cues[event];
    const impact = event === 'impact';
    if (impact && now - this.lastImpact < 0.28) return;
    if (impact) this.lastImpact = now;
    const tone = ctx.createOscillator();
    tone.type = impact ? 'triangle' : 'sine';
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + duration);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(level, now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    tone.connect(envelope);
    envelope.connect(this.master);
    tone.start(now);
    tone.stop(now + duration);
  }
}
