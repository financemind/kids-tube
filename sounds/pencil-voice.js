// The worksheet pencil's sound, made live on the audio thread (AudioWorkletProcessor "pencil-voice").
// Ported from pencil-voice by Tanish Misra (MIT License, https://github.com/tanishmisra9/pencil-voice):
//
//   MIT License. Copyright (c) 2026 Tanish Misra. Permission is hereby granted, free of charge, to any
//   person obtaining a copy of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights to use, copy, modify,
//   merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to
//   whom the Software is furnished to do so, subject to the following conditions: The above copyright
//   notice and this permission notice shall be included in all copies or substantial portions of the
//   Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
//
// What it plays (tablet.html sets pressure, brightness and toothRate from the hand, see voiceMove there):
//   friction bed  20 one-third-octave bands of noise (125 Hz-10 kHz), gains fitted by the author to a real
//                 pencil recording; or, in "sample" mode (version e), our own pencil recording going round
//   paper tooth   tiny clicks at toothRate per second; the page sets it from the distance drawn, so a
//                 quicker hand crosses more grains of the paper and the crackle comes closer together
//   transients    a short "burst" where the pencil lands and where it turns sharply
// Our change: the sample mode (a recording as the bed, read at its own speed, a new place at each landing,
// a gentle low-pass that the direction moves like the band bank).

class PencilVoiceProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: "pressure", defaultValue: 0, minValue: 0, maxValue: 4, automationRate: "k-rate" },
      { name: "brightness", defaultValue: 0, minValue: -3, maxValue: 3, automationRate: "k-rate" },
      { name: "toothRate", defaultValue: 0, minValue: 0, maxValue: 40000, automationRate: "k-rate" },
    ];
  }

  constructor(options) {
    super();
    const o = options.processorOptions;
    this.bands = o.bands.map((b, i) => ({ f: b.f, q: b.q, g: b.g, s1: 0, s2: 0, t: { s1: 0, s2: 0 }, seed: ((0x9e3779b9 * (i + 1)) >>> 0) || 1, c: PencilVoiceProcessor.newCoef() }));
    this.hp = o.hp || 0;
    this.hpA = { s1: 0, s2: 0 };
    this.hpB = { s1: 0, s2: 0 };
    this.outGain = o.outGain;
    this.toothLevel = o.tooth;
    this.toothFreq = o.toothFreq;
    this.toothDecay = Math.exp(-1 / (o.toothDecay * sampleRate));
    this.burstDecay = Math.exp(-1 / (0.008 * sampleRate));
    this.tooth = { s1: 0, s2: 0, env: 0 };
    this.burstSvf = { s1: 0, s2: 0 };
    this.hpC = PencilVoiceProcessor.newCoef();
    this.toothC = PencilVoiceProcessor.newCoef();
    this.burstC = PencilVoiceProcessor.newCoef();
    this.lpC = PencilVoiceProcessor.newCoef();
    this.lp = { s1: 0, s2: 0 };
    this.burst = 0;
    this.seed = 0x2545f491;
    this.sample = null; // version e: our recording, as the bed
    this.pos = 0;
    this.step = 1;
    this.sampleGain = 1;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (!m) return;
      if (m.type === "burst") this.burst = Math.max(this.burst, m.amp);
      if (m.type === "land" && this.sample) this.pos = Math.random() * this.sample.length; // a new place in the recording
      if (m.type === "sample") {
        this.sample = m.data; this.step = m.rate / sampleRate; this.pos = 0;
        let sum = 0; for (let i = 0; i < m.data.length; i += 4) sum += m.data[i] * m.data[i];
        this.sampleGain = m.level / Math.sqrt(sum / (m.data.length / 4) + 1e-12); // as loud as the band bed
      }
    };
  }

  noise(st = this) {
    let x = st.seed;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    st.seed = x >>> 0;
    return st.seed / 2147483648 - 1;
  }

  static newCoef() { return { a1: 0, a2: 0, a3: 0, k: 0 }; }

  // A TPT state-variable filter (Simper); the band-pass output is normalised to unity peak.
  static coef(f, q, c) {
    const g = Math.tan((Math.PI * Math.min(f, sampleRate * 0.45)) / sampleRate);
    c.k = 1 / q; c.a1 = 1 / (1 + g * (g + c.k)); c.a2 = g * c.a1; c.a3 = g * g * c.a1;
    return c;
  }
  // No arrays or objects made per sample: garbage collection on the audio thread clicks.
  static bp(st, c, x) {
    const v3 = x - st.s2, v1 = c.a1 * st.s1 + c.a2 * v3, v2 = st.s2 + c.a2 * st.s1 + c.a3 * v3;
    st.s1 = 2 * v1 - st.s1; st.s2 = 2 * v2 - st.s2;
    return v1 * c.k;
  }
  static hpf(st, c, x) {
    const v3 = x - st.s2, v1 = c.a1 * st.s1 + c.a2 * v3, v2 = st.s2 + c.a2 * st.s1 + c.a3 * v3;
    st.s1 = 2 * v1 - st.s1; st.s2 = 2 * v2 - st.s2;
    return x - c.k * v1 - v2;
  }
  static lpf(st, c, x) {
    const v3 = x - st.s2, v1 = c.a1 * st.s1 + c.a2 * v3, v2 = st.s2 + c.a2 * st.s1 + c.a3 * v3;
    st.s1 = 2 * v1 - st.s1; st.s2 = 2 * v2 - st.s2;
    return v2;
  }

  process(_inputs, outputs, params) {
    const out = outputs[0][0];
    if (!out) return true;
    const pressure = params.pressure[0];
    if (pressure < 1e-5 && this.burst < 1e-5 && this.tooth.env < 1e-5) { out.fill(0); return true; } // silent: no filters run
    const C = PencilVoiceProcessor, shift = Math.pow(2, params.brightness[0]), pClick = params.toothRate[0] / sampleRate;
    const smp = this.sample;
    if (!smp) for (let b = 0; b < this.bands.length; b++) C.coef(this.bands[b].f * shift, this.bands[b].q, this.bands[b].c);
    const hpC = this.hp > 0 ? C.coef(this.hp * shift, Math.SQRT1_2, this.hpC) : null;
    const lpC = smp ? C.coef(7000 * shift, Math.SQRT1_2, this.lpC) : null;
    const toothC = C.coef(this.toothFreq * shift, 1.6, this.toothC);
    const burstC = C.coef(2200 * shift, 0.9, this.burstC);
    for (let i = 0; i < out.length; i++) {
      const w = this.noise();
      let bed = 0;
      if (smp) {
        const j = this.pos | 0, f = this.pos - j, a = smp[j], b = smp[(j + 1) % smp.length];
        bed = C.lpf(this.lp, lpC, (a + (b - a) * f) * this.sampleGain);
        this.pos += this.step; if (this.pos >= smp.length) this.pos -= smp.length;
      } else {
        for (let b = 0; b < this.bands.length; b++) { const band = this.bands[b]; bed += band.g * C.bp(band.t, band.c, C.bp(band, band.c, this.noise(band))); }
      }
      if (hpC) bed = C.hpf(this.hpB, hpC, C.hpf(this.hpA, hpC, bed));
      if (pClick > 0 && Math.random() < pClick) this.tooth.env = Math.max(this.tooth.env, 0.6 + 0.4 * Math.random());
      const click = C.bp(this.tooth, toothC, w * this.tooth.env);
      this.tooth.env *= this.toothDecay;
      const burst = this.burst > 1e-5 ? C.bp(this.burstSvf, burstC, this.noise() * this.burst) : 0;
      this.burst *= this.burstDecay;
      out[i] = (pressure * (bed + this.toothLevel * 3 * click) + burst) * this.outGain;
    }
    return true;
  }
}

registerProcessor("pencil-voice", PencilVoiceProcessor);
