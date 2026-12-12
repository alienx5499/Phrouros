import { canonicalJson } from "@/domain/packetHash";

export const PRUNE_PUBLIC_KEY_PEM = [
  "-----BEGIN PUBLIC KEY-----",
  "MCowBQYDK2VwAyEAjuWJb0fRFJMHyukMEfblCbjAr8fPZVM2Lwo3/itQbOE=",
  "-----END PUBLIC KEY-----",
].join("\n");

const SIGNED_FIELDS = [
  "receipt_request_id",
  "receipt_tenant_id",
  "receipt_request_sha256",
  "receipt_response_sha256",
  "receipt_request_canonical",
  "receipt_model",
  "receipt_signed_at",
  "cache_hit",
  "cache_type",
  "tokens_saved",
  "cost_saved",
  "cost_without_prune_usd",
  "cost_with_prune_usd",
  "original_tokens",
  "optimized_tokens",
  "provider",
  "route_applied",
  "original_model",
  "routed_model",
] as const;

const SIGNED_DEFAULTS: Record<string, unknown> = {
  cache_hit: false,
  cache_type: "miss",
  tokens_saved: 0,
  cost_saved: 0.0,
  cost_without_prune_usd: 0.0,
  cost_with_prune_usd: 0.0,
  original_tokens: 0,
  optimized_tokens: 0,
  receipt_request_canonical: "v1",
};

const SIGNED_FIELDS_V2 = [
  ...SIGNED_FIELDS,
  "receipt_fields_version",
  "cost_saved_usd",
  "total_effective_savings_usd",
  "unique_path_savings_usd",
  "cache_path_savings_usd",
  "route_cost_saved_usd",
  "provider_cache_discount_usd",
  "provider_cached_input_tokens",
  "upstream_prompt_tokens",
  "completion_tokens",
  "extra_upstream_cost_usd",
  "cascade_cost_saved_usd",
  "optimizations_applied",
] as const;

const SIGNED_DEFAULTS_V2: Record<string, unknown> = {
  ...SIGNED_DEFAULTS,
  cost_saved_usd: 0.0,
  total_effective_savings_usd: 0.0,
  unique_path_savings_usd: 0.0,
  cache_path_savings_usd: 0.0,
  route_cost_saved_usd: 0.0,
  provider_cache_discount_usd: 0.0,
  provider_cached_input_tokens: 0,
  upstream_prompt_tokens: 0,
  completion_tokens: 0,
  extra_upstream_cost_usd: 0.0,
  optimizations_applied: [],
};

function canonValue(value: unknown): unknown {
  if (typeof value === "boolean" || value === null) return value;
  if (typeof value === "number") return value.toFixed(8);
  if (Array.isArray(value)) return value.map(canonValue);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = canonValue(v);
    }
    return out;
  }
  return value;
}

export function canonicalReceiptBytes(
  receipt: Record<string, unknown>,
): Uint8Array<ArrayBuffer> {
  const isV2 = receipt.receipt_fields_version === "v2";
  const allowlist = isV2 ? SIGNED_FIELDS_V2 : SIGNED_FIELDS;
  const defaults = isV2 ? SIGNED_DEFAULTS_V2 : SIGNED_DEFAULTS;
  const payload: Record<string, unknown> = {};

  for (const key of allowlist) {
    const hasValue =
      key in receipt && receipt[key] !== undefined && receipt[key] !== null;
    const raw = hasValue ? receipt[key] : defaults[key];
    if (raw !== undefined) {
      payload[key] = isV2 ? canonValue(raw) : raw;
    }
  }

  const encoded = new TextEncoder().encode(canonicalJson(payload));
  const out = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  out.set(encoded);
  return out;
}

function decodeBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function pemToSpkiDer(pem: string): Uint8Array<ArrayBuffer> {
  const body = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, "")
    .replace(/-----END PUBLIC KEY-----/g, "")
    .replace(/\s+/g, "");
  return decodeBase64(body);
}

const keyCache = new Map<string, CryptoKey>();

async function importEd25519Key(pem: string): Promise<CryptoKey> {
  const cached = keyCache.get(pem);
  if (cached) return cached;
  const spki = pemToSpkiDer(pem);
  const key = await globalThis.crypto.subtle.importKey(
    "spki",
    spki,
    { name: "Ed25519" },
    false,
    ["verify"],
  );
  keyCache.set(pem, key);
  return key;
}

export async function verifyPruneReceipt(
  metadata: Record<string, unknown> | null | undefined,
  publicKeyPem: string = PRUNE_PUBLIC_KEY_PEM,
): Promise<boolean | null> {
  if (!metadata) return null;
  const sig = metadata.receipt_signature ?? metadata.signature;
  if (typeof sig !== "string" || sig.trim().length === 0) {
    return null;
  }
  try {
    const sigBytes = decodeBase64(sig.trim());
    const key = await importEd25519Key(publicKeyPem);
    const data = canonicalReceiptBytes(metadata);
    return await globalThis.crypto.subtle.verify(
      "Ed25519",
      key,
      sigBytes,
      data,
    );
  } catch {
    return false;
  }
}
