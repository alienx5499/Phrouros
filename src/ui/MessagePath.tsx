import Image from "next/image";
import type { Language } from "@/domain/types";
import { getUiText } from "./extraCopy";

// The privacy promise drawn as the road a message travels: five posts, each
// with the guard that acts there and the real token it leaves behind. A
// letter walks the road; under it, the things that never happen.
const STOPS = [
  {
    key: "phone",
    img: "/art/phone.webp",
    w: 520,
    h: 514,
    token: "412345678901 → [REDACTED_NUMBER]",
  },
  {
    key: "server",
    img: "/art/lantern-on.webp",
    w: 252,
    h: 520,
    token: null,
  },
  {
    key: "prune",
    img: "/art/seal.webp",
    w: 520,
    h: 517,
    token: "9876543210 → [REDACTED_PHONE]",
  },
  { key: "model", img: "/art/lens.webp", w: 279, h: 520, token: null },
  {
    key: "home",
    img: "/art/packet.webp",
    w: 520,
    h: 262,
    token: "AES-256-GCM",
  },
] as const;

const NEVER = ["stored", "analytics", "cookies", "keys"] as const;

export function MessagePath({ lang }: { lang: Language }) {
  return (
    <div className="path">
      <span className="path__walker" aria-hidden="true">
        <Image
          src="/art/letter.webp"
          alt=""
          width={520}
          height={320}
          sizes="56px"
        />
      </span>
      <ol className="path__road">
        {STOPS.map((s, i) => (
          <li key={s.key} className="path__stop rise">
            <span className="path__post" aria-hidden="true">
              <Image
                src={s.img}
                alt=""
                width={s.w}
                height={s.h}
                sizes="72px"
                className="path__art"
              />
              <span className="path__num num">{i + 1}</span>
            </span>
            <h3 className="path__title">
              {getUiText(`path.${s.key}.t`, lang)}
            </h3>
            <p>{getUiText(`path.${s.key}.b`, lang)}</p>
            {s.token && (
              <p className="path__token latn" lang="en">
                {s.token}
              </p>
            )}
          </li>
        ))}
      </ol>
      <ul className="path__never">
        {NEVER.map((k) => (
          <li key={k}>{getUiText(`path.never.${k}`, lang)}</li>
        ))}
      </ul>
    </div>
  );
}
