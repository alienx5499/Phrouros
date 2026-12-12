import {
  maskDeviceSensitiveFields,
  type SensitiveFields,
} from "@/domain/masking";
import { computePacketFingerprint } from "@/domain/packetHash";
import { buildComplaintPacket } from "@/domain/rescue";
import type {
  ComplaintPacket,
  Incident,
  ReceiptInfo,
  Verdict,
} from "@/domain/types";
import type { PiiShield } from "./ports";

export type { SensitiveFields };

export interface BuildPacketInput {
  incident: Incident;
  messageText: string | null;
  verdict: Verdict | null;
  receipt: ReceiptInfo | null;
  deviceMasked?: SensitiveFields | null;
}

export interface BuildPacketResult {
  raw: SensitiveFields;
  deviceMasked: SensitiveFields;
  masked: SensitiveFields;
  deviceRedactedKinds: string[];
  redactedKinds: string[];
  packet: ComplaintPacket;
  receipt: ReceiptInfo | null;
  // "off": no key set; "unavailable": Prune failed or timed out, device masking only.
  shield: "ok" | "off" | "unavailable";
}

function cleanLine(value: string | null): string {
  if (!value) return "";
  return value.replace(/[\r\n]+/g, " ").trim();
}

async function withFingerprint(
  packet: ComplaintPacket,
): Promise<ComplaintPacket> {
  const { fingerprint: _ignored, ...rest } = packet;
  const fingerprint = await computePacketFingerprint(rest);
  return { ...packet, fingerprint };
}

export async function buildPacket(
  input: BuildPacketInput,
  piiShield: PiiShield | null,
): Promise<BuildPacketResult> {
  const raw: SensitiveFields = {
    utr: input.incident.utr,
    bankName: input.incident.bankName,
    scammerContact: input.incident.scammerContact,
    messageText: input.messageText,
  };

  const devicePass = input.deviceMasked
    ? {
        masked: input.deviceMasked,
        kinds:
          JSON.stringify(input.deviceMasked) !== JSON.stringify(raw)
            ? ["account_or_utr"]
            : [],
      }
    : maskDeviceSensitiveFields(raw);

  const lines = [
    `UTR: ${cleanLine(devicePass.masked.utr)}`,
    `BANK: ${cleanLine(devicePass.masked.bankName)}`,
    `CONTACT: ${cleanLine(devicePass.masked.scammerContact)}`,
    `MESSAGE: ${cleanLine(devicePass.masked.messageText)}`,
  ];
  let shieldOut: Awaited<ReturnType<PiiShield["mask"]>> | null = null;
  if (piiShield !== null) {
    try {
      shieldOut = await piiShield.mask(lines.join("\n"));
    } catch {
      // The packet never leaves the device unmasked: fall back to the device pass.
      shieldOut = null;
    }
  }

  if (shieldOut === null) {
    const incidentForPacket: Incident = {
      ...input.incident,
      utr: devicePass.masked.utr,
      bankName: devicePass.masked.bankName,
      scammerContact: devicePass.masked.scammerContact,
    };
    const packet = await withFingerprint(
      buildComplaintPacket(
        incidentForPacket,
        devicePass.masked.messageText,
        input.verdict,
        input.receipt,
      ),
    );
    return {
      raw,
      deviceMasked: devicePass.masked,
      masked: devicePass.masked,
      deviceRedactedKinds: devicePass.kinds,
      redactedKinds: [],
      packet,
      receipt: input.receipt,
      shield: piiShield === null ? "off" : "unavailable",
    };
  }

  const maskedLines = shieldOut.masked.split("\n");

  const extract = (prefix: string, idx: number, fallback: string | null) => {
    const line = maskedLines[idx];
    if (!line?.startsWith(prefix)) return fallback;
    const val = line.slice(prefix.length).trim();
    return val.length > 0 ? val : null;
  };

  const masked: SensitiveFields = {
    utr: extract("UTR:", 0, devicePass.masked.utr),
    bankName: extract("BANK:", 1, devicePass.masked.bankName),
    scammerContact: extract("CONTACT:", 2, devicePass.masked.scammerContact),
    messageText: extract("MESSAGE:", 3, devicePass.masked.messageText),
  };

  const maskedIncident: Incident = {
    ...input.incident,
    utr: masked.utr,
    bankName: masked.bankName,
    scammerContact: masked.scammerContact,
  };

  const effectiveReceipt = input.receipt ?? shieldOut.receipt;
  const packet = await withFingerprint(
    buildComplaintPacket(
      maskedIncident,
      masked.messageText,
      input.verdict,
      effectiveReceipt,
    ),
  );

  return {
    raw,
    deviceMasked: devicePass.masked,
    masked,
    deviceRedactedKinds: devicePass.kinds,
    redactedKinds: shieldOut.redactedKinds,
    packet,
    receipt: effectiveReceipt,
    shield: "ok",
  };
}
