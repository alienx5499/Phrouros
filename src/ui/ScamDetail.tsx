import Image from "next/image";
import { getPatternExplanation, getPatternName } from "@/domain/copy";
import { scamProfile } from "@/domain/scamProfile";
import type { Language, PatternId } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { renderHighlightedMessage } from "./highlight";
import { ScribbleLink } from "./ScribbleLink";

// The explanation opens with "This looks like..."; the rest is what to do.
function adviceOf(id: PatternId, lang: Language): string {
  const text = getPatternExplanation(id, lang).text;
  const parts = text.split(lang === "or" ? /(?<=।)\s*/ : /(?<=\.)\s+/);
  return parts.slice(1).join(" ").trim() || text;
}

export function ScamDetail({ id, lang }: { id: PatternId; lang: Language }) {
  const p = scamProfile(id, lang);
  const words = [...new Set(p.marks.map((m) => m.text))];

  return (
    <div className="scam-detail">
      <figure className="scam-detail__letter">
        <figcaption className="small">
          {getUiText("scams.example", lang)}
        </figcaption>
        <div className="letter__sheet">
          <p className="letter__text" lang={p.exampleLang}>
            {renderHighlightedMessage(
              p.example,
              p.marks,
              getUiText("scams.hidden", lang),
            )}
          </p>
          <Image
            src="/art/flag.webp"
            alt=""
            width={476}
            height={520}
            sizes="56px"
            className="letter__flag"
          />
        </div>
      </figure>

      <div className="scam-detail__facts">
        <h3 className="scam-detail__name">{getPatternName(id, lang)}</h3>

        {words.length > 0 && (
          <div className="scam-detail__block">
            <h4 className="scam-detail__label">
              {getUiText("scams.words", lang)}
            </h4>
            <ul className="word-chips" lang={p.exampleLang}>
              {words.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {p.asks.length > 0 && (
          <div className="scam-detail__block">
            <h4 className="scam-detail__label">
              {getUiText("scams.asks", lang)}
            </h4>
            <ul className="flag-list">
              {p.asks.map((f) => (
                <li key={f}>{getUiText(`flag.${f}`, lang)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="scam-detail__block">
          <h4 className="scam-detail__label">
            {getUiText("scams.warns", lang)}
          </h4>
          <ul className="scam-detail__warns">
            {p.warns.map((f) => (
              <li key={f}>{getUiText(`flag.${f}`, lang)}</li>
            ))}
          </ul>
        </div>

        <div className="scam-detail__do">
          <h4 className="scam-detail__label">{getUiText("scams.do", lang)}</h4>
          <p>{adviceOf(id, lang)}</p>
        </div>

        <p className="small">
          {getUiText("scams.source", lang)}{" "}
          <ScribbleLink href={p.sourceUrl}>
            <span className="latn">{p.sourceHost}</span>
          </ScribbleLink>
        </p>
      </div>
    </div>
  );
}
