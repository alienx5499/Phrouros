import Image from "next/image";
import { Sprite } from "./Sprite";

// The home plate: messages drift in over the paddy and the watch-post lantern
// catches each one: the lantern flares and the flag on the railing post
// ripples. The elder and the grandchild change pose now and then. All motion
// is CSS steps() over sprite strips.
const LETTERS = ["a", "b", "a", "b"] as const;

// Pre-generated static AVIF/WebP hero variants in public/art/ bypass /_next/image
// cold transcoding while keeping 2x retina sharpness and long edge caching.
const PHONE_AVIF_SRCSET =
  "/art/hero-phone-640.avif 640w, /art/hero-phone-750.avif 750w, /art/hero-phone-828.avif 828w, /art/hero-phone-1080.avif 1080w";
const PHONE_WEBP_SRCSET =
  "/art/hero-phone-640.webp 640w, /art/hero-phone-750.webp 750w, /art/hero-phone-828.webp 828w, /art/hero-phone-1080.webp 1080w";
const WIDE_AVIF_SRCSET = "/art/hero-1200.avif 1200w, /art/hero-1920.avif 1920w";
const WIDE_WEBP_SRCSET = "/art/hero-1200.webp 1200w, /art/hero-1920.webp 1920w";

export function HeroScene() {
  return (
    <div className="scene scene--hero" aria-hidden="true">
      <link
        rel="preload"
        as="image"
        href="/art/hero-phone-750.avif"
        imageSrcSet={PHONE_AVIF_SRCSET}
        imageSizes="100vw"
        media="(max-width: 899px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/art/hero-1200.avif"
        imageSrcSet={WIDE_AVIF_SRCSET}
        imageSizes="100vw"
        media="(min-width: 900px)"
        fetchPriority="high"
      />
      <picture>
        <source
          media="(min-width: 900px)"
          type="image/avif"
          srcSet={WIDE_AVIF_SRCSET}
          sizes="100vw"
        />
        <source
          media="(min-width: 900px)"
          type="image/webp"
          srcSet={WIDE_WEBP_SRCSET}
          sizes="100vw"
        />
        <source type="image/avif" srcSet={PHONE_AVIF_SRCSET} sizes="100vw" />
        <img
          src="/art/hero-phone-828.webp"
          srcSet={PHONE_WEBP_SRCSET}
          sizes="100vw"
          width={1824}
          height={1801}
          alt=""
          data-art=""
          fetchPriority="high"
          loading="eager"
          decoding="async"
          className="scene__plate scene__plate--fade-top scene__plate--phone"
        />
      </picture>
      {LETTERS.map((path, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed flight slots
          key={i}
          className={`flyer flyer--${path} flyer--${i}`}
        >
          <Image
            src={i === 1 ? "/art/letter-open.webp" : "/art/letter.webp"}
            alt=""
            width={520}
            height={i === 1 ? 425 : 320}
            sizes="80px"
          />
        </span>
      ))}
      <span className="lantern">
        <Sprite name="lantern" width={64} />
      </span>
      <span className="catch-flag">
        <Sprite name="flag" width={56} />
      </span>
      <span className="figure figure--elder">
        <Sprite name="elder" width={130} />
      </span>
      <span className="figure figure--kid">
        <Sprite name="child" width={90} />
      </span>
    </div>
  );
}
