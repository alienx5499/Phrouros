import type {
  Clock,
  ModelClassification,
  ModelClient,
  PiiMaskResult,
  PiiShield,
} from "./ports";
import { PRUNE_VERIFY_URL } from "./ports";

export class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return this.current;
  }
}

export class FakeModelClient implements ModelClient {
  public calls = 0;
  constructor(private response: ModelClassification | null = null) {}

  async classify(): Promise<ModelClassification | null> {
    this.calls++;
    return this.response;
  }
}

export class FakePiiShield implements PiiShield {
  public calls = 0;

  async mask(text: string): Promise<PiiMaskResult> {
    this.calls++;
    const redactedKinds: string[] = [];
    let masked = text;
    if (/\b\d{10,18}\b/.test(masked)) {
      masked = masked.replace(/\b\d{10,18}\b/g, "[REDACTED_NUMBER]");
      redactedKinds.push("number");
    }
    if (/\S+@\S+\.\S+/.test(masked)) {
      masked = masked.replace(/\S+@\S+\.\S+/g, "[REDACTED_EMAIL]");
      redactedKinds.push("email");
    }
    return {
      masked,
      redactedKinds,
      receipt: {
        receiptId: "fake-pii-receipt-001",
        verifyUrl: PRUNE_VERIFY_URL,
      },
    };
  }
}

