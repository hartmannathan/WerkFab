// Shared by the video pages: loading pictures, music made in the page, recording canvas + sound.
const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
const clamp01 = t => Math.min(1, Math.max(0, t));
const ease = t => 1 - Math.pow(1 - clamp01(t), 3);
const easeIO = t => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// An original backing track, synthesised here (no rights of others in it): D – B minor – G – A at 100 beats a minute,
// a soft pad, a plucked figure like a marimba, a round bass, a light kick and a shaker.
function makeMusic(ctx, dest, seconds) {
  const master = ctx.createGain(); master.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
  const comp = ctx.createDynamicsCompressor();
  master.connect(lp); lp.connect(comp); comp.connect(dest);
  const t0 = ctx.currentTime + 0.05;
  master.gain.setValueAtTime(0, t0); master.gain.linearRampToValueAtTime(0.85, t0 + 1.2);
  master.gain.setValueAtTime(0.85, t0 + seconds - 3); master.gain.linearRampToValueAtTime(0, t0 + seconds);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = (m, at, len, type, vol, attack = 0.01, detune = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(m); o.detune.value = detune;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + len + 0.05);
  };
  const pad = (m, at, len, vol) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.6); g.gain.setValueAtTime(vol, at + len - 0.7); g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + len + 0.05);
  };
  const kick = at => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(46, at + 0.14);
    g.gain.setValueAtTime(0.5, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.35);
  };
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const shake = (at, vol) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 6500;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + 0.1);
  };
  const beat = 0.6, bar = 4 * beat;
  const chords = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]];
  const figure = [0, 2, 1, 2, 0, 2, 1, 2];
  for (let b = 0, at = t0; at < t0 + seconds - 0.5; b++, at += bar) {
    const ch = chords[b % 4], full = b >= 2, lift = b % 8 >= 4 ? 12 : 0;
    for (const m of ch) pad(m, at, bar + 0.3, 0.055);
    note(ch[0] - 24, at, beat * 1.8, 'sine', 0.3, 0.02); note(ch[0] - 24, at + beat * 2.5, beat * 1.3, 'sine', 0.24, 0.02);
    if (full) {
      figure.forEach((k, i) => { const m = ch[k] + 12 + (i === 4 ? lift : 0); note(m, at + i * beat / 2, 0.45, 'sine', 0.11, 0.004); note(m + 12, at + i * beat / 2, 0.18, 'triangle', 0.03, 0.003); });
      for (let i = 0; i < 4; i++) { if (i % 2 === 0) kick(at + i * beat); shake(at + i * beat + beat / 2, 0.07); shake(at + i * beat, 0.03); }
    }
  }
}

// Plays draw(seconds) on the canvas for `total` seconds and records picture and sound.
async function record(canvas, draw, total, bitrate) {
  draw(0);
  const ctx = new AudioContext(), dest = ctx.createMediaStreamDestination();
  await ctx.resume();
  makeMusic(ctx, dest, total + 0.3);
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate, audioBitsPerSecond: 160000 });
  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; });
  rec.start(1000);
  const start = performance.now();
  await new Promise(res => { const tick = () => { const s = (performance.now() - start) / 1000; draw(Math.min(s, total)); if (s < total + 0.3) requestAnimationFrame(tick); else res(); }; tick(); });
  rec.stop();
  await done;
  const buf = new Uint8Array(await new Blob(chunks, { type }).arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { type, total, b64: btoa(bin), audio: dest.stream.getAudioTracks().length };
}
