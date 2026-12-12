import { maskDeviceSensitive } from "@/domain/masking";
import { analyzeMessage, decideVerdict } from "@/domain/patterns";
import type { ReceiptInfo, Verdict } from "@/domain/types";
import type { ModelClient } from "./ports";

export interface CheckMessageResult {
  verdict: Verdict;
  modelCalled: boolean;
  modelExplanation: { en: string; or: string } | null;
  receipt: ReceiptInfo | null;
}

export async function checkMessage(
  text: string,
  modelClient: ModelClient | null,
): Promise<CheckMessageResult> {
  const engine = analyzeMessage(text);

  if (engine.pattern !== null || modelClient === null) {
    return {
      verdict: decideVerdict(text, null, engine),
      modelCalled: false,
      modelExplanation: null,
      receipt: null,
    };
  }

  let classification = null;
  try {
    const { masked } = maskDeviceSensitive(text);
    classification = await modelClient.classify(masked);
  } catch {
    // Degrade gracefully to pattern-only if the model call fails.
    classification = null;
  }

  const verdict = decideVerdict(text, classification?.opinion ?? null, engine);
  const modelExplanation =
    classification &&
    (classification.explanationEn || classification.explanationOr)
      ? {
          en: classification.explanationEn ?? "",
          or: classification.explanationOr ?? "",
        }
      : null;

  return {
    verdict,
    modelCalled: true,
    modelExplanation,
    receipt: classification?.receipt ?? null,
  };
}
