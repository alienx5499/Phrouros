"use client";

import ncrpData from "@data/ncrp.json";
import dynamic from "next/dynamic";
import Image from "next/image";
import { type FormEvent, useEffect, useState } from "react";
import type {
  BuildPacketResult,
  SensitiveFields,
} from "@/application/buildPacket";
import { maskDeviceSensitiveFields } from "@/domain/masking";
import { checkComplaint, type InputError } from "@/domain/paymentInput";
import { goldenHour } from "@/domain/rescue";
import type { ReceiptInfo, Verdict } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { GoldenHourTimer } from "./GoldenHourTimer";
import { useLanguage } from "./LanguageContext";
import { PacketCard } from "./PacketCard";
import { PaidForm, type PaidFormValues } from "./PaidForm";
import { PaidMaskPanel } from "./PaidMaskPanel";
import { PaidWhen } from "./PaidWhen";
import { localInputValue } from "./paidTime";
import { ReceiptFooter } from "./ReceiptFooter";
import { RescueScene } from "./RescueScene";
import { SiteShell } from "./SiteShell";

const LazyFamilySharePanel = dynamic(
  () => import("./FamilySharePanel").then((m) => m.FamilySharePanel),
  { ssr: false },
);

const RESCUE_STEPS = [
  { key: "rescue.call_1930", img: "/art/phone.webp", w: 520, h: 514 },
  { key: "rescue.block_with_bank", img: "/art/papers.webp", w: 520, h: 423 },
  { key: "rescue.file_ncrp", img: "/art/packet.webp", w: 520, h: 262 },
  { key: "rescue.keep_evidence", img: "/art/letter-open.webp", w: 520, h: 425 },
] as const;

function readLastCheck(): {
  text: string;
  verdict: Verdict | null;
  receipt: ReceiptInfo | null;
} {
  if (typeof window === "undefined") {
    return { text: "", verdict: null, receipt: null };
  }
  try {
    const saved = window.sessionStorage.getItem("phrouros:lastCheck");
    if (!saved) return { text: "", verdict: null, receipt: null };
    const parsed = JSON.parse(saved) as {
      text?: string;
      verdict?: Verdict | null;
      receipt?: ReceiptInfo | null;
    };
    return {
      text: parsed.text ?? "",
      verdict: parsed.verdict ?? null,
      receipt: parsed.receipt ?? null,
    };
  } catch {
    return { text: "", verdict: null, receipt: null };
  }
}

