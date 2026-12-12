import Image from "next/image";
import type { CSSProperties } from "react";

// One frame of a horizontal strip from public/art/film-*.webp (built outside
// the repo by assets/web/build_web_assets.py). Every frame shares one anchor,
// so a frame swap never jumps. CSS shows frame --f, or a steps() animation
// moves the strip; under reduced motion the --f frame stays.
export const STRIPS = {
  flag: { n: 8, w: 134, h: 200 },
  lantern: { n: 5, w: 135, h: 240 },
  elder: { n: 2, w: 190, h: 398 },
  child: { n: 2, w: 151, h: 340 },
  bowl: { n: 8, w: 186, h: 168 },
  packet: { n: 6, w: 383, h: 300 },
  mood: { n: 3, w: 280, h: 300 },
} as const;

export function Sprite({
  name,
  width,
  frame = 0,
  className = "",
}: {
  name: keyof typeof STRIPS;
  /** Largest CSS width of one frame, for the srcset choice. */
  width: number;
  frame?: number;
  className?: string;
}) {
  const { n, w, h } = STRIPS[name];
  return (
    <span
      className={`sprite sprite--${name} ${className}`}
      style={
        { "--n": n, "--f": frame, aspectRatio: `${w} / ${h}` } as CSSProperties
      }
    >
      <Image
        src={`/art/film-${name}.webp`}
        alt=""
        width={w * n}
        height={h}
        sizes={`${width * n}px`}
        quality={75}
        className="sprite__strip"
      />
    </span>
  );
}
