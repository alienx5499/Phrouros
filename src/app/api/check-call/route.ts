import { NextResponse } from "next/server";
import { createGnaniClient, GnaniClientError } from "@/adapters/gnani";
import { createPruneClients } from "@/adapters/prune";
import { checkCallRecording } from "@/application/checkCallRecording";
import {
  CALL_MAX_AUDIO_BYTES,
  mapGnaniError,
  validateCallAudio,
  validateCallLanguage,
} from "@/domain/callAudio";
import { enforceRateLimit, payloadTooLargeResponse } from "../_lib/request";

const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

function errorResponse(
  kind: Parameters<typeof mapGnaniError>[0],
  statusOverride?: number,
): NextResponse {
  const mapped = mapGnaniError(kind);
  return NextResponse.json(
    { error: mapped.en, errorOr: mapped.or },
    { status: statusOverride ?? mapped.status },
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const limited = enforceRateLimit(request, "check-call", 30);
  if (limited) return limited;

  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const parsedLength = Number(contentLength);
    if (
      Number.isFinite(parsedLength) &&
      parsedLength > CALL_MAX_AUDIO_BYTES + MULTIPART_OVERHEAD_BYTES
    ) {
      return payloadTooLargeResponse();
    }
  }

  const gnaniClient = createGnaniClient();
  if (!gnaniClient) {
    return errorResponse("unavailable", 503);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse("invalid_audio", 400);
  }

  const audioField = form.get("audio");
  if (!(audioField instanceof Blob)) {
    return errorResponse("invalid_audio", 400);
  }

  const filename = audioField instanceof File ? audioField.name : undefined;
  const audioCheck = validateCallAudio({
    sizeBytes: audioField.size,
    mimeType: audioField.type,
    filename,
  });
  if (!audioCheck.ok) {
    return audioCheck.reason === "too_large"
      ? errorResponse("too_long", 413)
      : errorResponse("invalid_audio", 400);
  }

  const rawLang = form.get("languageCode") ?? form.get("language_code");
  const langCheck = validateCallLanguage(
    typeof rawLang === "string" ? rawLang : null,
  );
  if (!langCheck.ok) {
    return NextResponse.json(
      { error: "Unsupported language code." },
      { status: 400 },
    );
  }

  const audioBytes = new Uint8Array(await audioField.arrayBuffer());
  const { modelClient } = createPruneClients();

  try {
    const result = await checkCallRecording(
      audioBytes,
      audioCheck.normalizedMime,
      gnaniClient,
      modelClient,
      langCheck.languageCode,
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof GnaniClientError) {
      return errorResponse(err.kind);
    }
    return errorResponse("other", 502);
  }
}
