// Browser-only audio glue for the call check. Loaded with the lazy panel.
import { CALL_MAX_DURATION_SECONDS } from "@/domain/callAudio";
import { barPeaks, downmix, encodeWav } from "./wav";

const WAV_RATE = 16_000;

export type WavResult =
  | { ok: true; file: File }
  | { ok: false; key: "call.error.invalid_audio" | "call.error.too_long" };

/** Decode any clip the browser can play into a 16 kHz mono 16-bit WAV. */
export async function toWavFile(blob: Blob): Promise<WavResult> {
  let buffer: AudioBuffer;
  try {
    // decodeAudioData resamples to the context rate, so 16 kHz comes free.
    const ctx = new OfflineAudioContext(1, 1, WAV_RATE);
    buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
  } catch {
    return { ok: false, key: "call.error.invalid_audio" };
  }
  if (buffer.length === 0)
    return { ok: false, key: "call.error.invalid_audio" };
  if (buffer.duration > CALL_MAX_DURATION_SECONDS) {
    return { ok: false, key: "call.error.too_long" };
  }
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  );
  const wav = encodeWav(downmix(channels), buffer.sampleRate);
  return {
    ok: true,
    file: new File([wav], "call.wav", {
      type: "audio/wav",
    }),
  };
}

/**
 * Draw the live mic signal as a mirrored-bar waveform on a canvas (device
 * pixel ratio aware, brand ink and ochre). Reduced motion redraws four times
 * a second. Returns a stop function that ends the loop and closes the
 * AudioContext; the caller still owns the mic tracks.
 */
export function startWaveform(
  stream: MediaStream,
  canvas: () => HTMLCanvasElement | null,
): () => void {
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const wave = new Uint8Array(analyser.fftSize);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const everyMs = calm ? 250 : 0;
  const BARS = 48;
  let last = 0;
  let frame = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (now - last < everyMs) return;
    last = now;
    const el = canvas();
    const g = el?.getContext("2d");
    if (!el || !g) return;
    analyser.getByteTimeDomainData(wave);
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(el.clientWidth * dpr);
    const h = Math.round(el.clientHeight * dpr);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    g.clearRect(0, 0, w, h);
    const style = getComputedStyle(el);
    const ink = style.getPropertyValue("--ink").trim() || "#1e2a5a";
    const ochre = style.getPropertyValue("--ochre").trim() || "#a8321a";
    const slot = w / BARS;
    const peaks = barPeaks(wave, BARS);
    const mid = h / 2;
    for (let i = 0; i < BARS; i++) {
      const peak = peaks[i] ?? 0;
      const half = Math.max(2 * dpr, Math.min(1, peak * 2.2) * mid);
      g.fillStyle = peak > 0.5 ? ochre : ink;
      g.fillRect(i * slot + slot * 0.2, mid - half, slot * 0.6, half * 2);
    }
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    ctx.close().catch(() => {});
  };
}
