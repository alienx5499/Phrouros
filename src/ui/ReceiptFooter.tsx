import Image from "next/image";
import type { Language, ReceiptInfo } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { UnverifiedIcon, VerifiedIcon } from "./Icons";
import { ScribbleLink } from "./ScribbleLink";

// The turmeric wax seal on the packet knot: the signed Prune receipt.
export function ReceiptFooter({
  receipt,
  lang,
}: {
  receipt: ReceiptInfo;
  lang: Language;
}) {
  return (
    <div className="receipt" data-testid="receipt-footer">
      <Image
        src="/art/seal.webp"
        alt=""
        width={520}
        height={517}
        sizes="64px"
        className="receipt__seal"
      />
      <div className="receipt__body">
        <p>
          <strong>{getUiText("receipt.label", lang)}</strong>{" "}
          <span className="mono-ish">{receipt.receiptId}</span>
        </p>
        {receipt.verified === true && (
          <p className="receipt__status receipt__status--ok">
            <VerifiedIcon />
            <span>{getUiText("receipt.verified", lang)}</span>
          </p>
        )}
        {receipt.verified === false && (
          <p className="receipt__status receipt__status--bad">
            <UnverifiedIcon />
            <span>{getUiText("receipt.notVerified", lang)}</span>
          </p>
        )}
        <ScribbleLink href={receipt.verifyUrl}>
          <span className="latn">{getUiText("receipt.verifyLink", lang)}</span>
        </ScribbleLink>
      </div>
    </div>
  );
}
