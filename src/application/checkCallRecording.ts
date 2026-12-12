import type { CallLanguageCode } from "@/domain/callAudio";
import { maskDeviceSensitive } from "@/domain/masking";
import { type CheckMessageResult, checkMessage } from "./checkMessage";
import type { ModelClient, SpeechToText } from "./ports";

export interface CheckCallResult extends CheckMessageResult {
  transcript: string;
  language: string;
}

export async function checkCallRecording(
  audio: Uint8Array,
  mime: string,
  speechToText: SpeechToText,
  modelClient: ModelClient | null,
  languageCode?: CallLanguageCode,
): Promise<CheckCallResult> {
  const { transcript, language } = await speechToText.transcribe(
    audio,
    mime,
    languageCode,
  );
  const { masked } = maskDeviceSensitive(transcript);
  const result = await checkMessage(masked, modelClient);

  return {
    ...result,
    transcript: masked,
    language,
  };
}
