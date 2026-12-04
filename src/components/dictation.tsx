"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dictation, RecurringTick } from "@/lib/voice-draft";
import { downsample, encodeWav, peak, toBase64 } from "@/lib/wav";

/**
 * What a dictation ends in: a draft (and what was heard) to open the form with, a fixed bill or
 * income to tick, a problem to show in it, or a hint for the «+» alone (released too soon, or
 * while the phone asked for the microphone).
 */
export type DictationOutcome = Partial<Dictation> & { tick?: RecurringTick; problem?: string; hint?: string };
export type DictationPhase = "idle" | "starting" | "listening" | "thinking";

/** The longest note: it sends itself at 30 s. */
const MAX_MS = 30_000;
/** Shorter than this was a press, not something said. */
const MIN_MS = 700;
/** Below this the note is silence (the loudest sample, from 0 to 1). */
const SILENCE = 0.02;

interface Take {
  stream?: MediaStream;
  recorder?: MediaRecorder;
  chunks: Blob[];
  started: number;
  ended: "send" | "cancel" | null;
  meter?: AudioContext;
  frame?: number;
  cap?: ReturnType<typeof setTimeout>;
}

function release(take: Take) {
  take.stream?.getTracks().forEach((t) => t.stop());
  if (take.frame) cancelAnimationFrame(take.frame);
  clearTimeout(take.cap);
  void take.meter?.close().catch(() => {});
}

/** The server's answer as an outcome: never thrown, always something to show. */
export async function dictationOutcome(res: Response): Promise<DictationOutcome> {
  const data: (Dictation & { tick?: RecurringTick; problem?: string; error?: string }) | null = await res.json().catch(() => null);
  if (!res.ok || !data) return { problem: data?.error ?? "No pude entenderte ahora. Intenta otra vez o escríbelo." };
  if (data.tick) return { heard: data.heard, tick: data.tick };
  if (data.problem) return { heard: data.heard, problem: data.problem };
  if (!data.draft) return { heard: data.heard, problem: "No entendí un movimiento en lo que dijiste. Intenta otra vez o escríbelo." };
  return { heard: data.heard, draft: data.draft };
}

/**
 * Records a voice note from the microphone and turns it into a draft of the «Nuevo movimiento»
 * form (POST /api/dictado). The phone records in its own format; the note goes as 16 kHz WAV.
 * `follow` (a callback ref) gives its element `--level` (0 to 1) while listening, for a ring that follows the voice.
 */
export function useDictation(onOutcome: (outcome: DictationOutcome) => void) {
  const [phase, setPhase] = useState<DictationPhase>("idle");
  const level = useRef<HTMLElement | null>(null);
  /** A callback ref for the element that follows the voice. */
  const follow = useCallback((el: HTMLElement | null) => {
    level.current = el;
  }, []);
  const take = useRef<Take | null>(null);
  const report = useRef(onOutcome);
  useEffect(() => {
    report.current = onOutcome;
  });

  const done = useCallback((outcome: DictationOutcome | null) => {
    take.current = null;
    setPhase("idle");
    level.current?.style.setProperty("--level", "0");
    if (outcome) report.current(outcome);
  }, []);

  const wrapUp = useCallback(
    async (t: Take) => {
      const long = performance.now() - t.started;
      release(t);
      if (t.ended === "cancel") return done(null);
      if (long < MIN_MS) return done({ hint: "Mantén oprimido mientras hablas." });
      setPhase("thinking");
      try {
        const blob = new Blob(t.chunks, { type: t.recorder?.mimeType || "audio/mp4" });
        // Any context decodes; 44.1 kHz is one every browser accepts.
        const decoded = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await blob.arrayBuffer());
        const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i));
        const samples = downsample(channels, decoded.sampleRate);
        if (peak(samples) < SILENCE) return done({ problem: "No te escuché. Habla más cerca del micrófono o escríbelo." });
        const res = await fetch("/api/dictado", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ audio: toBase64(encodeWav(samples)) }),
        });
        done(await dictationOutcome(res));
      } catch {
        done({ problem: "No pude procesar la nota de voz. Intenta otra vez o escríbelo." });
      }
    },
    [done],
  );

  /** Stops listening: `send` turns the note into a draft, otherwise it is thrown away. */
  const stop = useCallback((send: boolean) => {
    const t = take.current;
    if (!t || t.ended) return;
    t.ended = send ? "send" : "cancel";
    // Still asking for the microphone: start() sees `ended` when it gets it.
    if (t.recorder && t.recorder.state !== "inactive") t.recorder.stop();
  }, []);

  /** Starts listening: asks for the microphone the first time. */
  const start = useCallback(async () => {
    if (take.current) return;
    const t: Take = { chunks: [], started: 0, ended: null };
    take.current = t;
    setPhase("starting");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return done({ problem: "Este navegador no deja grabar. Escríbelo aquí." });
    }
    try {
      t.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (error) {
      const name = (error as DOMException)?.name;
      return done({
        problem:
          name === "NotAllowedError" || name === "SecurityError"
            ? "Guaca no tiene permiso para usar el micrófono. Actívalo en los ajustes del navegador y vuelve a intentarlo."
            : "No pude usar el micrófono. Escríbelo aquí.",
      });
    }
    // Let go while the phone was asking for permission: nothing was said yet.
    if (t.ended) {
      release(t);
      return done(t.ended === "send" ? { hint: "Listo. Ahora mantén oprimido mientras hablas." } : null);
    }
    const recorder = new MediaRecorder(t.stream);
    t.recorder = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data.size) t.chunks.push(e.data);
    };
    recorder.onstop = () => void wrapUp(t);
    recorder.start();
    t.started = performance.now();
    t.cap = setTimeout(() => stop(true), MAX_MS);
    setPhase("listening");

    // The ring follows the voice. iOS may keep this context paused outside a tap: then the ring
    // stays still and the words on screen say it is listening.
    try {
      const meter = new AudioContext();
      t.meter = meter;
      void meter.resume().catch(() => {});
      const analyser = meter.createAnalyser();
      analyser.fftSize = 512;
      meter.createMediaStreamSource(t.stream).connect(analyser);
      const wave = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(wave);
        let sum = 0;
        for (const b of wave) sum += ((b - 128) / 128) ** 2;
        level.current?.style.setProperty("--level", Math.min(1, Math.sqrt(sum / wave.length) * 5).toFixed(3));
        t.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // No meter: the recording goes on.
    }
  }, [done, wrapUp, stop]);

  // Leaving the screen mid-note drops it and frees the microphone.
  useEffect(
    () => () => {
      const t = take.current;
      if (!t) return;
      t.ended = "cancel";
      if (t.recorder && t.recorder.state !== "inactive") t.recorder.stop();
      release(t);
    },
    [],
  );

  return { phase, start, stop, follow };
}
