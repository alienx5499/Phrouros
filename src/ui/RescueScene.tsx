import Image from "next/image";
import { bowlFrame } from "./bowlFrame";
import { Sprite } from "./Sprite";

// The golden-hour veranda. The copper bowl is a ghati, the old water clock:
// it settles lower in the basin as the real timer runs (sink 0 to 1 over the
// first hour, one drawn level per seventh) and goes under at the end; with no
// time it floats. Everything
// in the basin is masked to its water, so nothing crosses the brass rim. The
// ikat packet lands on the bench when the complaint details are ready, and
// the wax seal presses on when Prune's receipt verifies.
export function RescueScene({
  sink,
  packetReady,
  sealed,
}: {
  sink: number | null;
  packetReady: boolean;
  sealed: boolean;
}) {
  return (
    <div className="scene-clip" aria-hidden="true">
      <div className="scene scene--rescue">
        <Image
          src="/art/rescue-plate.webp"
          alt=""
          fill
          priority
          data-art=""
          fetchPriority="high"
          quality={65}
          sizes="100vw"
          className="scene__plate"
        />
        <span className="board-art">
          <span className="board-art__cloth" />
        </span>
        <span className="person person--rescue-elder">
          <Image
            src="/art/elder-stand.webp"
            alt=""
            width={367}
            height={720}
            sizes="140px"
          />
        </span>
        <span className="person person--rescue-kid">
          <Image
            src="/art/kid-call.webp"
            alt=""
            width={266}
            height={720}
            sizes="90px"
          />
        </span>
        <span className={`basin${sink === null ? " basin--unknown" : ""}`}>
          <span className="basin__float">
            <Sprite name="bowl" width={110} frame={bowlFrame(sink)} />
          </span>
          <span className="basin__front" />
        </span>
        <span className={`packet-prop${packetReady ? " is-ready" : ""}`}>
          <Image
            src="/art/packet.webp"
            alt=""
            width={520}
            height={262}
            sizes="180px"
          />
        </span>
        <span className={`seal-prop${sealed ? " is-ready" : ""}`}>
          <Image
            src="/art/seal.webp"
            alt=""
            width={520}
            height={517}
            sizes="48px"
          />
        </span>
      </div>
    </div>
  );
}
