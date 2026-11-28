// Every sound is made here with WebAudio, no sound files: plucked hoedown tunes for the title and
// each stage (a banjo-ish farmyard reel, a creeping barn waltz, a frantic kitchen fiddle) with
// drums that thicken as the farmer closes in, and effects for jumps, flaps, hits, gobbles,
// knives, the oven's roar and the chopper's clang. The context starts on the first key or click.

const MUSIC = {
  title: {
    bpm: 112, lead: 'triangle', chords: [[43, 4], [48, 4], [50, 4], [43, 4]],
    melody: '67 - 71 - 74 - 71 - 76 - 74 - 71 - 67 - 72 - 76 - 79 - 76 - 74 - 72 - 69 - 72 - 74 - 78 - 81 - 78 - 79 - 78 - 76 - 74 - 79 - 74 - 71 - 74 - 67 - - - 67 - 69 71',
  },
  farmyard: {
    bpm: 140, lead: 'square', chords: [[50, 3], [50, 3], [46, 4], [48, 4]],
    melody: '62 - 65 - 69 - 65 - 74 - 72 - 69 - 65 - 62 - 65 - 69 - 72 - 74 72 69 - 67 - 65 - 65 - 70 - 74 - 70 - 77 - 74 - 70 - 74 - 72 - 67 - 64 - 67 - 72 74 76 - 74 - 72 -',
  },
  barn: {
    bpm: 128, lead: 'triangle', chords: [[50, 3], [43, 3], [45, 4], [50, 3]],
    melody: '62 - - 65 - - 69 - 68 - 69 - - - - - 67 - - 70 - - 74 - 72 - 70 - - - - - 69 - - 73 - - 76 - 73 - 69 - 67 - 64 - 62 - 65 - 69 - 74 - - - 62 - - - - -',
  },
  kitchen: {
    bpm: 158, lead: 'sawtooth', chords: [[50, 3], [46, 4], [43, 3], [45, 4]],
    melody: '74 72 74 69 74 72 74 65 74 72 74 69 77 76 74 72 70 69 70 65 70 69 70 62 74 72 70 69 70 72 74 70 67 70 74 79 74 70 67 70 74 79 82 79 74 70 67 70 69 73 76 81 76 73 69 73 76 81 79 76 73 69 67 64',
  },
};
for (const song of Object.values(MUSIC)) song.notes = song.melody.split(' ').map((n) => (n === '-' ? null : Number(n)));

const midi = (note) => 440 * 2 ** ((note - 69) / 12);

