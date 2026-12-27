import type { Brief } from "./kit";

let audio: AudioContext | null = null;
let projector: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
const buffers = new Map<string, AudioBuffer>();

/** Five strings, high to low: A minor pentatonic. */
const NOTES = [440, 392, 329.63, 293.66, 220];

/** Film sounds. The first five belong to the five rays of light. */
export const FILM = { shutter: 0, winder: 1, clapper: 2, flash: 3, reel: 4, frame: 5 };

const FRAMES = 18; // a second, the speed of old hand-held cameras

/** Must be called from a click, because browsers block sound until then. */
export function setSound(on: boolean) {
  if (on) audio ??= new AudioContext();
  else {
    projector?.source.stop();
    projector = null;
  }
  void (on ? audio?.resume() : audio?.suspend());
}

/** A plucked string: a burst of noise that goes round a short loop and softens each time (Karplus-Strong). */
export function pluckString(rate: number, pitch: number) {
  const samples = new Float32Array(rate * 2);
  const loop = Math.round(rate / pitch);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = i <= loop ? Math.random() * 2 - 1 : 0.498 * (samples[i - loop] + samples[i - loop - 1]);
  }
  return samples;
}

/** One mechanical tap: a scrap of noise and a short knock, both dying away. */
function tap(samples: Float32Array, rate: number, at: number, level: number, decay: number, pitch: number) {
  const start = Math.round(at * rate);
  const end = Math.min(samples.length, start + Math.round(rate * decay * 7));
  for (let i = start; i < end; i++) {
    const time = (i - start) / rate;
    const knock = Math.sin(2 * Math.PI * pitch * time);
    samples[i] += level * Math.exp(-time / decay) * (0.45 * (Math.random() * 2 - 1) + 0.55 * knock);
  }
}

/** Film running through the gate: a claw and a softer return for every frame. */
function runFilm(samples: Float32Array, rate: number, seconds: number, level: number) {
  for (let frame = 0; frame < Math.round(seconds * FRAMES); frame++) {
    tap(samples, rate, frame / FRAMES, level, 0.006, frame % 2 ? 520 : 610);
    tap(samples, rate, (frame + 0.45) / FRAMES, level * 0.5, 0.004, 1500);
  }
}

/** Film and camera sounds, made from taps. */
export function filmSound(rate: number, index: number) {
  const samples = new Float32Array(rate);
  if (index === FILM.shutter) {
    tap(samples, rate, 0, 0.8, 0.009, 1300);
    tap(samples, rate, 0.085, 0.95, 0.014, 720);
  } else if (index === FILM.winder) {
    for (let i = 0; i < 9; i++) tap(samples, rate, i * 0.042, 0.4 + i * 0.03, 0.005, 1900 + i * 70);
    tap(samples, rate, 0.4, 0.8, 0.012, 640);
  } else if (index === FILM.clapper) {
    tap(samples, rate, 0, 1, 0.022, 980);
    tap(samples, rate, 0.006, 0.6, 0.05, 430);
  } else if (index === FILM.flash) {
    tap(samples, rate, 0, 0.7, 0.03, 180);
    // The whine of the flash charging up again.
    for (let i = 0, turn = 0; i < samples.length; i++) {
      const time = i / samples.length;
      turn += (2 * Math.PI * (1800 + 3600 * time)) / rate;
      samples[i] += 0.07 * Math.sin(turn) * Math.sin(Math.PI * time) ** 2;
    }
  } else if (index === FILM.reel) {
    runFilm(samples, rate, 0.7, 0.6);
  } else {
    tap(samples, rate, 0, 0.6, 0.006, 900);
  }
  return samples.map((value) => Math.max(-1, Math.min(1, value)));
}

/** One second of a projector running, which repeats without a seam. */
function projectorLoop(rate: number) {
  const samples = new Float32Array(rate);
  runFilm(samples, rate, 1, 0.6);
  return samples.map((value, i) => value + 0.16 * Math.sin((2 * Math.PI * 100 * i) / rate));
}

function buffer(context: AudioContext, name: string, make: (rate: number) => Float32Array<ArrayBuffer>) {
  let made = buffers.get(name);
  if (!made) {
    const samples = make(context.sampleRate);
    made = context.createBuffer(1, samples.length, context.sampleRate);
    made.copyToChannel(samples, 0);
    buffers.set(name, made);
  }
  return made;
}

/** Plays string 0 to 4 for a song, or one of the film sounds. Silent until sound is switched on. */
export function play(type: Brief["type"], index: number, strength: number) {
  if (audio?.state !== "running") return;
  const film = type === "film";
  const source = new AudioBufferSourceNode(audio, {
    buffer: buffer(audio, type + index, (rate) =>
      film ? filmSound(rate, index) : pluckString(rate, NOTES[index]),
    ),
  });
  const tone = new BiquadFilterNode(audio, {
    type: "lowpass",
    frequency: film ? 5200 : 900 + strength * 2600,
  });
  const gain = new GainNode(audio, { gain: (0.12 + strength * 0.2) * (film ? 2.2 : 1) });
  source.connect(tone).connect(gain).connect(audio.destination);
  source.start();
}

/** The projector purring under the film screen. It winds up to speed and winds down again. */
export function runProjector(on: boolean) {
  if (!audio || on === Boolean(projector)) return;
  const now = audio.currentTime;
  if (on) {
    const source = new AudioBufferSourceNode(audio, {
      buffer: buffer(audio, "projector", projectorLoop),
      loop: true,
    });
    const tone = new BiquadFilterNode(audio, { type: "lowpass", frequency: 2400 });
    const gain = new GainNode(audio, { gain: 0 });
    source.playbackRate.setValueAtTime(0.35, now);
    source.playbackRate.linearRampToValueAtTime(1, now + 0.9);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.5);
    source.connect(tone).connect(gain).connect(audio.destination);
    source.start();
    projector = { source, gain };
  } else if (projector) {
    const { source, gain } = projector;
    source.playbackRate.cancelScheduledValues(now);
    source.playbackRate.setValueAtTime(1, now);
    source.playbackRate.linearRampToValueAtTime(0.3, now + 0.5);
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.5);
    source.stop(now + 0.5);
    projector = null;
  }
}
