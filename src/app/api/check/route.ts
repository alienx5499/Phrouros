import { NextResponse } from "next/server";
import { createPruneClients } from "@/adapters/prune";
import { checkMessage } from "@/application/checkMessage";
import {
  enforceRateLimit,
  payloadTooLargeResponse,
  readJsonBody,
} from "../_lib/request";

const MAX_TEXT_LENGTH = 4000;

interface CheckBody {
  text?: unknown;
}

export async function POST(request: Request): Promise<NextResponse> {
  const limited = enforceRateLimit(request, "check", 30);
  if (limited) return limited;

  const { data: body, tooLarge } = await readJsonBody<CheckBody>(request);
  if (tooLarge) return payloadTooLargeResponse();
  if (!body || typeof body.text !== "string") {
    return NextResponse.json({ error: "Missing text field." }, { status: 400 });
  }

  const text = body.text.trim();
  if (text.length === 0) {
    return NextResponse.json(
      { error: "Message text cannot be empty." },
      { status: 400 },
    );
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Message text exceeds ${MAX_TEXT_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const { modelClient } = createPruneClients();
  const result = await checkMessage(text, modelClient);
  return NextResponse.json(result);
}
