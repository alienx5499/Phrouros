import { NextResponse } from "next/server";
import { createPruneClients } from "@/adapters/prune";
import { buildPacket } from "@/application/buildPacket";
import type {
  Incident,
  PaymentMethod,
  ReceiptInfo,
  Verdict,
} from "@/domain/types";
import {
  enforceRateLimit,
  payloadTooLargeResponse,
  readJsonBody,
} from "../_lib/request";

const PAYMENT_METHODS: ReadonlySet<string> = new Set<PaymentMethod>([
  "UPI",
  "NEFT",
  "IMPS",
  "RTGS",
  "Card",
  "Other",
]);

interface PacketBody {
  incident?: {
    amountRupees?: unknown;
    paidAt?: unknown;
    utr?: unknown;
    bankName?: unknown;
    method?: unknown;
    scammerContact?: unknown;
  };
  messageText?: unknown;
  verdict?: unknown;
  receipt?: unknown;
}

function asOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseIncident(raw: PacketBody["incident"]): Incident {
  const amount =
    typeof raw?.amountRupees === "number" &&
    Number.isFinite(raw.amountRupees) &&
    raw.amountRupees >= 0
      ? raw.amountRupees
      : null;

  let paidAt: Date | null = null;
  if (typeof raw?.paidAt === "string" && raw.paidAt.trim().length > 0) {
    const d = new Date(raw.paidAt);
    if (!Number.isNaN(d.getTime())) paidAt = d;
  }

  const method: PaymentMethod =
    typeof raw?.method === "string" && PAYMENT_METHODS.has(raw.method)
      ? (raw.method as PaymentMethod)
      : "Other";

  return {
    amountRupees: amount,
    paidAt,
    utr: asOptionalString(raw?.utr),
    bankName: asOptionalString(raw?.bankName),
    method,
    scammerContact: asOptionalString(raw?.scammerContact),
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  const limited = enforceRateLimit(request, "packet", 30);
  if (limited) return limited;

  const { data: body, tooLarge } = await readJsonBody<PacketBody>(request);
  if (tooLarge) return payloadTooLargeResponse();
  if (!body?.incident) {
    return NextResponse.json(
      { error: "Missing incident payload." },
      { status: 400 },
    );
  }

  const incident = parseIncident(body.incident);
  const messageText = asOptionalString(body.messageText);
  const verdict = (body.verdict as Verdict | null) ?? null;
  const receipt = (body.receipt as ReceiptInfo | null) ?? null;

  const { piiShield } = createPruneClients();
  const result = await buildPacket(
    { incident, messageText, verdict, receipt },
    piiShield,
  );
  return NextResponse.json(result);
}
