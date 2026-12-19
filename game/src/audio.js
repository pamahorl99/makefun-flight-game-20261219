// audio.js — everything is synthesised: a puttering engine whose pitch
// follows the throttle, wind that rises with speed, a chime for each ring,
// a stall buzzer, and a soft two-note motif on the title screen.
// Nothing starts until the player interacts (browser rules, and manners).

export function makeAudio() {
  let ctx = null, master = null, engine = null, engineGain = null;
  let wind = null, windGain = null, muted = false, started = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // engine: two detuned saws through a lowpass, pitch set per frame
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
    const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 31;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filt); sub.connect(filt); filt.connect(engineGain); engineGain.connect(master);
    engine.start(); sub.start(); engine._sub = sub; engine._filt = filt;
    // wind: filtered noise
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; wf.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(wf); wf.connect(windGain); windGain.connect(master);
    wind.start();
    return true;
  }

  function tone(freq, at, dur, type = 'sine', vol = 0.22) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + dur + 0.05);
  }

  return {
    unlock() { if (ensure()) started = true; },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    update(f, flying) {
      if (!ctx || !started) return;
      const t = ctx.currentTime;
      const rpm = flying ? 48 + f.throttle * 96 + f.speed * 0.22 : 0;
      engine.frequency.setTargetAtTime(Math.max(rpm, 1), t, 0.08);
      engine._sub.frequency.setTargetAtTime(Math.max(rpm / 2, 1), t, 0.08);
      engine._filt.frequency.setTargetAtTime(300 + f.throttle * 900, t, 0.1);
      engineGain.gain.setTargetAtTime(flying ? 0.05 + f.throttle * 0.075 : 0, t, 0.12);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.11, f.speed / 1400) : 0, t, 0.2);
    },
    ring(perfect) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      tone(perfect ? 1174 : 880, t, 0.5, 'sine', 0.26);
      tone(perfect ? 1568 : 1174, t + 0.09, 0.65, 'sine', 0.22);
      if (perfect) tone(2093, t + 0.18, 0.8, 'triangle', 0.16);
    },
    stall() { if (ctx) tone(196, ctx.currentTime, 0.16, 'square', 0.07); },
    thud() {
      if (!ctx) return;
      const t = ctx.currentTime;
      tone(64, t, 0.5, 'sine', 0.5); tone(43, t, 0.7, 'triangle', 0.4);
    },
    fanfare(won) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const notes = won ? [523, 659, 784, 1046] : [392, 349, 311];
      notes.forEach((n, i) => tone(n, t + i * 0.16, 0.7, 'triangle', 0.24));
    },
    motif() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [440, 554, 659].forEach((n, i) => tone(n, t + i * 0.22, 1.1, 'sine', 0.12));
    },
  };
}
