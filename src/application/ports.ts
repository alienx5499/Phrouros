import type { CallLanguageCode } from "@/domain/callAudio";
import type { LlmOpinion, ReceiptInfo } from "@/domain/types";

export const PRUNE_VERIFY_URL = "https://www.withprune.com/verify";

export interface Clock {
  now(): Date;
}

export interface ModelClassification {
  opinion: LlmOpinion;
  explanationEn: string | null;
  explanationOr: string | null;
  receipt: ReceiptInfo | null;
}

export interface ModelClient {
  classify(text: string): Promise<ModelClassification | null>;
}

export interface PiiMaskResult {
  masked: string;
  redactedKinds: string[];
  receipt: ReceiptInfo | null;
}

export interface PiiShield {
  mask(text: string): Promise<PiiMaskResult>;
}

export interface SpeechTranscription {
  transcript: string;
  language: string;
}

export interface SpeechToText {
  transcribe(
    audio: Uint8Array,
    mime: string,
    languageCode?: CallLanguageCode,
  ): Promise<SpeechTranscription>;
}
