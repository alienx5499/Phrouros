"use client";

import type { FormEvent } from "react";
import type { InputError } from "@/domain/paymentInput";
import type { PaymentMethod } from "@/domain/types";
import { BankPicker } from "./BankPicker";
import { getUiText } from "./extraCopy";
import { useLanguage } from "./LanguageContext";

// The format each method's reference must follow, shown before any error.
const REF_RULE: Record<PaymentMethod, InputError> = {
  UPI: "utr.upi",
  IMPS: "utr.upi",
  NEFT: "utr.neft",
  RTGS: "utr.rtgs",
  Card: "utr.other",
  Other: "utr.other",
};

type FieldErrors = Partial<
  Record<"amount" | "utr" | "scammerContact", InputError>
>;

function FieldError({ id, error }: { id: string; error?: InputError }) {
  const { lang } = useLanguage();
  if (!error) return null;
  return (
    <p id={id} className="field-error">
      {getUiText(`input.${error}`, lang)}
    </p>
  );
}

// NEFT, IMPS and RTGS read the same in Odia; the rest have copy keys.
const METHOD_LABEL: Partial<Record<PaymentMethod, string>> = {
  UPI: "method.upi",
  Card: "method.card",
  Other: "method.other",
};

const METHODS: PaymentMethod[] = [
  "UPI",
  "Card",
  "NEFT",
  "IMPS",
  "RTGS",
  "Other",
];

export interface PaidFormValues {
  amount: string;
  paidAtStr: string;
  unknownTime: boolean;
  method: PaymentMethod;
  utr: string;
  bankName: string;
  scammerContact: string;
  messageText: string;
}

export function PaidForm({
  values,
  onChange,
  onSubmit,
  busy,
  errorKey,
  fieldErrors,
}: {
  values: PaidFormValues;
  onChange: (patch: Partial<PaidFormValues>) => void;
  onSubmit: (e: FormEvent) => void;
  busy: boolean;
  errorKey: string | null;
  fieldErrors: FieldErrors;
}) {
  const { lang } = useLanguage();
  const invalid = (k: keyof FieldErrors) => (fieldErrors[k] ? true : undefined);

  return (
    <section className="paid-form" aria-labelledby="paid-form-title">
      <div className="frame rescue-cols">
        <div className="rescue-cols__main">
          <h2 id="paid-form-title" className="head rise">
            {getUiText("rescue.packet", lang)}
          </h2>
          <p className="lead rise">{getUiText("home.stored", lang)}</p>
          <form onSubmit={onSubmit} className="paid-form__form" noValidate>
            <div className="field">
              <label htmlFor="paid-amount" className="label">
                {getUiText("paid.amount", lang)}
              </label>
              <input
                id="paid-amount"
                type="text"
                inputMode="numeric"
                className="input tabular-nums"
                value={values.amount}
                aria-invalid={invalid("amount")}
                aria-describedby={
                  fieldErrors.amount ? "paid-amount-err" : undefined
                }
                onChange={(ev) => onChange({ amount: ev.target.value })}
              />
              <FieldError id="paid-amount-err" error={fieldErrors.amount} />
            </div>

            <div className="field">
              <label htmlFor="paid-method" className="label">
                {getUiText("paid.method", lang)}
              </label>
              <select
                id="paid-method"
                className="select"
                value={values.method}
                onChange={(ev) =>
                  onChange({ method: ev.target.value as PaymentMethod })
                }
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {METHOD_LABEL[m] ? getUiText(METHOD_LABEL[m], lang) : m}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="paid-utr" className="label">
                {getUiText("paid.reference", lang)}
              </label>
              <input
                id="paid-utr"
                type="text"
                className="input tabular-nums"
                value={values.utr}
                aria-invalid={invalid("utr")}
                aria-describedby="paid-utr-rule"
                onChange={(ev) => onChange({ utr: ev.target.value })}
              />
              <p
                id="paid-utr-rule"
                className={fieldErrors.utr ? "field-error" : "small"}
              >
                {getUiText(`input.${REF_RULE[values.method]}`, lang)}
              </p>
            </div>

            <div className="field">
              <label htmlFor="paid-bank" className="label">
                {getUiText("paid.bankLabel", lang)}
              </label>
              <BankPicker
                id="paid-bank"
                value={values.bankName}
                onChange={(bankName) => onChange({ bankName })}
                lang={lang}
                describedBy="paid-bank-hint"
              />
              <p id="paid-bank-hint" className="small">
                {getUiText("picker.hint", lang)}
              </p>
            </div>

            <div className="field">
              <label htmlFor="paid-scammer" className="label">
                {getUiText("paid.counterparty", lang)}
              </label>
              <input
                id="paid-scammer"
                type="text"
                className="input"
                value={values.scammerContact}
                aria-invalid={invalid("scammerContact")}
                aria-describedby={
                  fieldErrors.scammerContact ? "paid-scammer-err" : undefined
                }
                onChange={(ev) => onChange({ scammerContact: ev.target.value })}
              />
              <FieldError
                id="paid-scammer-err"
                error={fieldErrors.scammerContact}
              />
            </div>

            <div className="field field--wide">
              <label htmlFor="paid-msg" className="label">
                {getUiText("paid.messageLabel", lang)}
              </label>
              <textarea
                id="paid-msg"
                className="textarea"
                value={values.messageText}
                onChange={(ev) => onChange({ messageText: ev.target.value })}
              />
            </div>

            {errorKey && (
              <div className="error-box field--wide" role="alert">
                {getUiText(errorKey, lang)}
              </div>
            )}

            <div className="field--wide">
              <button
                type="submit"
                className="btn btn--primary btn--big"
                disabled={busy}
              >
                {getUiText(busy ? "packet.loading" : "paid.submit", lang)}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
