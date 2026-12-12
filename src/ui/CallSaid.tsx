import type { CheckCallResult } from "@/application/checkCallRecording";
import type { Language } from "@/domain/types";
import { languageName } from "./callCheck";
import { getUiText } from "./extraCopy";

/** What a checked call said, under its verdict. */
export function CallSaid({
  call,
  lang,
}: {
  call: CheckCallResult;
  lang: Language;
}) {
  return (
    <section className="call-said" aria-labelledby="call-said-title">
      <div className="frame">
        <div className="call-said__box">
          <h2 id="call-said-title" className="sub">
            {getUiText("call.said", lang)}
          </h2>
          <p className="small">
            {getUiText("call.language", lang)}:{" "}
            <strong>{languageName(call.language, lang)}</strong>
          </p>
          <p className="letter__text">{call.transcript}</p>
        </div>
      </div>
    </section>
  );
}
