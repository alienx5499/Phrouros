import { NextResponse } from "next/server";
import { startRescue } from "@/application/startRescue";
import type { Language } from "@/domain/types";
import {
  enforceRateLimit,
  payloadTooLargeResponse,
  readJsonBody,
} from "../_lib/request";

interface RescueBody {
  paidAt?: unknown;
  lang?: unknown;
}

export async function POST(request: Request): Promise<NextResponse> {
  const limited = enforceRateLimit(request, "rescue", 60);
  if (limited) return limited;

  const { data, tooLarge } = await readJsonBody<RescueBody>(request);
  if (tooLarge) return payloadTooLargeResponse();
  const body = data ?? {};
  const lang: Language = body.lang === "en" ? "en" : "or";
  let paidAt: Date | null = null;
  if (typeof body.paidAt === "string" && body.paidAt.trim().length > 0) {
    const parsed = new Date(body.paidAt);
    if (!Number.isNaN(parsed.getTime())) {
      paidAt = parsed;
    }
  }

  const result = startRescue(paidAt, lang, { now: () => new Date() });
  return NextResponse.json(result);
}
