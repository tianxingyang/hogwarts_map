// Each space has a low, slowly changing room tone and a few nearer sounds.
// Frequencies in Hz, times in seconds. No audio work until the reader opts in.
const spaces = {
  lake:     { air: 190, level: 0.32, interval: 2.8, echo: 0.07 },
  cove:     { air: 115, level: 0.32, interval: 3.4, echo: 0.38 },
  doors:    { air: 140, level: 0.27, interval: 5.4, echo: 0.15 },
  entrance: { air: 160, level: 0.27, interval: 1.8, echo: 0.24 },
  hall:     { air: 260, level: 0.29, interval: 4.2, echo: 0.29 },
  stairs:   { air: 135, level: 0.28, interval: 5.2, echo: 0.31 },
  passage:  { air: 155, level: 0.21, interval: 6.8, echo: 0.26 },
  room:     { air: 180, level: 0.12, interval: 8.5, echo: 0.07 },
  library:  { air: 185, level: 0.13, interval: 6.5, echo: 0.09 },
  pear:     { air: 125, level: 0.19, interval: 4.7, echo: 0.18 },
  kitchen:  { air: 210, level: 0.27, interval: 2.9, echo: 0.23 },
  tower:    { air: 220, level: 0.35, interval: 4.8, echo: 0.04 },
  owlery:   { air: 245, level: 0.25, interval: 6.2, echo: 0.14 },
};

const between = (a, b) => a + Math.random() * (b - a);

function createMixer(ctx) {
  const output = ctx.createGain();
  output.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = between(-1, 1);

  // A shared, short stereo impulse. Leave a gap before the first reflections
  // and damp the high frequencies as they bounce off the stone walls.
  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.8), ctx.sampleRate);
  for (let ear = 0; ear < 2; ear++) {
    const channel = impulse.getChannelData(ear);
    for (let i = Math.floor(ctx.sampleRate * 0.024); i < channel.length; i++) {
      const t = i / channel.length;
      channel[i] = (0.62 + 0.28 * t) * channel[i - 1] + between(-1, 1) * (1 - t) ** 4;
    }
  }
  room.buffer = impulse;
  room.connect(output);
  return { ctx, noise, output, room };
}

function layer({ ctx, noise, output, room }, echo) {
  const bus = ctx.createGain();
  const send = ctx.createGain();
  send.gain.value = echo;
  bus.connect(send).connect(room);
  bus.connect(output);
  const playing = new Map();

  // A moving band of filtered noise, from a soft breeze to a resonant creak.
  // With q = 0 use a sine partial for drops and glass.
  function sound(hz, endHz, q, volume, rise, fall, pan, delay = 0) {
    const start = ctx.currentTime + delay;
    const peak = start + rise;
    const end = peak + fall;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(volume, peak);
    amp.gain.setTargetAtTime(0, peak, fall / 6);
    const position = ctx.createStereoPanner();
    position.pan.value = pan;
    amp.connect(position).connect(bus);

    let source, pitch;
    if (q) {
      source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = between(0.85, 1.15);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = q;
      pitch = filter.frequency;
      source.connect(filter).connect(amp);
      source.start(start, Math.random() * noise.duration);
    } else {
      source = ctx.createOscillator();
      pitch = source.frequency;
      source.connect(amp);
      source.start(start);
    }
    pitch.setValueAtTime(hz, start);
    pitch.exponentialRampToValueAtTime(endHz, peak + fall / 3);
    playing.set(source, { start, end });
    source.onended = () => playing.delete(source);
    source.stop(end);
  }

  function stop(fade) {
    const now = ctx.currentTime;
    bus.gain.setTargetAtTime(0, now, fade / 6);
    // Also cancel delayed knocks, steps and wingbeats that haven't started.
    for (const [source, { start, end }] of playing) {
      if (end > now) source.stop(start > now ? now : Math.min(now + fade, end));
    }
  }
  return { sound, stop };
}

function drop(sound, pan, pitch) {
  sound(500, 190, 2, 0.18, 0.018, 0.62, pan);
  sound(710 * pitch, 1340 * pitch, 0, 0.037, 0.007, 0.19, pan, 0.02);
  sound(710 * pitch, 1340 * pitch, 0, 0.012, 0.007, 0.35, -pan, 0.15);
}

function paper(sound, pan, pitch, level) {
  sound(870, 2400 * pitch, 0.85, 0.041 * level, 0.24, 0.61, pan);
  sound(1200, 310, 1.1, 0.088 * level, 0.07, 0.48, pan, 0.32);
}

function footsteps(sound, gravel) {
  const stride = between(0.37, 0.43);
  const side = Math.random() < 0.5 ? -0.17 : 0.17;
  for (let i = 0; i < (gravel ? 2 : 3); i++) {
    const delay = stride * i;
    const pan = i % 2 ? -side : side;
    // Heel, sole and the little roll of stones as the weight shifts.
    sound(between(185, 225), 98, 1.9, gravel ? 0.33 : 0.52, 0.014, 0.47, pan, delay);
    sound(840, 315, 1.2, 0.11, 0.037, 0.28, pan, delay + 0.036);
    if (gravel) {
      for (let j = 0; j < 4; j++) {
        sound(between(960, 2600), 680, 2.2, between(0.065, 0.12),
          0.006, 0.15, pan, delay + j * 0.045 + between(0.01, 0.042));
      }
    }
  }
}

