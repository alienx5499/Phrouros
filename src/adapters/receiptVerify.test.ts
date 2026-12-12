import { describe, expect, it } from "vitest";
import fixture from "./prune.fixture.json";
import { canonicalReceiptBytes, verifyPruneReceipt } from "./receiptVerify";

async function generateTestKeyPair() {
  const pair = (await globalThis.crypto.subtle.generateKey(
    { name: "Ed25519" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const spki = new Uint8Array(
    await globalThis.crypto.subtle.exportKey("spki", pair.publicKey),
  );
  const b64 = Buffer.from(spki).toString("base64");
  const pem = `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----\n`;
  return { pair, pem };
}

async function signReceipt(
  metadata: Record<string, unknown>,
  privateKey: CryptoKey,
): Promise<string> {
  const bytes = canonicalReceiptBytes(metadata);
  const sig = await globalThis.crypto.subtle.sign("Ed25519", privateKey, bytes);
  return Buffer.from(sig).toString("base64");
}

describe("verifyPruneReceipt", () => {
  it("verifies a valid Ed25519 signed v2 receipt", async () => {
    const { pair, pem } = await generateTestKeyPair();
    const metadata: Record<string, unknown> = {
      ...fixture.prune_metadata,
      receipt_signature: undefined,
    };
    metadata.receipt_signature = await signReceipt(metadata, pair.privateKey);

    const verified = await verifyPruneReceipt(metadata, pem);
    expect(verified).toBe(true);
  });

  it("returns false when a signed field is tampered after signing", async () => {
    const { pair, pem } = await generateTestKeyPair();
    const metadata: Record<string, unknown> = {
      ...fixture.prune_metadata,
      receipt_signature: undefined,
    };
    metadata.receipt_signature = await signReceipt(metadata, pair.privateKey);

    const tampered = { ...metadata, cache_hit: true };
    const verified = await verifyPruneReceipt(tampered, pem);
    expect(verified).toBe(false);
  });

  it("returns false for invalid or sanitised signatures", async () => {
    const verified = await verifyPruneReceipt(fixture.prune_metadata);
    expect(verified).toBe(false);
  });

  it("returns null when no signature is present", async () => {
    const verified = await verifyPruneReceipt({
      receipt_request_id: "r-1",
    });
    expect(verified).toBeNull();
  });
});
