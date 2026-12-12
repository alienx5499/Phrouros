import { SHARE_WORDLIST } from "./wordlist";

export const SHARE_PBKDF2_ITERATIONS = 600_000;
export const SHARE_WORD_COUNT = 6;

export interface EncryptedShareEnvelope {
  v: 1;
  alg: "AES-256-GCM";
  kdf: "PBKDF2-SHA256";
  iterations: number;
  salt: string;
  iv: string;
  ct: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(encoded: string): Uint8Array<ArrayBuffer> {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function normalizePassphrase(passphrase: string): string {
  return passphrase.trim().toLowerCase().replace(/\s+/g, " ");
}

export function generatePassphrase(): string {
  const bytes = new Uint8Array(SHARE_WORD_COUNT);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(
    bytes,
    (byte) => SHARE_WORDLIST[byte % SHARE_WORDLIST.length] ?? "acorn",
  ).join(" ");
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const normalized = normalizePassphrase(passphrase);
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(normalized),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    usage,
  );
}

export async function encryptShare(
  plaintext: string,
  passphrase: string,
): Promise<EncryptedShareEnvelope> {
  const salt = new Uint8Array(new ArrayBuffer(16));
  const iv = new Uint8Array(new ArrayBuffer(12));
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);

  const key = await deriveAesKey(passphrase, salt, SHARE_PBKDF2_ITERATIONS, [
    "encrypt",
  ]);
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plaintext),
  );

  return {
    v: 1,
    alg: "AES-256-GCM",
    kdf: "PBKDF2-SHA256",
    iterations: SHARE_PBKDF2_ITERATIONS,
    salt: toBase64Url(salt),
    iv: toBase64Url(iv),
    ct: toBase64Url(new Uint8Array(ciphertext)),
  };
}

export async function decryptShare(
  envelope: EncryptedShareEnvelope,
  passphrase: string,
): Promise<string> {
  if (
    envelope.v !== 1 ||
    envelope.alg !== "AES-256-GCM" ||
    envelope.kdf !== "PBKDF2-SHA256" ||
    envelope.iterations < 100_000
  ) {
    throw new Error("Unsupported share envelope");
  }
  const salt = fromBase64Url(envelope.salt);
  const iv = fromBase64Url(envelope.iv);
  const ct = fromBase64Url(envelope.ct);
  const key = await deriveAesKey(passphrase, salt, envelope.iterations, [
    "decrypt",
  ]);
  const plain = await globalThis.crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ct,
  );
  return new TextDecoder().decode(plain);
}

export function encodeSharePayload(envelope: EncryptedShareEnvelope): string {
  const json = JSON.stringify(envelope);
  return toBase64Url(new TextEncoder().encode(json));
}

export function decodeSharePayload(encoded: string): EncryptedShareEnvelope {
  const bytes = fromBase64Url(encoded);
  const parsed = JSON.parse(
    new TextDecoder().decode(bytes),
  ) as EncryptedShareEnvelope;
  if (!parsed || typeof parsed !== "object" || parsed.v !== 1) {
    throw new Error("Invalid share payload");
  }
  return parsed;
}