export function createAudio(startMuted = false) {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noiseBuffer = null;
  let muted = startMuted;
  let song = null;
  let step = 0;
  let nextTime = 0;
  let tension = 0;
  let stealth = false;
  let timer = null;
  const recent = [];

  function unlock() {
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.ratio.value = 4;
      compressor.connect(ctx.destination);
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(compressor);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.3;
      musicBus.connect(master);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.7;
      sfxBus.connect(master);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < data.length; i += 1) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        data[i] = (seed / 0x3fffffff) - 1;
      }
      timer = setInterval(schedule, 25);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, duration, { type = 'square', gain = 0.15, slide = null, when = 0, attack = 0.005, bus = sfxBus, filter = 0, vibrato = 0 } = {}) {
    if (!ctx) return;
    const start = Math.max(ctx.currentTime, when || ctx.currentTime);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), start + duration);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = vibrato;
      depth.gain.value = freq * 0.12;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(start);
      lfo.stop(start + duration + 0.05);
    }
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    let node = osc.connect(amp);
    if (filter) {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = filter;
      node = node.connect(lowpass);
    }
    node.connect(bus);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noise(duration, { gain = 0.2, type = 'bandpass', freq = 1200, q = 1, slide = null, when = 0, bus = sfxBus } = {}) {
    if (!ctx) return;
    const start = Math.max(ctx.currentTime, when || ctx.currentTime);
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, start);
    if (slide) filter.frequency.exponentialRampToValueAtTime(slide, start + duration);
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(amp).connect(bus);
    source.start(start, Math.random() * 0.5);
    source.stop(start + duration + 0.05);
  }

  function gobble(pitch = 1, when = 0) {
    for (let i = 0; i < 5; i += 1) tone(520 * pitch - i * 18, 0.07, { type: 'square', gain: 0.09, when: (when || ctx.currentTime) + i * 0.055, slide: 380 * pitch, filter: 2400 });
  }

  function arpeggio(notes, gap, type = 'square', gain = 0.12, length = 0.14) {
    if (!ctx) return;
    notes.forEach((note, i) => tone(midi(note), length, { type, gain, when: ctx.currentTime + i * gap, filter: 4000 }));
  }

  const SOUNDS = {
    jump: () => {
      tone(300, 0.16, { slide: 760, gain: 0.11, filter: 3200 });
      noise(0.06, { type: 'lowpass', freq: 700, gain: 0.18 });
    },
    clear: () => {
      tone(784, 0.07, { type: 'triangle', gain: 0.07 });
      tone(1175, 0.09, { type: 'triangle', gain: 0.06, when: ctx.currentTime + 0.05 });
    },
    dash: () => {
      noise(0.22, { freq: 600, slide: 2600, q: 0.9, gain: 0.22 });
      tone(220, 0.18, { type: 'sawtooth', slide: 440, gain: 0.05, filter: 1800 });
    },
    flap: () => {
      noise(0.16, { freq: 900, q: 0.8, gain: 0.25 });
      tone(500, 0.12, { type: 'triangle', slide: 900, gain: 0.12 });
    },
    land: () => noise(0.06, { type: 'lowpass', freq: 500, gain: 0.25 }),
    hit: () => {
      tone(200, 0.22, { slide: 60, gain: 0.22, type: 'square', filter: 1200 });
      noise(0.18, { type: 'lowpass', freq: 900, gain: 0.35 });
      gobble(1.25, ctx.currentTime + 0.05);
    },
    grabbed: () => {
      tone(150, 0.25, { type: 'sawtooth', slide: 110, gain: 0.18, filter: 900 });
      gobble(1.35, ctx.currentTime + 0.08);
    },
    found: () => {
      tone(880, 0.18, { gain: 0.1 });
      tone(932, 0.18, { gain: 0.1 });
      gobble(1.3, ctx.currentTime + 0.1);
    },
    corn: () => {
      tone(988, 0.06, { type: 'triangle', gain: 0.12 });
      tone(1319, 0.08, { type: 'triangle', gain: 0.1, when: ctx.currentTime + 0.05 });
    },
    golden: () => arpeggio([76, 79, 83, 88], 0.07, 'triangle', 0.14),
    hide: () => noise(0.35, { freq: 2600, q: 0.6, gain: 0.25, slide: 900 }),
    hideSeen: () => {
      noise(0.3, { freq: 2600, q: 0.6, gain: 0.2 });
      tone(160, 0.3, { type: 'sawtooth', gain: 0.12, filter: 800 });
    },
    unhide: () => noise(0.15, { freq: 2000, gain: 0.15 }),
    sneak: () => arpeggio([69, 72, 76, 81], 0.06, 'triangle', 0.13, 0.1),
    // The pumpkin trick: a plucked tiptoe as he squats, a comic "huh? HUH?" double take each time
    // the farmer turns back to stare, a cheeky flourish if Gus gets away with it, a sting if not.
    disguise: () => {
      noise(0.2, { freq: 900, q: 0.8, gain: 0.18, slide: 400 });
      arpeggio([64, 60, 57], 0.09, 'triangle', 0.12, 0.12);
    },
    doubleTake: () => {
      tone(330, 0.1, { type: 'square', gain: 0.07, slide: 392, filter: 1600 });
      tone(392, 0.16, { type: 'square', gain: 0.08, slide: 523, when: ctx.currentTime + 0.16, filter: 1600 });
    },
    breath: () => noise(0.5, { freq: 700, q: 0.5, gain: 0.05, slide: 500 }),
    trick: () => {
      arpeggio([67, 72, 76, 79, 84], 0.055, 'triangle', 0.14, 0.1);
      tone(midi(60), 0.3, { type: 'sine', gain: 0.2, when: ctx.currentTime + 0.3 });
    },
    unmasked: () => {
      tone(midi(58), 0.3, { type: 'sawtooth', gain: 0.12, slide: midi(46), filter: 1800 });
      noise(0.25, { freq: 1200, gain: 0.2 });
    },
    spotted: () => {
      tone(880, 0.2, { gain: 0.09 });
      tone(933, 0.2, { gain: 0.09 });
    },
    windup: () => tone(110, 0.5, { type: 'sawtooth', slide: 320, gain: 0.12, filter: 1400 }),
    lunge: () => noise(0.32, { freq: 400, slide: 2400, q: 1.2, gain: 0.3 }),
    flop: () => {
      tone(140, 0.3, { type: 'sine', slide: 40, gain: 0.4 });
      tone(300, 0.45, { type: 'sine', slide: 620, gain: 0.16, vibrato: 18, when: ctx.currentTime + 0.08 });
    },
    short: () => tone(120, 0.25, { type: 'sine', slide: 50, gain: 0.35 }),
    aim: () => {
      tone(2400, 0.25, { type: 'triangle', slide: 3400, gain: 0.06 });
      noise(0.2, { type: 'highpass', freq: 5000, gain: 0.12 });
    },
    throw: () => noise(0.25, { freq: 1800, slide: 600, q: 2, gain: 0.25 }),
    knifeDodge: () => tone(1500, 0.08, { type: 'triangle', gain: 0.08 }),
    search: () => tone(180, 0.35, { type: 'triangle', slide: 150, gain: 0.15 }),
    look: () => tone(220, 0.12, { type: 'triangle', gain: 0.08 }),
    resume: () => tone(140, 0.2, { type: 'sawtooth', slide: 200, gain: 0.1, filter: 900 }),
    stage: () => arpeggio([62, 66, 69, 74, 78], 0.08, 'square', 0.12),
    caught: () => [67, 66, 65, 64].forEach((n, i) => tone(midi(n - 12), i === 3 ? 0.8 : 0.3, { type: 'sawtooth', gain: 0.14, filter: 1200, vibrato: i === 3 ? 6 : 0, when: ctx.currentTime + i * 0.32 })),
    escaped: () => {
      const start = ctx.currentTime;
      // The back door creaks open, then slams on the farmer (in step with the picture), under the cadence.
      noise(0.4, { freq: 500, q: 6, gain: 0.12, slide: 900 });
      tone(90, 0.35, { type: 'sine', slide: 40, gain: 0.55, when: start + 0.9 });
      noise(0.2, { type: 'lowpass', freq: 900, gain: 0.4, when: start + 0.9 });
      const tune = [[67, 0, 0.12], [71, 0.12, 0.12], [74, 0.24, 0.12], [79, 0.36, 0.3], [76, 0.72, 0.12], [79, 0.84, 0.12], [83, 0.96, 0.6]];
      for (const [note, at, length] of tune) {
        tone(midi(note), length + 0.1, { type: 'square', gain: 0.11, when: start + at, filter: 3600 });
        tone(midi(note - 12), length + 0.1, { type: 'triangle', gain: 0.12, when: start + at });
      }
      for (const [root, at] of [[43, 0], [48, 0.36], [55, 0.96]]) tone(midi(root - 12), 0.5, { type: 'triangle', gain: 0.3, when: start + at });
      [0, 0.36, 0.72, 0.96].forEach((at) => noise(0.14, { type: 'bandpass', freq: 1800, q: 0.7, gain: 0.2, when: start + at }));
      gobble(1.5, start + 1.25);
      for (let i = 0; i < 6; i += 1) tone(midi(88 + (i % 3) * 3), 0.25, { type: 'triangle', gain: 0.04, when: start + 1.1 + i * 0.07 });
    },
    oven: () => noise(0.7, { type: 'lowpass', freq: 600, slide: 2000, gain: 0.35 }),
    rattle: () => noise(0.08, { freq: 3000, q: 4, gain: 0.08 }),
    chop: () => {
      tone(1800, 0.25, { type: 'triangle', slide: 900, gain: 0.08 });
      noise(0.12, { type: 'lowpass', freq: 1500, gain: 0.35 });
    },
    click: () => tone(660, 0.06, { type: 'triangle', gain: 0.1 }),
    move: () => tone(440, 0.04, { type: 'triangle', gain: 0.06 }),
  };

  function scheduleStep(time) {
    const beat = 60 / song.bpm / 4;
    const bar = Math.floor(step / 16) % song.chords.length;
    const s = step % 16;
    const [root, third] = song.chords[bar];
    if (s % 4 === 0) tone(midi(root - 12 + (s % 8 === 4 ? 7 : 0)), beat * 3, { type: 'triangle', gain: 0.32, when: time, bus: musicBus });
    if (s % 4 === 2) for (const interval of [0, third, 7]) tone(midi(root + 12 + interval), beat * 1.2, { type: 'square', gain: 0.045, when: time, bus: musicBus, filter: 2200 });
    const note = song.notes[step % song.notes.length];
    // Hiding or playing pumpkin, the band holds its breath: no drums, the tune drops to soft plucks.
    if (stealth) {
      if (note && s % 4 === 0) tone(midi(note - 12), beat * 2, { type: 'triangle', gain: 0.07, when: time, bus: musicBus, filter: 1400 });
      return;
    }
    if (note) tone(midi(note), beat * 1.6, { type: song.lead, gain: 0.1 + tension * 0.03, when: time, bus: musicBus, filter: song.lead === 'sawtooth' ? 2600 : 3600 });
    if (s % 8 === 0) tone(150, 0.18, { type: 'sine', slide: 45, gain: 0.5, when: time, bus: musicBus });
    if (s % 8 === 4) noise(0.12, { type: 'bandpass', freq: 1800, q: 0.7, gain: 0.22, when: time, bus: musicBus });
    if (s % 2 === 0 || tension > 0.6) noise(0.03, { type: 'highpass', freq: 7000, gain: 0.05 + tension * 0.06, when: time, bus: musicBus });
  }

  function schedule() {
    if (!ctx || !song) return;
    while (nextTime < ctx.currentTime + 0.12) {
      scheduleStep(nextTime);
      nextTime += 60 / song.bpm / 4;
      step += 1;
    }
  }

  return {
    unlock,
    play(name) {
      const audible = Boolean(ctx && !muted && SOUNDS[name]);
      recent.push({ name, audible });
      if (recent.length > 40) recent.shift();
      if (audible) SOUNDS[name]();
    },
    /** The last few sounds asked for and whether each was actually heard (for the test hook). */
    get recent() {
      return recent.slice();
    },
    /** title, farmyard, barn, kitchen, or null for silence. */
    setMusic(name) {
      const next = name ? MUSIC[name] : null;
      if (next === song) return;
      song = next;
      step = 0;
      if (ctx) nextTime = ctx.currentTime + 0.05;
    },
    setTension(value) {
      tension = Math.max(0, Math.min(1, value));
    },
    /** True while Gus hides or plays pumpkin: the music thins to a held-breath pluck. */
    setStealth(value) {
      stealth = value;
    },
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
    },
    stop() {
      if (timer) clearInterval(timer);
    },
  };
}
