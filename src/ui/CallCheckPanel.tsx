"use client";

import { type ChangeEvent, useEffect, useRef, useState } from "react";
import type { CheckCallResult } from "@/application/checkCallRecording";
import type { Language } from "@/domain/types";
import {
  CALL_ACCEPT,
  type CopyPair,
  callFailure,
  copyPair,
  countdown,
  fileProblem,
} from "./callCheck";
import { getUiText } from "./extraCopy";
import { RecordIcon, SpinnerIcon, StopIcon } from "./Icons";
import { startWaveform, toWavFile } from "./micAudio";
import { PendingNote } from "./PendingNote";
import { useRequestSignal } from "./useRequestSignal";

export function CallCheckPanel({
  lang,
  onResult,
  onUnavailable,
}: {
  lang: Language;
  onResult: (result: CheckCallResult) => void;
  onUnavailable: () => void;
}) {
  const [clip, setClip] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CopyPair | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const stopMeter = useRef<(() => void) | null>(null);
  const waveCanvas = useRef<HTMLCanvasElement | null>(null);
  const nextSignal = useRequestSignal();
  const canRecord =
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  // Leaving the page mid-recording must still release the microphone.
  useEffect(
    () => () => {
      window.clearInterval(timer.current);
      stopMeter.current?.();
      stopMeter.current = null;
      const rec = recorder.current;
      if (rec && rec.state !== "inactive") rec.stop();
      for (const track of rec?.stream.getTracks() ?? []) track.stop();
    },
    [],
  );

  // Gnani refuses webm/opus (what Chrome and Firefox record), so those go up
  // as 16 kHz mono WAV.
  const convert = async (blob: Blob, fallback: File | null) => {
    setBusy(true);
    const wav = await toWavFile(blob);
    setBusy(false);
    if (wav.ok) {
      setClip(wav.file);
    } else if (wav.key === "call.error.invalid_audio" && fallback) {
      setClip(fallback);
    } else {
      setClip(null);
      setError(copyPair(wav.key));
    }
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const problem = fileProblem(file);
    setStopped(false);
    setFileName(file.name);
    setError(null);
    if (problem === "convert") {
      void convert(file, null);
      return;
    }
    setClip(problem ? null : file);
    if (problem) setError(copyPair(problem));
  };

  const startRecording = async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(copyPair("call.micDenied"));
      return;
    }
    const rec = new MediaRecorder(stream);
    try {
      stopMeter.current = startWaveform(stream, () => waveCanvas.current);
    } catch {
      // The waveform is decoration; recording works without it.
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      window.clearInterval(timer.current);
      stopMeter.current?.();
      stopMeter.current = null;
      for (const track of stream.getTracks()) track.stop();
      const original = new File(chunks, "call", { type: rec.mimeType });
      setRecording(false);
      setStopped(true);
      // If the browser cannot decode its own clip, send it as is when Gnani
      // takes that format (Safari records m4a).
      void convert(original, fileProblem(original) === null ? original : null);
    };
    recorder.current = rec;
    rec.start();
    const started = Date.now();
    setFileName(null);
    setClip(null);
    setStopped(false);
    setLeft(countdown(0).left);
    setRecording(true);
    timer.current = window.setInterval(() => {
      const tick = countdown(Date.now() - started);
      setLeft(tick.left);
      if (tick.done && rec.state === "recording") rec.stop();
    }, 250);
  };

  const stopRecording = () => {
    const rec = recorder.current;
    if (rec && rec.state === "recording") rec.stop();
  };

  const send = async () => {
    if (!clip) return;
    setBusy(true);
    setError(null);
    const signal = nextSignal();
    try {
      const form = new FormData();
      form.append("audio", clip, clip.name);
      const res = await fetch("/api/check-call", {
        method: "POST",
        body: form,
        signal,
      });
      const body: unknown = await res.json().catch(() => null);
      if (res.ok && body) {
        onResult(body as CheckCallResult);
        return;
      }
      const failure = callFailure(res.status, body);
      if (failure === "unavailable") {
        onUnavailable();
        return;
      }
      setError(failure);
    } catch {
      // A cancelled request (reload, leaving) is not a failure to report.
      if (!signal.aborted) setError(copyPair("call.error.other"));
    } finally {
      setBusy(false);
    }
  };

  const statusKey = recording
    ? "call.recording"
    : stopped
      ? "call.stopped"
      : null;

  return (
    <div className="call-panel" aria-busy={busy}>
      <p className="small">{getUiText("call.note", lang)}</p>
      <div className="btn-row">
        <div className="file-pick">
          <input
            id="call-file"
            type="file"
            accept={CALL_ACCEPT}
            onChange={handleFile}
            disabled={recording || busy}
            className="file-pick__input"
            aria-labelledby="call-file-btn"
          />
          <label
            htmlFor="call-file"
            id="call-file-btn"
            className="btn btn--secondary file-pick__btn"
          >
            {getUiText("call.upload", lang)}
          </label>
          {fileName && <span className="file-pick__name latn">{fileName}</span>}
        </div>
        {canRecord && (
          <button
            type="button"
            className="btn btn--ink"
            onClick={recording ? stopRecording : startRecording}
            disabled={busy}
          >
            {recording ? <StopIcon /> : <RecordIcon />}
            <span>
              {getUiText(recording ? "call.stop" : "call.record", lang)}
            </span>
          </button>
        )}
      </div>
      <p className="call-panel__status" role="status">
        {recording && <RecordIcon />}
        {statusKey && <span>{getUiText(statusKey, lang)}</span>}
      </p>
      {recording && (
        <div className="call-panel__live">
          <p className="call-panel__left">
            {getUiText("call.secondsLeft", lang).replace("{n}", String(left))}
          </p>
          <span className="call-wave" aria-hidden="true">
            <canvas ref={waveCanvas} />
          </span>
        </div>
      )}
      {error && (
        <div className="error-box" role="alert">
          {error[lang]}
        </div>
      )}
      {clip && !recording && (
        <button
          type="button"
          className="btn btn--primary btn--big"
          onClick={send}
          disabled={busy}
        >
          {busy && <SpinnerIcon />}
          <span>{getUiText(busy ? "check.busy" : "call.submit", lang)}</span>
        </button>
      )}
      {busy && <PendingNote text={getUiText("call.pendingNote", lang)} />}
    </div>
  );
}