const cues = {
  walk: (sound) => footsteps(sound, false),
  gravel: (sound) => footsteps(sound, true),
  boat(sound) {
    // A ripple passes the bow, then the boards take the strain.
    sound(370, 975, 1.3, 0.16, 0.15, 0.98, -0.43);
    sound(580, 210, 1.1, 0.21, 0.21, 1.08, 0.38, 0.16);
    sound(248, 192, 19, 0.41, 0.066, 0.81, -0.18, 0.28);
  },
  unveil(sound) {
    // Timber settles into place before the bolt slides back and clicks.
    sound(145, 350, 1.7, 0.27, 0.29, 0.91, -0.16);
    sound(235, 172, 12, 0.43, 0.16, 0.69, -0.14, 0.12);
    sound(670, 1350, 3, 0.13, 0.09, 0.37, 0.19, 0.37);
    sound(1520, 490, 1.8, 0.17, 0.004, 0.23, 0.21, 0.53);
    sound(315, 155, 3, 0.43, 0.008, 0.41, 0.19, 0.54);
  },
  doors(sound) {
    for (const delay of [0.06, 0.44, 0.87]) {
      const pitch = between(0.96, 1.04);
      sound(720, 265, 1.6, 0.31, 0.004, 0.23, -0.13, delay);
      sound(235 * pitch, 168, 7, 0.89, 0.008, 0.65, -0.09, delay);
      sound(119 * pitch, 86, 0, 0.049, 0.011, 0.49, 0.08, delay);
    }
  },
  entrance(sound) {
    sound(340, 140, 2, 0.55, 0.012, 0.48, 0.12);
    sound(128, 74, 1.4, 0.56, 0.32, 1.7, -0.14, 0.09);
    sound(230, 345, 29, 0.68, 0.19, 1.38, -0.27, 0.16);
    sound(455, 695, 32, 0.23, 0.23, 1.12, -0.27, 0.21);
  },
  handle(sound) {
    for (let i = 0; i < 3; i++) {
      const pitch = 355 + 59 * i;
      sound(pitch, pitch * 1.37, 0, 0.028, 0.021, 0.13, 0.13, i * 0.125);
      sound(pitch * 2, pitch * 2.74, 9, 0.23, 0.019, 0.15, 0.13, i * 0.125);
    }
  },
  sent(sound) {
    for (let i = 0; i < 5; i++) {
      const level = 0.72 ** i;
      const pan = -0.58 + i * 0.28;
      sound(550, 140, 0.9, 0.38 * level, 0.06, 0.43, pan, i * 0.32);
      sound(990, 1950, 1.2, 0.093 * level, 0.054, 0.32, pan, i * 0.32 + 0.14);
    }
  },
  cove: (sound) => drop(sound, -0.42, 0.92),
  letter: (sound) => paper(sound, 0.14, 1, 1.7),
  observe: (sound) => sound(350, 970, 1.4, 0.087, 0.084, 0.59, 0),
};

