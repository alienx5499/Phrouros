import {
  type ModelClassification,
  PRUNE_VERIFY_URL,
} from "@/application/ports";
import {
  PATTERN_IDS,
  type PatternId,
  type ReceiptInfo,
  type RedFlagId,
} from "@/domain/types";

const VALID_FLAGS: ReadonlySet<string> = new Set<RedFlagId>([
  "claims_police_or_agency",
  "threatens_arrest",
  "stay_on_video_call",
  "demands_secrecy",
  "urgent_deadline",
  "pay_to_personal_upi_or_account",
  "kyc_or_account_block_threat",
  "suspicious_link",
  "asks_otp_pin_password",
  "asks_remote_access_app",
  "asks_money_to_verify",
  "parcel_illegal_items",
  "guaranteed_high_returns",
  "pay_to_earn_task",
  "fee_to_claim_prize",
  "threatens_to_leak_images",
  "relative_emergency_money",
  "new_number_claims_known_person",
]);

const JSON_FENCE_RE = /^```(?:json)?\s*([\s\S]*?)\s*```$/i;
const WHITESPACE_RE = /\s+/g;

export const SCAM_CHECK_SYSTEM_PROMPT = [
  "You classify suspected Indian scam messages (SMS, WhatsApp, or call transcripts) for older adults in Odisha.",
  `Allowed pattern values: ${PATTERN_IDS.join(", ")}, or null if genuine/unknown.`,
  `Allowed flags: ${[...VALID_FLAGS].join(", ")}.`,
  "Be conservative against false alarms: genuine bank transaction alerts, official OTP notices saying 'do not share', normal courier tracking messages without illegal-item/fee threats, and ordinary family messages must return pattern: null, flags: [], evidence: [].",
  'If you output a scam pattern or any flag, you MUST quote at least one exact substring from the user message in "evidence".',
  'Return strictly JSON: {"pattern": <pattern|null>, "flags": [<flag>...], "evidence": ["<exact quote>"], "explanation_en": "<1-2 plain English sentences>", "explanation_or": "<1-2 plain Odia sentences>"}.',
].join("\n");

export interface PruneResponseBody {
  choices?: Array<{ message?: { content?: string | null } }>;
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  prune_metadata?:
    | (Record<string, unknown> & {
        receipt_request_id?: string | null;
        receipt_id?: string | null;
        vault_guard?: {
          redacted?: string[];
        } | null;
      })
    | null;
}

// Prune prefixes some replies with a canary wrapped in U+2060 word joiners.
const CANARY = /\u2060?prune_canary_[0-9a-f]+\u2060?/g;

export function extractResponseText(body: PruneResponseBody): string {
  const openaiText = body.choices?.[0]?.message?.content;
  if (typeof openaiText === "string" && openaiText.trim().length > 0) {
    return openaiText.replace(CANARY, "").trim();
  }
  const parts = body.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts
      .map((p) => p.text ?? "")
      .join("")
      .replace(CANARY, "")
      .trim();
  }
  return "";
}

export function extractReceipt(
  body: PruneResponseBody,
  verified: boolean | null = null,
): ReceiptInfo | null {
  const id =
    body.prune_metadata?.receipt_request_id ??
    body.prune_metadata?.receipt_id ??
    null;
  if (!id || typeof id !== "string" || id.trim().length === 0) {
    return null;
  }
  return {
    receiptId: id.trim(),
    verifyUrl: PRUNE_VERIFY_URL,
    verified,
  };
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(JSON_FENCE_RE);
  return match?.[1] ? match[1].trim() : trimmed;
}

function hasValidEvidence(
  rawEvidence: unknown,
  sourceText: string | undefined,
): boolean {
  if (!sourceText) return true;
  if (!Array.isArray(rawEvidence)) return false;
  const normalizedSource = sourceText.replace(WHITESPACE_RE, " ").toLowerCase();
  return rawEvidence.some((item) => {
    if (typeof item !== "string") return false;
    const quote = item.replace(WHITESPACE_RE, " ").trim().toLowerCase();
    return quote.length >= 3 && normalizedSource.includes(quote);
  });
}

export function parseClassificationResponse(
  body: PruneResponseBody,
  sourceText?: string,
  verified: boolean | null = null,
): ModelClassification | null {
  const text = stripJsonFence(extractResponseText(body));
  if (!text) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }

  const rawPattern = parsed.pattern;
  let pattern: PatternId | null =
    typeof rawPattern === "string" &&
    PATTERN_IDS.includes(rawPattern as PatternId)
      ? (rawPattern as PatternId)
      : null;

  const rawFlags = Array.isArray(parsed.flags) ? parsed.flags : [];
  let flags = rawFlags.filter(
    (f): f is RedFlagId => typeof f === "string" && VALID_FLAGS.has(f),
  );

  // Precision gate: drop scam verdict if the model did not quote real evidence from sourceText.
  if (
    (pattern !== null || flags.length > 0) &&
    !hasValidEvidence(parsed.evidence, sourceText)
  ) {
    pattern = null;
    flags = [];
  }

  return {
    opinion: { pattern, flags },
    explanationEn:
      typeof parsed.explanation_en === "string" ? parsed.explanation_en : null,
    explanationOr:
      typeof parsed.explanation_or === "string" ? parsed.explanation_or : null,
    receipt: extractReceipt(body, verified),
  };
}
