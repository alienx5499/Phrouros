import ncrpData from "@data/ncrp.json";
import Image from "next/image";
import Link from "next/link";
import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

export function HelplineBand({ lang }: { lang: Language }) {
  return (
    <section className="helpline" aria-labelledby="helpline-title">
      <div className="frame helpline__grid">
        <div className="helpline__copy">
          <p className="helpline__number num rise" aria-hidden="true">
            {ncrpData.helpline}
          </p>
          <h2 id="helpline-title" className="head rise">
            {getUiText("call.title", lang)}
          </h2>
          <p className="lead rise">{getUiText("rescue.call_1930", lang)}</p>
        </div>
        <div className="reply-card rise">
          <Image
            src="/art/rescue.webp"
            alt=""
            width={2400}
            height={1351}
            quality={65}
            loading="lazy"
            sizes="(max-width: 900px) 86vw, 40vw"
            className="reply-card__img"
          />
          <a
            href={`tel:${ncrpData.helpline}`}
            className="btn btn--ink btn--block"
          >
            {getUiText("paid.call1930", lang)}
          </a>
          <Link href="/paid" className="btn btn--secondary btn--block">
            {getUiText("action.paid", lang)}
          </Link>
        </div>
      </div>
    </section>
  );
}
