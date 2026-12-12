import { NextResponse } from "next/server";
import { checkRateLimit } from "./rateLimit";

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

export function enforceRateLimit(
  request: Request,
  routeKey: string,
  limit = 30,
): NextResponse | null {
  const ip = getClientIp(request);
  const result = checkRateLimit(`${routeKey}:${ip}`, limit);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(result.retryAfterSeconds) },
      },
    );
  }
  return null;
}

const MAX_BODY_BYTES = 64 * 1024;

export async function readJsonBody<T>(
  request: Request,
): Promise<{ data: T | null; tooLarge: boolean }> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const parsedLength = Number(contentLength);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return { data: null, tooLarge: true };
    }
  }
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return { data: null, tooLarge: true };
    }
    return { data: JSON.parse(raw) as T, tooLarge: false };
  } catch {
    return { data: null, tooLarge: false };
  }
}

export function payloadTooLargeResponse(): NextResponse {
  return NextResponse.json(
    { error: "Request payload too large." },
    { status: 413 },
  );
}
