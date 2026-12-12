import { describe, expect, it } from "vitest";
import { barPeaks, downmix, encodeWav } from "./wav";

const ascii = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...b.slice(from, to));

describe("downmix", () => {
  it("averages channels and keeps mono as is", () => {
    const left = new Float32Array([1, 0.5, -1]);
    const right = new Float32Array([0, 0.5, 1]);
    expect(Array.from(downmix([left, right]))).toEqual([0.5, 0.5, 0]);
    expect(downmix([left])).toBe(left);
    expect(downmix([]).length).toBe(0);
  });
});

describe("encodeWav", () => {
  it("writes a 16 kHz mono 16-bit PCM RIFF header and samples", () => {
    const wav = encodeWav(new Float32Array([0, 1, -1, 2]), 16_000);
    const view = new DataView(wav.buffer);
    expect(wav.length).toBe(44 + 4 * 2);
    expect(ascii(wav, 0, 4)).toBe("RIFF");
    expect(view.getUint32(4, true)).toBe(36 + 8);
    expect(ascii(wav, 8, 16)).toBe("WAVEfmt ");
    expect(view.getUint32(16, true)).toBe(16);
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint32(28, true)).toBe(32_000);
    expect(view.getUint16(32, true)).toBe(2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(ascii(wav, 36, 40)).toBe("data");
    expect(view.getUint32(40, true)).toBe(8);
    expect(view.getInt16(44, true)).toBe(0);
    expect(view.getInt16(46, true)).toBe(32_767);
    expect(view.getInt16(48, true)).toBe(-32_768);
    expect(view.getInt16(50, true)).toBe(32_767); // clipped
  });

  it("keeps 30 s at 16 kHz under 1 MB", () => {
    const wav = encodeWav(new Float32Array(30 * 16_000), 16_000);
    expect(wav.length).toBe(44 + 960_000);
  });
});

describe("barPeaks", () => {
  it("is 0 for silence and follows the loudest sample in each slice", () => {
    expect(barPeaks(new Uint8Array(64).fill(128), 4)).toEqual([0, 0, 0, 0]);
    const wave = new Uint8Array(64).fill(128);
    wave[3] = 255; // slice 0
    wave[40] = 0; // slice 2
    const peaks = barPeaks(wave, 4);
    expect(peaks[0]).toBeCloseTo(127 / 128);
    expect(peaks[1]).toBe(0);
    expect(peaks[2]).toBe(1);
    expect(peaks[3]).toBe(0);
  });

  it("returns one value per bar for an empty waveform", () => {
    expect(barPeaks(new Uint8Array(0), 3)).toEqual([0, 0, 0]);
  });
});