function playSpace(mixer, id) {
  const { air, level, interval, echo } = spaces[id];
  const { sound, stop } = layer(mixer, echo);

  function detail() {
    const pan = between(-0.8, 0.8);
    const pitch = between(0.8, 1.2);
    switch (id) {
      case "lake":
        // Water against the hull, sometimes followed by wood under tension.
        sound(450, 960 * pitch, 1.4, 0.13, 0.55, 2.6, pan);
        sound(320, 125, 1.1, 0.21, 0.16, 1.8, pan, 0.57);
        if (Math.random() < 0.4) {
          sound(265 * pitch, 195 * pitch, 22, 0.52, 0.12, 1.2, -pan, 1.1);
          sound(540 * pitch, 390 * pitch, 32, 0.17, 0.08, 0.8, -pan, 1.17);
        }
        break;
      case "cove":
        drop(sound, pan, pitch);
        break;
      case "doors":
        sound(310, 540 * pitch, 1.2, 0.11, 1.3, 4.4, pan);
        break;
      case "entrance":
        sound(340, 510, 0.9, 0.13, 0.27, 1.7, pan);
        for (let i = 0; i < 4; i++) {
          sound(between(700, 2600), 410, 1, between(0.05, 0.14),
            0.003, between(0.06, 0.28), pan, between(0, 1.1));
        }
        break;
      case "hall":
        // A far-off swell of voices and a goblet touching another.
        sound(440, 340, 2.7, 0.21, 1.2, 6, pan);
        sound(870, 680, 3, 0.085, 1.5, 4, -pan);
        sound(1230 * pitch, 1230 * pitch, 0, 0.012, 0.006, 1.5, pan, 0.9);
        sound(2770 * pitch, 2770 * pitch, 0, 0.004, 0.005, 0.69, pan, 0.9);
        break;
      case "stairs":
        for (let i = 0; i < 3; i++) {
          const step = i * 0.56 * pitch;
          sound(190, 91, 2.5, 0.75 - i * 0.15, 0.025, 0.95, pan, step);
          sound(760, 240, 1, 0.085, 0.06, 0.46, pan, step + 0.04);
        }
        break;
      case "passage":
        // A faint draught lifts the tapestry along the stone corridor.
        sound(355, 590 * pitch, 2, 0.082, 0.92, 3.9, pan);
        sound(770, 260, 1.1, 0.058, 0.19, 1.3, pan, 0.95);
        break;
      case "room":
        // The padded practice room muffles the corridor beyond its door.
        sound(255 * pitch, 180, 2, 0.087, 0.71, 3.2, pan);
        sound(440, 295, 1.2, 0.036, 0.23, 1.3, -pan, 0.88);
        break;
      case "library":
        paper(sound, pan, pitch, 1);
        break;
      case "pear":
      case "kitchen": {
        // Pot lids still carry through the secret door, but lose the high partials.
        const near = id === "kitchen";
        sound(280, 510, 1.1, near ? 0.18 : 0.068, 0.47, 3, pan);
        sound(590, 560, 0, near ? 0.018 : 0.009, 0.007, 0.61, pan);
        sound(380 * pitch, 250, 2.3, near ? 0.25 : 0.11, 0.01, 0.4, pan, 0.17);
        if (near) sound(1480, 1475, 0, 0.01, 0.004, 0.86, pan, 0.17);
        break;
      }
      case "owlery":
        sound(270, 250, 0, 0.021, 0.08, 0.92, pan);
        sound(250, 293, 0, 0.017, 0.055, 0.51, pan, 0.42);
        sound(710, 1400, 0.8, 0.066, 0.13, 0.86, -pan, 0.68);
        break;
      case "tower":
        sound(350, 670 * pitch, 1.6, 0.13, 1.7, 6.4, pan);
        sound(610 * pitch, 460 * pitch, 16, 0.18, 1.36, 5.5, -pan, 0.8);
        break;
    }
  }

  let breezeTimer, detailTimer;
  function breeze() {
    sound(air * between(0.6, 1.15), air * between(0.8, 1.5), 0.85,
      level, between(1.6, 2.8), 9, between(-0.65, 0.65));
    breezeTimer = setTimeout(breeze, between(1550, 2750));
  }
  function accent() {
    detail();
    detailTimer = setTimeout(accent, interval * between(650, 1450));
  }
  breeze();
  detailTimer = setTimeout(accent, id === "cove" ? 2600 : 770);
  return (fade) => {
    clearTimeout(breezeTimer);
    clearTimeout(detailTimer);
    stop(fade);
  };
}

export function createAmbience() {
  let mixer, stopSpace, stopCue, suspendTimer;
  let scene = "lake";
  let enabled = false;
  let disposed = false;

  function cue(key) {
    stopCue?.(0.06);
    stopCue = null;
    if (!stopSpace || document.hidden || !Object.hasOwn(cues, key)) return;
    const effect = layer(mixer, spaces[scene].echo);
    stopCue = effect.stop;
    cues[key](effect.sound);
  }

  function silence(fade) {
    stopCue?.(0.06);
    stopCue = null;
    stopSpace?.(fade);
    stopSpace = null;
  }

  function setScene(id) {
    if (disposed || id === scene || !Object.hasOwn(spaces, id)) return;
    scene = id;
    if (!stopSpace) return;
    silence(0.8);
    stopSpace = playSpace(mixer, scene);
  }

  async function setEnabled(value) {
    if (disposed) return false;
    enabled = Boolean(value);
    clearTimeout(suspendTimer);
    if (!enabled || document.hidden) {
      silence(0.15);
      if (mixer) {
        const { ctx, output } = mixer;
        if (document.hidden) {
          output.gain.setValueAtTime(0, ctx.currentTime);
          await ctx.suspend();
        } else {
          output.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
          suspendTimer = setTimeout(() => ctx.suspend(), 180);
        }
      }
      return false;
    }

    try {
      mixer ??= createMixer(new AudioContext());
      const { ctx, output } = mixer;
      await ctx.resume();
      if (disposed || !enabled || document.hidden || ctx.state !== "running") return false;
      output.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
      stopSpace ??= playSpace(mixer, scene);
      return true;
    } catch {
      enabled = false;
      silence(0.1);
      mixer?.ctx.close();
      mixer = null;
      return false;
    }
  }

  function onVisibility() {
    if (enabled) setEnabled(true);
  }
  document.addEventListener("visibilitychange", onVisibility);

  function dispose() {
    if (disposed) return;
    disposed = true;
    document.removeEventListener("visibilitychange", onVisibility);
    clearTimeout(suspendTimer);
    silence(0.1);
    mixer?.ctx.close();
    mixer = null;
  }

  return { setScene, setEnabled, cue, dispose };
}
