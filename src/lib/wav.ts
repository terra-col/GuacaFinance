// A recorded voice note as a plain WAV file: 16-bit PCM, one channel. Phones record in different
// formats (Safari in MP4/AAC, Chrome in WebM/Opus); the browser decodes its own and the app
// sends WAV, which every speech model reads.

/** The rate voice notes are sent at: enough for speech, a third of the size of 48 kHz. */
export const VOICE_RATE = 16_000;

/** Mono samples in [-1, 1] as a WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number = VOICE_RATE): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i);
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true); // size of the format chunk
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per sample
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return bytes;
}

/**
 * Channels mixed to one and brought down to `toRate`, averaging each stretch of samples (which
 * also filters what speech does not need). Done by hand: Safari's audio contexts do not all
 * accept 16 kHz.
 */
export function downsample(channels: Float32Array[], fromRate: number, toRate: number = VOICE_RATE): Float32Array {
  const length = channels[0]?.length ?? 0;
  const ratio = fromRate / toRate;
  if (ratio < 1) throw new Error("downsample: the target rate must be lower");
  const out = new Float32Array(Math.floor(length / ratio));
  for (let i = 0; i < out.length; i++) {
    const from = Math.floor(i * ratio);
    const to = Math.min(length, Math.max(from + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (const channel of channels) for (let j = from; j < to; j++) sum += channel[j];
    out[i] = sum / ((to - from) * channels.length);
  }
  return out;
}

/** The loudest sample: a note with nothing above a whisper was not heard. */
export function peak(samples: Float32Array): number {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  return max;
}

/** Bytes as base64, in slices so a long note does not overflow the call stack. */
export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
