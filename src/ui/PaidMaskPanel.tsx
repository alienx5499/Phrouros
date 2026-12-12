"use client";

import type {
  BuildPacketResult,
  SensitiveFields,
} from "@/application/buildPacket";
import { buildMaskAttribution } from "@/domain/masking";
import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

const FIELD_ROWS: Array<{
  key: keyof SensitiveFields;
  labelKey: string;
}> = [
  { key: "utr", labelKey: "paid.reference" },
  { key: "bankName", labelKey: "paid.bankLabel" },
  { key: "scammerContact", labelKey: "paid.counterparty" },
  { key: "messageText", labelKey: "paid.messageLabel" },
];

export function PaidMaskPanel({
  raw,
  deviceMasked,
  serverMasked,
  pruneRedactedKinds,
  shield,
  lang,
}: {
  raw: SensitiveFields;
  deviceMasked: SensitiveFields;
  serverMasked: SensitiveFields;
  pruneRedactedKinds: readonly string[];
  shield: BuildPacketResult["shield"];
  lang: Language;
}) {
  return (
    <section
      className="mask-panel"
      data-testid="raw-vs-masked-panel"
      aria-labelledby="mask-title"
    >
      <div className="frame">
        <h2 id="mask-title" className="head mask-panel__title">
          {getUiText("paid.maskPanelTitle", lang)}
        </h2>
        {shield === "unavailable" && (
          <p className="mask-panel__note" role="status">
            {getUiText("paid.shieldUnavailable", lang)}
          </p>
        )}
        <div className="mask-panel__head" aria-hidden="true">
          <span>{getUiText("paid.rawCol", lang)}</span>
          <span>{getUiText("paid.maskedCol", lang)}</span>
        </div>
        <div className="mask-panel__rows">
          {FIELD_ROWS.map(({ key, labelKey }) => {
            const rawVal = raw[key];
            const devVal = deviceMasked[key];
            const srvVal = serverMasked[key];
            if (!rawVal && !srvVal) return null;

            const segments = buildMaskAttribution(
              rawVal ?? "",
              devVal ?? "",
              srvVal ?? "",
              pruneRedactedKinds,
            );

            return (
              <div key={key} className="mask-row">
                <div className="mask-row__cell mask-row__cell--raw">
                  <span className="mask-row__label">
                    {getUiText(labelKey, lang)} (
                    {getUiText("paid.rawCol", lang)})
                  </span>
                  <span className="mono-ish">{rawVal || "--"}</span>
                </div>

                <div className="mask-row__cell mask-row__cell--masked">
                  <span className="mask-row__label">
                    {getUiText(labelKey, lang)} (
                    {getUiText("paid.maskedCol", lang)})
                  </span>
                  <div className="mono-ish">
                    {segments.map((seg) => {
                      const segKey = `${key}-${seg.source}-${seg.text}`;
                      if (seg.source === "device") {
                        return (
                          <span
                            key={segKey}
                            className="mask-chip mask-chip--device"
                          >
                            {seg.text} ·{" "}
                            {getUiText("paid.maskedByDevice", lang)}
                          </span>
                        );
                      }
                      if (seg.source === "prune") {
                        return (
                          <span
                            key={segKey}
                            className="mask-chip mask-chip--prune"
                          >
                            {seg.text} · {getUiText("paid.maskedByPrune", lang)}
                          </span>
                        );
                      }
                      return <span key={segKey}>{seg.text}</span>;
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
