import { describe, expect, it } from "vitest";
import {
  decodeSharePayload,
  decryptShare,
  encodeSharePayload,
  encryptShare,
  generatePassphrase,
} from "./familyShare";

describe("familyShare AES-256-GCM + PBKDF2-SHA256", () => {
  it("generates a 6-word passphrase from the bundled wordlist", () => {
    const words = generatePassphrase();
    const parts = words.split(" ");
    expect(parts).toHaveLength(6);
    for (const part of parts) {
      expect(part.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("round-trips encrypted JSON and fragment encoding with the 6-word passphrase", async () => {
    const passphrase = generatePassphrase();
    const secret = JSON.stringify({
      summary: "Complaint packet for family",
      amount: "5000",
    });

    const envelope = await encryptShare(secret, passphrase);
    expect(envelope.v).toBe(1);
    expect(envelope.kdf).toBe("PBKDF2-SHA256");
    expect(envelope.iterations).toBe(600_000);

    const encoded = encodeSharePayload(envelope);
    const decoded = decodeSharePayload(encoded);
    const decrypted = await decryptShare(decoded, passphrase);
    expect(decrypted).toBe(secret);
  });

  it("fails when the wrong passphrase is used", async () => {
    const passphrase = generatePassphrase();
    const wrong = "apple river stone cloud mango tiger";
    const envelope = await encryptShare("secret packet", passphrase);
    await expect(decryptShare(envelope, wrong)).rejects.toThrow();
  });

  it("fails when the ciphertext is tampered", async () => {
    const passphrase = generatePassphrase();
    const envelope = await encryptShare("secret packet", passphrase);
    const tampered = {
      ...envelope,
      ct: `${envelope.ct.slice(0, -2)}${envelope.ct.endsWith("AA") ? "BB" : "AA"}`,
    };
    await expect(decryptShare(tampered, passphrase)).rejects.toThrow();
  });
});
