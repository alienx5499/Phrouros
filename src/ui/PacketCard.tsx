"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import type { ComplaintPacket, Language } from "@/domain/types";
import { getUiText } from "./extraCopy";
import { Sprite } from "./Sprite";

export function PacketCard({
  packet,
  lang,
  opened = false,
  children,
}: {
  packet: ComplaintPacket;
  lang: Language;
  /** A family share just unlocked: the packet unties to its papers. */
  opened?: boolean;
  children?: ReactNode;
}) {
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  const copyPacket = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(packet, null, 2));
      setCopyStatus("share.copied");
    } catch {
      setCopyStatus("share.failed");
    }
  };

  const downloadPacket = () => {
    const blob = new Blob([JSON.stringify(packet, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "phrouros-ncrp-packet.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className="packet"
      data-testid="complaint-packet"
      aria-labelledby="packet-title"
    >
      <div className="frame packet__grid">
        <div className="packet__head">
          <h2 id="packet-title" className="head">
            {getUiText("packet.title", lang)}
          </h2>
          <p className="lead">{getUiText("packet.intro", lang)}</p>
          {opened ? (
            <Sprite
              name="packet"
              width={260}
              className="packet__art rise sprite--untie"
            />
          ) : (
            <Image
              src="/art/packet.webp"
              alt=""
              width={520}
              height={262}
              sizes="(max-width: 900px) 60vw, 28vw"
              className="packet__art"
            />
          )}
        </div>
        <div className="packet__sheet">
          <p className="packet__category">
            <strong>{packet.category}</strong> · {packet.subCategory}
          </p>
          <p className="packet__summary">{packet.summary}</p>
          {packet.fingerprint && (
            <div className="field">
              <span className="label">
                {getUiText("packet.fingerprint", lang)}
              </span>
              <span
                className="mono-ish packet__hash"
                data-testid="packet-fingerprint"
              >
                {packet.fingerprint}
              </span>
            </div>
          )}
          <div className="btn-row">
            <button
              type="button"
              className="btn btn--primary"
              onClick={copyPacket}
            >
              {getUiText("packet.copy", lang)}
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={downloadPacket}
            >
              {getUiText("packet.download", lang)}
            </button>
          </div>
          {copyStatus && <p role="status">{getUiText(copyStatus, lang)}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