export function PaidWorkspace() {
  const { lang } = useLanguage();
  const [initialCheck] = useState(readLastCheck);
  const [now, setNow] = useState(() => new Date());
  const [form, setForm] = useState<PaidFormValues>({
    amount: "",
    paidAtStr: "",
    unknownTime: false,
    method: "UPI",
    utr: "",
    bankName: "",
    scammerContact: "",
    messageText: initialCheck.text,
  });
  const [verdict] = useState<Verdict | null>(initialCheck.verdict);
  const [checkReceipt] = useState<ReceiptInfo | null>(initialCheck.receipt);

  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"amount" | "utr" | "scammerContact", InputError>>
  >({});
  const [localRaw, setLocalRaw] = useState<SensitiveFields | null>(null);
  const [localDeviceMasked, setLocalDeviceMasked] =
    useState<SensitiveFields | null>(null);
  const [packetResult, setPacketResult] = useState<BuildPacketResult | null>(
    null,
  );

  // The time field starts at now, set after mount so the server page and the
  // browser agree on first paint.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a one-time default read from the clock after mount
    setForm((prev) =>
      prev.paidAtStr
        ? prev
        : { ...prev, paidAtStr: localInputValue(new Date()) },
    );
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const parsedPaidAt =
    form.unknownTime || !form.paidAtStr ? null : new Date(form.paidAtStr);
  const validPaidAt =
    parsedPaidAt && !Number.isNaN(parsedPaidAt.getTime()) ? parsedPaidAt : null;
  const { elapsedMinutes, stage } = goldenHour(validPaidAt, now);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorKey(null);

    const checked = checkComplaint(form);
    setFieldErrors(checked.errors);
    if (!checked.value) {
      setErrorKey("input.fix");
      return;
    }
    const { amountRupees } = checked.value;
    setBusy(true);

    const raw: SensitiveFields = {
      utr: checked.value.utr,
      bankName: form.bankName.trim() || null,
      scammerContact: checked.value.scammerContact,
      messageText: form.messageText.trim() || null,
    };

    const { masked: deviceMasked } = maskDeviceSensitiveFields(raw);

    try {
      const res = await fetch("/api/packet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incident: {
            amountRupees,
            paidAt: validPaidAt?.toISOString() ?? null,
            utr: deviceMasked.utr,
            bankName: deviceMasked.bankName,
            method: form.method,
            scammerContact: deviceMasked.scammerContact,
          },
          messageText: deviceMasked.messageText,
          verdict,
          receipt: checkReceipt,
        }),
      });
      if (res.status === 429) {
        setErrorKey("paid.error.busy");
        return;
      }
      if (!res.ok) {
        setErrorKey("paid.error.other");
        return;
      }
      const data = (await res.json()) as BuildPacketResult;
      setLocalRaw(raw);
      setLocalDeviceMasked(deviceMasked);
      setPacketResult(data);
    } catch {
      setErrorKey("paid.error.other");
    } finally {
      setBusy(false);
    }
  };

  const sink =
    validPaidAt && elapsedMinutes !== null
      ? Math.min(elapsedMinutes / 60, 1)
      : null;

  return (
    <SiteShell variant="paid">
      <RescueScene
        sink={sink}
        packetReady={packetResult !== null}
        sealed={packetResult?.receipt?.verified === true}
      />

      <section className="timer-band" aria-labelledby="paid-title">
        <div className="frame timer-band__grid">
          <div className="timer-band__copy">
            <h1 id="paid-title" className="display">
              {getUiText("paid.title", lang)}
            </h1>
            <p className="lead">{getUiText("rescue.intro", lang)}</p>
            <PaidWhen
              value={form.paidAtStr}
              unknown={form.unknownTime}
              now={now}
              onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            />
          </div>
          <div className="btn-row timer-band__actions">
            <a
              id="paid-call"
              href="tel:1930"
              className="btn btn--paper btn--big"
            >
              {getUiText("paid.call1930", lang)}
            </a>
            <a
              href={ncrpData.portal}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--on-dark btn--big latn"
            >
              cybercrime.gov.in
            </a>
          </div>
        </div>
      </section>

      <div className="rescue-flow">
        <section className="steps" aria-labelledby="steps-title">
          <div className="frame rescue-cols">
            <div className="rescue-cols__main">
              <h2 id="steps-title" className="head rise">
                {getUiText("paid.stepsTitle", lang)}
              </h2>
              <p className="lead rise">{getUiText("paid.intro", lang)}</p>
              <ol className="steps__list">
                {RESCUE_STEPS.map((step, i) => (
                  <li key={step.key} className="step rise">
                    <span className="step__num num" aria-hidden="true">
                      {i + 1}
                    </span>
                    <Image
                      src={step.img}
                      alt=""
                      width={step.w}
                      height={step.h}
                      sizes="140px"
                      className="step__art"
                    />
                    <p>{getUiText(step.key, lang)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <PaidForm
          values={form}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onSubmit={handleSubmit}
          busy={busy}
          errorKey={errorKey}
          fieldErrors={fieldErrors}
        />

        <aside
          className="rescue-rail"
          aria-label={getUiText("rescue.elapsed", lang)}
        >
          <div className="frame rescue-rail__frame">
            <GoldenHourTimer
              elapsedMinutes={validPaidAt ? elapsedMinutes : null}
              stage={stage}
              sink={sink}
              paidAt={validPaidAt}
              lang={lang}
              heroCallId="paid-call"
            />
          </div>
        </aside>
      </div>

      {packetResult && localRaw && localDeviceMasked && (
        <div className="results">
          <PaidMaskPanel
            raw={localRaw}
            deviceMasked={localDeviceMasked}
            serverMasked={packetResult.masked}
            pruneRedactedKinds={packetResult.redactedKinds}
            shield={packetResult.shield}
            lang={lang}
          />
          <PacketCard packet={packetResult.packet} lang={lang}>
            {packetResult.receipt && (
              <ReceiptFooter receipt={packetResult.receipt} lang={lang} />
            )}
          </PacketCard>
          <LazyFamilySharePanel packet={packetResult.packet} lang={lang} />
        </div>
      )}
    </SiteShell>
  );
}
