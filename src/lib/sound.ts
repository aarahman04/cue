let audio: AudioContext | null = null;
const strings = new Map<number, AudioBuffer>();

/** Five strings, high to low: A minor pentatonic. */
const NOTES = [440, 392, 329.63, 293.66, 220];

/** Must be called from a click, because browsers block sound until then. */
export function setSound(on: boolean) {
  if (on) audio ??= new AudioContext();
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

/** Plays string 0 to 4. Silent until sound is switched on. */
export function playString(index: number, strength: number, low = false) {
  if (audio?.state !== "running") return;
  const pitch = NOTES[index] / (low ? 2 : 1);
  let buffer = strings.get(pitch);
  if (!buffer) {
    const samples = pluckString(audio.sampleRate, pitch);
    buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
    buffer.copyToChannel(samples, 0);
    strings.set(pitch, buffer);
  }
  const source = new AudioBufferSourceNode(audio, { buffer });
  const tone = new BiquadFilterNode(audio, { type: "lowpass", frequency: 900 + strength * 2600 });
  const gain = new GainNode(audio, { gain: 0.12 + strength * 0.2 });
  source.connect(tone).connect(gain).connect(audio.destination);
  source.start();
}
