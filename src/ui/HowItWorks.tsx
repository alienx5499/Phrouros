import Image from "next/image";
import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

// Four steps joined by a numbered line. Each panel stays still; one part of
// it moves: the elder's letter flies off, the flag on the caught letter
// waves, ripples spread round the sinking bowl, the seal presses the packet.
const STEPS = [
  { n: 1, part: { src: "/art/letter.webp", w: 520, h: 320 } },
  { n: 2, part: { src: "/art/flag.webp", w: 476, h: 520 } },
  { n: 3, part: null },
  { n: 4, part: { src: "/art/seal.webp", w: 520, h: 517 } },
] as const;

export function HowItWorks({ lang }: { lang: Language }) {
  return (
    <section className="how" id="how" aria-labelledby="how-title">
      <div className="frame">
        <h2 id="how-title" className="head rise">
          {getUiText("about.how", lang)}
        </h2>
        <ol className="how__row">
          {STEPS.map(({ n, part }) => (
            <li key={n} className="how__step rise">
              <span className="how__num num" aria-hidden="true">
                {n}
              </span>
              <div className="how__panel" aria-hidden="true">
                <Image
                  src={`/art/how-${n}.webp`}
                  alt=""
                  width={1200}
                  height={1222}
                  quality={65}
                  loading="lazy"
                  sizes="(max-width: 900px) 82vw, 24vw"
                  className="how__img"
                />
                {part ? (
                  <span className={`how__part how__part--${n}`}>
                    <Image
                      src={part.src}
                      alt=""
                      width={part.w}
                      height={part.h}
                      sizes="64px"
                    />
                  </span>
                ) : (
                  <span className="how__ripples">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </div>
              <h3 className="how__title">{getUiText(`how.${n}.t`, lang)}</h3>
              <p>{getUiText(`how.${n}.b`, lang)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
