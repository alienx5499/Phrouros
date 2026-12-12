import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { MessagePath } from "./MessagePath";
import { ScribbleLink } from "./ScribbleLink";

export function TrustSection({ lang }: { lang: Language }) {
  return (
    <section className="trust" aria-labelledby="trust-title">
      <div className="frame">
        <div className="trust__head rise">
          <h2 id="trust-title" className="head">
            {getUiText("privacy.title", lang)}
          </h2>
          <p className="lead">{getUiText("path.lead", lang)}</p>
        </div>
        <MessagePath lang={lang} />
        <ScribbleLink href="/privacy" className="on-dark">
          {getUiText("path.more", lang)}
        </ScribbleLink>
      </div>
    </section>
  );
}
