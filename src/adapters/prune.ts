import type {
  ModelClassification,
  ModelClient,
  PiiMaskResult,
  PiiShield,
} from "@/application/ports";
import { maskDeviceSensitive } from "@/domain/masking";
import type { ReceiptInfo } from "@/domain/types";
import {
  extractReceipt,
  extractResponseText,
  type PruneResponseBody,
  parseClassificationResponse,
  SCAM_CHECK_SYSTEM_PROMPT,
} from "./pruneParse";
import { verifyPruneReceipt } from "./receiptVerify";

export {
  extractReceipt,
  extractResponseText,
  type PruneResponseBody,
  parseClassificationResponse,
} from "./pruneParse";

export const PRUNE_BASE_URL = "https://api.withprune.com/v1";
export const PRUNE_GEMINI_MODEL = "gemini/gemini-3.5-flash-lite";

// Measured live 9 Dec: 1.5 to 8.5 s under load. Past 12 s the caller falls back
// to on-device masking instead of holding the person on a spinner.
export const PRUNE_TIMEOUT_MS = 12_000;

export const PRUNE_TEMPLATE_IDS = {
  scamCheck: "scam-check",
  piiShield: "pii-shield",
} as const;

export type PruneTemplateId =
  (typeof PRUNE_TEMPLATE_IDS)[keyof typeof PRUNE_TEMPLATE_IDS];

export interface PruneClientOptions {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  fetchImpl?: typeof fetch;
}

export function buildTemplateHeaders(
  templateId: PruneTemplateId,
  extraHeaders: Record<string, string> = {},
): Record<string, string> {
  return {
    ...extraHeaders,
    "X-Prune-Template-Id": templateId,
  };
}

async function extractReceiptVerified(
  body: PruneResponseBody,
): Promise<ReceiptInfo | null> {
  const base = extractReceipt(body, null);
  if (!base) return null;
  const verified = await verifyPruneReceipt(body.prune_metadata);
  return { ...base, verified };
}

async function postPruneChat(
  options: PruneClientOptions,
  templateId: PruneTemplateId,
  payload: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
): Promise<PruneResponseBody> {
  const baseUrl = (options.baseUrl ?? PRUNE_BASE_URL).replace(/\/$/, "");
  const fetchFn = options.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await fetchFn(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        "Content-Type": "application/json",
        ...buildTemplateHeaders(templateId, extraHeaders),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(PRUNE_TIMEOUT_MS),
    });
  } catch (cause) {
    // The abort is a DOMException whose message is getter-only; Next's dev
    // logger assigns err.message and crashed on it. Rethrow a plain Error.
    throw new Error(`Prune request failed: ${(cause as Error).name}`);
  }
  if (!res.ok) {
    throw new Error(`Prune request failed with status ${res.status}`);
  }
  return (await res.json()) as PruneResponseBody;
}

export class PruneModelClient implements ModelClient {
  constructor(private readonly options: PruneClientOptions) {}

  async classify(text: string): Promise<ModelClassification | null> {
    // Long numbers are hidden here and Prune masks phones and emails, so the
    // model never reads them; evidence is then checked against this text.
    const { masked } = maskDeviceSensitive(text);
    const body = await postPruneChat(
      this.options,
      PRUNE_TEMPLATE_IDS.scamCheck,
      {
        model: this.options.model ?? PRUNE_GEMINI_MODEL,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SCAM_CHECK_SYSTEM_PROMPT },
          { role: "user", content: masked },
        ],
      },
      { "X-Prune-Pii": "tokenize" },
    );
    const receipt = await extractReceiptVerified(body);
    return parseClassificationResponse(body, masked, receipt?.verified ?? null);
  }
}

export class PrunePiiShield implements PiiShield {
  constructor(private readonly options: PruneClientOptions) {}

  async mask(text: string): Promise<PiiMaskResult> {
    const body = await postPruneChat(
      this.options,
      PRUNE_TEMPLATE_IDS.piiShield,
      {
        model: this.options.model ?? PRUNE_GEMINI_MODEL,
        temperature: 0,
        // A verbatim echo needs no thinking; measured 2.1 s steady vs 2 to 4.8 s.
        reasoning_effort: "none",
        messages: [
          {
            role: "system",
            content:
              "Return the user message verbatim without adding commentary, preserving any [UPI_ID], [EMAIL], [REDACTED_*] or ⟦PRN_*⟧ placeholders.",
          },
          { role: "user", content: text },
        ],
      },
      {
        "X-Prune-Cache": "off",
        "X-Prune-Pii": "tokenize",
      },
    );

    const rawEcho = extractResponseText(body) || text;
    const { masked } = maskDeviceSensitive(rawEcho);
    const pruneKinds = body.prune_metadata?.vault_guard?.redacted ?? [];
    const receipt = await extractReceiptVerified(body);

    return {
      masked,
      redactedKinds: [...new Set(pruneKinds)],
      receipt,
    };
  }
}

export function createPruneClients(): {
  modelClient: ModelClient | null;
  piiShield: PiiShield | null;
} {
  const apiKey = process.env.PRUNE_API_KEY?.trim();
  if (!apiKey) {
    return { modelClient: null, piiShield: null };
  }
  const options: PruneClientOptions = {
    apiKey,
    baseUrl: process.env.PRUNE_BASE_URL?.trim() || PRUNE_BASE_URL,
  };
  return {
    modelClient: new PruneModelClient(options),
    piiShield: new PrunePiiShield(options),
  };
}
